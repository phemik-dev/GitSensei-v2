# Security Policy

## Supported Versions

| Version | Supported          |
|---------|--------------------|
| 1.0.x   | Yes                |

## Reporting a Vulnerability

If you discover a security vulnerability in GitSensei, please report it responsibly.

### How to Report

1. **Do NOT open a public GitHub issue.** Security vulnerabilities must be reported privately.
2. Send an email to **security@aibzhive.com** with:
   - A description of the vulnerability
   - Steps to reproduce the issue
   - The potential impact
   - Any suggested fix (optional)

### What to Expect

- **Acknowledgment** within 48 hours of your report.
- **Assessment** within 5 business days. We will confirm whether the issue is a valid vulnerability and its severity.
- **Fix timeline** communicated within 10 business days. Critical vulnerabilities will be patched as soon as possible.
- **Credit** given to the reporter in the release notes (unless you prefer to remain anonymous).

## Security Measures

GitSensei implements the following security controls:

### Authentication and Authorization
- Passwords hashed with bcrypt (12+ salt rounds)
- JWT-based sessions stored in httpOnly cookies
- Auth endpoint rate limiting (20 attempts per 15 minutes)

### Input Validation
- All API inputs validated with express-validator
- Repository ID parameters validated as UUID format
- Parameterized database queries (no string concatenation in SQL)

### Transport Security
- Helmet middleware for secure HTTP headers
- CORS configured with explicit allowed origins
- CSRF protection via double-submit cookie pattern on all mutation endpoints (POST, PUT, DELETE)
- Secure cookies in production (SameSite, Secure flags)
- General API rate limiting (500 requests per 15 minutes)

### Dependency Management
- Automated dependency vulnerability scanning via Dependabot
- Weekly dependency update reviews
- `npm audit` run in CI pipeline

### Secret Management
- No hardcoded secrets in source code
- All secrets loaded via environment variables
- `.env` files excluded from version control via `.gitignore`

## Disclosure Policy

We follow a coordinated disclosure process:

1. Vulnerability reported privately.
2. Issue confirmed and severity assessed.
3. Fix developed and tested.
4. Fix released with a security advisory.
5. Reporter credited (with consent).

We ask reporters to allow a reasonable window (up to 90 days) for fixes before public disclosure.
