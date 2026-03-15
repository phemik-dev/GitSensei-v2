const { runFoundationChecks } = require('../../server/services/checks/foundation');
const {
  runDocumentationChecks,
  checkReadmeQuality,
} = require('../../server/services/checks/documentation');
const {
  runCodeHealthChecks,
  checkCommitQuality,
} = require('../../server/services/checks/codeHealth');
const { runTestingChecks } = require('../../server/services/checks/testing');

describe('Foundation Checks', () => {
  describe('gitignore', () => {
    it('should pass with 3+ rules', () => {
      const fileContents = { '.gitignore': 'node_modules\n.env\ndist\ncoverage\n' };
      const result = runFoundationChecks(['.gitignore'], ['.gitignore'], [], fileContents);
      expect(result.gitignore.passed).toBe(true);
      expect(result.gitignore.detail).toContain('4 rules');
    });

    it('should fail with empty .gitignore', () => {
      const fileContents = { '.gitignore': '# Just comments\n' };
      const result = runFoundationChecks(['.gitignore'], ['.gitignore'], [], fileContents);
      expect(result.gitignore.passed).toBe(false);
    });

    it('should fail when .gitignore is missing', () => {
      const result = runFoundationChecks([], [], [], {});
      expect(result.gitignore.passed).toBe(false);
    });

    it('should fail with fewer than 3 rules', () => {
      const fileContents = { '.gitignore': 'node_modules\n.env\n' };
      const result = runFoundationChecks(['.gitignore'], ['.gitignore'], [], fileContents);
      expect(result.gitignore.passed).toBe(false);
      expect(result.gitignore.detail).toContain('2 rule(s)');
    });
  });

  describe('package_manager', () => {
    it('should pass with package.json', () => {
      const result = runFoundationChecks(['package.json'], ['package.json'], [], {});
      expect(result.package_manager.passed).toBe(true);
    });

    it('should pass with composer.json', () => {
      const result = runFoundationChecks(['composer.json'], ['composer.json'], [], {});
      expect(result.package_manager.passed).toBe(true);
    });

    it('should fail without any manifest', () => {
      const result = runFoundationChecks(['index.js'], ['index.js'], [], {});
      expect(result.package_manager.passed).toBe(false);
    });
  });

  describe('code_structure', () => {
    it('should pass with src/ directory', () => {
      const files = ['src/index.js', 'package.json'];
      const result = runFoundationChecks(files, files, [], {});
      expect(result.code_structure.passed).toBe(true);
    });

    it('should fail with flat structure', () => {
      const files = ['index.js', 'utils.js', 'package.json'];
      const result = runFoundationChecks(files, files, [], {});
      expect(result.code_structure.passed).toBe(false);
    });
  });

  describe('lockfile', () => {
    it('should pass with package-lock.json', () => {
      const result = runFoundationChecks(['package-lock.json'], ['package-lock.json'], [], {});
      expect(result.lockfile.passed).toBe(true);
    });

    it('should pass with yarn.lock', () => {
      const result = runFoundationChecks(['yarn.lock'], ['yarn.lock'], [], {});
      expect(result.lockfile.passed).toBe(true);
    });
  });

  describe('env_example', () => {
    it('should pass with .env.example', () => {
      const result = runFoundationChecks(['.env.example'], ['.env.example'], [], {});
      expect(result.env_example.passed).toBe(true);
    });

    it('should fail without env template', () => {
      const result = runFoundationChecks([], [], [], {});
      expect(result.env_example.passed).toBe(false);
    });
  });
});

describe('Documentation Checks', () => {
  describe('readme_quality', () => {
    it('should score 5/5 for comprehensive README', () => {
      const readme = [
        '# My Project',
        '## Description',
        'A great project for doing things.',
        '## Installation',
        'Run `npm install` to get started.',
        '## Usage',
        '```javascript',
        'const app = require("app");',
        'app.start();',
        '```',
        '## Contributing',
        'Please read CONTRIBUTING.md.',
      ]
        .join('\n')
        .padEnd(600, ' more content');

      const result = checkReadmeQuality(readme);
      expect(result.passed).toBe(true);
    });

    it('should fail for minimal README', () => {
      const result = checkReadmeQuality('# Title\nShort.');
      expect(result.passed).toBe(false);
    });

    it('should fail for null content', () => {
      const result = checkReadmeQuality(null);
      expect(result.passed).toBe(false);
    });
  });

  describe('license', () => {
    it('should identify MIT license type', () => {
      const result = runDocumentationChecks(
        ['LICENSE'],
        ['license'],
        null,
        {},
        { LICENSE: 'MIT License\n\nCopyright 2024', license: 'MIT License\n\nCopyright 2024' },
      );
      expect(result.license.passed).toBe(true);
      expect(result.license.detail).toContain('MIT');
    });

    it('should fail without LICENSE file', () => {
      const result = runDocumentationChecks([], [], null, {}, {});
      expect(result.license.passed).toBe(false);
    });
  });

  describe('description', () => {
    it('should pass when repo has description', () => {
      const result = runDocumentationChecks([], [], null, { description: 'A great project' }, {});
      expect(result.description.passed).toBe(true);
    });

    it('should fail when repo has no description', () => {
      const result = runDocumentationChecks([], [], null, { description: '' }, {});
      expect(result.description.passed).toBe(false);
    });
  });
});

