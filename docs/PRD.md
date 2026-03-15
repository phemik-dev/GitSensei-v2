# Product Requirements Document (PRD)
## GitSensei v2

**Version:** 1.0
**Date:** 2026-03-15
**Author:** AI BizHive
**Status:** Draft

---

## 1. Overview

**Product Name:** GitSensei

**One-Line Description:** An enterprise code quality platform that coaches development teams through a structured belt-grading system with automated 27-point assessments.

**Vision:** "The tool that practices what it preaches — enterprise code quality, starting with its own."

**Problem Statement:**

AI-generated code is creating a quality crisis. Development teams ship faster than ever, but the code they produce — often with AI assistance — lacks the foundations that make software maintainable, secure, and reliable. Tools exist to scan code (SonarQube, CodeQL) and run tests (GitHub Actions, CircleCI), but no tool coaches teams through a structured quality improvement journey with measurable progress.

The gap is not detection — it is direction. Teams know their code has issues. They do not know which issues matter most, what order to fix them in, or how to measure whether they are getting better. GitSensei fills that gap with a belt-grading system that turns code quality from a vague aspiration into a measurable, coachable journey.

**Background — Lessons from Two Prototypes:**

GitSensei v2 is a ground-up rebuild informed by two prototypes:

- **Git Sensei (PHP)** — 27-point quality assessment, belt grading, Claude AI coaching, deployment features. Scored 37% on its own quality assessment.
- **CodeyBee (Node.js)** — SRS documents, 8 assessment templates, task management, knowledge base, coaching features. Scored 41% on its own quality assessment.

These prototypes taught us five critical lessons:

1. **AI defaults to features over foundations.** Both prototypes scored 37-41% on their own quality checks because AI assistants prioritized adding features over writing tests, documentation, and security controls.
2. **Practice metrics are necessary but not sufficient.** Checking that a file exists (e.g., README.md) is not enough — the content must be meaningful and the code must actually work.
3. **Security cannot be bypassed for convenience.** Both prototypes had hardcoded secrets, missing CSRF protection, and inadequate input validation.
4. **A quality tool must pass its own quality assessment.** A code quality platform scoring 37% destroys credibility. GitSensei v2 must score 90%+ before launch.
5. **The belt system is the core value.** Deployment, task management, knowledge bases, and scaffold generation are distractions. The 27-point assessment and belt grading system is what differentiates this product.

**Stack:** Node.js (backend) + React (frontend)

**Strategic Model:** Linear-style opinionated single tool combined with SonarSource-style focused domain expertise. One thing, done exceptionally well, integrated with tools developers already use (GitHub, VS Code, Claude Code).

---

## 2. Target Users

### Primary: AI BizHive Consultants

- **Role:** Conducting code quality audits for consulting clients
- **Workflow:** Connect a client repo, run assessment, generate report, coach improvement over time
- **Pain points:** Manual quality reviews are time-consuming and inconsistent; no standardized scoring system across engagements
- **Success metric:** Client score improvement over time (target: 20+ percentage points within 6 months)

### Secondary: Development Teams (Consulting Clients)

- **Role:** Receiving quality assessments and coaching from AI BizHive consultants
- **Workflow:** View assessment results, understand their score, follow the improvement plan, track progress
- **Pain points:** Vague quality feedback with no clear path to improvement; no visibility into whether they are getting better
- **Success metric:** Reaching Brown Belt (60%) within 3 months of starting

### Tertiary (Future): Individual Developers

- **Role:** Self-assessing their own repositories
- **Workflow:** Quick assessment, clear guidance, self-directed improvement
- **Pain points:** No affordable, opinionated quality tool for individual repos
- **Reached via:** MCP server distribution (v1.1+)
- **Success metric:** Monthly active assessments

---

## 3. MVP Scope (v1.0) — 9 Features

All features are P0 (must have for launch) unless noted otherwise.

---

### F1: Authentication (P0)

**User Story:** As a consultant, I want to securely log in so that my assessment data and client repos are protected.

**Acceptance Criteria:**

- [ ] Users can register with email and password
- [ ] Password policy enforced: minimum 12 characters, at least one uppercase, one lowercase, one number, one special character
- [ ] Passwords hashed with bcrypt (12+ rounds)
- [ ] Users can log in via GitHub OAuth
- [ ] Email-registered users can connect a GitHub Personal Access Token (PAT) for repo access
- [ ] JWT-based sessions with configurable expiry
- [ ] Refresh token rotation implemented
- [ ] Failed login attempts are rate-limited (5 attempts per 15 minutes)
- [ ] All auth endpoints have input validation
- [ ] CSRF protection on all mutation endpoints

