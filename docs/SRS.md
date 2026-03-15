# Software Requirements Specification (SRS)
## GitSensei v2

**Document Standard:** IEEE 830-1998
**Version:** 1.0
**Date:** 2026-03-15
**Author:** AI BizHive
**Status:** Draft

---

## 1. Introduction

### 1.1 Purpose

This document defines the software requirements for GitSensei v2, an enterprise code quality platform that coaches development teams through a structured belt-grading system with automated 27-point assessments. It is intended for developers, testers, project managers, and stakeholders involved in the design, implementation, and validation of the system.

### 1.2 Scope

GitSensei v2 is a standalone web application that enables consultants and development teams to:

1. Connect GitHub repositories via OAuth or Personal Access Token.
2. Run automated 27-point quality assessments with content-level analysis.
3. Receive a belt grade (White through Black) based on weighted scoring.
4. Generate a prioritized coaching plan identifying quick wins, high-impact fixes, and a training path.
5. Track quality improvement over time across individual repos and project portfolios.

The system does NOT include deployment automation, task management, knowledge base, scaffold generation, PDF export, AI coaching, multi-language static analysis, or IDE plugins. These are explicitly out of scope for v1.0.

### 1.3 Definitions, Acronyms, and Abbreviations

| Term | Definition |
|------|-----------|
| Belt System | A five-tier grading system (White, Yellow, Green, Brown, Black) mapping quality score percentages to martial-arts-inspired ranks. |
| Quality Check | One of 27 automated inspections run against a repository, each producing a pass/fail result with evidence. |
| Coach Plan | A prioritized improvement plan generated from assessment results, containing quick wins, high-impact items, and a training sequence. |
| Content-Level Analysis | Assessment approach that reads file contents to verify meaningful quality (not just file existence). |
| Belt Grade | The belt assigned to a repository based on its weighted quality score percentage. |
| MVP | Minimum Viable Product — the v1.0 feature set defined in the PRD. |
| SRS | Software Requirements Specification (this document). |
| ADR | Architecture Decision Record. |
| CI/CD | Continuous Integration / Continuous Deployment. |
| CSRF | Cross-Site Request Forgery. |
| JWT | JSON Web Token. |
| HMAC | Hash-based Message Authentication Code. |
| PAT | Personal Access Token (GitHub). |
| TTL | Time To Live — cache expiration duration. |
| XSS | Cross-Site Scripting. |
| SPA | Single Page Application. |

### 1.4 References

1. IEEE Std 830-1998 — IEEE Recommended Practice for Software Requirements Specifications.
2. ISO/IEC 25010:2023 — Systems and software quality models.
3. GitHub REST API v3 — https://docs.github.com/en/rest
4. Product Requirements Document (PRD) for GitSensei v2, Version 1.0, 2026-03-15.

### 1.5 Overview

Section 2 describes the overall product context, functions, user characteristics, constraints, and assumptions. Section 3 specifies all functional, non-functional, and external interface requirements. Section 4 contains appendices with the database schema, API endpoint catalog, belt system thresholds, and quality check catalog.

---

## 2. Overall Description

### 2.1 Product Perspective

GitSensei v2 is a standalone web application consisting of:

- **Backend:** Node.js 18+ with Express.js, providing a RESTful JSON API.
- **Frontend:** React 18+ with Vite, served as a Single Page Application with hash-based routing.
- **Database:** PostgreSQL 14+ with UUID primary keys and JSONB columns for flexible data.
- **External Integration:** GitHub REST API v3 for repository data, OAuth authentication, and content fetching.

The system is accessed via web browser (desktop-first, functional on tablet). It is deployed as a subdomain on clodhost.com for v1.0, with the backend API and frontend SPA served separately.

### 2.2 Product Functions

The nine MVP features are:

| ID | Feature | Description |
|----|---------|-------------|
| F1 | Authentication | Email/password registration and login, GitHub OAuth, PAT connection, JWT sessions with refresh tokens. |
| F2 | GitHub Repo Connection | Sync repositories from GitHub, store metadata, handle pagination and rate limits. |
| F3 | 27-Point Quality Assessment | Run all 27 checks with content-level analysis, calculate weighted score, store results. |
| F4 | Belt Grading System | Map weighted scores to belt grades across seven categories, display visually. |
| F5 | Content-Level Analysis | Verify actual file contents (not just existence) for meaningful quality scoring. |
| F6 | Coach Plan Generation | Produce prioritized improvement plans with quick wins, high-impact items, and training paths. |
| F7 | Project Containers | Group repos into projects with members, roles, and aggregate quality dashboards. |
| F8 | Dashboard | Overview of all repos, projects, belt distribution, recent activity, and quick actions. |
| F9 | Activity Logging | Audit trail of all assessments, syncs, score changes, and project modifications. |

### 2.3 User Characteristics

**Tier 1 — AI BizHive Consultants (Primary):**
Technical professionals conducting code quality audits. Familiar with GitHub, CI/CD, and software quality concepts. Expect a professional tool with reliable scoring and clear reporting. Typically assess 5-20 repos per client engagement.

**Tier 2 — Development Teams / Consulting Clients (Secondary):**
Software developers receiving quality assessments and coaching. Range from junior to senior experience. Need clear, actionable feedback without jargon. Interact primarily through the dashboard and coach plan views.

**Tier 3 — Individual Developers (Tertiary, Future):**
Self-directed developers assessing their own repositories. Reached via MCP server distribution in v1.1+. Expect a quick, self-service experience.

### 2.4 Constraints

1. **GitHub API rate limit:** Authenticated requests are limited to 5,000 per hour per user token. Assessments and syncs must respect this limit.
2. **PostgreSQL required:** The system depends on PostgreSQL 14+ for JSONB, UUID generation, and INET types. No alternative database is supported.
3. **Node.js 18+:** The backend requires Node.js 18 or later for native fetch, ES module support, and long-term support.
4. **GitHub-only repos:** Assessment requires access to the GitHub REST API. Local-only repositories, GitLab, and Bitbucket repositories cannot be assessed in v1.0.
5. **File size discipline:** No source file in the application may exceed 300 lines, enforced by the application's own quality checks.
6. **Browser-based only:** No native mobile application. The web interface must be functional on tablet but is designed desktop-first.

### 2.5 Assumptions and Dependencies

1. Users have active GitHub accounts with repositories hosted on GitHub.
2. GitLab and Bitbucket integration is not supported in v1.0.
3. Internet connectivity is required for all GitHub API operations.
4. GitHub REST API v3 remains stable and available.
5. Users grant sufficient GitHub OAuth scopes (repo read access) or provide a PAT with repo scope.
6. PostgreSQL server is provisioned and accessible from the application server.
7. TLS certificates are configured at the infrastructure level for production HTTPS.

