# Engineering Plan
## GitSensei v2

**Version:** 1.0
**Date:** 2026-03-15
**Author:** AI BizHive
**Status:** Draft

**References:**
- Product Requirements Document (PRD) v1.0
- Architecture Decision Records (ADR) v1.0
- Software Requirements Specification (SRS) v1.0

---

## 1. Project Structure

```
gitsensei-v2/
├── docs/                    # Planning documents (PRD, ADR, SRS, this file)
├── server/
│   ├── index.js             # Express app setup, middleware, route mounting
│   ├── config/
│   │   └── index.js         # Environment config (dotenv)
│   ├── db/
│   │   ├── index.js         # PostgreSQL pool
│   │   ├── schema.sql       # Reference schema (migrations are source of truth)
│   │   └── migrations/      # node-pg-migrate migration files
│   ├── middleware/
│   │   ├── auth.js          # authenticate, authorize
│   │   ├── validate.js      # express-validator wrapper
│   │   ├── rateLimiter.js   # Rate limiting middleware
│   │   └── errorHandler.js  # Global error handler
│   ├── routes/
│   │   ├── auth.js          # Login, register, OAuth, connect
│   │   ├── repos.js         # Repository CRUD, sync
│   │   ├── quality.js       # Assessment, coach plan
│   │   ├── projects.js      # Project CRUD, members
│   │   ├── dashboard.js     # Dashboard stats
│   │   └── activity.js      # Activity log
│   ├── services/
│   │   ├── authService.js       # User creation, password hashing, JWT
│   │   ├── githubService.js     # GitHub API client with caching
│   │   ├── qualityAnalyzer.js   # 27-check assessment engine
│   │   ├── coachPlanGenerator.js # Coach plan from assessment results
│   │   ├── repoDnaBuilder.js    # Project type/framework detection
│   │   ├── projectService.js    # Project business logic
│   │   └── activityService.js   # Activity logging
│   ├── utils/
│   │   ├── errors.js        # Custom error hierarchy
│   │   ├── logger.js        # Pino logger setup
│   │   ├── queryBuilder.js  # Dynamic UPDATE query helper
│   │   └── cache.js         # In-memory cache with TTL
│   └── data/
│       └── qualityChecks.js # 27 check definitions (name, category, weight, what, why, how)
├── client/
│   ├── index.html
│   ├── vite.config.js
│   ├── src/
│   │   ├── main.jsx         # React entry point
│   │   ├── App.jsx          # Router and layout
│   │   ├── api/
│   │   │   └── client.js    # API client with CSRF handling
│   │   ├── hooks/
│   │   │   ├── useAuth.js
│   │   │   └── useApi.js
│   │   ├── contexts/
│   │   │   ├── AuthContext.jsx
│   │   │   └── ToastContext.jsx
│   │   ├── components/
│   │   │   ├── Layout.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── BeltBadge.jsx
│   │   │   ├── ScoreRing.jsx
│   │   │   ├── QualityChecklist.jsx
│   │   │   ├── CoachPlan.jsx
│   │   │   ├── RepoCard.jsx
│   │   │   ├── Toast.jsx
│   │   │   ├── Loading.jsx
│   │   │   └── Modal.jsx
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── ReposPage.jsx
│   │   │   ├── RepoDetailPage.jsx
│   │   │   ├── ProjectsPage.jsx
│   │   │   ├── ProjectDetailPage.jsx
│   │   │   ├── ActivityPage.jsx
│   │   │   └── SettingsPage.jsx
│   │   └── styles/
│   │       ├── variables.css
│   │       ├── base.css
│   │       └── components.css
├── tests/
│   ├── unit/
│   │   ├── qualityAnalyzer.test.js
│   │   ├── coachPlanGenerator.test.js
│   │   ├── repoDnaBuilder.test.js
│   │   ├── authService.test.js
│   │   └── cache.test.js
│   ├── integration/
│   │   ├── auth.test.js
│   │   ├── repos.test.js
│   │   ├── quality.test.js
│   │   ├── projects.test.js
│   │   └── dashboard.test.js
│   ├── helpers.js
│   └── setup.js
├── .github/
│   ├── workflows/
│   │   └── ci.yml
│   ├── dependabot.yml
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── ISSUE_TEMPLATE/
│       ├── bug_report.md
│       └── feature_request.md
├── .editorconfig
├── .eslintrc.json
├── .prettierrc
├── jest.config.js
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── .env.example
├── .gitignore
├── package.json
├── CHANGELOG.md
├── CONTRIBUTING.md
├── SECURITY.md
├── LICENSE
└── README.md
```

### Directory Rationale