---

### F2: GitHub Repo Connection (P0)

**User Story:** As a consultant, I want to connect my GitHub repos so that I can run quality assessments on them.

**Acceptance Criteria:**

- [ ] Users can connect individual repos by URL or name
- [ ] Users can sync all repos from their GitHub account
- [ ] Repo metadata stored: name, owner, language, default branch, description, visibility, last pushed date
- [ ] Paginated sync handles accounts with 100+ repos
- [ ] GitHub API rate limits respected (check remaining calls before requests)
- [ ] Rate limit status displayed to user
- [ ] Repos can be disconnected (soft delete — assessment history preserved)
- [ ] Sync status visible (last synced timestamp, sync in progress indicator)

---

### F3: 27-Point Automated Quality Assessment (P0)

**User Story:** As a consultant, I want to run an automated quality assessment on a repo so that I get an objective, repeatable quality score.

**Description:** This is THE core feature. The assessment fetches the repo tree, file contents, commits, branches, and tags from GitHub, then runs all 27 checks with content-level analysis. Each check produces a pass/fail result with a detailed explanation. The weighted score maps to a belt grade.

**Acceptance Criteria:**

- [ ] All 27 checks execute against the repo via GitHub API
- [ ] Each check performs content-level analysis (not just file existence)
- [ ] Each check produces: pass/fail, weight, category, detailed explanation, evidence (file paths or content excerpts)
- [ ] Weighted score calculated correctly (sum of passed check weights / total weight)
- [ ] Score maps to correct belt grade
- [ ] Full assessment results stored in database with timestamp
- [ ] Assessment can be re-run (new result stored, previous preserved)
- [ ] Assessment completes in under 30 seconds for repos under 1000 files
- [ ] Errors in individual checks do not crash the entire assessment (graceful degradation)
- [ ] Assessment results accessible via API

---

### F4: Belt Grading System (P0)

**User Story:** As a developer, I want to see my repo's belt grade so that I have a clear, motivating measure of code quality.

**Belt Definitions:**

| Belt | Score Range | Meaning |
|------|------------|---------|
| White | 0-19% | Starting out — minimal quality practices |
| Yellow | 20-39% | Basic foundations in place |
| Green | 40-59% | Solid practices, room for improvement |
| Brown | 60-79% | Strong quality culture |
| Black | 80-100% | Excellence — practicing what you preach |

**Seven Assessment Categories:**

1. **Foundation** — README, license, .gitignore, directory structure
2. **Documentation** — Contributing guide, changelog, API docs, code comments
3. **Code Health** — Linting, formatting, code organization, file size limits
4. **Testing** — Test files exist, assertions present, coverage configured
5. **Security** — No hardcoded secrets, dependency scanning, input validation evidence
6. **CI/CD** — Workflow files, stages (lint, test, build, deploy), branch protection
7. **Community** — Issue templates, PR templates, code of conduct

**Acceptance Criteria:**

- [ ] Belt grade calculated from weighted score
- [ ] Belt displayed visually on dashboard and repo cards (belt color and name)
- [ ] All 7 categories scored individually
- [ ] Category breakdown visible in assessment results
- [ ] Historical scores stored and retrievable (show improvement over time)
- [ ] Score history displayed as a trend chart
- [ ] Belt promotion/demotion highlighted in activity feed

---

### F5: Content-Level Analysis (P0)

**User Story:** As a consultant, I want the assessment to verify actual content quality, not just file presence, so that scores reflect real quality.

**Description:** This feature ensures that checks go beyond "does the file exist?" to "does the file contain meaningful content?" This is the key lesson from the prototypes — practice metrics alone are gameable.

**Acceptance Criteria:**

- [ ] README check verifies: file exists AND contains sections (headings, installation/usage instructions, minimum 50 words)
- [ ] Linter config check verifies: config file exists AND contains rules (not an empty or default config)
- [ ] Test file check verifies: test files exist AND contain assertion statements (expect, assert, should)
- [ ] CI workflow check verifies: workflow file exists AND contains identifiable stages (lint, test, build)
- [ ] Security scan: source files scanned for patterns matching hardcoded secrets (API keys, passwords, tokens)
- [ ] License check verifies: LICENSE file exists AND contains a recognized license type
- [ ] .gitignore check verifies: file exists AND contains relevant entries for the detected language/framework
- [ ] Content analysis results include evidence (excerpts or line counts) in the check detail

---

### F6: Coach Plan Generation (P0)

**User Story:** As a developer, I want a prioritized improvement plan so that I know exactly what to fix next to improve my score.

