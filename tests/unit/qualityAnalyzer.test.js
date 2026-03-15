const { calculateScore, identifyFilesToRead } = require('../../server/services/qualityAnalyzer');
const {
  buildRepoDna,
  detectFrameworks,
  detectArchitecture,
} = require('../../server/services/repoDnaBuilder');

describe('Quality Analyzer', () => {
  describe('calculateScore', () => {
    it('should calculate percentage score from check results', () => {
      const results = {
        gitignore: { passed: true, detail: '', evidence: '' },
        package_manager: { passed: false, detail: '', evidence: '' },
      };
      const { score, totalEarned, totalMax, checkResults, categoryScores } =
        calculateScore(results);

      expect(totalEarned).toBe(4); // gitignore weight
      expect(totalMax).toBe(8); // gitignore(4) + package_manager(4)
      expect(score).toBe(50);
      expect(checkResults).toHaveLength(2);
      expect(categoryScores).toHaveProperty('foundation');
    });

    it('should return 0 for all failing checks', () => {
      const results = {
        gitignore: { passed: false, detail: '', evidence: '' },
      };
      const { score, totalEarned } = calculateScore(results);
      expect(totalEarned).toBe(0);
      expect(score).toBe(0);
    });

    it('should return 100 for all passing checks', () => {
      const results = {
        gitignore: { passed: true, detail: '', evidence: '' },
        package_manager: { passed: true, detail: '', evidence: '' },
      };
      const { score } = calculateScore(results);
      expect(score).toBe(100);
    });

    it('should assign correct grade', () => {
      const results = {
        gitignore: { passed: true, detail: '', evidence: '' },
        package_manager: { passed: true, detail: '', evidence: '' },
      };
      const { grade } = calculateScore(results);
      expect(grade).toBe('black'); // 100%
    });

    it('should calculate category scores', () => {
      const results = {
        gitignore: { passed: true, detail: '', evidence: '' },
        package_manager: { passed: false, detail: '', evidence: '' },
        readme_exists: { passed: true, detail: '', evidence: '' },
      };
      const { categoryScores } = calculateScore(results);
      expect(categoryScores.foundation.earned).toBe(4);
      expect(categoryScores.foundation.max).toBe(8);
      expect(categoryScores.foundation.percentage).toBe(50);
      expect(categoryScores.documentation.earned).toBe(5);
    });

    it('should include check metadata in results', () => {
      const results = {
        gitignore: { passed: true, detail: 'has rules', evidence: 'node_modules' },
      };
      const { checkResults } = calculateScore(results);
      expect(checkResults[0]).toMatchObject({
        key: 'gitignore',
        name: '.gitignore',
        category: 'foundation',
        weight: 4,
        passed: true,
        what: expect.any(String),
        why: expect.any(String),
        how: expect.any(String),
      });
    });
  });

  describe('identifyFilesToRead', () => {
    it('should identify known content files', () => {
      const files = ['.gitignore', 'README.md', 'src/index.js'];
      const filesLower = files.map((f) => f.toLowerCase());
      const toRead = identifyFilesToRead(files, filesLower);
      expect(toRead).toContain('.gitignore');
      expect(toRead).toContain('README.md');
    });

    it('should identify CI workflow files', () => {
      const files = ['.github/workflows/ci.yml', 'src/index.js'];
      const filesLower = files.map((f) => f.toLowerCase());
      const toRead = identifyFilesToRead(files, filesLower);
      expect(toRead).toContain('.github/workflows/ci.yml');
    });

    it('should identify test files', () => {
      const files = ['tests/app.test.js', 'src/index.js'];
      const filesLower = files.map((f) => f.toLowerCase());
      const toRead = identifyFilesToRead(files, filesLower);
      expect(toRead).toContain('tests/app.test.js');
    });
  });
});

describe('Repo DNA Builder', () => {
  describe('buildRepoDna', () => {
    it('should detect project type and stats', () => {
      const repoInfo = {
        stargazers_count: 10,
        forks_count: 2,
        open_issues_count: 3,
        default_branch: 'main',
        private: false,
      };
      const files = ['server/index.js', 'package.json'];
      const languages = { JavaScript: 5000, HTML: 1000 };
      const commits = [{}, {}];
      const branches = [{ name: 'main' }, { name: 'dev' }];

      const dna = buildRepoDna(repoInfo, files, languages, commits, branches);
      expect(dna).toHaveProperty('projectType');
      expect(dna).toHaveProperty('frameworks');
      expect(dna).toHaveProperty('architecture');
      expect(dna).toHaveProperty('languages');
      expect(dna).toHaveProperty('stats');
      expect(dna.stats.totalFiles).toBe(2);
      expect(dna.stats.branchCount).toBe(2);
    });

    it('should detect language breakdown', () => {
      const dna = buildRepoDna({}, [], { JavaScript: 7000, CSS: 3000 }, [], []);
      expect(dna.languages).toHaveLength(2);
      expect(dna.languages[0].name).toBe('JavaScript');
      expect(dna.languages[0].percentage).toBe(70);
    });
  });

  describe('detectFrameworks', () => {
    it('should detect Next.js', () => {
      const result = detectFrameworks(['next.config.js', 'package.json']);
      expect(result).toEqual(
        expect.arrayContaining([expect.objectContaining({ name: 'Next.js' })]),
      );
    });

    it('should detect multiple frameworks', () => {
      const result = detectFrameworks(['next.config.js', 'docker-compose.yml', 'vite.config.js']);
      expect(result.length).toBeGreaterThanOrEqual(2);
    });

    it('should return empty for no frameworks', () => {
      const result = detectFrameworks(['index.js']);
      expect(result).toHaveLength(0);
    });
  });

  describe('detectArchitecture', () => {
    it('should detect Service Layer pattern', () => {
      const result = detectArchitecture(['routes', 'services', 'middleware', 'utils']);
      expect(result.name).toBe('Service Layer');
    });

    it('should detect Monorepo pattern', () => {
      const result = detectArchitecture(['packages', 'apps', 'docs']);
      expect(result.name).toBe('Monorepo');
    });

    it('should fallback to Flat for unstructured', () => {
      const result = detectArchitecture(['assets']);
      expect(result.name).toContain('Flat');
    });
  });
});
