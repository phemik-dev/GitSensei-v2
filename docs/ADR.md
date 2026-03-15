# Architecture Decision Records

## GitSensei v2

This document records the key architectural decisions for GitSensei v2, with context drawn from the two prototypes (Git Sensei PHP, CodeyBee Node.js) and the PRD.

---

## ADR-001: Node.js + Express Backend

**Status:** Accepted
**Date:** 2026-03-15

**Context:** The two prototypes used different stacks — Git Sensei was built with PHP and CodeyBee with Node.js. We need to commit to a single backend stack for v2.

**Decision:** Node.js with Express (v5) as the backend framework.

**Rationale:** CodeyBee's Node.js codebase was more structured than Git Sensei's PHP codebase, with clear separation into services, middleware, and migrations. Choosing Node.js enables JavaScript full-stack development with the React frontend, eliminating context switching between languages. The npm ecosystem provides superior tooling for the integrations we need (GitHub API clients, JWT libraries, structured logging). Express 5 is stable and well-understood.

**Consequences:** We lose PHP's simplicity for Apache-based deployments (Git Sensei ran on shared hosting with zero configuration). Node.js requires proper process management (PM2 or similar) and a reverse proxy (nginx) in production. The team must be proficient in asynchronous JavaScript patterns.

---

## ADR-002: React Frontend with Vite

**Status:** Accepted
**Date:** 2026-03-15

**Context:** Git Sensei used vanilla JavaScript for its frontend. CodeyBee used React loaded via UMD without a build system, resulting in a single 4121-line app.jsx file. Both approaches produced unmaintainable frontend code.

**Decision:** React with Vite as the build system, following a strict component-per-file architecture.

**Rationale:** Both prototypes' frontends became monolithic files that were difficult to modify and impossible to test. Vite provides fast hot module replacement during development, proper bundling and code splitting for production, and a modern development experience. The component-per-file architecture enforces the 300-line rule (ADR-006) at a structural level — each component lives in its own file and must stay small.

**Consequences:** The frontend now requires a build step, adding complexity to the development and deployment workflow. However, this prevents the monolith problem that plagued both prototypes. Developers must understand React component patterns and Vite configuration.

---

## ADR-003: PostgreSQL Database

**Status:** Accepted
**Date:** 2026-03-15

**Context:** Git Sensei used SQLite, which was simple to deploy but limited to single-writer concurrency. The SQLite limitation was explicitly identified as technical debt in the Git Sensei audit. CodeyBee used PostgreSQL successfully.

**Decision:** PostgreSQL as the primary database.

**Rationale:** GitSensei v2 is a multi-user application where consultants and their clients access the system concurrently. PostgreSQL supports concurrent writes, proper enums for belt grades and check statuses, JSONB for flexible assessment result storage, native UUIDs, and full-text search for future features. Database migrations are managed through node-pg-migrate (ADR-008). The single-writer limitation of SQLite was already causing issues in the Git Sensei prototype.

**Consequences:** PostgreSQL requires a database server to be provisioned and maintained, adding operational complexity compared to SQLite's file-based approach. Developers need a local PostgreSQL instance for development. The tradeoff is worthwhile for multi-user support, data integrity, and production-grade reliability.

---

## ADR-004: JWT Authentication with Dual Login

**Status:** Accepted
**Date:** 2026-03-15

**Context:** Git Sensei used PHP sessions for authentication. CodeyBee used JWT tokens. The PRD requires both GitHub OAuth and email/password login (F1). Git Sensei had a bug where email-registered users could not access any GitHub functionality.

**Decision:** JWT-based authentication stored in httpOnly cookies. Support both email/password registration (with bcrypt hashing) and GitHub OAuth login. Email-registered users can connect a GitHub Personal Access Token (PAT) for repo access.

**Rationale:** JWT is stateless, which aligns with the API-first architecture and enables future MCP server distribution (ADR-012) to share the same auth mechanism. Storing JWTs in httpOnly cookies prevents XSS-based token theft, which is safer than localStorage. The dual login approach with PAT connection ensures that email-registered users have full functionality — solving the "email users can't do anything" bug from Git Sensei.

**Consequences:** Token refresh rotation must be implemented to maintain security without forcing frequent re-authentication. Cookie-based JWT adds complexity over simple Authorization header-based tokens (CSRF protection required, SameSite configuration). The PAT connection flow requires clear UX to guide users through GitHub token generation.

---

## ADR-005: Service Layer Architecture

**Status:** Accepted
**Date:** 2026-03-15

**Context:** Git Sensei put all business logic directly in route handlers — index.php was 1351 lines of mixed HTTP handling, database queries, and business logic. CodeyBee started with the same pattern but partially refactored into services, though inconsistently.

