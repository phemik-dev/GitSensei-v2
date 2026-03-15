# GitSensei v2

Enterprise code quality platform — assess, coach, improve.

GitSensei coaches development teams through a structured belt-grading system with automated 27-point quality assessments. Connect your GitHub repositories, receive an objective quality score mapped to a martial-arts belt grade (White through Black), and follow a prioritized coaching plan to improve.

## Tech Stack

- **Backend:** Node.js 18+, Express 5, PostgreSQL 16
- **Frontend:** React with Vite (Phase 2+)
- **Testing:** Jest, Supertest
- **CI/CD:** GitHub Actions
- **Logging:** Pino (structured JSON)
- **Containerization:** Docker, Docker Compose

## Quick Start

### Prerequisites

- Node.js 18.0.0 or higher
- PostgreSQL 16 or higher
- Git

### Setup

```bash
# Clone the repository
git clone git@github.com:phemik-dev/GitSensei-v2.git
cd GitSensei-v2

# Install dependencies
npm install

# Create environment file
cp .env.example .env
# Edit .env and fill in DB_PASSWORD, JWT_SECRET, and CSRF_SECRET

# Create the database
createdb gitsensei

# Run database migrations
npm run migrate:up

# Start the development server
npm run dev
```

### Docker Setup

```bash
# Start app and PostgreSQL with Docker Compose
docker compose up -d

# The API is available at http://localhost:3000
# Health check: http://localhost:3000/api/health
```

## Development Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start server with file watching |
| `npm start` | Start server (production) |
| `npm test` | Run all tests |
| `npm run test:coverage` | Run tests with coverage report |
| `npm run lint` | Check for linting errors |
| `npm run lint:fix` | Auto-fix linting errors |
| `npm run format` | Format code with Prettier |
| `npm run format:check` | Check code formatting |
| `npm run migrate:up` | Run database migrations |
| `npm run migrate:down` | Rollback last migration |

## Architecture

GitSensei follows a service layer architecture (see [ADR-005](docs/ADR.md#adr-005-service-layer-architecture)):

```
server/
├── index.js             # Express app setup and middleware
├── config/              # Environment configuration
├── db/                  # PostgreSQL pool and migrations
├── middleware/           # Auth, validation, rate limiting, error handling
├── routes/              # Thin HTTP handlers (one per resource)
├── services/            # Business logic (no HTTP dependencies)
├── utils/               # Errors, logger, cache, query helpers
└── data/                # Static data definitions (quality checks)
```

Key architectural decisions are documented in [docs/ADR.md](docs/ADR.md). The full engineering plan is in [docs/ENGINEERING_PLAN.md](docs/ENGINEERING_PLAN.md).

## Quality

GitSensei practices what it preaches. The project targets a 90%+ score on its own 27-point quality assessment (Black Belt). See the [Quality Framework](docs/QUALITY_FRAMEWORK.md) for details.

Current quality gates enforced on every commit:
- ESLint with strict rules (no console.log, no unused vars, no var, require-await)
- Prettier formatting verification
- Jest test suite with 80% coverage target
- No file over 300 lines

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development setup, coding standards, and the PR process.

## Security

See [SECURITY.md](SECURITY.md) for vulnerability reporting and security measures.

## License

[MIT](LICENSE) -- Copyright (c) 2026 AI BizHive
