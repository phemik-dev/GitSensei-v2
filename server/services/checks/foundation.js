/**
 * Foundation checks: gitignore, package_manager, env_example, code_structure, lockfile.
 */

const PACKAGE_MANIFESTS = [
  'package.json',
  'composer.json',
  'requirements.txt',
  'setup.py',
  'pyproject.toml',
  'Cargo.toml',
  'go.mod',
  'Gemfile',
  'pom.xml',
  'build.gradle',
  'build.gradle.kts',
  'mix.exs',
  'Pipfile',
];

const LOCK_FILES = [
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'composer.lock',
  'Pipfile.lock',
  'Cargo.lock',
  'go.sum',
  'Gemfile.lock',
  'poetry.lock',
];

const ENV_TEMPLATES = ['.env.example', '.env.sample', '.env.template', 'env.example', 'env.sample'];

const SOURCE_DIRS = [
  'src',
  'lib',
  'app',
  'server',
  'client',
  'components',
  'pages',
  'modules',
  'packages',
  'internal',
  'cmd',
  'pkg',
];

function runFoundationChecks(files, filesLower, fileSizes, fileContents) {
  const results = {};

  // gitignore: exists AND has 3+ meaningful rules
  results.gitignore = checkGitignore(filesLower, fileContents);

  // package_manager: check for manifest file
  results.package_manager = checkPackageManager(filesLower);

  // env_example: check for env template
  results.env_example = checkEnvExample(filesLower);

  // code_structure: organized directories
  results.code_structure = checkCodeStructure(files);

  // lockfile: dependency lock file exists
  results.lockfile = checkLockfile(filesLower);

  return results;
}

function checkGitignore(filesLower, fileContents) {
  const hasFile = filesLower.includes('.gitignore');
  if (!hasFile) {
    return { passed: false, detail: 'No .gitignore file found', evidence: '' };
  }

  const content = fileContents['.gitignore'] || '';
  const rules = content
    .split('\n')
    .filter((line) => line.trim() && !line.trim().startsWith('#'))
    .map((line) => line.trim());

  if (rules.length < 3) {
    return {
      passed: false,
      detail: `.gitignore exists but only has ${rules.length} rule(s) — needs at least 3 meaningful rules`,
      evidence: `.gitignore: ${rules.length} rules`,
    };
  }

  return {
    passed: true,
    detail: `.gitignore has ${rules.length} rules`,
    evidence: rules.slice(0, 5).join(', '),
  };
}

function checkPackageManager(filesLower) {
  const found = PACKAGE_MANIFESTS.filter((m) => filesLower.includes(m.toLowerCase()));
  if (found.length === 0) {
    return { passed: false, detail: 'No package manifest found', evidence: '' };
  }
  return {
    passed: true,
    detail: `Package manifest found: ${found.join(', ')}`,
    evidence: found.join(', '),
  };
}

function checkEnvExample(filesLower) {
  const found = ENV_TEMPLATES.find((t) => filesLower.includes(t.toLowerCase()));
  if (!found) {
    return { passed: false, detail: 'No environment template file found', evidence: '' };
  }
  return { passed: true, detail: `Environment template found: ${found}`, evidence: found };
}

function checkCodeStructure(files) {
  const topDirs = new Set();
  for (const f of files) {
    const parts = f.split('/');
    if (parts.length > 1) {
      topDirs.add(parts[0].toLowerCase());
    }
  }

  const sourceDirs = SOURCE_DIRS.filter((d) => topDirs.has(d));
  if (sourceDirs.length === 0) {
    return {
      passed: false,
      detail: 'No organized source directories found (src/, lib/, app/, etc.)',
      evidence: `Top-level dirs: ${[...topDirs].slice(0, 10).join(', ')}`,
    };
  }

  return {
    passed: true,
    detail: `Organized directories: ${sourceDirs.join(', ')}`,
    evidence: sourceDirs.join(', '),
  };
}

function checkLockfile(filesLower) {
  const found = LOCK_FILES.find((l) => filesLower.includes(l.toLowerCase()));
  if (!found) {
    return { passed: false, detail: 'No dependency lock file found', evidence: '' };
  }
  return { passed: true, detail: `Lock file found: ${found}`, evidence: found };
}

module.exports = { runFoundationChecks };
