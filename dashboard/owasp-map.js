// OWASP Top 10 (2021)
window.OWASP_TOP10 = {
  'A01:2021': { id: 'A01:2021', name: 'Broken Access Control', color: '#e74c3c', description: 'Failures in enforcing access controls, allowing users to act outside their intended permissions.' },
  'A02:2021': { id: 'A02:2021', name: 'Cryptographic Failures', color: '#e67e22', description: 'Failures related to cryptography which often lead to sensitive data exposure.' },
  'A03:2021': { id: 'A03:2021', name: 'Injection', color: '#f39c12', description: 'User-supplied data is not validated, filtered, or sanitized by the application.' },
  'A04:2021': { id: 'A04:2021', name: 'Insecure Design', color: '#d35400', description: 'Missing or ineffective security controls and architectural weaknesses.' },
  'A05:2021': { id: 'A05:2021', name: 'Security Misconfiguration', color: '#c0392b', description: 'Missing or incorrect security hardening across the application stack.' },
  'A06:2021': { id: 'A06:2021', name: 'Vulnerable & Outdated Components', color: '#8e44ad', description: 'Using components with known vulnerabilities or unsupported software.' },
  'A07:2021': { id: 'A07:2021', name: 'Identification & Authentication Failures', color: '#2980b9', description: 'Weaknesses in authentication and session management.' },
  'A08:2021': { id: 'A08:2021', name: 'Software & Data Integrity Failures', color: '#27ae60', description: 'Code and infrastructure that does not protect against integrity violations.' },
  'A09:2021': { id: 'A09:2021', name: 'Security Logging & Monitoring Failures', color: '#16a085', description: 'Insufficient logging, detection, monitoring, and active response.' },
  'A10:2021': { id: 'A10:2021', name: 'Server-Side Request Forgery (SSRF)', color: '#2c3e50', description: 'Fetching a remote resource without validating the user-supplied URL.' },
};

// OWASP ASVS v4.0 Chapters
window.OWASP_ASVS = {
  'V1':  { id: 'V1',  name: 'Architecture, Design & Threat Modeling' },
  'V2':  { id: 'V2',  name: 'Authentication' },
  'V3':  { id: 'V3',  name: 'Session Management' },
  'V4':  { id: 'V4',  name: 'Access Control' },
  'V5':  { id: 'V5',  name: 'Validation, Sanitization & Encoding' },
  'V6':  { id: 'V6',  name: 'Stored Cryptography' },
  'V7':  { id: 'V7',  name: 'Error Handling & Logging' },
  'V8':  { id: 'V8',  name: 'Data Protection' },
  'V9':  { id: 'V9',  name: 'Communication' },
  'V10': { id: 'V10', name: 'Malicious Code' },
  'V11': { id: 'V11', name: 'Business Logic' },
  'V12': { id: 'V12', name: 'Files & Resources' },
  'V13': { id: 'V13', name: 'API & Web Service' },
  'V14': { id: 'V14', name: 'Configuration' },
};
