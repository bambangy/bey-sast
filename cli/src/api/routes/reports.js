import { Router } from 'express';
import fs from 'fs';
import { listReports, getReport, getReportFile, deleteReport } from '../../core/report.js';
import { generateHtmlReport } from '../../core/report-html.js';

const router = Router();

// GET /api/reports
router.get('/', (req, res) => {
  const { name, ref, limit } = req.query;
  const reports = listReports({ name, ref, limit: parseInt(limit) || 50 });
  res.json(reports);
});

// GET /api/reports/compare?id1=xxx&id2=yyy
router.get('/compare', (req, res) => {
  const { id1, id2 } = req.query;
  if (!id1 || !id2) {
    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'id1 and id2 are required.' } });
  }

  const report1 = getReport(id1);
  const report2 = getReport(id2);
  if (!report1) return res.status(404).json({ error: { code: 'REPORT_NOT_FOUND', message: `Report '${id1}' not found.` } });
  if (!report2) return res.status(404).json({ error: { code: 'REPORT_NOT_FOUND', message: `Report '${id2}' not found.` } });

  // Extract findings from SARIF runs
  const extractFindings = (sarif) => {
    const findings = [];
    for (const run of (sarif.runs || [])) {
      const engine = run.tool?.driver?.name || 'unknown';
      for (const r of (run.results || [])) {
        const loc = r.locations?.[0]?.physicalLocation;
        findings.push({
          key: `${r.ruleId}:${loc?.artifactLocation?.uri || ''}:${loc?.region?.startLine || 0}`,
          ruleId: r.ruleId,
          level: r.level,
          message: r.message?.text || '',
          file: loc?.artifactLocation?.uri || '',
          line: loc?.region?.startLine || 0,
          engine,
        });
      }
    }
    return findings;
  };

  const findings1 = extractFindings(report1.sarif);
  const findings2 = extractFindings(report2.sarif);
  const keys1 = new Set(findings1.map(f => f.key));
  const keys2 = new Set(findings2.map(f => f.key));

  const newFindings = findings2.filter(f => !keys1.has(f.key));
  const fixedFindings = findings1.filter(f => !keys2.has(f.key));

  const s1 = report1.scan.summary || {};
  const s2 = report2.scan.summary || {};

  res.json({
    scan1: { id: id1, repo: report1.repo, ref: report1.ref, timestamp: report1.scan.timestamp, summary: s1 },
    scan2: { id: id2, repo: report2.repo, ref: report2.ref, timestamp: report2.scan.timestamp, summary: s2 },
    delta: {
      errors: { from: s1.error || 0, to: s2.error || 0, change: (s2.error || 0) - (s1.error || 0) },
      warnings: { from: s1.warning || 0, to: s2.warning || 0, change: (s2.warning || 0) - (s1.warning || 0) },
      notes: { from: s1.note || 0, to: s2.note || 0, change: (s2.note || 0) - (s1.note || 0) },
    },
    newFindings,
    fixedFindings,
  });
});

// GET /api/reports/:id
router.get('/:id', (req, res) => {
  const report = getReport(req.params.id);
  if (!report) {
    return res.status(404).json({ error: { code: 'REPORT_NOT_FOUND', message: `Report '${req.params.id}' not found.` } });
  }
  res.json(report);
});

// GET /api/reports/:id/download
router.get('/:id/download', (req, res) => {
  const format = req.query.format || 'sarif';

  if (format === 'html') {
    const report = getReport(req.params.id);
    if (!report) {
      return res.status(404).json({ error: { code: 'REPORT_NOT_FOUND', message: `Report '${req.params.id}' not found.` } });
    }
    const html = generateHtmlReport(report.sarif, { repo: report.repo, ref: report.ref, timestamp: report.scan.timestamp });
    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Content-Disposition', `attachment; filename=${req.params.id}.html`);
    return res.send(html);
  }

  const reportFile = getReportFile(req.params.id);
  if (!reportFile) {
    return res.status(404).json({ error: { code: 'REPORT_NOT_FOUND', message: `Report '${req.params.id}' not found.` } });
  }

  const ext = format === 'json' ? 'json' : 'sarif';
  res.setHeader('Content-Disposition', `attachment; filename=${req.params.id}.${ext}`);
  res.setHeader('Content-Type', 'application/json');
  res.sendFile(reportFile.filePath);
});

// DELETE /api/reports/:id
router.delete('/:id', (req, res) => {
  const deleted = deleteReport(req.params.id);
  if (!deleted) {
    return res.status(404).json({ error: { code: 'REPORT_NOT_FOUND', message: `Report '${req.params.id}' not found.` } });
  }
  res.json({ message: `Report '${req.params.id}' deleted.` });
});

export default router;