**Acceptance Criteria:**

- [ ] Quick wins identified: failing checks with low weight that are easy to fix (e.g., add .gitignore, add license)
- [ ] High impact items identified: failing checks with high weight
- [ ] Training plan generated: ordered sequence of steps to reach the next belt
- [ ] Weakest category identified with specific recommendations
- [ ] Points-to-next-belt calculated and displayed
- [ ] Each recommendation includes: what to do, why it matters, estimated effort (low/medium/high)
- [ ] Coach plan regenerated on each new assessment (reflects current state)
- [ ] Coach plan exportable as JSON via API

---

### F7: Project Containers (P0)

**User Story:** As a consultant, I want to group repos into projects so that I can manage quality across a client's entire codebase.

**Acceptance Criteria:**

- [ ] Projects created with: name, description, tech stack tags
- [ ] Repos assigned to projects (a repo can belong to one project)
- [ ] Project members with roles: owner, member, viewer
- [ ] Owner can add/remove members and change roles
- [ ] Project-level dashboard: average score, belt distribution, repo count
- [ ] Project-level score history (average across all repos over time)
- [ ] Projects listed on main dashboard with summary metrics

---

### F8: Dashboard (P0)

**User Story:** As a consultant, I want a dashboard overview so that I can quickly see the state of all my repos and projects.

**Acceptance Criteria:**

- [ ] Total connected repos displayed
- [ ] Average belt score across all repos
- [ ] Belt distribution chart (how many repos at each belt level)
- [ ] Recently assessed repos (last 5) with belt and score
- [ ] Activity feed (last 10 actions)
- [ ] Quick action buttons: Sync Repos, Run Assessment
- [ ] Dashboard loads in under 2 seconds
- [ ] Responsive layout (desktop-first, functional on tablet)

---

### F9: Activity Logging (P0)

**User Story:** As a consultant, I want an audit trail of all actions so that I can track what happened and when.

**Acceptance Criteria:**

- [ ] All assessments logged with: timestamp, repo, user, score, belt
- [ ] All repo syncs logged with: timestamp, repos added/updated count
- [ ] Score changes logged with: previous score, new score, delta
- [ ] Activity feed supports filtering by: repo, project, action type, date range
- [ ] Activities paginated (20 per page)
- [ ] Activity data accessible via API

---

## 4. v1.1 Scope (Planned, Not Built in MVP)

These features are intentionally deferred. They will be built after v1.0 launches and achieves adoption with internal users.

### F10: AI Coaching Agent
- Claude-powered coaching that provides specific code suggestions
- Approval system: AI generates suggestion, human reviews and approves before applying
- Conversation history per repo
- **Why deferred:** Core loop must work without AI. AI coaching is enhancement, not foundation.

### F11: Multi-User Role Enforcement
- Organization-level roles (admin, consultant, developer, viewer)
- Repo-level access control
- Audit logging of permission changes
- **Why deferred:** Initial users are AI BizHive consultants who trust each other. Role enforcement needed when onboarding consulting clients.

### F12: SRS Document Generation
- Generate Software Requirements Specification from assessment data
- Include current state, recommendations, and improvement timeline
- Export as structured document
- **Why deferred:** Assessment report serves this purpose for MVP. Formal SRS generation is a consulting upsell.

### F13: Manual Assessment Templates
- 8 assessment types beyond the 27-point automated check (UX audit, accessibility, performance, etc.)
- Custom scoring criteria per template
- Manual check-off with evidence attachments
- **Why deferred:** Automated assessment is the core. Manual templates expand the assessment vocabulary after the core is proven.

### F14: MCP Server Distribution
- GitSensei available as an MCP server for Claude Code, VS Code, and other MCP-compatible tools
- Run assessments directly from the IDE or CLI
- **Why deferred:** Requires stable API and assessment engine. MCP distribution is a growth channel, not a core feature.

---

## 5. Non-Functional Requirements

### NFR1: Quality — Practice What We Preach

GitSensei must pass its own quality assessment. This is non-negotiable.

| Requirement | Target |
|---|---|
| Own belt score at v1.0 launch | 90%+ (Black Belt) |
| Test coverage | 80%+ |
| CI pipeline | Lint + static analysis + test on every push |
| Known security vulnerabilities | Zero |
| All 27 quality checks | Passing |

### NFR2: Security

