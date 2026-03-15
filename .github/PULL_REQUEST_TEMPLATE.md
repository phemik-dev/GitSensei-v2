## Description

<!-- What does this PR do? Why is it needed? -->

## Type of Change

- [ ] New feature
- [ ] Bug fix
- [ ] Refactoring (no functional changes)
- [ ] Documentation update
- [ ] CI/CD or tooling change
- [ ] Dependency update

## Quality Checklist

- [ ] **Tests written** — Unit tests for service logic, integration tests for API endpoints
- [ ] **Architecture check** — Business logic is in a service, not a route handler (ADR-005)
- [ ] **DRY check** — Searched for existing implementations before writing new code
- [ ] **Security check** — All inputs validated; no secrets in code; CSRF on mutations
- [ ] **Error handling** — Using custom error classes from AppError hierarchy (ADR-009)
- [ ] **Logging** — Structured logging via Pino, no console.log (ADR-007)
- [ ] **Test coverage** — Coverage still above 80%
- [ ] **Documentation** — CHANGELOG updated; README updated if setup/usage changed
- [ ] **File size** — No file exceeds 300 lines (ADR-006)
- [ ] **No hardcoded values** — Configurable values in environment variables
- [ ] **Lint passes** — `npm run lint` returns zero errors
- [ ] **Format check passes** — `npm run format:check` returns no issues

## Test Plan

<!-- How was this tested? What test cases were added? -->

## Related Issues

<!-- Link to related issues: Closes #XX, Refs #XX -->