| Directory / File | Purpose |
|---|---|
| `docs/` | All planning documents live here. Keeps the root clean and gives assessors a single place to find project documentation. |
| `server/` | All backend code. Separating server from client enforces the API-first architecture (ADR-005) and makes it possible to deploy them independently. |
| `server/config/` | Centralizes environment variable loading and validation. Every module imports config from one place rather than calling `process.env` directly (ADR-013). |
| `server/db/` | Database connection pool and migrations. `schema.sql` is a reference-only snapshot; `migrations/` is the source of truth (ADR-008). |
| `server/middleware/` | Express middleware extracted into single-responsibility files. Each file handles one cross-cutting concern: authentication, validation, rate limiting, or error handling. |
| `server/routes/` | Thin HTTP handlers. Each file maps to one API resource. Route handlers validate input, call a service, and return the response. No business logic lives here (ADR-005). |
| `server/services/` | Business logic layer. Services own database queries, GitHub API calls, and domain logic. Services never import Express or access `req`/`res` objects (ADR-012 MCP compatibility). |
| `server/utils/` | Shared utilities with no business logic: error classes, logger, query helpers, cache. These are pure infrastructure code. |
| `server/data/` | Static data definitions. The 27 quality check definitions are data (name, weight, category, description), not logic. Separating data from the analyzer service keeps both under the 300-line limit. |
| `client/` | React SPA with Vite. Completely independent from the server — communicates only via the JSON API. |
| `client/src/api/` | Centralized API client. All fetch calls go through one module that handles CSRF tokens, auth headers, error formatting, and automatic token refresh on 401. |
| `client/src/hooks/` | Custom React hooks for shared stateful logic (auth state, API data fetching). Keeps components thin and reusable. |
| `client/src/contexts/` | React Context providers for global state (authenticated user, toast notifications). Avoids prop drilling without the weight of Redux. |
| `client/src/components/` | Reusable UI components. Each component is one file with one responsibility. Extracted from pages to stay under 300 lines. |
| `client/src/pages/` | Route-level components. Each page maps to one URL path. Pages compose components and call hooks — they do not contain reusable UI logic. |
| `client/src/styles/` | CSS organized by scope: variables for theming, base for resets and typography, components for shared component styles. |
| `tests/` | All test files in a top-level directory, mirroring the pattern Jest expects. Unit and integration tests are separated to allow running them independently. |
| `.github/` | GitHub-specific configuration: CI workflow, Dependabot, issue templates, PR template. Required for quality checks 18, 21-24, 25, 26. |
| Root config files | `.eslintrc.json`, `.prettierrc`, `.editorconfig`, `jest.config.js` — tooling configuration at the root where tools expect to find them. |
| `Dockerfile` / `docker-compose.yml` | Containerized development and deployment. `docker-compose.yml` provides PostgreSQL for local development without manual database setup. |

---

## 2. Module Dependency Map

### Server-Side Dependency Graph

```
Routes (auth, repos, quality, projects, dashboard, activity)
  ├── Middleware (auth, validate, rateLimiter)
  ├── Services
  │   ├── authService       → db/pool, utils/errors, utils/logger, config
  │   ├── githubService     → utils/cache, utils/errors, utils/logger, config
  │   ├── qualityAnalyzer   → githubService, data/qualityChecks, utils/logger
  │   ├── coachPlanGenerator → data/qualityChecks, utils/logger
  │   ├── repoDnaBuilder    → githubService, utils/logger
  │   ├── projectService    → db/pool, activityService, utils/errors, utils/logger
  │   └── activityService   → db/pool, utils/logger
  └── Error Handler (middleware/errorHandler)
      └── utils/errors, utils/logger
```

### Dependency Rules

1. **Routes never import other routes.** Each route file is an isolated Express Router.
2. **Services never import routes.** The dependency arrow points one way: routes call services, never the reverse.
3. **Services may import other services** only when there is a clear dependency (e.g., `qualityAnalyzer` imports `githubService` to fetch repo data). Circular imports are prohibited.
4. **Utils import nothing from the application.** They are pure infrastructure modules with no knowledge of the business domain.
5. **Data files are read-only constants.** `qualityChecks.js` exports an array of check definitions — it imports nothing and is imported by services that need check metadata.
6. **Middleware imports only utils and config.** The `auth` middleware imports `authService` for token verification, which is the sole exception.

### Client-Side Dependency Graph

```
Pages
  ├── Components (Layout, Sidebar, BeltBadge, ScoreRing, etc.)
  ├── Hooks (useAuth, useApi)
  │   └── Contexts (AuthContext, ToastContext)
  │       └── api/client
  └── api/client (direct calls for page-specific actions)
```

### Dependency Rules (Client)

1. **Pages import components and hooks.** Pages never import other pages.
2. **Components are self-contained.** A component may import other components for composition but must not import pages or hooks that create tight coupling.
3. **Hooks encapsulate stateful logic.** They may import the API client and contexts.
4. **The API client is the sole HTTP interface.** No component or page calls `fetch` directly — all requests go through `api/client.js`.

---

## 3. Development Phases

### Phase 0: Foundation (Commits 1-5)

Everything built BEFORE any feature code. This phase establishes the quality infrastructure that all subsequent code must pass through.

**Commit 1 — Project scaffold and tooling:**
- `package.json` with all dependencies (Express 5, pg, node-pg-migrate, bcrypt, jsonwebtoken, pino, helmet, cors, express-validator, express-rate-limit, dotenv, uuid)
- Dev dependencies (jest, supertest, eslint, prettier, nodemon)
- `.eslintrc.json` with rules including max-lines-per-function and max-lines (300)
- `.prettierrc` with consistent formatting rules
- `.editorconfig` for cross-editor consistency
- `.gitignore` covering node_modules, .env, coverage/, dist/, .DS_Store
- `LICENSE` (MIT)

**Commit 2 — CI pipeline and test infrastructure:**
- `.github/workflows/ci.yml` — runs lint, test, and line-count check on every push and PR
- `jest.config.js` with coverage thresholds (80% branches, functions, lines, statements)
- `tests/setup.js` — test environment setup (env vars, database connection for integration tests)
- `tests/helpers.js` — shared test utilities (create test user, generate JWT, reset database)
- At least one passing test (a placeholder unit test for the error utility)

**Commit 3 — Express app skeleton:**
- `server/index.js` — Express app with middleware stack (helmet, cors, cookie-parser, JSON body parser, pino-http, CSRF, rate limiter, error handler)
- `server/config/index.js` — environment variable loading with validation (fail fast on missing required vars)
- `server/utils/errors.js` — AppError base class, NotFoundError, ValidationError, AuthenticationError, AuthorizationError, ConflictError
- `server/utils/logger.js` — Pino logger instance with configurable log level
- `server/middleware/errorHandler.js` — global error handler that maps error classes to HTTP status codes
- `server/middleware/rateLimiter.js` — express-rate-limit configuration

**Commit 4 — Database foundation:**
- `server/db/index.js` — pg Pool with connection config from environment
- `server/db/migrations/001_create_users_and_settings.js` — users table and settings table
- `server/db/schema.sql` — full reference schema (not executed, documentation only)
- `docker-compose.yml` with PostgreSQL service for local development

