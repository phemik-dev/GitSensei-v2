# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

### Added
- Phase 4: Projects, Dashboard, and Activity Logging
- Database migration 005: projects, project_members, activity_log tables; project_id column on repositories
- ProjectService: create (with slug generation), list (role-aware), get (with members/repos), update, member management, repo assignment
- ActivityService: fire-and-forget activity logging, list with filters, dashboard aggregation
- DashboardService: aggregate stats (repo/project counts, scores, grade/language distributions, timestamps)
- Project routes: POST/GET/PUT /api/projects, POST/DELETE members, POST /api/repos/:id/project (7 endpoints)
- Activity route: GET /api/activity with optional project_id, repo_id, limit filters
- Dashboard route: GET /api/dashboard with aggregated stats
- Activity logging wired into assessment (assessRepo), sync (syncFromGitHub), and delete (deleteById) flows
- Integration tests for all new endpoints with CSRF token and auth validation
- Phase 3: Quality Assessment Engine (core product feature)
- 30-point automated quality assessment with content-level analysis across 7 categories
- Quality check definitions: foundation, documentation, code health, testing, security, CI/CD, community
- Check runner modules split by category (checks/ subdirectory) for maintainability
- Quality Analyzer orchestrator: fetches repo data, runs all checks, calculates weighted score
- Belt grading system: White (0-19%), Yellow (20-39%), Green (40-59%), Brown (60-79%), Black (80-100%)
- Coach Plan Generator: prioritized improvement plan with quick wins, high impact items, training path
- Repo DNA Builder: detects project type, frameworks, architecture, language breakdown
- Assessment Service: run assessments, store results, retrieve history
- Quality routes: POST /api/repos/:id/assess, GET /api/repos/:id/quality, GET /api/repos/:id/coach, GET /api/quality/belts
- Database migration: assessments and quality_checks tables with indexes
- Content-level analysis: README quality scoring, linter rule verification, test assertion detection, secret scanning
- Secret detection: scans filenames and file content for API keys, tokens, private keys, AWS credentials
- Conventional commit recognition in commit quality checks
- Unit tests: quality check definitions, all check runner categories, coach plan generation, score calculation, repo DNA
- Integration tests: quality routes (belts, assessment, coach plan, history)
- GitHub integration: repository sync from GitHub API with pagination
- GitHubService: full GitHub API client with in-memory caching (5-min TTL)
- Cache utility: node-cache wrapper with pattern invalidation and stats
- RepoService: sync from GitHub, list/get/delete repositories with filters
- Repo routes: sync, list, get, delete endpoints
- Cache management endpoint: POST /api/cache/clear
- Database migration: repositories table with quality score/grade columns
- Unit tests: cache behavior, GitHub service caching and error handling
- Integration tests: all repo endpoints with auth checks
- User authentication: email/password registration and login
- GitHub PAT connection for email users
- JWT-based sessions with httpOnly cookies
- Password policy: 12+ chars, mixed case, number, special character
- Auth middleware (authenticate, authorize)
- Input validation middleware (express-validator)
- Database migration: users and settings tables
- Project initialized with planning documents (PRD, ADR, SRS, Engineering Plan, Quality Framework)
- Phase 0: Foundation infrastructure (CI, linting, testing, error handling, logging)