---

## 3. Specific Requirements

### 3.1 Functional Requirements

---

#### Authentication (FR-001 through FR-005)

**FR-001: Email Registration**

| Field | Value |
|-------|-------|
| **ID** | FR-001 |
| **Name** | Email Registration |
| **Description** | The system shall allow users to register with an email address and password. |
| **Input** | Email address, password, first name, last name. |
| **Output/Behavior** | A new user record is created with hashed password. A JWT access token and refresh token are issued. The user is redirected to the dashboard. If the email is already registered, the system returns an error. |
| **Priority** | P0 (MVP) |

Password policy: minimum 12 characters, at least one uppercase letter, one lowercase letter, one digit, and one special character.

---

**FR-002: Email Login**

| Field | Value |
|-------|-------|
| **ID** | FR-002 |
| **Name** | Email Login |
| **Description** | The system shall authenticate users via email and password, issuing JWT tokens on success. |
| **Input** | Email address, password. |
| **Output/Behavior** | On valid credentials: JWT access token set as an httpOnly cookie, refresh token issued. `last_login` timestamp updated. On invalid credentials: generic error message (no indication of which field is wrong). After 5 failed attempts from the same IP within 15 minutes, further attempts are blocked. |
| **Priority** | P0 (MVP) |

---

**FR-003: GitHub OAuth Login**

| Field | Value |
|-------|-------|
| **ID** | FR-003 |
| **Name** | GitHub OAuth Login |
| **Description** | The system shall allow users to authenticate via GitHub OAuth 2.0 flow. |
| **Input** | GitHub OAuth callback with authorization code. |
| **Output/Behavior** | The system exchanges the authorization code for an access token, fetches the user's GitHub profile (id, login, email, avatar_url), creates or updates the user record, and issues JWT tokens. The GitHub token is stored encrypted for subsequent API calls. |
| **Priority** | P0 (MVP) |

---

**FR-004: GitHub PAT Connection**

| Field | Value |
|-------|-------|
| **ID** | FR-004 |
| **Name** | GitHub Personal Access Token Connection |
| **Description** | The system shall allow email-registered users to connect a GitHub Personal Access Token for repository access. |
| **Input** | GitHub PAT string. |
| **Output/Behavior** | The system validates the PAT by calling the GitHub `/user` endpoint. On success, the token is stored encrypted and the user's GitHub ID, login, and avatar are updated. On failure, an error is returned without storing the token. |
| **Priority** | P0 (MVP) |

---

**FR-005: Token Refresh and Logout**

| Field | Value |
|-------|-------|
| **ID** | FR-005 |
| **Name** | Token Refresh and Logout |
| **Description** | The system shall support JWT token refresh and secure logout. |
| **Input** | Refresh token (for refresh); access token cookie (for logout). |
| **Output/Behavior** | Refresh: validates the refresh token, issues a new access token and rotates the refresh token (old refresh token is invalidated). Logout: clears the access token cookie and invalidates the refresh token. |
| **Priority** | P0 (MVP) |

---

#### GitHub Integration (FR-006 through FR-010)

**FR-006: Sync Repositories from GitHub**

| Field | Value |
|-------|-------|
| **ID** | FR-006 |
| **Name** | Sync Repositories from GitHub |
| **Description** | The system shall fetch all repositories the authenticated user owns or collaborates on from GitHub. |
| **Input** | Authenticated user with valid GitHub token. |
| **Output/Behavior** | The system paginates through the GitHub `/user/repos` endpoint (100 per page, all pages), creates or updates repository records in the database, and updates `last_synced_at`. Repositories no longer accessible are marked inactive (not deleted). An activity log entry is created with the count of repos added and updated. |
| **Priority** | P0 (MVP) |

---

**FR-007: Store Repository Metadata**

| Field | Value |
|-------|-------|
| **ID** | FR-007 |
| **Name** | Store Repository Metadata |
| **Description** | The system shall persist repository metadata from GitHub in the local database. |
| **Input** | GitHub API response for a repository. |
| **Output/Behavior** | The following fields are stored: `github_full_name`, `name`, `owner`, `description`, `url`, `clone_url`, `default_branch`, `is_private`, `language`, `stars` (stargazers_count), `forks` (forks_count), `open_issues` (open_issues_count). Timestamps `created_at` and `updated_at` are managed by the database. |
| **Priority** | P0 (MVP) |

---

**FR-008: Fetch Repository Tree**

| Field | Value |
|-------|-------|
| **ID** | FR-008 |
| **Name** | Fetch Repository Tree |
| **Description** | The system shall fetch the full file tree of a repository from GitHub for assessment. |
| **Input** | Repository ID (internal) or `github_full_name`, branch (defaults to `default_branch`). |
| **Output/Behavior** | The system calls the GitHub `/repos/{owner}/{repo}/git/trees/{branch}?recursive=1` endpoint. Returns a list of file paths with sizes and types (blob/tree). Truncated trees (over 100,000 entries) are handled gracefully with a warning. |
| **Priority** | P0 (MVP) |

---

**FR-009: Fetch File Contents**

| Field | Value |
|-------|-------|
| **ID** | FR-009 |
| **Name** | Fetch File Contents for Analysis |
| **Description** | The system shall fetch individual file contents from GitHub for content-level analysis. |
| **Input** | Repository full name, file path, branch. |
| **Output/Behavior** | The system calls the GitHub `/repos/{owner}/{repo}/contents/{path}?ref={branch}` endpoint. The Base64-encoded content is decoded and returned as a string. Files larger than 1 MB are skipped with a note in the assessment. Binary files are detected and skipped. |
| **Priority** | P0 (MVP) |

---

**FR-010: GitHub API Response Caching**

| Field | Value |
|-------|-------|
| **ID** | FR-010 |
| **Name** | GitHub API Response Caching |
| **Description** | The system shall cache GitHub API responses to reduce API consumption and improve assessment speed. |
| **Input** | Any GitHub API request. |
| **Output/Behavior** | Responses are cached in memory with a 5-minute TTL, keyed by the full request URL and authentication token. Cache hits return the stored response without making a GitHub API call. Cache entries are evicted after TTL expiration. Rate limit remaining count is checked before each request; if below threshold (100 remaining), non-essential requests are deferred. |
| **Priority** | P0 (MVP) |

---

#### Quality Assessment (FR-011 through FR-020)

**FR-011: Run All 27 Quality Checks**