**Commit 5 — Community and documentation files:**
- `README.md` with project description, setup instructions, architecture overview, and contribution guidelines reference
- `CONTRIBUTING.md` with development setup, branch naming, commit message format, PR process, and code standards
- `SECURITY.md` with vulnerability reporting process
- `CHANGELOG.md` with initial entry
- `CODE_OF_CONDUCT.md`
- `.github/PULL_REQUEST_TEMPLATE.md`
- `.github/ISSUE_TEMPLATE/bug_report.md`
- `.github/ISSUE_TEMPLATE/feature_request.md`
- `.github/dependabot.yml`
- `.env.example`

**Phase 0 exit criteria:**
- `npm run lint` passes with zero errors
- `npm test` passes with at least 1 test
- CI pipeline is green on push
- All community files exist with meaningful content

---

### Phase 1: Authentication (F1)

Implements FR-001 through FR-005.

**What gets built:**

| File | Description |
|---|---|
| `server/services/authService.js` | User creation with bcrypt hashing (12 rounds), email/password validation, JWT token generation and verification, refresh token rotation, GitHub OAuth token exchange, PAT validation and storage. |
| `server/routes/auth.js` | 8 endpoints: register, login, GitHub OAuth initiate, GitHub OAuth callback, GitHub PAT connect, token refresh, logout, get current user. |
| `server/middleware/auth.js` | `authenticate` middleware (verifies JWT from httpOnly cookie), `authorize` middleware (checks user role). |
| `server/middleware/validate.js` | express-validator wrapper with error formatting. |
| `server/db/migrations/001_create_users_and_settings.js` | Already created in Phase 0. |
| `tests/unit/authService.test.js` | Password hashing, JWT generation/verification, refresh token rotation. |
| `tests/integration/auth.test.js` | Register, login, OAuth flow mock, PAT connection, token refresh, logout. |
| `client/src/pages/LoginPage.jsx` | Email/password login form, GitHub OAuth button, link to register. |
| `client/src/pages/RegisterPage.jsx` | Registration form with password policy validation. |
| `client/src/contexts/AuthContext.jsx` | Auth state management, login/logout functions, auto-refresh. |
| `client/src/api/client.js` | Centralized fetch wrapper with CSRF token handling and 401 auto-refresh. |

**Auth endpoint details (from SRS Appendix B):**

| Method | Path | Body / Params | Response | Auth | Rate Limit |
|---|---|---|---|---|---|
| POST | `/api/auth/register` | `{ email, password, firstName, lastName }` | `{ user, accessToken }` — sets httpOnly cookie | No | 5/15min |
| POST | `/api/auth/login` | `{ email, password }` | `{ user, accessToken }` — sets httpOnly cookie | No | 5/15min |
| GET | `/api/auth/github` | — | Redirects to GitHub OAuth URL | No | 100/min |
| GET | `/api/auth/github/callback` | `?code=...` query param | Redirects to app with session set | No | 100/min |
| POST | `/api/auth/github/connect` | `{ token }` | `{ user }` (updated with GitHub info) | Yes | 100/min |
| POST | `/api/auth/refresh` | Refresh token in cookie | `{ accessToken }` — sets new httpOnly cookie | No | 100/min |
| POST | `/api/auth/logout` | — | `{ message: "Logged out" }` — clears cookies | Yes | 100/min |
| GET | `/api/auth/me` | — | `{ user }` | Yes | 100/min |

**Validation rules:**
- `email`: valid email format, max 255 chars
- `password`: min 12 chars, at least 1 uppercase, 1 lowercase, 1 digit, 1 special character
- `firstName`, `lastName`: 1-100 chars, trimmed
- `token` (PAT): non-empty string, starts with `ghp_` or `github_pat_`

---

### Phase 2: GitHub Integration (F2)

Implements FR-006 through FR-010.

**What gets built:**

| File | Description |
|---|---|
| `server/services/githubService.js` | GitHub API client: fetch user repos (paginated), fetch repo tree, fetch file contents, fetch commits, branches, tags, languages. All requests pass through the cache layer. Rate limit header checking before each request. |
| `server/utils/cache.js` | In-memory cache with TTL. Methods: `get(key)`, `set(key, value, ttlMs)`, `has(key)`, `delete(key)`, `clear()`, `stats()`. |
| `server/routes/repos.js` | 7 endpoints for repository CRUD, sync, and assessment triggering. |
| `server/db/migrations/002_create_projects_and_members.js` | Projects and project_members tables (needed before repos due to foreign key). |
| `server/db/migrations/003_create_repositories.js` | Repositories table with all metadata columns. |
| `tests/unit/cache.test.js` | TTL expiration, key collision, stats reporting, clear. |
| `tests/integration/repos.test.js` | Sync endpoint (mocked GitHub API), list repos, get repo detail, disconnect. |
| `client/src/pages/ReposPage.jsx` | Grid of repo cards with sync button, search/filter, pagination. |
| `client/src/components/RepoCard.jsx` | Repository card with name, language, belt badge, last assessed date. |

**Repos endpoint details:**

| Method | Path | Body / Params | Response | Auth | Rate Limit |
|---|---|---|---|---|---|
| GET | `/api/repos` | `?page=1&per_page=20&search=&language=&sort=name` | `{ repos: [...], total, page, per_page, total_pages }` | Yes | 100/min |
| GET | `/api/repos/:id` | — | `{ repo }` with latest assessment summary | Yes | 100/min |
| POST | `/api/repos/sync` | — | `{ synced: { added: N, updated: N, total: N } }` | Yes | 10/min |
| POST | `/api/repos/:id/assess` | — | `{ assessment }` with full check results and coach plan | Yes | 10/min |
| GET | `/api/repos/:id/assessments` | `?page=1&per_page=10` | `{ assessments: [...], total, page }` | Yes | 100/min |
| GET | `/api/repos/:id/assessments/:assessmentId` | — | `{ assessment }` with all check details | Yes | 100/min |
| DELETE | `/api/repos/:id` | — | `{ message: "Repository disconnected" }` | Yes | 100/min |

