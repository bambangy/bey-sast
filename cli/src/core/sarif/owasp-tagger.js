// CWE → OWASP Top 10 (2021) mapping
const CWE_TO_OWASP_TOP10 = {
  'CWE-22': 'A01:2021',   // Path Traversal → Broken Access Control
  'CWE-23': 'A01:2021',
  'CWE-35': 'A01:2021',
  'CWE-59': 'A01:2021',
  'CWE-200': 'A01:2021',
  'CWE-201': 'A01:2021',
  'CWE-219': 'A01:2021',
  'CWE-264': 'A01:2021',
  'CWE-275': 'A01:2021',
  'CWE-276': 'A01:2021',
  'CWE-284': 'A01:2021',
  'CWE-285': 'A01:2021',
  'CWE-352': 'A01:2021',  // CSRF
  'CWE-359': 'A01:2021',
  'CWE-377': 'A01:2021',
  'CWE-402': 'A01:2021',
  'CWE-425': 'A01:2021',
  'CWE-441': 'A01:2021',
  'CWE-497': 'A01:2021',
  'CWE-538': 'A01:2021',
  'CWE-540': 'A01:2021',
  'CWE-548': 'A01:2021',
  'CWE-552': 'A01:2021',
  'CWE-566': 'A01:2021',
  'CWE-601': 'A01:2021',
  'CWE-639': 'A01:2021',
  'CWE-651': 'A01:2021',
  'CWE-668': 'A01:2021',
  'CWE-706': 'A01:2021',
  'CWE-862': 'A01:2021',
  'CWE-863': 'A01:2021',
  'CWE-913': 'A01:2021',
  'CWE-922': 'A01:2021',
  'CWE-1275': 'A01:2021',

  'CWE-261': 'A02:2021',  // Cryptographic Failures
  'CWE-296': 'A02:2021',
  'CWE-310': 'A02:2021',
  'CWE-319': 'A02:2021',
  'CWE-321': 'A02:2021',
  'CWE-322': 'A02:2021',
  'CWE-323': 'A02:2021',
  'CWE-324': 'A02:2021',
  'CWE-325': 'A02:2021',
  'CWE-326': 'A02:2021',
  'CWE-327': 'A02:2021',  // Weak crypto
  'CWE-328': 'A02:2021',
  'CWE-329': 'A02:2021',
  'CWE-330': 'A02:2021',
  'CWE-331': 'A02:2021',
  'CWE-335': 'A02:2021',
  'CWE-336': 'A02:2021',
  'CWE-337': 'A02:2021',
  'CWE-338': 'A02:2021',
  'CWE-340': 'A02:2021',
  'CWE-347': 'A02:2021',
  'CWE-523': 'A02:2021',
  'CWE-720': 'A02:2021',
  'CWE-757': 'A02:2021',
  'CWE-759': 'A02:2021',
  'CWE-760': 'A02:2021',
  'CWE-780': 'A02:2021',
  'CWE-818': 'A02:2021',
  'CWE-916': 'A02:2021',

  'CWE-20': 'A03:2021',   // Injection
  'CWE-74': 'A03:2021',
  'CWE-75': 'A03:2021',
  'CWE-77': 'A03:2021',
  'CWE-78': 'A03:2021',   // OS Command Injection
  'CWE-79': 'A03:2021',   // XSS
  'CWE-80': 'A03:2021',
  'CWE-83': 'A03:2021',
  'CWE-87': 'A03:2021',
  'CWE-88': 'A03:2021',
  'CWE-89': 'A03:2021',   // SQL Injection
  'CWE-90': 'A03:2021',
  'CWE-91': 'A03:2021',
  'CWE-93': 'A03:2021',
  'CWE-94': 'A03:2021',
  'CWE-95': 'A03:2021',
  'CWE-96': 'A03:2021',
  'CWE-97': 'A03:2021',
  'CWE-98': 'A03:2021',
  'CWE-99': 'A03:2021',
  'CWE-100': 'A03:2021',
  'CWE-113': 'A03:2021',
  'CWE-116': 'A03:2021',
  'CWE-138': 'A03:2021',
  'CWE-184': 'A03:2021',
  'CWE-470': 'A03:2021',
  'CWE-471': 'A03:2021',
  'CWE-564': 'A03:2021',
  'CWE-610': 'A03:2021',
  'CWE-643': 'A03:2021',
  'CWE-644': 'A03:2021',
  'CWE-652': 'A03:2021',
  'CWE-917': 'A03:2021',

  'CWE-73': 'A04:2021',   // Insecure Design
  'CWE-183': 'A04:2021',
  'CWE-209': 'A04:2021',
  'CWE-213': 'A04:2021',
  'CWE-235': 'A04:2021',
  'CWE-256': 'A04:2021',
  'CWE-257': 'A04:2021',
  'CWE-266': 'A04:2021',
  'CWE-269': 'A04:2021',
  'CWE-280': 'A04:2021',
  'CWE-311': 'A04:2021',
  'CWE-312': 'A04:2021',
  'CWE-313': 'A04:2021',
  'CWE-316': 'A04:2021',
  'CWE-419': 'A04:2021',
  'CWE-430': 'A04:2021',
  'CWE-434': 'A04:2021',
  'CWE-444': 'A04:2021',
  'CWE-451': 'A04:2021',
  'CWE-472': 'A04:2021',
  'CWE-501': 'A04:2021',
  'CWE-522': 'A04:2021',
  'CWE-525': 'A04:2021',
  'CWE-539': 'A04:2021',
  'CWE-579': 'A04:2021',
  'CWE-598': 'A04:2021',
  'CWE-602': 'A04:2021',
  'CWE-642': 'A04:2021',
  'CWE-646': 'A04:2021',
  'CWE-650': 'A04:2021',
  'CWE-653': 'A04:2021',
  'CWE-656': 'A04:2021',
  'CWE-657': 'A04:2021',
  'CWE-799': 'A04:2021',
  'CWE-807': 'A04:2021',
  'CWE-840': 'A04:2021',
  'CWE-841': 'A04:2021',
  'CWE-927': 'A04:2021',
  'CWE-1021': 'A04:2021',
  'CWE-1173': 'A04:2021',

  'CWE-2': 'A05:2021',    // Security Misconfiguration
  'CWE-11': 'A05:2021',
  'CWE-13': 'A05:2021',
  'CWE-15': 'A05:2021',
  'CWE-16': 'A05:2021',
  'CWE-260': 'A05:2021',
  'CWE-315': 'A05:2021',
  'CWE-520': 'A05:2021',
  'CWE-526': 'A05:2021',
  'CWE-537': 'A05:2021',
  'CWE-541': 'A05:2021',
  'CWE-547': 'A05:2021',
  'CWE-611': 'A05:2021',
  'CWE-614': 'A05:2021',
  'CWE-756': 'A05:2021',
  'CWE-776': 'A05:2021',
  'CWE-942': 'A05:2021',
  'CWE-1004': 'A05:2021',
  'CWE-1032': 'A05:2021',
  'CWE-1174': 'A05:2021',

  'CWE-937': 'A06:2021',  // Vulnerable & Outdated Components
  'CWE-1035': 'A06:2021',
  'CWE-1104': 'A06:2021',

  'CWE-255': 'A07:2021',  // Authentication Failures
  'CWE-259': 'A07:2021',
  'CWE-287': 'A07:2021',
  'CWE-288': 'A07:2021',
  'CWE-290': 'A07:2021',
  'CWE-294': 'A07:2021',
  'CWE-295': 'A07:2021',
  'CWE-297': 'A07:2021',
  'CWE-300': 'A07:2021',
  'CWE-302': 'A07:2021',
  'CWE-304': 'A07:2021',
  'CWE-306': 'A07:2021',
  'CWE-307': 'A07:2021',
  'CWE-346': 'A07:2021',
  'CWE-384': 'A07:2021',
  'CWE-521': 'A07:2021',
  'CWE-613': 'A07:2021',
  'CWE-620': 'A07:2021',
  'CWE-640': 'A07:2021',
  'CWE-798': 'A07:2021',  // Hardcoded creds

  'CWE-345': 'A08:2021',  // Software & Data Integrity
  'CWE-353': 'A08:2021',
  'CWE-426': 'A08:2021',
  'CWE-494': 'A08:2021',
  'CWE-502': 'A08:2021',
  'CWE-565': 'A08:2021',
  'CWE-784': 'A08:2021',
  'CWE-829': 'A08:2021',
  'CWE-830': 'A08:2021',
  'CWE-915': 'A08:2021',

  'CWE-117': 'A09:2021',  // Security Logging Failures
  'CWE-223': 'A09:2021',
  'CWE-532': 'A09:2021',
  'CWE-778': 'A09:2021',

  'CWE-918': 'A10:2021',  // SSRF
};

