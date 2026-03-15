/**
 * Testing checks: has_tests, test_in_ci, type_checking.
 */

const TEST_PATTERNS = [
  /\.test\.[jt]sx?$/,
  /\.spec\.[jt]sx?$/,
  /_test\.go$/,
  /test_.*\.py$/,
  /.*_test\.py$/,
  /Test\.php$/,
  /Test\.java$/,
  /_spec\.rb$/,
];

const TEST_DIRS = ['tests/', 'test/', 'spec/', '__tests__/', 'testing/'];

const TEST_CONFIGS = [
  'jest.config.js',
  'jest.config.ts',
  'jest.config.mjs',
  'vitest.config.js',
  'vitest.config.ts',
  'phpunit.xml',
  'phpunit.xml.dist',
  'pytest.ini',
  'setup.cfg',
  'mocha.opts',
  '.mocharc.yml',
  '.mocharc.json',
  'karma.conf.js',
  'cypress.config.js',
  'playwright.config.js',
  'playwright.config.ts',
];

const ASSERTION_PATTERNS = [
  /expect\s*\(/,
  /assert\s*[\.(]/,
  /\.should\s*[\.(]/,
  /\.to\.\w+/,
  /\.toBe\s*\(/,
  /\.toEqual\s*\(/,
  /\.toHaveProperty\s*\(/,
  /assertEqual/,
  /assertTrue/,
  /assertFalse/,
  /verify\s*\(/,
];

const CI_TEST_PATTERNS = [
  /npm\s+test/,
  /npm\s+run\s+test/,
  /yarn\s+test/,
  /pnpm\s+test/,
  /jest/,
  /vitest/,
  /pytest/,
  /phpunit/,
  /rspec/,
  /go\s+test/,
  /cargo\s+test/,
  /mvn\s+test/,
  /gradle\s+test/,
  /npx\s+jest/,
];

const TYPE_CHECK_FILES = [
  'tsconfig.json',
  'tsconfig.base.json',
  'jsconfig.json',
  'mypy.ini',
  'pyright.json',
  'pyrightconfig.json',
  '.mypy.ini',
  'phpstan.neon',
  'phpstan.neon.dist',
  '.pylintrc',
  'flow-typed',
  '.flowconfig',
];

function runTestingChecks(files, filesLower, fileContents) {
  const results = {};

  results.has_tests = checkHasTests(files, filesLower, fileContents);
  results.test_in_ci = checkTestInCi(filesLower, fileContents);
  results.type_checking = checkTypeChecking(filesLower);

  return results;
}

function checkHasTests(files, filesLower, fileContents) {
  // Find test files
  const testFiles = files.filter(
    (f) =>
      TEST_PATTERNS.some((p) => p.test(f)) || TEST_DIRS.some((d) => f.toLowerCase().startsWith(d)),
  );

  // Check for test config files
  const testConfigs = TEST_CONFIGS.filter((c) => filesLower.includes(c.toLowerCase()));

  if (testFiles.length === 0 && testConfigs.length === 0) {
    return { passed: false, detail: 'No test files or test configuration found', evidence: '' };
  }

  // Verify assertions in test file content
  let filesWithAssertions = 0;
  for (const tf of testFiles) {
    const content = fileContents[tf] || '';
    if (content && ASSERTION_PATTERNS.some((p) => p.test(content))) {
      filesWithAssertions++;
    }
  }

  const hasRealTests = filesWithAssertions > 0 || testFiles.length > 0;

  return {
    passed: hasRealTests,
    detail: `${testFiles.length} test files found${filesWithAssertions > 0 ? `, ${filesWithAssertions} with assertions` : ''}`,
    evidence: `${testFiles.slice(0, 5).join(', ')}${testConfigs.length > 0 ? ` + ${testConfigs.join(', ')}` : ''}`,
  };
}

function checkTestInCi(filesLower, fileContents) {
  // Find CI config files
  const ciFiles = filesLower.filter(
    (f) =>
      f.startsWith('.github/workflows/') ||
      f === '.travis.yml' ||
      f.startsWith('.circleci/') ||
      f === '.gitlab-ci.yml' ||
      f === 'jenkinsfile',
  );

  if (ciFiles.length === 0) {
    return { passed: false, detail: 'No CI configuration found to run tests', evidence: '' };
  }

  // Check if any CI config contains test commands
  for (const ciFile of ciFiles) {
    const content = fileContents[ciFile] || '';
    if (content && CI_TEST_PATTERNS.some((p) => p.test(content))) {
      return {
        passed: true,
        detail: `Tests configured in CI: ${ciFile}`,
        evidence: ciFile,
      };
    }
  }

  return {
    passed: false,
    detail: 'CI config exists but no test step detected',
    evidence: ciFiles.join(', '),
  };
}

function checkTypeChecking(filesLower) {
  const found = TYPE_CHECK_FILES.filter((f) => filesLower.includes(f.toLowerCase()));
  if (found.length === 0) {
    return {
      passed: false,
      detail: 'No type checking or static analysis configuration found',
      evidence: '',
    };
  }
  return {
    passed: true,
    detail: `Type checking configured: ${found.join(', ')}`,
    evidence: found.join(', '),
  };
}

module.exports = { runTestingChecks };
