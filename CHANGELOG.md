# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

### Added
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