// CWE → OWASP ASVS chapter mapping
const CWE_TO_ASVS = {
  'CWE-89': 'V5',    // Injection → Validation
  'CWE-79': 'V5',    // XSS → Validation
  'CWE-78': 'V5',    // Command Injection → Validation
  'CWE-94': 'V5',
  'CWE-20': 'V5',
  'CWE-116': 'V5',
  'CWE-74': 'V5',
  'CWE-287': 'V2',   // Auth → Authentication
  'CWE-798': 'V2',
  'CWE-521': 'V2',
  'CWE-307': 'V2',
  'CWE-306': 'V2',
  'CWE-384': 'V3',   // Session
  'CWE-613': 'V3',
  'CWE-614': 'V3',
  'CWE-284': 'V4',   // Access Control
  'CWE-862': 'V4',
  'CWE-863': 'V4',
  'CWE-639': 'V4',
  'CWE-352': 'V4',
  'CWE-327': 'V6',   // Crypto
  'CWE-326': 'V6',
  'CWE-310': 'V6',
  'CWE-338': 'V6',
  'CWE-330': 'V6',
  'CWE-209': 'V7',   // Error Handling
  'CWE-532': 'V7',
  'CWE-778': 'V7',
  'CWE-117': 'V7',
  'CWE-311': 'V8',   // Data Protection
  'CWE-312': 'V8',
  'CWE-319': 'V9',   // Communication
  'CWE-295': 'V9',
  'CWE-297': 'V9',
  'CWE-502': 'V10',  // Malicious Code
  'CWE-434': 'V12',  // Files & Resources
  'CWE-918': 'V13',  // API
  'CWE-611': 'V14',  // Configuration
  'CWE-16': 'V14',
};