**Validation rules:**
- `:id` and `:assessmentId`: valid UUID v4
- `page`: positive integer, default 1
- `per_page`: integer 1-100, default 20
- `search`: string, max 200 chars, sanitized
- `language`: string, max 50 chars
- `sort`: enum of `name`, `score`, `updated`, `assessed`

**GitHub API caching strategy (from SRS FR-010 and ADR-011):**
- Cache key: `${method}:${url}:${tokenHash}` — includes a hash of the auth token to prevent cross-user cache leaks
- Repository metadata: 5-minute TTL
- File tree: 5-minute TTL
- File contents: 5-minute TTL
- User profile / languages: 10-minute TTL
- Rate limit check: before every non-cached request, read `X-RateLimit-Remaining` from the last response; if below 100, defer non-essential requests

---

### Phase 3: Quality Assessment (F3, F4, F5, F6) — THE CORE

Implements FR-011 through FR-020. This is the defining feature of the product.

**What gets built:**

| File | Description |
|---|---|
| `server/data/qualityChecks.js` | Array of 27 check definitions. Each entry: `{ key, name, category, weight, what, why, how }`. Pure data — no logic. |
| `server/services/qualityAnalyzer.js` | Assessment engine. Takes a repo ID, fetches data via githubService, runs each check function, aggregates results, calculates weighted score, assigns belt grade. Each check is a function that receives repo data and returns `{ passed, detail, evidence }`. |
| `server/services/coachPlanGenerator.js` | Takes 27 check results and generates: quick wins (failed checks with weight 1-2), high impact items (failed checks with weight 4-6), training plan (ordered steps to next belt), weakest category, points to next belt. |
| `server/services/repoDnaBuilder.js` | Analyzes repo tree and package files to detect: primary language, framework, project type (API, SPA, library, CLI, monorepo), and relevant file patterns for quality checks (e.g., which ignore patterns to expect in .gitignore). |
| `server/routes/quality.js` | Assessment trigger and results retrieval (shared with repos routes — the `POST /api/repos/:id/assess` endpoint calls qualityAnalyzer). |
| `server/db/migrations/004_create_assessments_and_checks.js` | Assessments table and quality_checks table. |
| `tests/unit/qualityAnalyzer.test.js` | Tests for EVERY one of the 27 checks. Mock githubService responses. Verify pass/fail logic, detail messages, and evidence strings. |
| `tests/unit/coachPlanGenerator.test.js` | Quick win identification, high impact sorting, training plan ordering, weakest category detection, points-to-next-belt calculation. |
| `tests/unit/repoDnaBuilder.test.js` | Language detection, framework detection, project type classification. |
| `tests/integration/quality.test.js` | Full assessment flow: trigger assessment, verify stored results, verify score calculation, verify belt assignment, verify coach plan generation. |
| `client/src/pages/RepoDetailPage.jsx` | Belt display, score ring, category breakdown, check list with pass/fail, coach plan, assessment history. |
| `client/src/components/BeltBadge.jsx` | Visual belt indicator with color and name. |
| `client/src/components/ScoreRing.jsx` | Circular progress indicator showing percentage score. |
| `client/src/components/QualityChecklist.jsx` | Expandable list of 27 checks grouped by category, showing pass/fail, detail, and evidence. |
| `client/src/components/CoachPlan.jsx` | Coach plan display with quick wins, high impact, training plan sections. |

**Belt grade assignment (from SRS Appendix C):**

```javascript
function assignBelt(score) {
  if (score >= 80) return 'black';
  if (score >= 60) return 'brown';
  if (score >= 40) return 'green';
  if (score >= 20) return 'yellow';
  return 'white';
}
```

**Assessment flow (FR-019):**

1. Validate repo exists and user has access.
2. Call `repoDnaBuilder.detect(repoFullName, token)` to identify language, framework, project type.
3. Call `githubService.getRepoTree(repoFullName, branch, token)` to fetch the file tree.
4. For each of the 27 checks, call the check function with `{ tree, repoFullName, branch, token, dna }`.
5. Each check function uses `githubService.getFileContent()` as needed (content-level analysis).
6. Aggregate results: `score = sum(passed weights) / sum(all weights) * 100`.
7. Assign belt grade.
8. Call `coachPlanGenerator.generate(checkResults, score, belt)`.
9. Store assessment record with check results and coach plan.
10. Update `repositories.quality_score`, `quality_grade`, `last_assessed_at`.
11. Log activity (FR-028).
12. Return full assessment response.

**Check function signature:**

```javascript
async function checkReadmeExists({ tree, repoFullName, branch, token, dna }) {
  // 1. Find README.md in tree
  // 2. Fetch contents via githubService
  // 3. Count words, count headings
  // 4. Return { passed: boolean, detail: string, evidence: string }
}
```

**Quality check weight reference (from SRS Appendix D):**

| Category | Checks | Total Weight |
|---|---|---|
| Foundation | readme_exists (4), license_exists (2), gitignore_exists (2), directory_structure (3) | 11 |
| Documentation | contributing_guide (2), changelog_maintained (2), api_documentation (3), code_comments (2) | 9 |
| Code Health | linter_configured (3), formatter_configured (2), no_large_files (4), consistent_organization (3) | 12 |
| Testing | test_files_exist (4), tests_have_assertions (5), coverage_configured (3), integration_tests (4) | 16 |
| Security | no_hardcoded_secrets (6), dependency_scanning (3), input_validation (4), security_headers (3) | 16 |
| CI/CD | ci_workflow_exists (4), ci_runs_linting (3), ci_runs_tests (4), ci_runs_build (3) | 14 |
| Community | issue_template (2), pr_template (2), code_of_conduct (2) | 6 |
| **Total** | **27** | **84** |

---

### Phase 4: Projects and Dashboard (F7, F8, F9)

