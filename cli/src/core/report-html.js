export function generateHtmlReport(sarifData, meta = {}) {
  const sarifJson = JSON.stringify(sarifData);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Bey-SAST Report — ${meta.repo || 'Unknown'} / ${meta.ref || 'Unknown'}</title>
<script src="https://cdn.tailwindcss.com"><\/script>
<script src="https://cdn.jsdelivr.net/npm/chart.js@4"><\/script>
<style>
  body { font-family: 'Inter', system-ui, sans-serif; }
  .severity-error { background: #fef2f2; color: #b91c1c; }
  .severity-warning { background: #fefce8; color: #a16207; }
  .severity-note { background: #eff6ff; color: #1d4ed8; }
</style>
</head>
<body class="bg-gray-50 text-gray-800">
<script>window.SARIF_DATA = ${sarifJson};<\/script>

<div class="max-w-7xl mx-auto p-6">
  <header class="mb-8">
    <h1 class="text-3xl font-bold text-gray-900">Bey-SAST Report</h1>
    <p class="text-gray-500 mt-1">${meta.repo || ''} / ${meta.ref || ''} — ${meta.timestamp || new Date().toISOString()}</p>
  </header>

  <div id="kpi-cards" class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8"></div>

  <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
    <div class="bg-white rounded-lg shadow p-6">
      <h3 class="text-lg font-semibold mb-4">Severity Distribution</h3>
      <canvas id="severityChart"></canvas>
    </div>
    <div class="bg-white rounded-lg shadow p-6">
      <h3 class="text-lg font-semibold mb-4">OWASP Top 10</h3>
      <canvas id="owaspChart"></canvas>
    </div>
  </div>

  <div class="bg-white rounded-lg shadow p-6">
    <h3 class="text-lg font-semibold mb-4">All Findings</h3>
    <div class="overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b text-left">
            <th class="py-2 px-3">Severity</th>
            <th class="py-2 px-3">Engine</th>
            <th class="py-2 px-3">File</th>
            <th class="py-2 px-3">Line</th>
            <th class="py-2 px-3">Rule</th>
            <th class="py-2 px-3">Message</th>
          </tr>
        </thead>
        <tbody id="findings-table"></tbody>
      </table>
    </div>
  </div>
</div>

<script>
(function() {
  const sarif = window.SARIF_DATA;
  const runs = sarif.runs || [];
  let allResults = [];
  const counts = { error: 0, warning: 0, note: 0, none: 0 };
  const owaspCounts = {};

  runs.forEach(run => {
    const engine = run.tool?.driver?.name || 'unknown';
    (run.results || []).forEach(r => {
      const level = r.level || 'none';
      counts[level] = (counts[level] || 0) + 1;
      const owasp = r.properties?.owaspTop10;
      if (owasp) owaspCounts[owasp] = (owaspCounts[owasp] || 0) + 1;
      allResults.push({ ...r, _engine: engine });
    });
  });

  // KPI Cards
  const kpiContainer = document.getElementById('kpi-cards');
  const total = counts.error + counts.warning + counts.note + counts.none;
  const kpis = [
    { label: 'Total Findings', value: total, color: 'blue' },
    { label: 'Errors', value: counts.error, color: 'red' },
    { label: 'Warnings', value: counts.warning, color: 'yellow' },
    { label: 'Notes', value: counts.note, color: 'blue' },
  ];
  kpis.forEach(k => {
    kpiContainer.innerHTML += '<div class="bg-white rounded-lg shadow p-4"><div class="text-sm text-gray-500">' + k.label + '</div><div class="text-2xl font-bold text-' + k.color + '-600">' + k.value + '</div></div>';
  });

  // Severity Donut
  new Chart(document.getElementById('severityChart'), {
    type: 'doughnut',
    data: {
      labels: ['Error', 'Warning', 'Note', 'None'],
      datasets: [{ data: [counts.error, counts.warning, counts.note, counts.none], backgroundColor: ['#ef4444', '#eab308', '#3b82f6', '#9ca3af'] }]
    },
    options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
  });

  // OWASP Chart
  const owaspLabels = Object.keys(owaspCounts).sort();
  const owaspColors = { 'A01:2021':'#e74c3c','A02:2021':'#e67e22','A03:2021':'#f39c12','A04:2021':'#d35400','A05:2021':'#c0392b','A06:2021':'#8e44ad','A07:2021':'#2980b9','A08:2021':'#27ae60','A09:2021':'#16a085','A10:2021':'#2c3e50' };
  new Chart(document.getElementById('owaspChart'), {
    type: 'bar',
    data: {
      labels: owaspLabels,
      datasets: [{ label: 'Findings', data: owaspLabels.map(l => owaspCounts[l]), backgroundColor: owaspLabels.map(l => owaspColors[l] || '#6b7280') }]
    },
    options: { indexAxis: 'y', responsive: true, plugins: { legend: { display: false } } }
  });

  // Findings Table
  const tbody = document.getElementById('findings-table');
  allResults.sort((a, b) => { const order = { error: 0, warning: 1, note: 2, none: 3 }; return (order[a.level] || 3) - (order[b.level] || 3); });
  allResults.forEach(r => {
    const loc = r.locations?.[0]?.physicalLocation;
    const file = loc?.artifactLocation?.uri || '—';
    const line = loc?.region?.startLine || '—';
    const levelClass = r.level === 'error' ? 'severity-error' : r.level === 'warning' ? 'severity-warning' : 'severity-note';
    tbody.innerHTML += '<tr class="border-b hover:bg-gray-50"><td class="py-2 px-3"><span class="px-2 py-0.5 rounded text-xs font-medium ' + levelClass + '">' + r.level + '</span></td><td class="py-2 px-3">' + r._engine + '</td><td class="py-2 px-3 font-mono text-xs">' + file + '</td><td class="py-2 px-3">' + line + '</td><td class="py-2 px-3 font-mono text-xs">' + (r.ruleId || '—') + '</td><td class="py-2 px-3 text-xs">' + (r.message?.text || '—') + '</td></tr>';
  });
})();
<\/script>
</body>
</html>`;
}
