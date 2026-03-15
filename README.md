# GitSensei v2

Enterprise code quality platform — assess, coach, improve.

GitSensei coaches development teams through a structured belt-grading system with automated 30-point quality assessments. Connect your GitHub repositories, receive an objective quality score mapped to a martial-arts belt grade (White through Black), and follow a prioritized coaching plan to improve.

## Features (v1.0)

1. **Authentication** — Email/password registration and login with JWT sessions in httpOnly cookies. Password policy enforces 12+ characters, mixed case, numbers, and special characters.
2. **GitHub Integration** — Connect a GitHub personal access token to sync repositories. Full API client with in-memory caching (5-minute TTL) and pagination support.
3. **Quality Assessment** — 30-point automated assessment across 7 categories (foundation, documentation, code health, testing, security, CI/CD, community) with content-level analysis.
4. **Belt Grading** — Weighted scoring mapped to martial-arts belts: White (0-19%), Yellow (20-39%), Green (40-59%), Brown (60-79%), Black (80-100%).
5. **Coach Plans** — Prioritized improvement recommendations: quick wins (low effort, high impact), high-impact items, and a structured training path.
6. **Projects** — Container for grouping repositories with team member management, role-aware listing, and slug-based identification.
7. **Dashboard** — Aggregate statistics: repository and project counts, score distributions, grade breakdowns, language distributions, and recent activity.
8. **Activity Logging** — Audit trail for assessments, syncs, and deletions. Fire-and-forget pattern ensures logging never blocks main operations.
9. **Security** — CSRF protection (double-submit cookie), rate limiting (API-wide and auth-specific), Helmet headers, input validation on all endpoints.

## Tech Stack

- **Runtime:** Node.js 18+, Express 5
- **Database:** PostgreSQL 16
- **Testing:** Jest 30, Supertest
- **CI/CD:** GitHub Actions (lint + test with PostgreSQL service)
- **Logging:** Pino (structured JSON)
- **Containerization:** Docker, Docker Compose

## Quick Start

### Prerequisites

- Node.js 18.0.0 or higher
- PostgreSQL 16 or higher
- Git

### Setup

```bash
git clone git@github.com:phemik-dev/GitSensei-v2.git
cd GitSensei-v2
npm install
cp .env.example .env
# Edit .env: set DB_PASSWORD, JWT_SECRET, CSRF_SECRET
createdb gitsensei
npm run migrate:up
npm run dev
```

### Docker Setup

```bash
docker compose up -d
# API: http://localhost:3000
# Health check: http://localhost:3000/api/health
```

## API Reference

### Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | No | Register with email, password, first_name |
| POST | `/api/auth/login` | No | Login with email and password |
| POST | `/api/auth/logout` | No | Clear session cookie |
| GET | `/api/auth/me` | Yes | Get current user profile |
| PUT | `/api/auth/profile` | Yes | Update first_name, last_name |
| GET | `/api/auth/csrf-token` | No | Get CSRF token (set as cookie) |
| POST | `/api/auth/github/connect` | Yes | Connect GitHub PAT to account |

### Repositories (`/api/repos`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/repos/sync` | Yes | Sync repositories from GitHub |
| GET | `/api/repos` | Yes | List repos (filter: search, language, quality_grade) |
| GET | `/api/repos/:id` | Yes | Get repository by ID |
| DELETE | `/api/repos/:id` | Yes | Delete a repository |
| POST | `/api/repos/:id/project` | Yes | Assign repository to a project |

### Quality Assessment (`/api/quality`, `/api/repos/:id`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/quality/belts` | No | List all belt definitions and thresholds |
| POST | `/api/repos/:id/assess` | Yes | Run quality assessment on a repository |
| GET | `/api/repos/:id/quality` | Yes | Get latest assessment result |
| GET | `/api/repos/:id/quality/history` | Yes | Get assessment history |
| GET | `/api/repos/:id/coach` | Yes | Get coaching plan for a repository |

### Projects (`/api/projects`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/projects` | Yes | List projects (role-aware) |
| POST | `/api/projects` | Yes | Create a project |
| GET | `/api/projects/:id` | Yes | Get project with members and repos |
| PUT | `/api/projects/:id` | Yes | Update project details |
| POST | `/api/projects/:id/members` | Yes | Add a member to a project |
| DELETE | `/api/projects/:id/members/:userId` | Yes | Remove a member |

### Activity (`/api/activity`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/activity` | Yes | List activity log (filter: project_id, repo_id, limit) |

### Dashboard (`/api/dashboard`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/dashboard` | Yes | Aggregate stats (counts, scores, distributions) |

