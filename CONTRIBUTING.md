# Contributing to GitSensei v2

Thank you for your interest in contributing to GitSensei. This document provides the guidelines and development setup needed to contribute effectively.

## Development Setup

### Prerequisites

- **Node.js** 18.0.0 or higher
- **PostgreSQL** 16 or higher
- **Git** 2.30 or higher

### Getting Started

1. Clone the repository:

```bash
git clone git@github.com:phemik-dev/GitSensei-v2.git
cd GitSensei-v2
```

2. Install dependencies:

```bash
npm install
```

3. Create your environment file:

```bash
cp .env.example .env
```

4. Edit `.env` and fill in the required values:
   - `DB_PASSWORD` — your local PostgreSQL password
   - `JWT_SECRET` — any random string (e.g., generate with `openssl rand -hex 32`)
   - `CSRF_SECRET` — any random string (e.g., generate with `openssl rand -hex 32`)

5. Set up the database:

```bash
createdb gitsensei
npm run migrate:up
```

6. Start the development server:

```bash
npm run dev
```

## Coding Standards

### Architecture (ADR-005)

- **Route handlers are thin.** They validate input, call a service, and return the response. No business logic in routes.
- **Services own business logic.** All database queries, API calls, and domain logic live in `server/services/`.
- **Services never import Express.** No `req` or `res` objects in service code.

### Error Handling (ADR-009)

- Use the custom error classes from `server/utils/errors.js` (e.g., `NotFoundError`, `ValidationError`).
- Throw errors instead of calling `res.status()` directly. The global error handler formats the response.

### Logging (ADR-007)

- Use the Pino logger from `server/utils/logger.js`. No `console.log` anywhere in production code.
- Use structured context: `logger.info({ repoId, score }, 'Assessment completed')`.

### File Size (ADR-006)

- No file may exceed 300 lines (excluding blank lines and comments).
- If a file approaches the limit, extract functions or modules into separate files.

### Configuration

- Never read `process.env` directly. Import `server/config/index.js` instead.
- New environment variables must be added to `.env.example` with a description.

## Pull Request Process

1. Create a feature branch from `develop`:

```bash
git checkout develop
git pull origin develop
git checkout -b feature/your-feature-name
```

2. Make your changes following the coding standards above.

3. Ensure all quality checks pass:

```bash
npm run lint        # ESLint — zero errors
npm run format:check # Prettier — consistent formatting
npm test            # Jest — all tests pass
```

4. Open a PR against `develop`. Fill out the PR template checklist completely.

5. Address all review comments before merging.

## Testing Guidance (ADR-010)

- **Write tests alongside your code**, not in a separate PR after the feature is done.
- **Unit tests** go in `tests/unit/` and test service logic and utilities.
- **Integration tests** go in `tests/integration/` and test API endpoints with supertest.
- Target 80% code coverage or higher.

## Commit Messages

Write descriptive commit messages that explain why the change was made, not just what changed.

Good: `Add rate limiting to auth endpoints to prevent brute force attacks`
Bad: `Update auth.js`

## Questions?

If you have questions about contributing, open a GitHub Issue with the question label or reach out to the development team.
