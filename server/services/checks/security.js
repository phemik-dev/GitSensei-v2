/**
 * Security checks: no_secrets, security_policy, dependency_audit.
 */

const SECRET_FILE_PATTERNS = [
  /\.pem$/i,
  /\.key$/i,
  /\.p12$/i,
  /\.pfx$/i,
  /\.jks$/i,
  /id_rsa$/,
  /id_ed25519$/,
  /\.env$/,
  /credentials\.json$/i,
  /service[-_]?account.*\.json$/i,
];

const SECRET_CONTENT_PATTERNS = [
  /(?:api[_-]?key|apikey)\s*[:=]\s*['"][A-Za-z0-9_\-]{16,}/i,
  /(?:secret|password|passwd|pwd)\s*[:=]\s*['"][^'"]{8,}/i,
  /(?:access[_-]?token|auth[_-]?token)\s*[:=]\s*['"][A-Za-z0-9_\-]{16,}/i,
  /(?:aws[_-]?secret|aws[_-]?key)\s*[:=]\s*['"][A-Za-z0-9/+=]{16,}/i,
  /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/,
  /ghp_[A-Za-z0-9]{36}/,
  /gho_[A-Za-z0-9]{36}/,
  /sk-[A-Za-z0-9]{32,}/,
  /AKIA[0-9A-Z]{16}/,
  /xox[bporas]-[A-Za-z0-9-]{10,}/,
];

const SAFE_EXTENSIONS = [
  '.md',
  '.txt',
  '.lock',
  '.svg',
  '.png',
  '.jpg',
  '.gif',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf',
  '.eot',
];

const AUDIT_CONFIGS = [
  '.github/dependabot.yml',
  '.github/dependabot.yaml',
  'renovate.json',
  'renovate.json5',
  '.renovaterc',
  '.renovaterc.json',
  '.snyk',
];

function runSecurityChecks(files, filesLower, fileContents) {
  const results = {};

  results.no_secrets = checkNoSecrets(files, filesLower, fileContents);
  results.security_policy = checkSecurityPolicy(filesLower);
  results.dependency_audit = checkDependencyAudit(filesLower);

  return results;
}

function checkNoSecrets(files, filesLower, fileContents) {
  const suspiciousFiles = [];

  // Check filenames for secret-like patterns
  for (const file of files) {
    if (SECRET_FILE_PATTERNS.some((p) => p.test(file))) {
      // Allow .pem/.key in test/fixture directories
      if (!/(?:test|fixture|mock|sample|example)/i.test(file)) {
        suspiciousFiles.push(`filename: ${file}`);
      }
    }
  }

  // Check file contents for secret patterns
  for (const [filePath, content] of Object.entries(fileContents)) {
    if (!content) {
      continue;
    }
    // Skip binary-like, docs, lock files
    if (SAFE_EXTENSIONS.some((ext) => filePath.toLowerCase().endsWith(ext))) {
      continue;
    }
    // Skip test/example files for content scanning
    if (/(?:test|spec|fixture|mock|sample|example)/i.test(filePath)) {
      continue;
    }

    for (const pattern of SECRET_CONTENT_PATTERNS) {
      if (pattern.test(content)) {
        suspiciousFiles.push(`content: ${filePath}`);
        break;
      }
    }
  }

  if (suspiciousFiles.length > 0) {
    return {
      passed: false,
      detail: `Found ${suspiciousFiles.length} potential secret(s) in repository`,
      evidence: suspiciousFiles.slice(0, 5).join('; '),
    };
  }

  return { passed: true, detail: 'No secrets detected in scanned files', evidence: 'clean scan' };
}

function checkSecurityPolicy(filesLower) {
  const patterns = ['security.md', '.github/security.md'];
  const found = patterns.find((p) => filesLower.includes(p));
  if (!found) {
    return { passed: false, detail: 'No SECURITY.md file found', evidence: '' };
  }
  return { passed: true, detail: 'Security policy found', evidence: found };
}

function checkDependencyAudit(filesLower) {
  const found = AUDIT_CONFIGS.filter((c) => filesLower.includes(c.toLowerCase()));
  if (found.length === 0) {
    return {
      passed: false,
      detail: 'No dependency audit tool configured (Dependabot, Renovate, Snyk)',
      evidence: '',
    };
  }
  return {
    passed: true,
    detail: `Dependency audit configured: ${found.join(', ')}`,
    evidence: found.join(', '),
  };
}

module.exports = { runSecurityChecks, checkNoSecrets };
