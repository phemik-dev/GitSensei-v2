# GitSensei v2 — Build Journal

> Documenting every decision, mistake, fix, and lesson as we build. This journal is the honest record of what happened, not what we planned to happen.

---

## Pre-Build: The Prototypes (2026-03-14 to 2026-03-15)

### What We Built First
Two separate prototypes:
- **Git Sensei** (PHP) — 27-point quality assessment, belt grading, Claude AI coaching, deployment
- **CodeyBee** (Node.js) — SRS documents, 8 assessment templates, task management, knowledge base, coaching

### What Went Wrong
Both prototypes scored 37-41% on their own quality assessments. Root causes:
1. **Features over foundations** — we built 6 phases of features with zero tests, zero CI, zero linting
2. **AI gaming** — the AI (Claude) defaulted to visible features over invisible foundations
3. **Security theater** — we built a security system (approval UI for AI agents) then told the agent to bypass it because the UX was missing
4. **Self-contradiction** — we built a quality grading tool that failed its own grading

### Key Lesson
The user caught us: *"We do not value speed over process and security. We are enterprise-grade system builders, not vibe coders."*

This lesson shaped everything that followed.

---

## Pre-Build: Planning Phase (2026-03-15)

### What We Did Right
Five planning documents written BEFORE any code:
1. **PRD** (468 lines) — 9 MVP features, explicit exclusions, success metrics
2. **ADRs** (13 decisions) — Every tech choice documented with rationale
3. **SRS** (IEEE 830) — 30 functional requirements, 13 NFRs
4. **Engineering Plan** (947 lines) — Directory layout, 5 phases, 300-line budgets
5. **Quality Framework** — Pre-code checklist, quality gates, anti-gaming rules

### Key Decision: MVP Scope
Cut from ~25 features (across both prototypes) to 9. The hardest cut: deployment, task management, knowledge base. The rationale: *"The core loop is: Connect repo → Assess quality → See belt grade → Get coaching plan → Improve → Reassess. Everything else is a distraction until this loop is excellent."*

---

## Phase 0: Foundation (2026-03-15)

### What Was Built
- ESLint with 300-line max rule, Prettier, EditorConfig
- Jest + Supertest testing framework
- GitHub Actions CI (lint + test with PostgreSQL)
- Express 5 skeleton with Pino logging, custom error hierarchy (7 classes)
- Governance files: LICENSE, CONTRIBUTING, SECURITY, CHANGELOG, PR/issue templates
- Docker: Dockerfile (Node 18 Alpine) + docker-compose (app + PostgreSQL)

### Score After Phase 0
**95.6% (Black Belt) — with zero features.**

### Key Lesson
Foundations first, features second. The exact opposite of both prototypes. In 5 commits with no business logic, we achieved a higher score than either prototype ever reached.

---

## Phase 1: Authentication (2026-03-15)

### What Was Built
- Database migration: users + settings tables (node-pg-migrate)
- authService.js (214 lines) — register, login, JWT, password policy, GitHub connect
- Auth routes (100 lines) — thin HTTP handlers
- Auth middleware — authenticate (JWT from cookie/header) + authorize (roles)
- 39 new tests (21 unit + 18 integration)

### Score After Phase 1
**95.6% maintained** — 70 tests, 4 suites, all files under 300 lines.

### What Went Right
- Service layer pattern followed from the start
- Custom error classes used consistently (ConflictError, ValidationError, AuthenticationError)
- Password policy enforced: 12+ chars, mixed case, number, special character
- JWT in httpOnly cookies (not localStorage)

---

## Phase 2: GitHub Integration (2026-03-15)

### What Was Built
- Database migration: repositories table
- GitHubService.js — full API client with in-memory caching (5-min TTL)
- RepoService.js — sync from GitHub (paginated), list/get/delete
- Cache utility — node-cache wrapper with pattern invalidation
- 41 new tests (24 unit + 14 integration + 3 existing updated)

### Score After Phase 2
**92.5%** — 111 tests, 7 suites.

### What Went Right
- Caching designed from day one (learned from prototype where it was retrofit)
- Service layer maintained — repoService owns all business logic

---

## Technical Audit #1 (After Phase 2)

### What The Audit Found
The belt score said 92.5% Black Belt. The technical audit found:

**2 High issues:**
1. CSRF protection claimed in SECURITY.md but not implemented — the config existed, the documentation existed, but no middleware was applied
2. Rate limiting: `express-rate-limit` was in package.json but never imported or used — login was unprotected against brute force

**4 Medium issues:**
1. Repo route directly queried the DB (bypassing service layer — violating ADR-005)
2. Repo `:id` parameter not validated as UUID (would produce PostgreSQL error instead of clean 400)
3. Three OAuth functions exported but no routes wire them up (dead code)
4. Cache hardcoded TTL instead of using config value

**10 items of dead code:**
- `authorize()` middleware exported but never applied
- `testConnection()` exported but never called
- `RateLimitError` class defined but never thrown in server code
- Multiple config values defined but never read

