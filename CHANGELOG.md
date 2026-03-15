# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

### Added
- User authentication: email/password registration and login
- GitHub PAT connection for email users
- JWT-based sessions with httpOnly cookies
- Password policy: 12+ chars, mixed case, number, special character
- Auth middleware (authenticate, authorize)
- Input validation middleware (express-validator)
- Database migration: users and settings tables
- Project initialized with planning documents (PRD, ADR, SRS, Engineering Plan, Quality Framework)
- Phase 0: Foundation infrastructure (CI, linting, testing, error handling, logging)