**Decision:** Strict service layer pattern. Route handlers are responsible only for HTTP concerns: request validation, calling the appropriate service method, and formatting the response. Services own all business logic and database interactions.

**Rationale:** This was CLAUDE.md rule #1 from the CodeyBee project, established after the same mistake was made twice. The 1351-line index.php monolith in Git Sensei is the canonical example of what happens without this separation. The service layer pattern enables unit testing of business logic without spinning up an HTTP server, makes business rules reusable across different interfaces (web API, MCP server, CLI), and keeps individual files small and focused.

**Consequences:** The codebase will have more files and more indirection — a request passes through middleware, route handler, service, and database layer. Each layer adds a small cognitive overhead for new developers. However, each file has a single responsibility, is independently testable, and stays well under the 300-line limit.

---

## ADR-006: 300-Line File Limit

**Status:** Accepted
**Date:** 2026-03-15

**Context:** Both prototypes had massive files that became the primary maintenance liabilities: app.jsx (4121 lines), app.js (2425 lines), index.php (1351 lines), and QualityAnalyzer.php (1261 lines). Every audit of both prototypes flagged these files as critical technical debt.

**Decision:** Hard 300-line limit per file, enforced by an ESLint rule in the CI pipeline.

**Rationale:** This was CLAUDE.md rule #3 from the CodeyBee project. Every file over 300 lines in both prototypes was identified as technical debt. The 300-line limit forces decomposition — when a file approaches the limit, the developer must extract functions, classes, or modules into separate files. This is one of the 27 quality checks (check #11) that GitSensei performs on other repositories, so the tool must practice what it preaches.

**Consequences:** The codebase will have more files to navigate. Developers may initially feel friction when they must split a file rather than continue adding to it. Modern IDE search and navigation (Cmd+P, Go to Definition) makes multi-file navigation a non-issue. The benefit is that every file in the codebase is comprehensible in a single reading.

---

## ADR-007: Structured Logging with Pino

**Status:** Accepted
**Date:** 2026-03-15

**Context:** Git Sensei used PHP's error_log() for logging, which produced unstructured text. CodeyBee added Pino for structured logging but used it inconsistently — some modules used Pino, others used console.log.

**Decision:** Pino as the structured logging library from day one. No console.log statements anywhere in production code, enforced by linting.

**Rationale:** This was CLAUDE.md rule #11 from the CodeyBee project. Structured JSON logs enable filtering by log level, request ID, user ID, and operation type. In production, structured logs can be ingested by log aggregation tools (ELK, Datadog, CloudWatch) for alerting and debugging. Unstructured console.log output is effectively invisible in production.

**Consequences:** Logging calls are slightly more verbose (logger.info({ repoId, score }, 'Assessment completed') vs console.log('Assessment completed')). Every module must import and use the logger instance. The tradeoff is full operational visibility in production.

---

## ADR-008: Database Migrations (node-pg-migrate)

**Status:** Accepted
**Date:** 2026-03-15

**Context:** Git Sensei used CREATE TABLE IF NOT EXISTS statements that ran on every request, making it impossible to track schema evolution or roll back changes. CodeyBee had node-pg-migrate installed but only used it for 2 out of roughly 10 tables — the rest were created inline.

**Decision:** All database schema changes must go through node-pg-migrate migration files. No inline CREATE TABLE, ALTER TABLE, or other DDL statements anywhere in application code.

**Rationale:** This was CLAUDE.md rule #22 from the CodeyBee project. Migration files provide a version-controlled history of every schema change, enable rollback when a migration causes issues, ensure reproducible database state across development, staging, and production environments, and make it possible for new developers to set up a database from scratch by running migrations.

**Consequences:** Every schema change, no matter how small, requires creating a migration file. This adds a small overhead per change. The reliability gain is significant — the database schema is always in a known, reproducible state.

---

## ADR-009: Custom Error Hierarchy

**Status:** Accepted
**Date:** 2026-03-15

**Context:** CodeyBee defined custom error classes (NotFoundError, ValidationError, AuthorizationError, etc.) but never actually used them — route handlers still used res.status(404).json({ error: '...' }) directly. Git Sensei returned generic error messages without consistent status codes.

**Decision:** Custom error classes extending a base AppError class. A global error handler middleware catches all errors and formats consistent responses. Route handlers throw errors instead of calling res.status() directly.

**Rationale:** This was CLAUDE.md rule #12 from the CodeyBee project. Centralized error handling prevents inconsistent error responses (some routes returning { error: '...' }, others returning { message: '...' }, others returning plain text). The global handler ensures every error is logged with full context, mapped to the correct HTTP status code, and returned in a consistent format. Throwing errors instead of manually setting status codes makes route handlers cleaner and easier to test.