| Control | Implementation |
|---|---|
| CSRF protection | CSRF tokens on all mutation endpoints (POST, PUT, DELETE) |
| Rate limiting | Per-endpoint rate limits (configurable, default 100 req/min) |
| Input validation | Joi/Zod schemas on every route handler |
| SQL injection prevention | Parameterized queries / prepared statements for all database access |
| XSS prevention | DOMPurify on all rendered user content and markdown |
| Secret management | No hardcoded secrets; all secrets via environment variables |
| Password hashing | bcrypt with 12+ salt rounds |
| Dependency security | Automated dependency vulnerability scanning in CI |
| HTTPS | TLS required in production |

### NFR3: Performance

| Metric | Target |
|---|---|
| Assessment completion (repos under 1000 files) | Under 30 seconds |
| Dashboard page load | Under 2 seconds |
| API response time (95th percentile) | Under 500ms |
| GitHub API response caching | 5-minute TTL |
| Concurrent assessments supported | At least 5 |

### NFR4: Architecture

| Principle | Rule |
|---|---|
| File size | No file over 300 lines |
| Business logic | Service layer pattern — route handlers are thin (validation, call service, return response) |
| Error handling | Custom error classes with centralized error handler middleware |
| Logging | Structured logging via Pino (JSON format, request IDs, log levels) |
| Database migrations | Versioned migration files (not CREATE TABLE IF NOT EXISTS) |
| Configuration | Environment-based configuration with validation on startup |
| Testing | Tests for every API endpoint; unit tests for service logic |
| Code organization | Feature-based directory structure (not type-based) |

### NFR5: Reliability

| Requirement | Target |
|---|---|
| Uptime | 99% (internal tool, not SLA-bound initially) |
| Data backups | Daily automated database backups |
| Error recovery | Failed assessments can be retried without data corruption |
| Graceful degradation | GitHub API outage does not crash the application |

---

## 6. Success Metrics

| Metric | Target | Timeline |
|---|---|---|
| Own belt score | 90%+ (Black Belt) | Before v1.0 launch |
| Internal repos assessed | All AI BizHive repos | Month 1 post-launch |
| Consulting engagements using GitSensei | 3+ | Month 3 post-launch |
| Client score improvement | 20+ percentage points average | Month 6 post-launch |
| Assessment accuracy | Zero false positives on content checks | Ongoing |
| Consultant time saved per audit | 50%+ vs. manual review | Month 3 post-launch |

---

## 7. What We Are NOT Building

Each exclusion is intentional, based on lessons from the prototypes.

| Feature | Why We Are Not Building It |
|---|---|
| **Deployment / Webhooks** | Clients have their own infrastructure (AWS, Vercel, etc.). Deployment was in the PHP prototype and added complexity without value. |
| **Task Management** | Clients use Jira, Linear, or GitHub Issues. Building a task manager is competing with established tools for no reason. |
| **Knowledge Base** | Clients use Confluence, Notion, or GitHub Wiki. The CodeyBee prototype had this and it was unused. |
| **Git Scaffold Generation** | Low value. Developers use `create-react-app`, Vite, or their own templates. |
| **PDF Export** | Can be added later as a thin layer over the API. Not core to the quality loop. |
| **Bee Branding / Codey Chatbot** | This is GitSensei, not CodeyBee. The chatbot persona added complexity without improving the quality assessment. |
| **Multi-language Static Analysis** | SonarQube does this with 18 years of development and $458M in funding. We assess quality practices, not syntax. |
| **IDE Plugin (v1.0)** | MCP server distribution is the v1.1 path to IDE integration. Building a VS Code extension for v1.0 is scope creep. |

---

## 8. Risks and Mitigations

| Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|
| **Score gaming** — teams pass checks without real quality (empty test files, placeholder docs) | Scores become meaningless; tool loses credibility | High | Content-level analysis (F5) validates actual content, not just file presence. Technical audit as a second-layer validation for consulting clients. |
| **Feature creep** — pressure to add deployment, task management, AI chat before core is solid | Repeat the prototype mistake; ship another 37% tool | High | This PRD is the scope contract. No feature additions without a PRD amendment reviewed and approved. |
| **AI coaching as a crutch** — users expect AI to fix everything, skip learning | Dependency on AI without understanding quality principles | Medium | Core loop (assess, plan, improve) works entirely without AI. AI coaching is v1.1 and framed as enhancement. |
| **GitHub API rate limits** — assessments fail due to rate limiting | Users cannot complete assessments; frustration | Medium | Response caching with 5-minute TTL. Paginated fetching with rate limit header checking before each request. Display remaining quota to users. |
| **Competing with GitHub Copilot bundled security** — GitHub bundles quality scanning free with Copilot | Reduces perceived value of standalone quality tool | Medium | GitSensei's value is the coaching journey and belt system, not the scanning. Copilot tells you what is wrong; GitSensei tells you what to fix, in what order, and tracks your progress. |
| **Single developer bottleneck** | Development speed limited; bus factor of 1 | High | Clean architecture (NFR4) ensures any developer can contribute. Comprehensive tests and documentation reduce onboarding friction. |