| Field | Value |
|-------|-------|
| **ID** | FR-011 |
| **Name** | Run All 27 Quality Checks |
| **Description** | The system shall execute all 27 quality checks against a repository using data from the GitHub API. |
| **Input** | Repository ID. |
| **Output/Behavior** | Each check runs independently. If one check throws an error, it is recorded as a failure with the error message as detail; remaining checks continue. Results include: `check_key`, `check_type` (category), `check_name`, `passed` (boolean), `score` (0 or check weight), `max_score` (check weight), `detail` (human-readable explanation), `evidence` (file paths or content excerpts). All 27 check results are stored as `quality_checks` rows linked to an `assessments` record. |
| **Priority** | P0 (MVP) |

---

**FR-012: Content-Level Analysis**

| Field | Value |
|-------|-------|
| **ID** | FR-012 |
| **Name** | Content-Level Analysis |
| **Description** | The system shall read file contents (not just check file existence) to validate that quality practices are meaningful. |
| **Input** | File path and repository context from FR-008 and FR-009. |
| **Output/Behavior** | Each check that inspects a file fetches and analyzes its contents. Examples: README must have 50+ words and section headings; test files must contain assertion keywords; linter config must contain rules. Evidence strings include content excerpts or line counts to support the pass/fail determination. See Appendix D for the full content-level analysis approach per check. |
| **Priority** | P0 (MVP) |

---

**FR-013: Calculate Weighted Score**

| Field | Value |
|-------|-------|
| **ID** | FR-013 |
| **Name** | Calculate Weighted Score |
| **Description** | The system shall calculate a weighted quality score from the 27 check results. |
| **Input** | Array of 27 check results, each with `passed` (boolean) and `max_score` (weight). |
| **Output/Behavior** | `score = sum(passed_check_weights) / sum(all_check_weights) * 100`, expressed as a percentage rounded to one decimal place. The total possible weight is the sum of all 27 check weights (see Appendix D). The score is stored on both the `assessments` record and the `repositories.quality_score` field. |
| **Priority** | P0 (MVP) |

---

**FR-014: Assign Belt Grade**

| Field | Value |
|-------|-------|
| **ID** | FR-014 |
| **Name** | Assign Belt Grade |
| **Description** | The system shall assign a belt grade based on the weighted quality score percentage. |
| **Input** | Weighted quality score (percentage). |
| **Output/Behavior** | Belt assigned per thresholds in Appendix C. The belt grade is stored on both the `assessments` record and `repositories.quality_grade` field. If the belt changes from the previous assessment, the change is logged in the activity feed. |
| **Priority** | P0 (MVP) |

---

**FR-015: Store Check Results with Detail and Evidence**

| Field | Value |
|-------|-------|
| **ID** | FR-015 |
| **Name** | Store Check Results |
| **Description** | The system shall persist individual check results with human-readable detail and evidence strings. |
| **Input** | Check result object from each of the 27 checks. |
| **Output/Behavior** | Each check result is stored as a `quality_checks` row with: `repo_id`, `assessment_id`, `check_key`, `check_type` (category), `check_name`, `passed`, `score`, `max_score`, `detail` (e.g., "README.md found with 142 words and 5 section headings"), `evidence` (e.g., file path or content excerpt). Previous assessment results are preserved (not overwritten). |
| **Priority** | P0 (MVP) |

---

**FR-016: Generate Coach Plan**

| Field | Value |
|-------|-------|
| **ID** | FR-016 |
| **Name** | Generate Coach Plan |
| **Description** | The system shall generate a prioritized coaching plan from assessment results. |
| **Input** | Assessment results (27 check results with scores, weights, and categories). |
| **Output/Behavior** | The coach plan contains three sections: (1) **Quick Wins** — failing checks with weight 1-2 that are easy to add (e.g., add .gitignore, add license file); (2) **High Impact** — failing checks with weight 4-6 that yield the most score improvement; (3) **Training Plan** — ordered sequence of steps to reach the next belt, prioritized by effort-to-impact ratio. Each recommendation includes: what to do, why it matters, and estimated effort (low/medium/high). The coach plan is stored as JSONB on the `assessments` record. |
| **Priority** | P0 (MVP) |

---

**FR-017: Identify Weakest Category**

| Field | Value |
|-------|-------|
| **ID** | FR-017 |
| **Name** | Identify Weakest Category |
| **Description** | The system shall identify the lowest-scoring assessment category and include it in the coach plan. |
| **Input** | Assessment results grouped by the 7 categories. |
| **Output/Behavior** | The category with the lowest percentage of passed check weights is identified. The coach plan includes the category name, its score, and specific recommendations for improvement within that category. Ties are broken by total weight (higher total weight category is prioritized). |
| **Priority** | P0 (MVP) |

---

**FR-018: Calculate Points to Next Belt**

| Field | Value |
|-------|-------|
| **ID** | FR-018 |
| **Name** | Calculate Points to Next Belt |
| **Description** | The system shall calculate the score increase needed to reach the next belt level. |
| **Input** | Current weighted score and current belt grade. |
| **Output/Behavior** | The system computes the difference between the current score and the minimum score for the next belt (see Appendix C). If the repo is already at Black Belt, the system displays the score and indicates maximum grade achieved. The points-to-next-belt value is included in both the assessment response and the coach plan. |
| **Priority** | P0 (MVP) |

---

**FR-019: Assess Individual Repository**

| Field | Value |
|-------|-------|
| **ID** | FR-019 |
| **Name** | Assess Individual Repository |
| **Description** | The system shall allow users to trigger an assessment for a single repository. |
| **Input** | Repository ID, authenticated user. |
| **Output/Behavior** | The system fetches the repo tree (FR-008), fetches required file contents (FR-009), runs all 27 checks (FR-011), calculates the weighted score (FR-013), assigns a belt grade (FR-014), generates a coach plan (FR-016), stores all results, and returns the complete assessment. An activity log entry is created. Previous assessments are preserved for historical comparison. |
| **Priority** | P0 (MVP) |

---

**FR-020: Batch Assess All Project Repositories**

| Field | Value |
|-------|-------|
| **ID** | FR-020 |
| **Name** | Batch Assess All Project Repositories |
| **Description** | The system shall allow users to trigger assessments for all repositories in a project. |
| **Input** | Project ID, authenticated user. |
| **Output/Behavior** | The system identifies all repositories assigned to the project and runs FR-019 for each sequentially (to respect GitHub API rate limits). Progress is tracked per repo. If one repo assessment fails, remaining repos continue. A summary is returned with: repos assessed, average score, belt distribution, and any failures. An activity log entry is created for the batch operation. |
| **Priority** | P0 (MVP) |

---

#### Projects (FR-021 through FR-024)

**FR-021: Create Project**

