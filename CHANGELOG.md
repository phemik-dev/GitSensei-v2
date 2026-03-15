# Changelog

All notable changes to this project will be documented in this file.

## [1.0.0] - 2026-03-15

### Added

#### Phase 0: Foundation
- Project initialized with planning documents (PRD, ADR, SRS, Engineering Plan, Quality Framework)
- Express 5 skeleton with Pino structured logging and custom error hierarchy (7 classes)
- ESLint flat config with strict rules (no-console, no-var, require-await, 300-line max)
- Prettier and EditorConfig for consistent formatting
- Jest and Supertest testing framework with CI-ready configuration
- GitHub Actions CI pipeline: lint + test with PostgreSQL service container
- Docker: Dockerfile (Node 18 Alpine, non-root user) + docker-compose (app + PostgreSQL)
- Governance files: LICENSE (MIT), CONTRIBUTING.md, SECURITY.md, CHANGELOG.md
- PR template and issue templates for structured reviews
- Dependabot configuration for npm and GitHub Actions dependencies
- jsconfig.json with checkJs for type checking
- .env.example with all environment variables documented

#### Phase 1: Authentication
- Email/password registration and login with JWT sessions (httpOnly cookies)
- Password policy: 12+ characters, mixed case, number, special character
- GitHub personal access token connection for repo sync
- Auth middleware: JWT authenticate + role-based authorize
- Input validation middleware with express-validator
- Database migration: users and settings tables
- 39 tests (21 unit + 18 integration)

#### Phase 2: GitHub Integration and Quality Assessment
- GitHubService: full GitHub API client with in-memory caching (5-min TTL)
- Repository sync from GitHub with pagination support
- RepoService: sync, list (with filters), get, delete repositories
- Cache utility: node-cache wrapper with pattern invalidation and stats
- Database migration: repositories table with quality score/grade columns
- 41 tests for GitHub integration (24 unit + 14 integration + 3 updated)

#### Phase 3: Quality Assessment Engine
- 30-point automated quality assessment across 7 categories
- Quality check definitions: foundation, documentation, code health, testing, security, CI/CD, community
- Check runner modules split by category for maintainability
- Quality Analyzer orchestrator: fetches repo data, runs all checks, calculates weighted score
- Belt grading system: White (0-19%), Yellow (20-39%), Green (40-59%), Brown (60-79%), Black (80-100%)
- Coach Plan Generator: quick wins, high-impact items, structured training path
- Repo DNA Builder: detects project type, frameworks, architecture, language breakdown
- Assessment Service: run assessments, store results, retrieve history
- Content-level analysis: README quality scoring, linter rule verification, test assertion detection, secret scanning
- Database migration: assessments and quality_checks tables with indexes
- Unit and integration tests for all assessment components

#### Phase 4: Projects, Dashboard, and Activity Logging
- ProjectService: create (slug generation), list (role-aware), get (with members/repos), update, member management
- ActivityService: fire-and-forget activity logging, list with filters, dashboard aggregation
- DashboardService: aggregate stats (repo/project counts, scores, grade/language distributions)
- Database migration: projects, project_members, activity_log tables; project_id on repositories
- Activity logging wired into assessment, sync, and delete flows
- 30 integration tests across 3 test files

#### Technical Audit and Fixes
- CSRF protection: double-submit cookie pattern on all mutation endpoints
- Rate limiting: API-wide (500/15m) and auth-specific (20/15m)
- Service layer enforcement: moved direct DB queries from routes into services
- UUID validation on all ID parameters
- Cache TTL from configuration instead of hardcoded
- SECURITY.md verified: all claims match actual implementation

#### Phase 5: Polish and Release
- README updated with complete v1.0 feature set and full API reference (24 endpoints)
- Build Journal updated with final metrics and journey summary
- All 30 belt checks verified passing
- Release tagged: v1.0.0

### Metrics
- **Tests:** 380 (16 suites)
- **Source files:** 34
- **Lint errors:** 0
- **Belt score:** 90%+ (Black Belt)
