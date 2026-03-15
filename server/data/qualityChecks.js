/**
 * Quality check definitions for the 27-point assessment.
 *
 * Each check has: name, category, weight, what, why, how.
 * Ported from the PHP prototype QualityAnalyzer.php.
 */

const CATEGORIES = [
  'foundation',
  'documentation',
  'code_health',
  'testing',
  'security',
  'cicd',
  'community',
];

const checks = {
  // === FOUNDATION ===
  gitignore: {
    name: '.gitignore',
    category: 'foundation',
    weight: 4,
    what: 'Checks if the repository has a .gitignore file with meaningful rules to exclude build artifacts, dependencies, and sensitive files.',
    why: 'Without .gitignore, temporary files, compiled code, and secrets can accidentally get committed, bloating the repo and creating security risks.',
    how: "Create a .gitignore file. Use gitignore.io or GitHub's templates for your language/framework.",
  },
  package_manager: {
    name: 'Package Manager',
    category: 'foundation',
    weight: 4,
    what: 'Checks for a dependency manifest (package.json, composer.json, requirements.txt, Cargo.toml, go.mod, etc.).',
    why: 'A package manifest declares dependencies explicitly, enabling reproducible builds and automated dependency management.',
    how: 'Initialize your package manager (npm init, composer init, pip freeze > requirements.txt, etc.).',
  },
  env_example: {
    name: 'Environment Template',
    category: 'foundation',
    weight: 3,
    what: 'Checks for .env.example, .env.sample, or .env.template file.',
    why: 'An env template documents required environment variables without exposing actual secrets, helping new developers set up quickly.',
    how: 'Create a .env.example file listing all required environment variables with placeholder values.',
  },
  code_structure: {
    name: 'Code Organization',
    category: 'foundation',
    weight: 3,
    what: 'Checks if code is organized into meaningful directories (src/, lib/, app/, components/, etc.) rather than dumped in the root.',
    why: 'Good directory structure makes code navigable, signals architectural thinking, and helps new contributors find things quickly.',
    how: 'Organize source code into directories by function: src/ for source, tests/ for tests, docs/ for documentation.',
  },
  lockfile: {
    name: 'Lock File',
    category: 'foundation',
    weight: 2,
    what: 'Checks for a dependency lock file (package-lock.json, yarn.lock, composer.lock, Pipfile.lock, Cargo.lock, go.sum).',
    why: 'Lock files pin exact dependency versions, ensuring everyone gets identical installs and preventing "works on my machine" issues.',
    how: "Run your package manager's install command to generate a lock file, then commit it.",
  },

  // === DOCUMENTATION ===
  readme_exists: {
    name: 'README Exists',
    category: 'documentation',
    weight: 5,
    what: 'Checks if the repository has a README file (README.md, README.rst, README.txt).',
    why: 'The README is the front door of your project. Without it, visitors have no idea what the project does or how to use it.',
    how: 'Create a README.md with at minimum: project name, description, installation steps, and usage examples.',
  },
  readme_quality: {
    name: 'README Quality',
    category: 'documentation',
    weight: 4,
    what: 'Checks if the README has substantial content (500+ characters) covering multiple sections.',
    why: 'A thin README is nearly as bad as none. Good documentation includes setup instructions, examples, and contribution guidelines.',
    how: 'Expand your README with sections: Description, Installation, Usage, Configuration, Contributing, License.',
  },
  description: {
    name: 'Repository Description',
    category: 'documentation',
    weight: 2,
    what: 'Checks if the GitHub repository has a description set.',
    why: "The description appears in search results and repo listings. It's the one-line pitch for your project.",
    how: 'Go to your repo on GitHub, click the gear icon next to "About", and add a description.',
  },
  license: {
    name: 'License File',
    category: 'documentation',
    weight: 3,
    what: 'Checks for a LICENSE or LICENCE file and identifies the license type.',
    why: 'Without a license, the code is technically "all rights reserved". Others legally cannot use, modify, or distribute your code.',
    how: 'Add a LICENSE file. GitHub can auto-generate one: go to Add File > Create New File > type "LICENSE" and choose a template.',
  },
  changelog: {
    name: 'Changelog',
    category: 'documentation',
    weight: 2,
    what: 'Checks for a CHANGELOG.md or CHANGES.md file.',
    why: 'A changelog tells users what changed between versions, helping them decide when to upgrade and what to watch out for.',
    how: 'Create a CHANGELOG.md following keepachangelog.com format. Group changes under Added, Changed, Fixed, Removed.',
  },
  contributing: {
    name: 'Contributing Guide',
    category: 'documentation',
    weight: 2,
    what: 'Checks for a CONTRIBUTING.md file or .github/CONTRIBUTING.md.',
    why: 'A contributing guide lowers the barrier for new contributors by explaining how to submit changes, run tests, and follow conventions.',
    how: 'Create CONTRIBUTING.md with: how to set up the dev environment, coding standards, PR process, and issue reporting guidelines.',
  },

  // === CODE HEALTH ===
  linter: {
    name: 'Linter / Formatter',
    category: 'code_health',
    weight: 4,
    what: 'Checks for linter or code formatter config (.eslintrc, .prettierrc, biome.json, etc.) with actual rules defined.',
    why: "Automated linting catches bugs, enforces consistent style, and reduces code review friction. It's one of the highest-ROI quality tools.",
    how: 'Set up a linter for your language: ESLint for JS/TS, Ruff/Black for Python, PHP-CS-Fixer for PHP, RuboCop for Ruby.',
  },
  editorconfig: {
    name: 'EditorConfig',
    category: 'code_health',
    weight: 1,
    what: 'Checks for a .editorconfig file.',
    why: 'EditorConfig ensures consistent indentation, line endings, and encoding across all editors and IDEs used by contributors.',
    how: 'Create a .editorconfig file specifying indent_style, indent_size, end_of_line, and charset for your project.',
  },
  file_hygiene: {
    name: 'File Hygiene',
    category: 'code_health',
    weight: 3,
    what: 'Checks that no junk files (.DS_Store, Thumbs.db, .idea/, *.log) are committed to the repository.',
    why: 'Committed binaries and junk files bloat the repo, slow clones, and can never truly be removed from git history.',
    how: 'Remove junk files with git rm --cached, add patterns to .gitignore, and consider git-lfs for large assets.',
  },
  commit_quality: {
    name: 'Commit Message Quality',
    category: 'code_health',
    weight: 3,
    what: 'Checks if recent commit messages are descriptive (not just "fix", "update", "wip") and follow conventions.',
    why: 'Good commit messages create a readable project history, make debugging with git bisect possible, and help reviewers understand changes.',
    how: 'Follow Conventional Commits (feat:, fix:, docs:) or write messages as "If applied, this commit will [your message]".',
  },
  no_large_files: {
    name: 'No Large Files',
    category: 'code_health',
    weight: 2,
    what: 'Checks that no individual files exceed 1MB in the repository tree.',
    why: "Large files in git slow down every clone and fetch operation. They accumulate in history and can't easily be removed.",
    how: 'Use Git LFS for large assets, host binaries externally, or add large file patterns to .gitignore.',
  },

  // === TESTING ===
  has_tests: {
    name: 'Test Suite',
    category: 'testing',
    weight: 6,
    what: 'Checks for test files with actual assertion statements (expect, assert, should).',
    why: 'Tests are the safety net that lets you refactor and add features with confidence. They catch regressions before users do.',
    how: "Create a tests/ directory and write at least a few unit tests for core functionality using your language's testing framework.",
  },
  test_in_ci: {
    name: 'Tests Run in CI',
    category: 'testing',
    weight: 4,
    what: 'Checks if CI config exists AND contains a test command (both must be present).',
    why: 'Having tests but not running them in CI means they can silently break. CI ensures every PR is tested before merge.',
    how: 'Add a test step to your CI workflow that runs your test suite on every push and pull request.',
  },
  type_checking: {
    name: 'Type Checking / Static Analysis',
    category: 'testing',
    weight: 2,
    what: 'Checks for type checking or static analysis config (tsconfig.json, mypy.ini, phpstan.neon, etc.).',
    why: 'Static analysis catches type errors, dead code, and potential bugs at compile/analysis time, before they reach production.',
    how: 'Add TypeScript for JS projects, mypy/pyright for Python, PHPStan for PHP, or equivalent for your language.',
  },

  // === SECURITY ===
  no_secrets: {
    name: 'No Committed Secrets',
    category: 'security',
    weight: 5,
    what: 'Scans filenames and file content for patterns that look like API keys, passwords, tokens, or private keys.',
    why: 'Committed secrets are the #1 cause of cloud breaches. Once in git history, secrets require rotation and history rewriting to fix.',
    how: 'Remove secrets from code, use environment variables, and add a pre-commit hook like gitleaks or detect-secrets.',
  },
  security_policy: {
    name: 'Security Policy',
    category: 'security',
    weight: 2,
    what: 'Checks for a SECURITY.md file or .github/SECURITY.md.',
    why: 'A security policy tells researchers how to responsibly disclose vulnerabilities instead of publishing them publicly.',
    how: 'Create SECURITY.md explaining how to report security issues, expected response time, and which versions are supported.',
  },
  dependency_audit: {
    name: 'Dependency Health',
    category: 'security',
    weight: 3,
    what: 'Checks for dependency audit config (Dependabot, Renovate, Snyk) in .github/dependabot.yml or renovate.json.',
    why: 'Outdated dependencies accumulate known vulnerabilities. Automated updates catch security patches early.',
    how: 'Enable GitHub Dependabot: create .github/dependabot.yml with update schedule for your package ecosystem.',
  },

  // === CI/CD ===
  ci_config: {
    name: 'CI/CD Pipeline',
    category: 'cicd',
    weight: 5,
    what: 'Checks for CI/CD configuration (.github/workflows/, .travis.yml, .circleci/, .gitlab-ci.yml, Jenkinsfile) with identifiable stages.',
    why: 'CI/CD automates testing, building, and deployment. It catches issues early and ensures consistent, repeatable releases.',
    how: 'Create .github/workflows/ci.yml with steps to install dependencies, lint, and run tests on push/PR.',
  },
  docker: {
    name: 'Docker Support',
    category: 'cicd',
    weight: 3,
    what: 'Checks for Dockerfile, docker-compose.yml, or .dockerignore.',
    why: 'Docker provides consistent environments across development, testing, and production, eliminating "works on my machine" problems.',
    how: 'Create a Dockerfile that builds your application, and a docker-compose.yml for local development with services.',
  },
  branch_strategy: {
    name: 'Branch Strategy',
    category: 'cicd',
    weight: 2,
    what: 'Checks if the repository uses multiple branches (not just main/master), indicating a branching strategy.',
    why: 'Feature branches enable parallel development, code review via PRs, and protect the main branch from untested changes.',
    how: 'Use feature branches: create branches for features/fixes, open PRs, require reviews before merging.',
  },

  // === COMMUNITY ===
  issues_enabled: {
    name: 'Issues Enabled',
    category: 'community',
    weight: 2,
    what: 'Checks if GitHub Issues are enabled for the repository.',
    why: 'Issues provide a structured way for users to report bugs, request features, and ask questions.',
    how: 'Go to repo Settings > Features and enable Issues.',
  },
  recent_activity: {
    name: 'Recent Activity',
    category: 'community',
    weight: 4,
    what: 'Checks if there have been commits within the last 90 days.',
    why: 'Active maintenance signals the project is alive. Stale repos may have unfixed bugs and security vulnerabilities.',
    how: 'Make regular commits, respond to issues, and update dependencies. Even small maintenance commits show the project is active.',
  },
  has_releases: {
    name: 'Release Tags',
    category: 'community',
    weight: 2,
    what: 'Checks if the repository has any git tags (indicating versioned releases).',
    why: 'Tags mark stable release points, enable semantic versioning, and let users pin to known-good versions.',
    how: "Create a release: git tag v1.0.0 && git push --tags, or use GitHub's Releases UI for a full release with notes.",
  },
  pr_template: {
    name: 'PR / Issue Templates',
    category: 'community',
    weight: 2,
    what: 'Checks for pull request or issue templates in .github/ directory.',
    why: 'Templates guide contributors to provide the right information, making issues easier to triage and PRs easier to review.',
    how: 'Create .github/PULL_REQUEST_TEMPLATE.md and .github/ISSUE_TEMPLATE/ with structured templates.',
  },
  topics: {
    name: 'Repository Topics',
    category: 'community',
    weight: 1,
    what: 'Checks if the repository has GitHub topics/tags set.',
    why: 'Topics improve discoverability, helping users find your project through GitHub search and Explore.',
    how: 'Go to your repo, click the gear icon next to "About", and add relevant topics (e.g., "react", "api", "cli").',
  },
};

const BELTS = {
  black: { min: 80, label: 'Black Belt', title: 'Master', color: '#e6edf3' },
  brown: { min: 60, label: 'Brown Belt', title: 'Expert', color: '#a0522d' },
  green: { min: 40, label: 'Green Belt', title: 'Practitioner', color: '#3fb950' },
  yellow: { min: 20, label: 'Yellow Belt', title: 'Apprentice', color: '#d29922' },
  white: { min: 0, label: 'White Belt', title: 'Beginner', color: '#8b949e' },
};

/**
 * Calculate the belt grade from a percentage score.
 */
function getBelt(percentage) {
  if (percentage >= 80) {
    return 'black';
  }
  if (percentage >= 60) {
    return 'brown';
  }
  if (percentage >= 40) {
    return 'green';
  }
  if (percentage >= 20) {
    return 'yellow';
  }
  return 'white';
}

/**
 * Get the total maximum weight across all checks.
 */
function getTotalWeight() {
  return Object.values(checks).reduce((sum, c) => sum + c.weight, 0);
}

module.exports = { checks, CATEGORIES, BELTS, getBelt, getTotalWeight };