| Field | Value |
|-------|-------|
| **ID** | FR-021 |
| **Name** | Create Project |
| **Description** | The system shall allow users to create project containers for grouping repositories. |
| **Input** | Project name (required, unique per user), description (optional), tech stack tags (optional, array of strings). |
| **Output/Behavior** | A new project record is created with a URL-safe slug generated from the name. The creating user is automatically added as a project member with the `owner` role. The project status is set to `active`. An activity log entry is created. |
| **Priority** | P0 (MVP) |

---

**FR-022: Manage Project Members**

| Field | Value |
|-------|-------|
| **ID** | FR-022 |
| **Name** | Manage Project Members |
| **Description** | The system shall allow project owners to add and remove members with roles. |
| **Input** | Project ID, user ID (to add/remove), role (`owner`, `member`, `viewer`). |
| **Output/Behavior** | Add: creates a `project_members` record with the specified role. The target user must exist. Duplicate memberships are rejected (UNIQUE constraint). Remove: deletes the `project_members` record. The last owner cannot be removed. Role change: updates the role on the existing membership. An activity log entry is created for each change. |
| **Priority** | P0 (MVP) |

---

**FR-023: Assign Repositories to Projects**

| Field | Value |
|-------|-------|
| **ID** | FR-023 |
| **Name** | Assign Repositories to Projects |
| **Description** | The system shall allow users to assign repositories to a project. |
| **Input** | Repository ID, Project ID. |
| **Output/Behavior** | The `repositories.project_id` field is updated to the specified project. A repository can belong to at most one project at a time. Reassigning to a different project updates the field. Setting to null removes the assignment. An activity log entry is created. |
| **Priority** | P0 (MVP) |

---

**FR-024: Project-Level Quality Dashboard**

| Field | Value |
|-------|-------|
| **ID** | FR-024 |
| **Name** | Project-Level Quality Dashboard |
| **Description** | The system shall display aggregate quality metrics for a project. |
| **Input** | Project ID. |
| **Output/Behavior** | The dashboard displays: total repository count, average quality score across all project repos, belt distribution (count of repos at each belt level), list of repos with individual scores and belts, weakest repo (lowest score), and project-level score history (average score over time from historical assessments). |
| **Priority** | P0 (MVP) |

---

#### Dashboard (FR-025 through FR-027)

**FR-025: Dashboard Overview Metrics**

| Field | Value |
|-------|-------|
| **ID** | FR-025 |
| **Name** | Dashboard Overview Metrics |
| **Description** | The system shall display summary metrics on the main dashboard. |
| **Input** | Authenticated user. |
| **Output/Behavior** | The dashboard displays: total connected repositories, average belt score across all repos, belt distribution chart (count and percentage at each belt level), and project summary cards with name, repo count, and average score. |
| **Priority** | P0 (MVP) |

---

**FR-026: Recent Activity Feed**

| Field | Value |
|-------|-------|
| **ID** | FR-026 |
| **Name** | Recent Activity Feed |
| **Description** | The system shall display a feed of recent actions on the dashboard. |
| **Input** | Authenticated user. |
| **Output/Behavior** | The last 10 activity log entries are displayed, showing: action type icon, description (e.g., "Assessed repo owner/name — scored 72% (Brown Belt)"), timestamp in relative format (e.g., "2 hours ago"), and links to the relevant entity (repo, project, assessment). |
| **Priority** | P0 (MVP) |

---

**FR-027: Quick Action Buttons**

| Field | Value |
|-------|-------|
| **ID** | FR-027 |
| **Name** | Quick Action Buttons |
| **Description** | The system shall provide quick action buttons on the dashboard for common operations. |
| **Input** | User click. |
| **Output/Behavior** | Two quick action buttons are displayed: (1) **Sync Repos** — triggers FR-006 and displays sync progress and results; (2) **Run Assessment** — opens a repo/project selector and triggers FR-019 or FR-020. Buttons show a loading state while the operation is in progress. |
| **Priority** | P0 (MVP) |

---

#### Activity Logging (FR-028 through FR-030)

**FR-028: Log Assessments**

| Field | Value |
|-------|-------|
| **ID** | FR-028 |
| **Name** | Log Assessments |
| **Description** | The system shall log all assessment executions with their results. |
| **Input** | Assessment completion event. |
| **Output/Behavior** | An `activity_log` entry is created with: `action` = "assessment_completed", `entity_type` = "repository", `entity_id` = repository UUID, `user_id` = assessing user, `repo_id`, `project_id` (if applicable), `details` JSONB containing `{ score, grade, previous_score, previous_grade, delta }`, `ip_address`, and `created_at` timestamp. |
| **Priority** | P0 (MVP) |

---

**FR-029: Log System Events**

| Field | Value |
|-------|-------|
| **ID** | FR-029 |
| **Name** | Log System Events |
| **Description** | The system shall log repository syncs, project changes, and member changes. |
| **Input** | Event completion (sync, project create/update/delete, member add/remove/role change). |
| **Output/Behavior** | An `activity_log` entry is created for each event with appropriate `action` values: `repos_synced`, `project_created`, `project_updated`, `member_added`, `member_removed`, `member_role_changed`, `repo_assigned`, `repo_unassigned`. The `details` JSONB contains event-specific data (e.g., repos_added count for syncs, role for member changes). |
| **Priority** | P0 (MVP) |

---

**FR-030: Filter Activity Log**

| Field | Value |
|-------|-------|
| **ID** | FR-030 |
| **Name** | Filter Activity Log |
| **Description** | The system shall support filtering and pagination of the activity log. |
| **Input** | Filter parameters: `repo_id` (optional), `project_id` (optional), `action` (optional), `start_date` (optional), `end_date` (optional), `page` (default 1), `per_page` (default 20, max 100). |
| **Output/Behavior** | Returns a paginated list of activity log entries matching the filter criteria, ordered by `created_at` descending. Response includes `total_count`, `page`, `per_page`, and `total_pages` for pagination metadata. |
| **Priority** | P0 (MVP) |

---

### 3.2 Non-Functional Requirements

---

#### Security (NFR-001 through NFR-005)

**NFR-001: CSRF Protection**

| Field | Value |
|-------|-------|
| **ID** | NFR-001 |
| **Description** | The system shall enforce CSRF token validation on all mutation endpoints (POST, PUT, PATCH, DELETE). |
| **Verification** | Automated test confirms that mutation requests without a valid CSRF token receive a 403 response. |

---

**NFR-002: Rate Limiting**

| Field | Value |
|-------|-------|
| **ID** | NFR-002 |
| **Description** | The system shall enforce configurable rate limits per endpoint. Default: 100 requests per minute for general endpoints, 5 attempts per 15 minutes for authentication endpoints. |
| **Verification** | Automated test confirms that requests exceeding the rate limit receive a 429 response with `Retry-After` header. |