Implements FR-021 through FR-030.

**What gets built:**

| File | Description |
|---|---|
| `server/services/projectService.js` | Project CRUD, member management, repo assignment, aggregate metrics (average score, belt distribution). |
| `server/routes/projects.js` | 12 endpoints for project CRUD, member management, repo assignment, batch assessment. |
| `server/routes/dashboard.js` | 2 endpoints for dashboard overview metrics and recent activity. |
| `server/services/activityService.js` | Activity logging and retrieval with filtering and pagination. |
| `server/routes/activity.js` | 1 endpoint for filtered, paginated activity log. |
| `server/db/migrations/005_create_activity_log.js` | Activity log table with indexes. |
| `tests/integration/projects.test.js` | Project CRUD, member management, repo assignment, aggregate metrics. |
| `tests/integration/dashboard.test.js` | Dashboard metrics, activity feed. |
| `client/src/pages/DashboardPage.jsx` | Overview metrics, belt distribution, recent repos, activity feed, quick actions. |
| `client/src/pages/ProjectsPage.jsx` | Project list with summary cards. |
| `client/src/pages/ProjectDetailPage.jsx` | Project dashboard with repo list, aggregate metrics, member management. |
| `client/src/pages/ActivityPage.jsx` | Filterable activity log with pagination. |
| `client/src/pages/SettingsPage.jsx` | User settings, GitHub connection status, theme toggle. |
| `client/src/components/Layout.jsx` | App shell with sidebar and content area. |
| `client/src/components/Sidebar.jsx` | Navigation sidebar with links to all pages. |

**Projects endpoint details:**

| Method | Path | Body / Params | Response | Auth | Rate Limit |
|---|---|---|---|---|---|
| GET | `/api/projects` | `?page=1&per_page=20` | `{ projects: [...], total, page }` | Yes | 100/min |
| POST | `/api/projects` | `{ name, description?, techStack? }` | `{ project }` | Yes | 100/min |
| GET | `/api/projects/:id` | — | `{ project }` with aggregate metrics | Yes | 100/min |
| PUT | `/api/projects/:id` | `{ name?, description?, techStack? }` | `{ project }` | Yes | 100/min |
| DELETE | `/api/projects/:id` | — | `{ message }` | Yes (owner) | 100/min |
| POST | `/api/projects/:id/repos` | `{ repoId }` | `{ message }` | Yes (owner/member) | 100/min |
| DELETE | `/api/projects/:id/repos/:repoId` | — | `{ message }` | Yes (owner/member) | 100/min |
| GET | `/api/projects/:id/members` | — | `{ members: [...] }` | Yes | 100/min |
| POST | `/api/projects/:id/members` | `{ userId, role }` | `{ member }` | Yes (owner) | 100/min |
| PUT | `/api/projects/:id/members/:userId` | `{ role }` | `{ member }` | Yes (owner) | 100/min |
| DELETE | `/api/projects/:id/members/:userId` | — | `{ message }` | Yes (owner) | 100/min |
| POST | `/api/projects/:id/assess` | — | `{ summary }` with per-repo results | Yes (owner/member) | 5/min |

**Dashboard endpoint details:**

| Method | Path | Body / Params | Response | Auth | Rate Limit |
|---|---|---|---|---|---|
| GET | `/api/dashboard` | — | `{ totalRepos, avgScore, beltDistribution, recentRepos, projects }` | Yes | 100/min |
| GET | `/api/dashboard/activity` | `?limit=10` | `{ activities: [...] }` | Yes | 100/min |

**Activity endpoint details:**

| Method | Path | Body / Params | Response | Auth | Rate Limit |
|---|---|---|---|---|---|
| GET | `/api/activity` | `?repo_id=&project_id=&action=&start_date=&end_date=&page=1&per_page=20` | `{ activities: [...], total_count, page, per_page, total_pages }` | Yes | 100/min |

**Validation rules (projects):**
- `name`: 1-100 chars, trimmed, unique per user
- `description`: max 500 chars
- `techStack`: array of strings, max 10 items, each max 50 chars
- `role`: enum of `owner`, `member`, `viewer`
- `repoId`, `userId`: valid UUID v4

---

### Phase 5: Polish and Self-Assessment

**Step 1 — Run GitSensei's own assessment against itself:**
- Connect the gitsensei-v2 repository
- Run the 27-point assessment
- Record the score and identify any failing checks

**Step 2 — Fix any failing checks:**
- Address each failing check systematically
- Re-run assessment after each fix to verify improvement
- Target: all 27 checks passing, score at 90%+

**Step 3 — Technical audit:**
- Review all files for the 300-line limit
- Verify no hardcoded secrets
- Run `npm audit` and fix any vulnerabilities
- Verify all integration tests pass against a clean database
- Check test coverage meets 80% threshold

**Step 4 — Performance verification:**
- Assessment completes in under 30 seconds for repos under 1000 files
- Dashboard loads in under 2 seconds
- API 95th percentile response time under 500ms

**Step 5 — Final verification:**
- Re-run self-assessment — confirm 90%+ (Black Belt)
- All CI checks green
- `npm run lint` — zero errors
- `npm test` — all passing, coverage above 80%

---

## 4. API Design

### Request and Response Conventions

**Base URL:** `/api`

**Authentication:** JWT in httpOnly cookie named `accessToken`. CSRF token in `X-CSRF-Token` header for all mutation requests (POST, PUT, PATCH, DELETE).

**Pagination (standard across all list endpoints):**

Request parameters:
```
?page=1&per_page=20
```

Response envelope:
```json
{
  "data": [...],
  "total_count": 150,
  "page": 1,
  "per_page": 20,
  "total_pages": 8
}
```