// Rule-ID pattern → CWE mapping (for engines that don't provide CWE directly)
const RULE_TO_CWE = {
  'sql-injection': 'CWE-89',
  'sql_injection': 'CWE-89',
  'xss': 'CWE-79',
  'cross-site-scripting': 'CWE-79',
  'command-injection': 'CWE-78',
  'os-command-injection': 'CWE-78',
  'path-traversal': 'CWE-22',
  'directory-traversal': 'CWE-22',
  'hardcoded-credential': 'CWE-798',
  'hardcoded-password': 'CWE-798',
  'hardcoded-secret': 'CWE-798',
  'hardcoded_password': 'CWE-798',
  'weak-crypto': 'CWE-327',
  'weak-hash': 'CWE-328',
  'insecure-random': 'CWE-330',
  'csrf': 'CWE-352',
  'ssrf': 'CWE-918',
  'xxe': 'CWE-611',
  'deserialization': 'CWE-502',
  'open-redirect': 'CWE-601',
  'ldap-injection': 'CWE-90',
  'xpath-injection': 'CWE-643',
  'no-eval': 'CWE-94',
  'no-implied-eval': 'CWE-94',
  'no-new-func': 'CWE-94',
};

function inferCwe(result) {
  // If CWE is already set
  if (result.properties?.cwe) return result.properties.cwe;

  const ruleId = (result.ruleId || '').toLowerCase();
  const codeSmell = (result.properties?.codeSmellType || '').toLowerCase();
  const message = (result.message?.text || '').toLowerCase();

  // Check rule ID patterns
  for (const [pattern, cwe] of Object.entries(RULE_TO_CWE)) {
    if (ruleId.includes(pattern) || codeSmell.includes(pattern) || message.includes(pattern.replace(/-/g, ' '))) {
      return cwe;
    }
  }

  return null;
}

export function tagWithOwasp(sarifDoc) {
  if (!sarifDoc?.runs) return sarifDoc;

  for (const run of sarifDoc.runs) {
    if (!run.results) continue;

    for (const result of run.results) {
      if (!result.properties) result.properties = {};

      // Infer CWE if not present
      const cwe = inferCwe(result);
      if (cwe) {
        result.properties.cwe = cwe;

        // Map to OWASP Top 10
        const owaspTop10 = CWE_TO_OWASP_TOP10[cwe];
        if (owaspTop10) {
          result.properties.owaspTop10 = owaspTop10;
        }

        // Map to OWASP ASVS
        const asvs = CWE_TO_ASVS[cwe];
        if (asvs) {
          result.properties.owaspAsvs = asvs;
        }
      }
    }

    // Also tag rules
    if (run.tool?.driver?.rules) {
      for (const rule of run.tool.driver.rules) {
        if (!rule.properties) rule.properties = {};
        const ruleId = (rule.id || '').toLowerCase();
        for (const [pattern, cwe] of Object.entries(RULE_TO_CWE)) {
          if (ruleId.includes(pattern)) {
            rule.properties.cwe = [cwe];
            const top10 = CWE_TO_OWASP_TOP10[cwe];
            if (top10) rule.properties.owaspTop10 = [top10];
            const asvs = CWE_TO_ASVS[cwe];
            if (asvs) rule.properties.owaspAsvs = [asvs];
            break;
          }
        }
      }
    }
  }

  return sarifDoc;
}