---

**NFR-003: Input Validation**

| Field | Value |
|-------|-------|
| **ID** | NFR-003 |
| **Description** | The system shall validate all user input on every route using express-validator (or equivalent schema validation library). Invalid input shall be rejected with a 400 response containing field-level error messages. |
| **Verification** | Automated tests for each endpoint confirm that malformed input is rejected. |

---

**NFR-004: SQL Injection Prevention**

| Field | Value |
|-------|-------|
| **ID** | NFR-004 |
| **Description** | The system shall use parameterized queries or prepared statements for all database access. No string concatenation shall be used to build SQL queries. |
| **Verification** | Code review and static analysis confirm no raw string interpolation in SQL queries. |

---

**NFR-005: XSS Prevention and Password Security**

| Field | Value |
|-------|-------|
| **ID** | NFR-005 |
| **Description** | The system shall sanitize all rendered user content and markdown with DOMPurify. Passwords shall be hashed with bcrypt using 12 salt rounds. JWT tokens shall be stored in httpOnly cookies (not localStorage). No secrets shall be hardcoded in source code. |
| **Verification** | Automated tests verify DOMPurify is applied to rendered content. Code review confirms no hardcoded secrets. bcrypt round count is verified in configuration. |

---

#### Performance (NFR-006 through NFR-008)

**NFR-006: Assessment Performance**

| Field | Value |
|-------|-------|
| **ID** | NFR-006 |
| **Description** | The system shall complete a full 27-check assessment in under 30 seconds for repositories with fewer than 1,000 files. |
| **Verification** | Performance test with a 900-file repository completes assessment within 30 seconds. |

---

**NFR-007: Dashboard Load Performance**

| Field | Value |
|-------|-------|
| **ID** | NFR-007 |
| **Description** | The dashboard page shall load and render within 2 seconds, including API data fetch. |
| **Verification** | Load test confirms dashboard API response under 500ms; frontend render under 1.5 seconds. |

---

**NFR-008: API Response Caching**

| Field | Value |
|-------|-------|
| **ID** | NFR-008 |
| **Description** | The system shall cache GitHub API responses with a 5-minute TTL to reduce API consumption and improve response times. The 95th percentile API response time shall be under 500ms. |
| **Verification** | Cache hit ratio measured. Repeated assessment within 5 minutes does not make redundant GitHub API calls. |

---

#### Architecture (NFR-009 through NFR-012)

**NFR-009: File Size Discipline**

| Field | Value |
|-------|-------|
| **ID** | NFR-009 |
| **Description** | No source file in the application shall exceed 300 lines. |
| **Verification** | CI pipeline check counts lines in all source files and fails if any exceeds 300. |

---

**NFR-010: Service Layer Pattern**

| Field | Value |
|-------|-------|
| **ID** | NFR-010 |
| **Description** | The system shall use a service layer pattern. Route handlers shall be thin (input validation, service call, response formatting). Business logic shall reside in service modules. |
| **Verification** | Code review confirms route handlers contain no database queries or business logic beyond validation and delegation. |

---

**NFR-011: Error Handling and Logging**

| Field | Value |
|-------|-------|
| **ID** | NFR-011 |
| **Description** | The system shall implement a custom error class hierarchy with a centralized error handler middleware. Structured logging via Pino shall be used throughout, with JSON format, request IDs, and configurable log levels. |
| **Verification** | All errors are caught by the centralized handler. Log output is valid JSON with request IDs. |

---

**NFR-012: Database Migrations**

| Field | Value |
|-------|-------|
| **ID** | NFR-012 |
| **Description** | The system shall manage database schema changes through versioned migration files using node-pg-migrate. `CREATE TABLE IF NOT EXISTS` patterns are prohibited. |
| **Verification** | All schema changes are represented as numbered migration files. Migration up and down operations are tested. |

---

#### Self-Assessment (NFR-013)

**NFR-013: Self-Assessment Score**

| Field | Value |
|-------|-------|
| **ID** | NFR-013 |
| **Description** | GitSensei v2 shall score 90% or higher (Black Belt) on its own 27-point quality assessment before v1.0 launch. All 27 checks shall pass. |
| **Verification** | The application is assessed using its own assessment engine. Score is recorded and verified to be at or above 90%. |

---

### 3.3 External Interface Requirements

---

**EIR-001: GitHub REST API v3**

| Field | Value |
|-------|-------|
| **ID** | EIR-001 |
| **Name** | GitHub REST API v3 Integration |
| **Description** | The system interfaces with GitHub REST API v3 for all repository data access. |

**Endpoints used:**

| Endpoint | Purpose |
|----------|---------|
| `GET /user` | Validate PAT, fetch authenticated user profile. |
| `GET /user/repos` | Sync all user-accessible repositories (paginated). |
| `GET /repos/{owner}/{repo}` | Fetch individual repository metadata. |
| `GET /repos/{owner}/{repo}/git/trees/{sha}?recursive=1` | Fetch full repository file tree. |
| `GET /repos/{owner}/{repo}/contents/{path}` | Fetch individual file contents (Base64). |
| `GET /repos/{owner}/{repo}/commits` | Fetch recent commit history. |
| `GET /repos/{owner}/{repo}/branches` | Fetch branch list. |
| `GET /repos/{owner}/{repo}/tags` | Fetch tag list. |
| `GET /repos/{owner}/{repo}/languages` | Fetch language breakdown. |

**Authentication:** OAuth token or PAT passed as `Authorization: Bearer {token}` header.

**Rate limit handling:** The system reads `X-RateLimit-Remaining` and `X-RateLimit-Reset` headers on every response. If remaining calls fall below 100, non-essential requests are deferred until the reset window. If a 403 rate limit response is received, the system waits until the reset time before retrying.

---

**EIR-002: Web Interface**

| Field | Value |
|-------|-------|
| **ID** | EIR-002 |
| **Name** | Web Interface (React SPA) |
| **Description** | The system provides a browser-based Single Page Application as the primary user interface. |

**Specifications:**

- **Framework:** React 18+ with Vite build tooling.
- **Routing:** Hash-based routing (`/#/dashboard`, `/#/repos`, etc.).
- **Responsive design:** Desktop-first layout, functional on tablet (1024px+). Not optimized for mobile.
- **Theming:** Dark and light theme support with user preference persistence.
- **State management:** React Context or lightweight state library (no Redux).
- **API communication:** Fetch API with centralized error handling and automatic token refresh on 401.

---

**EIR-003: Database**