**Error response format (consistent across all endpoints, per ADR-009):**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Input validation failed",
    "details": [
      { "field": "email", "message": "Must be a valid email address" }
    ]
  }
}
```

**HTTP status code mapping:**

| Error Class | HTTP Status |
|---|---|
| ValidationError | 400 |
| AuthenticationError | 401 |
| AuthorizationError | 403 |
| NotFoundError | 404 |
| ConflictError | 409 |
| RateLimitError | 429 |
| AppError (generic) | 500 |

### Full Endpoint Catalog

All endpoints listed in Phases 1-4 above constitute the complete API surface. The SRS Appendix B is the authoritative reference for endpoint signatures. The Phase sections above provide the implementation-level detail (validation rules, response shapes, rate limits) for each endpoint.

---

## 5. Database Migration Strategy

All migrations use node-pg-migrate (ADR-008). Each migration has `up()` and `down()` functions. Migrations are numbered sequentially and executed in order.

### Migration 001: Users and Settings

**Up:**
- Create `users` table with all columns from SRS Appendix A
- Create unique indexes on `email` and `github_id`
- Create `settings` table with `key` as primary key
- Create `updated_at` trigger function (shared across all tables)
- Apply `updated_at` trigger to both tables

**Down:**
- Drop `settings` table
- Drop `users` table
- Drop trigger function

### Migration 002: Projects and Project Members

**Up:**
- Create `projects` table with `created_by` foreign key to `users`
- Create unique index on `slug`
- Create `project_members` table with composite unique constraint on `(project_id, user_id)`
- Create indexes on `project_id` and `user_id`
- Apply `updated_at` triggers

**Down:**
- Drop `project_members` table
- Drop `projects` table

### Migration 003: Repositories

**Up:**
- Create `repositories` table with `project_id` foreign key to `projects` (ON DELETE SET NULL)
- Create unique index on `github_full_name`
- Create indexes on `project_id`, `language`, `quality_grade`
- Apply `updated_at` trigger

**Down:**
- Drop `repositories` table

### Migration 004: Assessments and Quality Checks

**Up:**
- Create `assessments` table with foreign keys to `repositories` and `users`
- Create indexes on `repo_id` and `assessed_by`
- Create `quality_checks` table with foreign keys to `repositories` and `assessments`
- Create indexes on `repo_id`, `assessment_id`, `check_key`
- Apply `updated_at` triggers

**Down:**
- Drop `quality_checks` table
- Drop `assessments` table

### Migration 005: Activity Log

**Up:**
- Create `activity_log` table with foreign keys to `projects`, `repositories`, and `users` (all ON DELETE SET NULL)
- Create indexes on `action`, `entity_type`, `repo_id`, `project_id`, `user_id`, `created_at DESC`
- Apply `updated_at` trigger

**Down:**
- Drop `activity_log` table

### Migration Commands

```bash
# Run all pending migrations
npx node-pg-migrate up

# Rollback one migration
npx node-pg-migrate down

# Create a new migration
npx node-pg-migrate create <migration-name>
```

---

## 6. Testing Strategy

| Layer | Tool | What Is Tested | Coverage Target |
|---|---|---|---|
| Unit | Jest | Services, utilities, check logic, coach plan generation, DNA detection | 90%+ |
| Integration | Jest + Supertest | API endpoints end-to-end with test database | All routes |
| Lint | ESLint + Prettier | Code style, max line count, no console.log | 0 errors |
| Static | (future v1.1) | TypeScript or JSDoc types | — |
| Security | npm audit + Dependabot | Dependency vulnerabilities | 0 critical/high |

### Unit Test Details

| Test File | What It Covers | Key Scenarios |
|---|---|---|
| `qualityAnalyzer.test.js` | All 27 check functions | Each check: passing case, failing case, edge case (empty file, missing file, large file). Mock githubService responses. |
| `coachPlanGenerator.test.js` | Coach plan generation | Quick wins identified correctly, high impact sorted by weight, training plan ordered, weakest category found, points-to-next-belt calculated for each belt level. |
| `repoDnaBuilder.test.js` | Language/framework detection | Node.js project, Python project, Go project, React SPA, API server, monorepo, empty repo. |
| `authService.test.js` | Auth business logic | Password hashing and comparison, JWT generation and verification, refresh token rotation, expired token handling, invalid token handling. |
| `cache.test.js` | In-memory cache | Set and get, TTL expiration, key deletion, cache clear, stats reporting, cache miss returns null. |

### Integration Test Details

| Test File | What It Covers | Key Scenarios |
|---|---|---|
| `auth.test.js` | Auth endpoints | Register (valid, duplicate email, weak password), login (valid, wrong password, rate limited), OAuth (mock callback), PAT connection (valid, invalid token), refresh, logout. |
| `repos.test.js` | Repository endpoints | Sync (mock GitHub, pagination), list (pagination, search, filter), get detail, disconnect, reconnect. |
| `quality.test.js` | Assessment endpoints | Trigger assessment (mock GitHub data), verify stored results, verify score calculation, verify coach plan, re-assessment preserves history. |
| `projects.test.js` | Project endpoints | CRUD, member management (add, remove, role change, last owner protection), repo assignment, batch assessment, aggregate metrics. |
| `dashboard.test.js` | Dashboard endpoints | Overview metrics with various data states (empty, one repo, many repos), activity feed ordering and limiting. |

### Test Database Strategy

- Integration tests use a separate PostgreSQL database (`gitsensei_test`).
- `tests/setup.js` runs all migrations before the test suite.
- `tests/helpers.js` provides `resetDatabase()` which truncates all tables between tests.
- Each test file uses `beforeEach(resetDatabase)` for isolation.
- GitHub API calls are mocked with Jest mocks — no real GitHub requests during tests.

### Running Tests

```bash
# All tests
npm test

# Unit tests only
npm run test:unit

# Integration tests only
npm run test:integration

# With coverage
npm run test:coverage

# Watch mode during development
npm run test:watch
```

---

## 7. Environment Variables

All environment variables are loaded in `server/config/index.js` via dotenv. Required variables cause a startup failure if missing. Optional variables have documented defaults.

```bash
# ── Server ──────────────────────────────────────────────
PORT=3000                          # Express server port (default: 3000)
NODE_ENV=development               # Environment: development, test, production