### Key Lesson
**A project can score 92.5% (Black Belt) while having fake security claims.** The belt system checks if practices EXIST. The technical audit checks if they WORK. Both layers are necessary. Neither alone is sufficient.

This validated our three-layer quality model:
- Layer 1: Quality Gate (per-commit) — lint, format, tests
- Layer 2: Belt Assessment (per-milestone) — do practices exist?
- Layer 3: Technical Audit (pre-release) — does the code actually work?

### What We Fixed
All high and medium issues resolved in one focused commit:
- CSRF: Implemented double-submit cookie pattern with middleware on all mutations
- Rate limiting: Wired to all API (500/15m) and auth (20/15m) endpoints
- Service layer: Moved DB query from route to authService
- UUID validation: Added express-validator on repo `:id` params
- Cache: Now uses config.cacheDefaultTtl
- SECURITY.md: Removed false claims, verified all remaining claims are accurate

**Post-fix: 117 tests, 0 lint errors, all security claims verified true.**

---

## Process Improvements Adopted

Based on everything we learned, these are now non-negotiable:

### 1. No False Documentation
If SECURITY.md claims a feature, it must be implemented and tested. If it's planned but not built, say "planned" not "implemented."

### 2. Three-Layer Validation
Every milestone gets all three layers:
- Quality gate (automated, every commit)
- Belt assessment (manual check, every phase)
- Technical audit (deep forensic, before proceeding)

### 3. Audit Before Proceeding
We now run a technical audit between phases, not just at the end. Phase 2 → audit → fix → Phase 3. This catches issues before they compound.

### 4. Document The Journey
This journal exists because the user said: *"I hope we're documenting the journey of this build."* Without documentation, lessons get lost between sessions, and the same mistakes repeat.

### 5. CodeyBee Agent
The CodeyBee agent's quality gate, technical audit, and skeptical research protocols are not optional extras — they are core process tools.

---

## Metrics Tracker

| Metric | Phase 0 | Phase 1 | Phase 2 | Post-Audit Fix |
|---|---|---|---|---|
| Tests | 31 | 70 | 111 | 117 |
| Test Suites | 2 | 4 | 7 | 7 |
| Source Files | 7 | 12 | 15 | 17 |
| Largest File | 157 | 262 | 292 | 364 (test) |
| Lint Errors | 0 | 0 | 0 | 0 |
| Belt Score | 95.6% | 95.6% | 92.5% | 92.5% |
| Audit Issues | — | — | 2H, 4M | 0H, 0M |
| Dead Code Items | 0 | 0 | 10 | ~5 (OAuth funcs kept for future) |

---

## Phase 4: Projects & Dashboard (2026-03-15)

### What Was Built
- Database migration 005: projects, project_members, activity_log tables + project_id on repositories
- ProjectService (233 lines): create with slug generation, list (role-aware), get with members/repos, update, add/remove members, assign repos
- ActivityService (90 lines): fire-and-forget logging, list with filters, dashboard aggregation
- DashboardService (71 lines): parallel queries for repo/project counts, grade/language distributions, timestamps, recent activity
- Project routes (79 lines): 5 endpoints (CRUD + members)
- Activity route (22 lines): list with optional filters
- Dashboard route (17 lines): aggregate stats
- Repo assignment endpoint added to repos routes: POST /api/repos/:id/project
- Activity logging wired into assessmentService (after assessRepo), repoService (after sync and delete) — fire-and-forget pattern ensures logging failures never break main operations
- 30 new integration tests across 3 test files

### Score After Phase 4
**380 tests, 16 suites, 0 lint errors.** All new source files under 300 lines.

### What Went Right
- Fire-and-forget pattern for activity logging: `.catch(() => {})` ensures existing tests and operations are unaffected
- Service layer pattern maintained throughout — routes remain thin
- All POST/PUT/DELETE tests properly fetch CSRF tokens before requests
- Dashboard uses `Promise.all` for parallel queries — performant by design
- Slug generation with conflict detection prevents duplicate projects

### Key Decision: Fire-and-Forget Activity Logging
Activity logging is wired into existing flows (assessment, sync, delete) but uses `.catch(() => {})` to ensure logging failures never break the main operation. This is intentional: activity logging is observability, not business logic. If logging fails, the user should still get their assessment result.

---

## Metrics Tracker (Updated)

| Metric | Phase 0 | Phase 1 | Phase 2 | Post-Audit Fix | Phase 4 |
|---|---|---|---|---|---|
| Tests | 31 | 70 | 111 | 117 | 380 |
| Test Suites | 2 | 4 | 7 | 7 | 16 |
| Source Files | 7 | 12 | 15 | 17 | 23 |
| Largest File | 157 | 262 | 292 | 364 (test) | 402 (test) |
| Lint Errors | 0 | 0 | 0 | 0 | 0 |

---

*This journal will be updated after every phase, audit, and significant decision.*