| Field | Value |
|-------|-------|
| **ID** | EIR-003 |
| **Name** | PostgreSQL Database |
| **Description** | The system uses PostgreSQL as its sole data store. |

**Specifications:**

- **Version:** PostgreSQL 14+.
- **Connection pooling:** pg Pool with configurable min/max connections.
- **Primary keys:** UUID v4, generated by the application.
- **Timestamps:** All tables include `created_at` and `updated_at` columns with `DEFAULT NOW()` and trigger-based update.
- **JSONB columns:** Used for flexible data (`quality_details`, `coach_plan`, `details`, `tech_stack`).
- **Migrations:** Managed via node-pg-migrate with sequential numbering.
- **Indexes:** Created on all foreign key columns and frequently queried fields.

---

## 4. Appendices

### Appendix A: Database Schema

#### Table: `users`

| Column | Type | Constraints |
|--------|------|------------|
| `id` | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() |
| `email` | VARCHAR(255) | UNIQUE, NOT NULL |
| `password_hash` | VARCHAR(255) | NULL (null for OAuth-only users) |
| `first_name` | VARCHAR(100) | NOT NULL |
| `last_name` | VARCHAR(100) | NOT NULL |
| `role` | VARCHAR(20) | NOT NULL, DEFAULT 'user' |
| `github_id` | BIGINT | UNIQUE, NULL |
| `github_login` | VARCHAR(100) | NULL |
| `github_avatar` | TEXT | NULL |
| `github_token` | TEXT | NULL (encrypted at rest) |
| `is_active` | BOOLEAN | NOT NULL, DEFAULT true |
| `last_login` | TIMESTAMPTZ | NULL |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |

#### Table: `projects`

| Column | Type | Constraints |
|--------|------|------------|
| `id` | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() |
| `name` | VARCHAR(100) | NOT NULL |
| `slug` | VARCHAR(120) | UNIQUE, NOT NULL |
| `description` | TEXT | NULL |
| `status` | VARCHAR(20) | NOT NULL, DEFAULT 'active' |
| `tech_stack` | JSONB | DEFAULT '[]' |
| `created_by` | UUID | REFERENCES users(id), NOT NULL |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |

#### Table: `project_members`

| Column | Type | Constraints |
|--------|------|------------|
| `id` | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() |
| `project_id` | UUID | REFERENCES projects(id) ON DELETE CASCADE, NOT NULL |
| `user_id` | UUID | REFERENCES users(id) ON DELETE CASCADE, NOT NULL |
| `role` | VARCHAR(20) | NOT NULL, DEFAULT 'member' |
| `joined_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |
| | | UNIQUE(project_id, user_id) |

#### Table: `repositories`

| Column | Type | Constraints |
|--------|------|------------|
| `id` | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() |
| `project_id` | UUID | REFERENCES projects(id) ON DELETE SET NULL, NULL |
| `github_full_name` | VARCHAR(255) | UNIQUE, NOT NULL |
| `name` | VARCHAR(200) | NOT NULL |
| `owner` | VARCHAR(100) | NOT NULL |
| `description` | TEXT | NULL |
| `url` | TEXT | NOT NULL |
| `clone_url` | TEXT | NULL |
| `default_branch` | VARCHAR(100) | DEFAULT 'main' |
| `is_private` | BOOLEAN | NOT NULL, DEFAULT false |
| `language` | VARCHAR(50) | NULL |
| `stars` | INTEGER | DEFAULT 0 |
| `forks` | INTEGER | DEFAULT 0 |
| `open_issues` | INTEGER | DEFAULT 0 |
| `quality_score` | DECIMAL(5,2) | NULL |
| `quality_grade` | VARCHAR(10) | NULL |
| `quality_details` | JSONB | NULL |
| `last_assessed_at` | TIMESTAMPTZ | NULL |
| `last_synced_at` | TIMESTAMPTZ | NULL |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |

#### Table: `assessments`

| Column | Type | Constraints |
|--------|------|------------|
| `id` | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() |
| `repo_id` | UUID | REFERENCES repositories(id) ON DELETE CASCADE, NOT NULL |
| `score` | DECIMAL(5,2) | NOT NULL |
| `grade` | VARCHAR(10) | NOT NULL |
| `details` | JSONB | NULL |
| `coach_plan` | JSONB | NULL |
| `assessed_by` | UUID | REFERENCES users(id), NOT NULL |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |

#### Table: `quality_checks`

| Column | Type | Constraints |
|--------|------|------------|
| `id` | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() |
| `repo_id` | UUID | REFERENCES repositories(id) ON DELETE CASCADE, NOT NULL |
| `assessment_id` | UUID | REFERENCES assessments(id) ON DELETE CASCADE, NOT NULL |
| `check_key` | VARCHAR(50) | NOT NULL |
| `check_type` | VARCHAR(30) | NOT NULL |
| `check_name` | VARCHAR(100) | NOT NULL |
| `passed` | BOOLEAN | NOT NULL |
| `score` | DECIMAL(5,2) | NOT NULL, DEFAULT 0 |
| `max_score` | DECIMAL(5,2) | NOT NULL |
| `detail` | TEXT | NULL |
| `evidence` | TEXT | NULL |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |

#### Table: `activity_log`

| Column | Type | Constraints |
|--------|------|------------|
| `id` | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() |
| `project_id` | UUID | REFERENCES projects(id) ON DELETE SET NULL, NULL |
| `repo_id` | UUID | REFERENCES repositories(id) ON DELETE SET NULL, NULL |
| `user_id` | UUID | REFERENCES users(id) ON DELETE SET NULL, NULL |
| `action` | VARCHAR(50) | NOT NULL |
| `entity_type` | VARCHAR(30) | NULL |
| `entity_id` | UUID | NULL |
| `details` | JSONB | NULL |
| `ip_address` | INET | NULL |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |

**Indexes on `activity_log`:** `action`, `entity_type`, `repo_id`, `project_id`, `user_id`, `created_at DESC`.

#### Table: `settings`

| Column | Type | Constraints |
|--------|------|------------|
| `key` | VARCHAR(100) | PRIMARY KEY |
| `value` | TEXT | NULL |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |

---

### Appendix B: API Endpoint Catalog

All endpoints return JSON. Authentication is required unless noted. Error responses follow the format `{ "error": { "code": "ERROR_CODE", "message": "Human-readable message", "details": [] } }`.

#### Authentication

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| POST | `/api/auth/register` | Register with email and password | No |
| POST | `/api/auth/login` | Login with email and password | No |
| GET | `/api/auth/github` | Initiate GitHub OAuth flow | No |
| GET | `/api/auth/github/callback` | GitHub OAuth callback | No |
| POST | `/api/auth/github/connect` | Connect GitHub PAT to existing account | Yes |
| POST | `/api/auth/refresh` | Refresh JWT access token | No (refresh token required) |
| POST | `/api/auth/logout` | Logout and invalidate tokens | Yes |
| GET | `/api/auth/me` | Get current authenticated user | Yes |

#### Repositories

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| GET | `/api/repos` | List connected repositories (paginated) | Yes |
| GET | `/api/repos/:id` | Get repository details | Yes |
| POST | `/api/repos/sync` | Sync repositories from GitHub | Yes |
| POST | `/api/repos/:id/assess` | Run assessment on a single repository | Yes |
| GET | `/api/repos/:id/assessments` | List assessment history for a repository | Yes |
| GET | `/api/repos/:id/assessments/:assessmentId` | Get detailed assessment result | Yes |
| DELETE | `/api/repos/:id` | Disconnect repository (soft delete) | Yes |

#### Projects

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| GET | `/api/projects` | List all projects for authenticated user | Yes |
| POST | `/api/projects` | Create a new project | Yes |
| GET | `/api/projects/:id` | Get project details with aggregate metrics | Yes |
| PUT | `/api/projects/:id` | Update project name, description, tech stack | Yes |
| DELETE | `/api/projects/:id` | Delete project (repos are unassigned, not deleted) | Yes |
| POST | `/api/projects/:id/repos` | Assign a repository to the project | Yes |
| DELETE | `/api/projects/:id/repos/:repoId` | Unassign a repository from the project | Yes |
| GET | `/api/projects/:id/members` | List project members | Yes |
| POST | `/api/projects/:id/members` | Add a project member | Yes |
| PUT | `/api/projects/:id/members/:userId` | Update member role | Yes |
| DELETE | `/api/projects/:id/members/:userId` | Remove a project member | Yes |
| POST | `/api/projects/:id/assess` | Batch assess all project repos | Yes |

#### Dashboard

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| GET | `/api/dashboard` | Get dashboard overview metrics | Yes |
| GET | `/api/dashboard/activity` | Get recent activity feed | Yes |

#### Activity

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| GET | `/api/activity` | List activity log (paginated, filterable) | Yes |

#### Settings

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| GET | `/api/settings` | Get application settings | Yes |
| PUT | `/api/settings/:key` | Update a setting | Yes (admin) |

---

### Appendix C: Belt System Thresholds

| Belt | Score Range | Color (Hex) | Display Name | Icon | Meaning |
|------|------------|-------------|-------------|------|---------|
| White | 0 -- 19% | `#FFFFFF` | White Belt | `belt-white` | Starting out — minimal quality practices in place. |
| Yellow | 20 -- 39% | `#FFD700` | Yellow Belt | `belt-yellow` | Basic foundations in place — README, license, .gitignore present. |
| Green | 40 -- 59% | `#28A745` | Green Belt | `belt-green` | Solid practices with room for improvement — testing and CI started. |
| Brown | 60 -- 79% | `#8B4513` | Brown Belt | `belt-brown` | Strong quality culture — most checks passing, active testing and security. |
| Black | 80 -- 100% | `#000000` | Black Belt | `belt-black` | Excellence — practicing what you preach across all categories. |