# ── Database ────────────────────────────────────────────
DB_HOST=localhost                  # PostgreSQL host
DB_PORT=5432                       # PostgreSQL port (default: 5432)
DB_NAME=gitsensei                  # Database name
DB_USER=gitsensei                  # Database user
DB_PASSWORD=                       # Database password (REQUIRED, no default)
DB_SSL=false                       # Enable SSL for database connection (default: false)
DB_POOL_MIN=2                      # Minimum pool connections (default: 2)
DB_POOL_MAX=10                     # Maximum pool connections (default: 10)

# ── Authentication ──────────────────────────────────────
JWT_SECRET=                        # JWT signing secret (REQUIRED, no default)
JWT_EXPIRES_IN=24h                 # Access token expiry (default: 24h)
JWT_REFRESH_EXPIRES_IN=7d          # Refresh token expiry (default: 7d)
BCRYPT_ROUNDS=12                   # bcrypt salt rounds (default: 12)

# ── GitHub OAuth ────────────────────────────────────────
GITHUB_CLIENT_ID=                  # GitHub OAuth App client ID (REQUIRED for OAuth)
GITHUB_CLIENT_SECRET=              # GitHub OAuth App client secret (REQUIRED for OAuth)
GITHUB_REDIRECT_URI=http://localhost:3000/api/auth/github/callback

# ── Security ────────────────────────────────────────────
CORS_ORIGIN=http://localhost:5173  # Allowed CORS origin (default: Vite dev server)
CSRF_SECRET=                       # CSRF token secret (REQUIRED, no default)
COOKIE_DOMAIN=localhost            # Cookie domain (default: localhost)
COOKIE_SECURE=false                # Secure cookies (default: false, true in production)

# ── Logging ─────────────────────────────────────────────
LOG_LEVEL=info                     # Pino log level: trace, debug, info, warn, error, fatal

# ── Cache ───────────────────────────────────────────────
CACHE_DEFAULT_TTL=300000           # Default cache TTL in ms (default: 300000 = 5 minutes)
GITHUB_RATE_LIMIT_THRESHOLD=100    # Defer non-essential requests below this remaining count
```

### Required vs Optional

**Required (startup fails without these):**
- `DB_PASSWORD`
- `JWT_SECRET`
- `CSRF_SECRET`

**Required for GitHub features (features degrade without these):**
- `GITHUB_CLIENT_ID`
- `GITHUB_CLIENT_SECRET`

**Optional (have sensible defaults):**
- All others listed above

---

## 8. 300-Line Budget

Every source file must stay under 300 lines (ADR-006, NFR-009, quality check #11). The following table estimates the line count for every file in the project and identifies any files at risk of exceeding the limit.

### Server Files

| File | Estimated Lines | Notes |
|---|---|---|
| `server/index.js` | 80 | Middleware setup, route mounting, server start. |
| `server/config/index.js` | 60 | Env loading, validation, export config object. |
| `server/db/index.js` | 40 | Pool creation, query helper, connection test. |
| `server/middleware/auth.js` | 70 | authenticate + authorize, JWT verification. |
| `server/middleware/validate.js` | 40 | express-validator wrapper, error formatting. |
| `server/middleware/rateLimiter.js` | 50 | Rate limit configs for auth and general endpoints. |
| `server/middleware/errorHandler.js` | 60 | Error class to status code mapping, logging, response formatting. |
| `server/routes/auth.js` | 150 | 8 endpoints, each ~15-20 lines (validation + service call + response). |
| `server/routes/repos.js` | 130 | 7 endpoints. |
| `server/routes/quality.js` | 60 | 2-3 endpoints (assessment trigger delegates to qualityAnalyzer). |
| `server/routes/projects.js` | 200 | 12 endpoints. Consider splitting into `projects.js` and `projectMembers.js` if it approaches 300. |
| `server/routes/dashboard.js` | 50 | 2 endpoints. |
| `server/routes/activity.js` | 40 | 1 endpoint with filter parsing. |
| `server/services/authService.js` | 200 | Register, login, OAuth exchange, PAT validation, JWT operations, refresh rotation. |
| `server/services/githubService.js` | 200 | 9 GitHub API methods, each ~20 lines including cache integration. |
| `server/services/qualityAnalyzer.js` | 250 | Orchestrator: fetch data, run 27 checks, aggregate results. Each check is 8-10 lines. **Risk: may exceed 300.** Mitigation: extract check functions into category-specific files (see below). |
| `server/services/coachPlanGenerator.js` | 150 | Quick wins, high impact, training plan, weakest category, points-to-next-belt. |
| `server/services/repoDnaBuilder.js` | 120 | Language detection, framework detection, project type classification. |
| `server/services/projectService.js` | 180 | CRUD, member management, aggregate metrics. |
| `server/services/activityService.js` | 100 | Log entry creation, filtered retrieval with pagination. |
| `server/utils/errors.js` | 60 | Base class + 5 error subclasses. |
| `server/utils/logger.js` | 30 | Pino instance creation. |
| `server/utils/queryBuilder.js` | 50 | Dynamic UPDATE query builder with parameterized values. |
| `server/utils/cache.js` | 80 | Map-based cache with TTL tracking, get/set/delete/clear/stats. |
| `server/data/qualityChecks.js` | 280 | 27 entries, each ~10 lines (key, name, category, weight, what, why, how). Pure data. |

### qualityAnalyzer.js Split Plan

If `qualityAnalyzer.js` exceeds 300 lines, extract check functions into category files:

```
server/services/checks/
  ├── foundationChecks.js      # 4 checks (~80 lines)
  ├── documentationChecks.js   # 4 checks (~80 lines)
  ├── codeHealthChecks.js      # 4 checks (~80 lines)
  ├── testingChecks.js         # 4 checks (~80 lines)
  ├── securityChecks.js        # 4 checks (~100 lines)
  ├── cicdChecks.js            # 4 checks (~80 lines)
  └── communityChecks.js       # 3 checks (~60 lines)