**Consequences:** All developers must import and use the correct error class for each error condition. The global error handler is a single point of failure for error formatting — if it has a bug, all error responses are affected. The benefit is complete consistency and centralized error logging.

---

## ADR-010: Testing Strategy

**Status:** Accepted
**Date:** 2026-03-15

**Context:** Git Sensei had 43 unit tests. CodeyBee had 39. Neither prototype had integration tests or end-to-end tests. Both scored below 15% test coverage. Testing carries the highest weight (weight 6) in the belt grading system.

**Decision:** Three test layers — unit tests (Jest) for service logic and utilities, integration tests (Supertest) for API endpoints with a test database, and end-to-end tests (planned for v1.1). Minimum 80% code coverage target. Tests are written alongside the code they cover, not in a separate phase after features are complete.

**Rationale:** The prototypes' low scores (37-41%) were largely driven by missing tests. Testing is the single highest-weight check in the belt system. A quality assessment tool with poor test coverage has zero credibility. Writing tests alongside code (not after) prevents the common pattern of "we'll add tests later" that both prototypes fell into.

**Consequences:** Initial development is slower — every feature requires corresponding tests before the PR can merge. The 80% coverage target means some effort will go toward testing edge cases that might seem low-value. The payoff is a reliable product that catches regressions early and scores well on its own assessment.

---

## ADR-011: GitHub API Caching

**Status:** Accepted
**Date:** 2026-03-15

**Context:** Git Sensei implemented file-based caching with TTL for GitHub API responses, which worked well and prevented rate limit issues. CodeyBee did not implement caching and occasionally hit rate limits during batch assessments.

**Decision:** In-memory cache (node-cache or similar) with TTL for GitHub API responses. Repository data cached for 5 minutes, user and language data cached for 10 minutes. Cache invalidated on webhook push events when available.

**Rationale:** GitHub's authenticated API rate limit is 5000 requests per hour. A single quality assessment fetches the repo tree, file contents for multiple files, commit history, branch information, and tags — easily 20-50 API calls per assessment. Running assessments across a project with 10+ repos without caching can consume a significant portion of the hourly limit. Caching prevents rate limit failures during batch assessment workflows.

**Consequences:** Cached data may be up to 5 minutes stale. This is acceptable for quality assessment because code quality does not change on a minute-by-minute basis. If a user pushes code and immediately re-runs an assessment, they may see stale results until the cache expires. The webhook-based invalidation mitigates this for repos with webhooks configured.

---

## ADR-012: MCP Server as Future Distribution (v1.1)

**Status:** Accepted
**Date:** 2026-03-15

**Context:** Market research identified MCP (Model Context Protocol) as a high-potential distribution mechanism, with 97 million monthly SDK downloads. MCP would allow GitSensei to be used directly from Claude Code, VS Code, and other MCP-compatible tools.

**Decision:** Design the API and assessment engine to be MCP-compatible from day one, but defer building the actual MCP server to v1.1. The assessment engine must be callable as a standalone function, decoupled from HTTP route handlers.

**Rationale:** The MVP must work as a standalone web application first. Building the MCP server before the core assessment engine is stable would be premature optimization of the distribution channel. However, ensuring the assessment engine is decoupled from HTTP (via the service layer in ADR-005) means adding MCP distribution later will be straightforward — the MCP server calls the same service functions that the HTTP routes call.

**Consequences:** The service layer must not have any HTTP-specific dependencies (no req/res objects, no Express middleware). This constraint is already enforced by ADR-005 but is explicitly called out here. When v1.1 arrives, the MCP server should be a thin adapter over existing services.

---

## ADR-013: Quality-First Development

**Status:** Accepted
**Date:** 2026-03-15

**Context:** Both prototypes followed a "features first, quality second" approach. Both scored 37-41% on their own quality assessment. This was the single most important lesson from the prototypes: AI assistants (and developers under deadline pressure) default to building features and treating quality as something to be added later. It never gets added later.

**Decision:** The CI pipeline (linting, static analysis, and tests) is the first thing built — before any feature code. Every feature pull request must pass the quality gate to merge. GitSensei must score 90%+ (Black Belt) on its own quality assessment before the v1.0 launch.

**Rationale:** A code quality assessment tool that fails its own assessment has zero credibility. The PRD identifies this as a non-negotiable requirement (NFR1). By building the quality infrastructure first, every line of feature code written afterward is automatically held to the standard. This inverts the prototype pattern: quality is the foundation, not the afterthought.

**Consequences:** The first 2-3 commits are infrastructure — CI pipeline, linting configuration, test setup, project structure — with no visible features. This can feel slow compared to the prototype approach of shipping a working UI in the first commit. The payoff is that the foundation is solid from day one, and the quality score only goes up as features are added (rather than starting high and degrading as code accumulates).