**Score-to-belt mapping logic:**

```
if score >= 80 then "black"
else if score >= 60 then "brown"
else if score >= 40 then "green"
else if score >= 20 then "yellow"
else "white"
```

---

### Appendix D: Quality Check Catalog

All 27 checks with their key, name, category, weight, description, and content-level analysis approach.

#### Foundation (4 checks)

| # | Key | Name | Weight | Content-Level Analysis |
|---|-----|------|--------|----------------------|
| 1 | `readme_exists` | README Exists | 4 | Fetch `README.md` contents. Verify: file exists, contains 50+ words, has at least 2 Markdown headings (`#`). Evidence: word count and heading count. |
| 2 | `license_exists` | License Exists | 2 | Fetch `LICENSE` or `LICENSE.md` contents. Verify: file exists and contains a recognized license identifier (MIT, Apache-2.0, GPL, BSD, ISC, MPL). Evidence: detected license type. |
| 3 | `gitignore_exists` | .gitignore Exists | 2 | Fetch `.gitignore` contents. Verify: file exists and contains at least 3 non-comment, non-empty lines relevant to the detected language (e.g., `node_modules` for Node.js, `__pycache__` for Python). Evidence: line count and matched language patterns. |
| 4 | `directory_structure` | Organized Directory Structure | 3 | Analyze repo tree. Verify: source files are not all in root directory; identifiable structure directories exist (`src/`, `lib/`, `app/`, `pkg/`, `cmd/`, or framework-specific equivalents). Evidence: list of top-level directories. |

**Foundation total weight: 11**

#### Documentation (4 checks)

| # | Key | Name | Weight | Content-Level Analysis |
|---|-----|------|--------|----------------------|
| 5 | `contributing_guide` | Contributing Guide | 2 | Fetch `CONTRIBUTING.md` contents. Verify: file exists and contains contribution instructions (50+ words). Evidence: word count. |
| 6 | `changelog_maintained` | Changelog Maintained | 2 | Fetch `CHANGELOG.md` contents. Verify: file exists and contains dated entries (regex for date patterns like `YYYY-MM-DD` or version headers). Evidence: number of dated entries found. |
| 7 | `api_documentation` | API Documentation | 3 | Search for documentation files (`docs/`, `API.md`, Swagger/OpenAPI spec, JSDoc config). Verify: documentation content exists with endpoint or module descriptions. Evidence: files found and content summary. |
| 8 | `code_comments` | Code Comments | 2 | Sample up to 10 source files. Count comment lines (`//`, `/* */`, `#` for Python/Ruby). Verify: at least 5% of sampled lines are comments. Evidence: comment-to-code ratio. |

**Documentation total weight: 9**

#### Code Health (4 checks)

| # | Key | Name | Weight | Content-Level Analysis |
|---|-----|------|--------|----------------------|
| 9 | `linter_configured` | Linter Configured | 3 | Search for linter config files (`.eslintrc*`, `.pylintrc`, `.rubocop.yml`, `tslint.json`, `biome.json`). Fetch contents and verify: file contains rule definitions or extends a known config (not empty or minimal `{}`). Evidence: config file path and rule count or extends value. |
| 10 | `formatter_configured` | Formatter Configured | 2 | Search for formatter config files (`.prettierrc*`, `.editorconfig`, `biome.json`, `rustfmt.toml`). Verify: file exists with formatting settings. Evidence: config file path and key settings. |
| 11 | `no_large_files` | No Files Over 300 Lines | 4 | Analyze repo tree with file sizes. For files that appear large, fetch contents and count lines. Verify: no source file (excluding generated, vendor, lock files) exceeds 300 lines. Evidence: list of files exceeding limit (if any) or confirmation all are under limit. |
| 12 | `consistent_organization` | Consistent Code Organization | 3 | Analyze directory structure. Verify: code follows a recognizable pattern — feature-based (directories named by domain), layer-based (routes/, services/, models/), or framework convention. Evidence: detected pattern and directory listing. |