```

The main `qualityAnalyzer.js` then becomes an orchestrator (~100 lines) that imports and runs the check functions from each category file.

### Client Files

| File | Estimated Lines | Notes |
|---|---|---|
| `client/src/main.jsx` | 20 | React root render. |
| `client/src/App.jsx` | 60 | Router configuration, layout wrapper. |
| `client/src/api/client.js` | 100 | Fetch wrapper, CSRF handling, error formatting, auto-refresh. |
| `client/src/hooks/useAuth.js` | 50 | Auth state, login/logout functions. |
| `client/src/hooks/useApi.js` | 60 | Generic data fetching hook with loading/error states. |
| `client/src/contexts/AuthContext.jsx` | 80 | Auth provider with token management. |
| `client/src/contexts/ToastContext.jsx` | 50 | Toast notification provider. |
| `client/src/components/Layout.jsx` | 60 | App shell with sidebar and content area. |
| `client/src/components/Sidebar.jsx` | 80 | Navigation links, active state, user info. |
| `client/src/components/BeltBadge.jsx` | 50 | Belt color circle with label. |
| `client/src/components/ScoreRing.jsx` | 80 | SVG circular progress indicator. |
| `client/src/components/QualityChecklist.jsx` | 120 | Grouped, expandable check list. |
| `client/src/components/CoachPlan.jsx` | 100 | Three-section coach plan display. |
| `client/src/components/RepoCard.jsx` | 60 | Card with repo info and belt badge. |
| `client/src/components/Toast.jsx` | 50 | Toast notification display. |
| `client/src/components/Loading.jsx` | 20 | Loading spinner. |
| `client/src/components/Modal.jsx` | 60 | Reusable modal dialog. |
| `client/src/pages/LoginPage.jsx` | 100 | Login form with validation. |
| `client/src/pages/RegisterPage.jsx` | 120 | Registration form with password policy display. |
| `client/src/pages/DashboardPage.jsx` | 180 | Metrics cards, belt chart, recent repos, activity feed, quick actions. |
| `client/src/pages/ReposPage.jsx` | 150 | Repo grid with search, filter, sync button. |
| `client/src/pages/RepoDetailPage.jsx` | 200 | Belt display, score ring, checks, coach plan, history. **Risk: may approach 300.** Mitigation: assessment detail is already extracted into QualityChecklist and CoachPlan components. |
| `client/src/pages/ProjectsPage.jsx` | 100 | Project list with create button. |
| `client/src/pages/ProjectDetailPage.jsx` | 180 | Project dashboard with repo list, metrics, members. |
| `client/src/pages/ActivityPage.jsx` | 120 | Filterable, paginated activity log. |
| `client/src/pages/SettingsPage.jsx` | 100 | User settings, GitHub connection, theme toggle. |

### Test Files

| File | Estimated Lines | Notes |
|---|---|---|
| `tests/setup.js` | 40 | Env setup, migration runner. |
| `tests/helpers.js` | 80 | Test utilities, database reset, mock factories. |
| `tests/unit/qualityAnalyzer.test.js` | 280 | 27 checks, ~10 lines per check test. **Risk: may approach 300.** Mitigation: split into per-category test files if needed. |
| `tests/unit/coachPlanGenerator.test.js` | 150 | Coach plan generation scenarios. |
| `tests/unit/repoDnaBuilder.test.js` | 100 | Language/framework detection scenarios. |
| `tests/unit/authService.test.js` | 150 | Auth logic scenarios. |
| `tests/unit/cache.test.js` | 80 | Cache behavior scenarios. |
| `tests/integration/auth.test.js` | 250 | Auth endpoint scenarios. |
| `tests/integration/repos.test.js` | 200 | Repo endpoint scenarios. |
| `tests/integration/quality.test.js` | 250 | Assessment flow scenarios. |
| `tests/integration/projects.test.js` | 250 | Project endpoint scenarios. |
| `tests/integration/dashboard.test.js` | 120 | Dashboard endpoint scenarios. |

### Summary

| Risk Level | Files | Mitigation |
|---|---|---|
| At 300-line limit | `qualityAnalyzer.js`, `qualityChecks.js`, `qualityAnalyzer.test.js` | Split checks into category files; split tests into category test files. |
| Approaching limit | `routes/projects.js`, `pages/RepoDetailPage.jsx`, `integration/auth.test.js`, `integration/quality.test.js`, `integration/projects.test.js` | Extract sub-routes; extract page sections into components; split test files by scenario group. |
| Comfortably under | All other files | No action needed. |

No file in the project should exceed 300 lines. The split plans above are ready to execute if any file approaches the limit during implementation.

---

## 9. Deployment and Infrastructure

### Local Development

```bash
# Start PostgreSQL
docker-compose up -d postgres

# Run migrations
npx node-pg-migrate up

# Start backend (with nodemon)
npm run dev:server

# Start frontend (with Vite HMR)
npm run dev:client
```

### Production (Docker)

```dockerfile
# Multi-stage build
FROM node:18-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --production=false
COPY . .
RUN npm run build:client

FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY --from=build /app/server ./server
COPY --from=build /app/client/dist ./client/dist
EXPOSE 3000
CMD ["node", "server/index.js"]
```

### CI Pipeline (.github/workflows/ci.yml)

```yaml
# Triggers: push to main, all PRs
# Jobs:
#   1. lint - ESLint + Prettier check
#   2. test - Jest with PostgreSQL service container
#   3. line-count - Verify no source file exceeds 300 lines
#   4. audit - npm audit for security vulnerabilities
```

---

*This Engineering Plan is the implementation blueprint for GitSensei v2. It translates the PRD's feature requirements and the SRS's detailed specifications into a buildable project structure with clear phases, dependencies, and constraints. All implementation must conform to this plan and the referenced ADR decisions.*