---

## 9. Open Questions

These must be resolved before architecture design begins.

| Question | Options | Leaning | Decision Criteria |
|---|---|---|---|
| **MCP server: v1.0 or v1.1?** | Build in v1.0 as a distribution channel; Defer to v1.1 after core is stable | v1.1 | Core web app must be solid first. MCP is a growth channel, not a core feature. |
| **Database: PostgreSQL or SQLite?** | PostgreSQL (production-grade, concurrent access, migrations ecosystem); SQLite (simpler, no server, good enough for low concurrency) | PostgreSQL | Multiple concurrent users (consultants + clients) favor PostgreSQL. Migration tooling is more mature. Production-grade from day one aligns with "practice what we preach." |
| **Hosting: clodhost.com subdomain or standalone?** | gitsensei.clodhost.com (existing infrastructure); gitsensei.dev or similar (standalone branding) | clodhost.com subdomain for v1.0 | Lower cost and operational complexity for internal launch. Standalone domain when going to market with consulting clients. |
| **Frontend framework: Next.js or Vite + React?** | Next.js (SSR, routing, API routes); Vite + React (SPA, separate backend) | Vite + React with separate Express backend | Separation of concerns. Backend API is independently testable. MCP server and future integrations consume the same API. |

---

## Appendix A: 27-Point Assessment Checklist Reference

The 27 checks across 7 categories, with their content-level analysis approach:

### Foundation (4 checks)
1. **README exists** — File exists AND has 50+ words with section headings
2. **License exists** — File exists AND contains a recognized license type (MIT, Apache, GPL, etc.)
3. **.gitignore exists** — File exists AND contains entries relevant to the detected language
4. **Organized directory structure** — Source files are not all in root; identifiable src/, lib/, or similar structure

### Documentation (4 checks)
5. **CONTRIBUTING guide** — File exists with contribution instructions
6. **CHANGELOG maintained** — File exists with dated entries
7. **API documentation** — Documented endpoints or module interfaces
8. **Code comments** — Source files contain meaningful comments (not just boilerplate)

### Code Health (4 checks)
9. **Linter configured** — Config file exists AND contains rules (not empty/default)
10. **Formatter configured** — Prettier, EditorConfig, or similar with settings
11. **No files over 300 lines** — Source files checked for line count
12. **Consistent code organization** — Feature-based or layer-based structure detected

### Testing (4 checks)
13. **Test files exist** — Files matching test patterns found
14. **Tests contain assertions** — Test files contain expect/assert/should statements
15. **Test coverage configured** — Coverage tool configuration present (nyc, jest config, c8)
16. **Integration tests present** — Test files targeting API endpoints or database

### Security (4 checks)
17. **No hardcoded secrets** — Source files scanned for API key, password, and token patterns
18. **Dependency scanning configured** — npm audit, Snyk, or Dependabot configuration present
19. **Input validation evidence** — Validation library (Joi, Zod, express-validator) in dependencies or source
20. **Security headers** — Helmet or manual security header configuration detected

### CI/CD (4 checks)
21. **CI workflow exists** — GitHub Actions, GitLab CI, or similar config file present
22. **CI runs linting** — Lint step identified in CI workflow
23. **CI runs tests** — Test step identified in CI workflow
24. **CI runs build** — Build step identified in CI workflow

### Community (3 checks)
25. **Issue template exists** — .github/ISSUE_TEMPLATE present with content
26. **PR template exists** — .github/PULL_REQUEST_TEMPLATE present with content
27. **Code of conduct** — CODE_OF_CONDUCT file present with content

---

## Appendix B: Prototype Score Comparison

| Aspect | Git Sensei (PHP) | CodeyBee (Node.js) | GitSensei v2 Target |
|---|---|---|---|
| Own belt score | 37% (Yellow) | 41% (Yellow) | 90%+ (Black) |
| Test coverage | ~10% | ~15% | 80%+ |
| Security controls | Minimal | Basic | Comprehensive |
| File size discipline | Some files 500+ lines | Some files 400+ lines | No file over 300 lines |
| CI pipeline | Partial | Partial | Full (lint + analyze + test) |
| Content-level checks | File existence only | File existence only | Full content analysis |

---

*This PRD is the scope contract for GitSensei v2 MVP. No features will be added without an amendment to this document.*