**Code Health total weight: 12**

#### Testing (4 checks)

| # | Key | Name | Weight | Content-Level Analysis |
|---|-----|------|--------|----------------------|
| 13 | `test_files_exist` | Test Files Exist | 4 | Search repo tree for test files matching patterns: `*.test.*`, `*.spec.*`, `test_*`, `*_test.*`, files in `__tests__/` or `tests/` or `test/` directories. Verify: at least one test file found. Evidence: count and paths of test files. |
| 14 | `tests_have_assertions` | Tests Contain Assertions | 5 | Fetch up to 5 test file contents. Search for assertion keywords: `expect(`, `assert(`, `assert.`, `.should`, `toBe`, `toEqual`, `toHaveBeenCalled`, `it(`, `describe(`, `test(`. Verify: assertion statements found in test files. Evidence: assertion count and sample matches. |
| 15 | `coverage_configured` | Test Coverage Configured | 3 | Search for coverage configuration: `jest.config.*` with `coverage` settings, `.nycrc`, `c8` in package.json scripts, `coverage` directory in `.gitignore`, `codecov.yml`, `.coveragerc`. Verify: coverage tooling is configured. Evidence: config file path and coverage settings. |
| 16 | `integration_tests` | Integration Tests Present | 4 | Search test files for patterns indicating integration tests: HTTP request calls (`supertest`, `request(app)`, `fetch`, `axios`), database operations, or files in directories named `integration/`, `e2e/`, `api/`. Verify: at least one integration test identified. Evidence: file paths and matched patterns. |

**Testing total weight: 16**

#### Security (4 checks)

| # | Key | Name | Weight | Content-Level Analysis |
|---|-----|------|--------|----------------------|
| 17 | `no_hardcoded_secrets` | No Hardcoded Secrets | 6 | Scan source files (excluding test fixtures, examples, and lock files) for patterns: API key formats (`[A-Za-z0-9]{20,}`assigned to variables named `*key*`, `*secret*`, `*token*`, `*password*`), `password = "..."`, `Bearer ey...`, AWS key patterns, private key headers. Verify: no matches found. Evidence: file paths and patterns matched (if any), or clean confirmation. |
| 18 | `dependency_scanning` | Dependency Scanning Configured | 3 | Search for: `.github/dependabot.yml`, `snyk` in dependencies, `npm audit` in CI scripts, `.snyk` file, `renovate.json`. Verify: at least one dependency scanning mechanism is configured. Evidence: config file path and type. |
| 19 | `input_validation` | Input Validation Evidence | 4 | Search `package.json` dependencies for validation libraries (`joi`, `zod`, `express-validator`, `yup`, `class-validator`). Search source files for validation function calls. Verify: validation library is present and used in source code. Evidence: library name and usage locations. |
| 20 | `security_headers` | Security Headers Configured | 3 | Search dependencies for `helmet`. Search source files for `helmet()` middleware usage or manual header setting (`X-Content-Type-Options`, `X-Frame-Options`, `Strict-Transport-Security`). Verify: security headers are configured. Evidence: middleware or header configuration location. |

**Security total weight: 16**

#### CI/CD (4 checks)

| # | Key | Name | Weight | Content-Level Analysis |
|---|-----|------|--------|----------------------|
| 21 | `ci_workflow_exists` | CI Workflow Exists | 4 | Search for CI config files: `.github/workflows/*.yml`, `.gitlab-ci.yml`, `Jenkinsfile`, `.circleci/config.yml`, `.travis.yml`. Verify: at least one CI configuration file exists with valid workflow definition. Evidence: file path and workflow name. |
| 22 | `ci_runs_linting` | CI Runs Linting | 3 | Fetch CI workflow file contents. Search for lint step: `eslint`, `lint`, `pylint`, `rubocop`, `biome check` in workflow steps or scripts. Verify: a linting step is identifiable. Evidence: step name and command. |
| 23 | `ci_runs_tests` | CI Runs Tests | 4 | Fetch CI workflow file contents. Search for test step: `jest`, `mocha`, `pytest`, `test`, `npm test`, `yarn test` in workflow steps or scripts. Verify: a testing step is identifiable. Evidence: step name and command. |
| 24 | `ci_runs_build` | CI Runs Build | 3 | Fetch CI workflow file contents. Search for build step: `build`, `compile`, `tsc`, `webpack`, `vite build`, `docker build` in workflow steps or scripts. Verify: a build step is identifiable. Evidence: step name and command. |

**CI/CD total weight: 14**

#### Community (3 checks)

| # | Key | Name | Weight | Content-Level Analysis |
|---|-----|------|--------|----------------------|
| 25 | `issue_template` | Issue Template Exists | 2 | Search for `.github/ISSUE_TEMPLATE/` directory or `.github/ISSUE_TEMPLATE.md`. Fetch contents. Verify: template exists with structured content (headings, form fields, or markdown sections). Evidence: file path and template sections. |
| 26 | `pr_template` | PR Template Exists | 2 | Search for `.github/PULL_REQUEST_TEMPLATE.md` or `.github/PULL_REQUEST_TEMPLATE/`. Fetch contents. Verify: template exists with structured content (checklist, sections, or review guidelines). Evidence: file path and template sections. |
| 27 | `code_of_conduct` | Code of Conduct | 2 | Fetch `CODE_OF_CONDUCT.md` contents. Verify: file exists and contains meaningful content (100+ words with enforcement and contact information). Evidence: word count and presence of enforcement section. |

**Community total weight: 6**

---

**Total weight across all 27 checks: 84**

**Weight distribution by category:**

| Category | Check Count | Total Weight | Percentage of Total |
|----------|-------------|-------------|-------------------|
| Foundation | 4 | 11 | 13.1% |
| Documentation | 4 | 9 | 10.7% |
| Code Health | 4 | 12 | 14.3% |
| Testing | 4 | 16 | 19.0% |
| Security | 4 | 16 | 19.0% |
| CI/CD | 4 | 14 | 16.7% |
| Community | 3 | 6 | 7.1% |
| **Total** | **27** | **84** | **100%** |

---

*This SRS is the authoritative requirements contract for GitSensei v2. Implementation shall conform to these specifications. Changes require a formal amendment reviewed and approved by all stakeholders.*
