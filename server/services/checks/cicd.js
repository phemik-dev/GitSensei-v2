/**
 * CI/CD checks: ci_config, docker, branch_strategy.
 */

const CI_CONFIGS = [
  { pattern: '.github/workflows/', name: 'GitHub Actions' },
  { pattern: '.travis.yml', name: 'Travis CI' },
  { pattern: '.circleci/', name: 'CircleCI' },
  { pattern: '.gitlab-ci.yml', name: 'GitLab CI' },
  { pattern: 'jenkinsfile', name: 'Jenkins' },
  { pattern: 'azure-pipelines.yml', name: 'Azure Pipelines' },
  { pattern: 'bitbucket-pipelines.yml', name: 'Bitbucket Pipelines' },
  { pattern: '.buildkite/', name: 'Buildkite' },
];

const CI_STAGES = [
  { pattern: /lint|eslint|prettier|rubocop|flake8|ruff/i, name: 'lint' },
  { pattern: /test|jest|pytest|phpunit|rspec|vitest|mocha/i, name: 'test' },
  { pattern: /build|compile|tsc|webpack|vite|esbuild/i, name: 'build' },
  { pattern: /deploy|release|publish|push/i, name: 'deploy' },
];

const DOCKER_FILES = [
  'dockerfile',
  'docker-compose.yml',
  'docker-compose.yaml',
  'compose.yml',
  'compose.yaml',
  '.dockerignore',
];

function runCicdChecks(files, filesLower, fileContents, branches) {
  const results = {};

  results.ci_config = checkCiConfig(filesLower, fileContents);
  results.docker = checkDocker(filesLower);
  results.branch_strategy = checkBranchStrategy(branches);

  return results;
}

function checkCiConfig(filesLower, fileContents) {
  const foundCi = [];

  for (const ci of CI_CONFIGS) {
    const match = filesLower.find((f) =>
      ci.pattern.endsWith('/') ? f.startsWith(ci.pattern) : f === ci.pattern.toLowerCase(),
    );
    if (match) {
      foundCi.push({ ...ci, file: match });
    }
  }

  if (foundCi.length === 0) {
    return { passed: false, detail: 'No CI/CD configuration found', evidence: '' };
  }

  // Identify stages in CI config content
  const detectedStages = new Set();
  for (const ci of foundCi) {
    const content = fileContents[ci.file] || '';
    if (content) {
      for (const stage of CI_STAGES) {
        if (stage.pattern.test(content)) {
          detectedStages.add(stage.name);
        }
      }
    }
    // Also check other workflow files
    for (const [path, c] of Object.entries(fileContents)) {
      if (path.startsWith('.github/workflows/') && c) {
        for (const stage of CI_STAGES) {
          if (stage.pattern.test(c)) {
            detectedStages.add(stage.name);
          }
        }
      }
    }
  }

  const ciNames = foundCi.map((c) => c.name).join(', ');
  const stages = [...detectedStages];

  return {
    passed: true,
    detail: `CI/CD found: ${ciNames}${stages.length > 0 ? ` with stages: ${stages.join(', ')}` : ''}`,
    evidence: `${ciNames}${stages.length > 0 ? ` [${stages.join(', ')}]` : ''}`,
  };
}

function checkDocker(filesLower) {
  const found = DOCKER_FILES.filter((d) => filesLower.includes(d));
  if (found.length === 0) {
    return { passed: false, detail: 'No Docker configuration found', evidence: '' };
  }
  return {
    passed: true,
    detail: `Docker support found: ${found.join(', ')}`,
    evidence: found.join(', '),
  };
}

function checkBranchStrategy(branches) {
  if (!branches || branches.length <= 1) {
    return {
      passed: false,
      detail: `Only ${branches?.length || 0} branch(es) found — no branching strategy detected`,
      evidence: branches?.map((b) => b.name).join(', ') || 'none',
    };
  }

  const branchNames = branches.map((b) => b.name);
  return {
    passed: true,
    detail: `${branches.length} branches found, indicating a branching strategy`,
    evidence: branchNames.slice(0, 5).join(', '),
  };
}

module.exports = { runCicdChecks };