### Utility

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/health` | No | Health check |
| POST | `/api/cache/clear` | Yes | Clear API cache |

**Total: 24 endpoints**

## Architecture

```
server/
├── index.js                  # Express app setup and middleware
├── config/index.js           # Environment configuration
├── db/index.js               # PostgreSQL pool and migrations
├── data/qualityChecks.js     # 30 quality check definitions + belt thresholds
├── middleware/
│   ├── auth.js               # JWT authenticate + role authorize
│   ├── csrf.js               # Double-submit cookie CSRF protection
│   ├── errorHandler.js       # Global async error handler
│   ├── rateLimiter.js        # API-wide and auth-specific rate limits
│   └── validate.js           # express-validator result handler
├── routes/
│   ├── auth.js               # Authentication endpoints
│   ├── repos.js              # Repository CRUD + sync
│   ├── quality.js            # Assessment + coach plan endpoints
│   ├── projects.js           # Project CRUD + member management
│   ├── activity.js           # Activity log listing
│   └── dashboard.js          # Aggregate statistics
├── services/
│   ├── authService.js        # Registration, login, JWT, GitHub connect
│   ├── repoService.js        # Sync, list, get, delete repositories
│   ├── githubService.js      # GitHub API client with caching
│   ├── assessmentService.js  # Run assessments, store results, coach plans
│   ├── qualityAnalyzer.js    # Orchestrates all quality checks
│   ├── coachPlanGenerator.js # Generates prioritized improvement plans
│   ├── repoDnaBuilder.js     # Detects project type, frameworks, languages
│   ├── projectService.js     # Project CRUD, members, repo assignment
│   ├── activityService.js    # Activity logging and listing
│   ├── dashboardService.js   # Aggregate dashboard queries
│   └── checks/               # Quality check runners by category
│       ├── foundation.js     # gitignore, package manager, lockfile, etc.
│       ├── documentation.js  # README, changelog, contributing, etc.
│       ├── codeHealth.js     # Linter, editorconfig, file hygiene, etc.
│       ├── testing.js        # Test existence, test in CI
│       ├── security.js       # Secrets, security policy, dependency audit
│       ├── cicd.js           # CI config, Docker, type checking
│       └── community.js      # Issues, PR templates, topics, releases
└── utils/
    ├── errors.js             # AppError hierarchy (7 custom error classes)
    ├── logger.js             # Pino structured logging
    └── cache.js              # node-cache wrapper with pattern invalidation
```

Routes are thin HTTP handlers. All business logic lives in services. Services never import Express. See [ADR-005](docs/ADR.md).

## Belt System

| Belt | Score Range | Description |
|------|-------------|-------------|
| White | 0 - 19% | No engineering practices detected |
| Yellow | 20 - 39% | Basic project setup |
| Green | 40 - 59% | Moderate engineering practices |
| Brown | 60 - 79% | Strong engineering practices |
| Black | 80 - 100% | Excellent engineering practices |

Assessments evaluate 30 checks across 7 categories, each with a weight from 1-6. The weighted score determines the belt grade.

## Development Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start server with file watching |
| `npm start` | Start server (production) |
| `npm test` | Run all tests (380 tests, 16 suites) |
| `npm run test:coverage` | Run tests with coverage report |
| `npm run lint` | Check for linting errors |
| `npm run lint:fix` | Auto-fix linting errors |
| `npm run format` | Format code with Prettier |
| `npm run format:check` | Check code formatting |
| `npm run migrate:up` | Run database migrations |
| `npm run migrate:down` | Rollback last migration |

## Environment Variables

All configuration is via environment variables. Copy `.env.example` to `.env` and set values. Required variables:

- `DB_PASSWORD` — PostgreSQL password
- `JWT_SECRET` — JWT signing secret
- `CSRF_SECRET` — CSRF token signing secret

Optional variables include database host/port/name, GitHub OAuth credentials, CORS origin, log level, and cache TTL. See [.env.example](.env.example) for the full list with descriptions.

## Quality

GitSensei practices what it preaches. This repository scores 90%+ on its own 30-point quality assessment (Black Belt). Quality gates enforced on every commit:

- ESLint with strict rules (no console.log, no unused vars, no var, require-await, 300-line max)
- Prettier formatting verification
- Jest test suite (380 tests across 16 suites)
- GitHub Actions CI with PostgreSQL service container

See [Quality Framework](docs/QUALITY_FRAMEWORK.md) for the full methodology.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development setup, coding standards, and the PR process.

## Security

See [SECURITY.md](SECURITY.md) for vulnerability reporting and security measures.

## License

[MIT](LICENSE) -- Copyright (c) 2026 AI BizHive