describe('Code Health Checks', () => {
  describe('commit_quality', () => {
    it('should pass with 60%+ descriptive commits', () => {
      const commits = [
        { commit: { message: 'feat: add user authentication' } },
        { commit: { message: 'fix: resolve database connection timeout' } },
        { commit: { message: 'docs: update README with setup instructions' } },
        { commit: { message: 'wip' } },
      ];
      const result = checkCommitQuality(commits);
      expect(result.passed).toBe(true);
      expect(result.detail).toContain('75%');
    });

    it('should fail with poor commit messages', () => {
      const commits = [
        { commit: { message: 'fix' } },
        { commit: { message: 'update' } },
        { commit: { message: 'wip' } },
        { commit: { message: 'stuff' } },
      ];
      const result = checkCommitQuality(commits);
      expect(result.passed).toBe(false);
    });

    it('should recognize conventional commits', () => {
      const commits = [
        { commit: { message: 'feat(auth): add OAuth login' } },
        { commit: { message: 'fix(db): handle null values' } },
        { commit: { message: 'chore: update dependencies' } },
      ];
      const result = checkCommitQuality(commits);
      expect(result.passed).toBe(true);
      expect(result.detail).toContain('conventional');
    });

    it('should fail with no commits', () => {
      const result = checkCommitQuality([]);
      expect(result.passed).toBe(false);
    });
  });

  describe('linter', () => {
    it('should pass with linter config containing rules', () => {
      const fileContents = {
        'eslint.config.js': 'module.exports = { rules: { semi: "error" } }',
      };
      const result = runCodeHealthChecks(
        ['eslint.config.js'],
        ['eslint.config.js'],
        [],
        [],
        fileContents,
      );
      expect(result.linter.passed).toBe(true);
      expect(result.linter.detail).toContain('rules');
    });

    it('should fail without any linter config', () => {
      const result = runCodeHealthChecks([], [], [], [], {});
      expect(result.linter.passed).toBe(false);
    });
  });

  describe('no_large_files', () => {
    it('should pass when all files are under 1MB', () => {
      const result = runCodeHealthChecks(['file.js'], ['file.js'], [500], [], {});
      expect(result.no_large_files.passed).toBe(true);
    });

    it('should fail when a file exceeds 1MB', () => {
      const result = runCodeHealthChecks(['big.bin'], ['big.bin'], [2 * 1024 * 1024], [], {});
      expect(result.no_large_files.passed).toBe(false);
    });
  });

  describe('file_hygiene', () => {
    it('should fail when .DS_Store is committed', () => {
      const result = runCodeHealthChecks(['.DS_Store'], ['.ds_store'], [], [], {});
      expect(result.file_hygiene.passed).toBe(false);
    });

    it('should pass with clean files', () => {
      const result = runCodeHealthChecks(['src/index.js'], ['src/index.js'], [], [], {});
      expect(result.file_hygiene.passed).toBe(true);
    });
  });
});

describe('Testing Checks', () => {
  describe('has_tests', () => {
    it('should pass with test files containing assertions', () => {
      const files = ['tests/unit/app.test.js'];
      const fileContents = { 'tests/unit/app.test.js': 'expect(result).toBe(true);' };
      const result = runTestingChecks(files, files, fileContents);
      expect(result.has_tests.passed).toBe(true);
      expect(result.has_tests.detail).toContain('with assertions');
    });

    it('should pass with test files even without readable content', () => {
      const files = ['tests/unit/app.test.js'];
      const result = runTestingChecks(files, files, {});
      expect(result.has_tests.passed).toBe(true);
    });

    it('should fail with no test files', () => {
      const result = runTestingChecks(['src/index.js'], ['src/index.js'], {});
      expect(result.has_tests.passed).toBe(false);
    });
  });

  describe('test_in_ci', () => {
    it('should pass when CI config has test command', () => {
      const files = ['.github/workflows/ci.yml'];
      const fileContents = {
        '.github/workflows/ci.yml': 'steps:\n  - run: npm test\n',
      };
      const result = runTestingChecks(files, files, fileContents);
      expect(result.test_in_ci.passed).toBe(true);
    });

    it('should fail without CI config', () => {
      const result = runTestingChecks([], [], {});
      expect(result.test_in_ci.passed).toBe(false);
    });
  });

  describe('type_checking', () => {
    it('should pass with tsconfig.json', () => {
      const files = ['tsconfig.json'];
      const result = runTestingChecks(files, files, {});
      expect(result.type_checking.passed).toBe(true);
    });
  });
});
