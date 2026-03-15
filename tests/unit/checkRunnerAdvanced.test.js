const { runSecurityChecks, checkNoSecrets } = require('../../server/services/checks/security');
const { runCicdChecks } = require('../../server/services/checks/cicd');
const { runCommunityChecks } = require('../../server/services/checks/community');

describe('Security Checks', () => {
  describe('no_secrets', () => {
    it('should pass with clean codebase', () => {
      const result = checkNoSecrets(['src/index.js'], ['src/index.js'], {
        'src/index.js': 'const port = 3000;',
      });
      expect(result.passed).toBe(true);
    });

    it('should fail when API key pattern found in content', () => {
      const result = checkNoSecrets(['src/config.js'], ['src/config.js'], {
        'src/config.js': 'const api_key = "sk-abc123def456ghi789jkl012mno345pqr678"',
      });
      expect(result.passed).toBe(false);
    });

    it('should fail when .env file is committed', () => {
      const result = checkNoSecrets(['.env'], ['.env'], {});
      expect(result.passed).toBe(false);
    });

    it('should flag private key files', () => {
      const result = checkNoSecrets(['keys/server.pem'], ['keys/server.pem'], {});
      expect(result.passed).toBe(false);
    });

    it('should skip test fixtures', () => {
      const result = checkNoSecrets(['test/fixtures/sample.pem'], ['test/fixtures/sample.pem'], {});
      expect(result.passed).toBe(true);
    });

    it('should detect GitHub tokens in content', () => {
      const result = checkNoSecrets(['src/api.js'], ['src/api.js'], {
        'src/api.js': 'const token = "ghp_ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghij";',
      });
      expect(result.passed).toBe(false);
    });

    it('should detect AWS access keys', () => {
      const result = checkNoSecrets(['deploy.js'], ['deploy.js'], {
        'deploy.js': 'const key = "AKIAIOSFODNN7EXAMPLE";',
      });
      expect(result.passed).toBe(false);
    });
  });

  describe('security_policy', () => {
    it('should pass with SECURITY.md', () => {
      const result = runSecurityChecks(['SECURITY.md'], ['security.md'], {});
      expect(result.security_policy.passed).toBe(true);
    });

    it('should fail without security policy', () => {
      const result = runSecurityChecks([], [], {});
      expect(result.security_policy.passed).toBe(false);
    });
  });

  describe('dependency_audit', () => {
    it('should pass with dependabot.yml', () => {
      const files = ['.github/dependabot.yml'];
      const result = runSecurityChecks(files, files, {});
      expect(result.dependency_audit.passed).toBe(true);
    });

    it('should pass with renovate.json', () => {
      const result = runSecurityChecks(['renovate.json'], ['renovate.json'], {});
      expect(result.dependency_audit.passed).toBe(true);
    });
  });
});

describe('CI/CD Checks', () => {
  describe('ci_config', () => {
    it('should pass with GitHub Actions workflow', () => {
      const files = ['.github/workflows/ci.yml'];
      const fileContents = {
        '.github/workflows/ci.yml':
          'name: CI\njobs:\n  test:\n    steps:\n      - run: npm test\n      - run: eslint .\n',
      };
      const result = runCicdChecks(files, files, fileContents, []);
      expect(result.ci_config.passed).toBe(true);
      expect(result.ci_config.detail).toContain('GitHub Actions');
    });

    it('should detect CI stages', () => {
      const files = ['.github/workflows/ci.yml'];
      const content = 'run: eslint\nrun: jest\nrun: npm run build\nrun: deploy';
      const result = runCicdChecks(files, files, { '.github/workflows/ci.yml': content }, []);
      expect(result.ci_config.evidence).toContain('lint');
      expect(result.ci_config.evidence).toContain('test');
    });

    it('should fail without CI config', () => {
      const result = runCicdChecks([], [], {}, []);
      expect(result.ci_config.passed).toBe(false);
    });
  });

  describe('docker', () => {
    it('should pass with Dockerfile', () => {
      const result = runCicdChecks(['Dockerfile'], ['dockerfile'], {}, []);
      expect(result.docker.passed).toBe(true);
    });
  });

  describe('branch_strategy', () => {
    it('should pass with multiple branches', () => {
      const branches = [{ name: 'main' }, { name: 'develop' }, { name: 'feature/auth' }];
      const result = runCicdChecks([], [], {}, branches);
      expect(result.branch_strategy.passed).toBe(true);
    });

    it('should fail with single branch', () => {
      const result = runCicdChecks([], [], {}, [{ name: 'main' }]);
      expect(result.branch_strategy.passed).toBe(false);
    });
  });
});

describe('Community Checks', () => {
  describe('issues_enabled', () => {
    it('should pass when issues enabled', () => {
      const result = runCommunityChecks([], [], { has_issues: true }, [], []);
      expect(result.issues_enabled.passed).toBe(true);
    });

    it('should fail when issues disabled', () => {
      const result = runCommunityChecks([], [], { has_issues: false }, [], []);
      expect(result.issues_enabled.passed).toBe(false);
    });
  });

  describe('recent_activity', () => {
    it('should pass with recent commits', () => {
      const now = new Date().toISOString();
      const commits = [{ commit: { committer: { date: now } } }];
      const result = runCommunityChecks([], [], {}, commits, []);
      expect(result.recent_activity.passed).toBe(true);
    });

    it('should fail with old commits', () => {
      const oldDate = new Date(Date.now() - 100 * 24 * 60 * 60 * 1000).toISOString();
      const commits = [{ commit: { committer: { date: oldDate } } }];
      const result = runCommunityChecks([], [], {}, commits, []);
      expect(result.recent_activity.passed).toBe(false);
    });
  });

  describe('has_releases', () => {
    it('should pass with tags', () => {
      const result = runCommunityChecks([], [], {}, [], [{ name: 'v1.0.0' }]);
      expect(result.has_releases.passed).toBe(true);
    });

    it('should fail without tags', () => {
      const result = runCommunityChecks([], [], {}, [], []);
      expect(result.has_releases.passed).toBe(false);
    });
  });

  describe('pr_template', () => {
    it('should pass with PR template', () => {
      const files = ['.github/pull_request_template.md'];
      const result = runCommunityChecks(files, files, {}, [], []);
      expect(result.pr_template.passed).toBe(true);
    });

    it('should pass with issue templates', () => {
      const files = ['.github/issue_template/bug.md'];
      const result = runCommunityChecks(files, files, {}, [], []);
      expect(result.pr_template.passed).toBe(true);
    });
  });

  describe('topics', () => {
    it('should pass with topics set', () => {
      const result = runCommunityChecks([], [], { topics: ['nodejs', 'api'] }, [], []);
      expect(result.topics.passed).toBe(true);
    });

    it('should fail without topics', () => {
      const result = runCommunityChecks([], [], { topics: [] }, [], []);
      expect(result.topics.passed).toBe(false);
    });
  });
});
