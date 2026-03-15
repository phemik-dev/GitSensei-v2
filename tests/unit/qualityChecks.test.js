const {
  checks,
  CATEGORIES,
  BELTS,
  getBelt,
  getTotalWeight,
} = require('../../server/data/qualityChecks');

describe('Quality Check Definitions', () => {
  const checkEntries = Object.entries(checks);
  const checkKeys = Object.keys(checks);

  it('should define all 30 checks', () => {
    expect(checkKeys).toHaveLength(30);
  });

  it('should have all expected check keys', () => {
    const expected = [
      'gitignore',
      'package_manager',
      'env_example',
      'code_structure',
      'lockfile',
      'readme_exists',
      'readme_quality',
      'description',
      'license',
      'changelog',
      'contributing',
      'linter',
      'editorconfig',
      'file_hygiene',
      'commit_quality',
      'no_large_files',
      'has_tests',
      'test_in_ci',
      'type_checking',
      'no_secrets',
      'security_policy',
      'dependency_audit',
      'ci_config',
      'docker',
      'branch_strategy',
      'issues_enabled',
      'recent_activity',
      'has_releases',
      'pr_template',
      'topics',
    ];
    for (const key of expected) {
      expect(checks).toHaveProperty(key);
    }
  });

  describe.each(checkEntries)('check: %s', (_key, check) => {
    it('should have a name', () => {
      expect(check.name).toBeDefined();
      expect(typeof check.name).toBe('string');
      expect(check.name.length).toBeGreaterThan(0);
    });

    it('should have a valid category', () => {
      expect(CATEGORIES).toContain(check.category);
    });

    it('should have a positive integer weight', () => {
      expect(Number.isInteger(check.weight)).toBe(true);
      expect(check.weight).toBeGreaterThan(0);
    });

    it('should have what, why, and how descriptions', () => {
      expect(typeof check.what).toBe('string');
      expect(check.what.length).toBeGreaterThan(10);
      expect(typeof check.why).toBe('string');
      expect(check.why.length).toBeGreaterThan(10);
      expect(typeof check.how).toBe('string');
      expect(check.how.length).toBeGreaterThan(10);
    });
  });

  it('should have weights that sum to the expected total', () => {
    const total = getTotalWeight();
    expect(total).toBe(checkEntries.reduce((sum, [, c]) => sum + c.weight, 0));
    // Expected total from summing all weights: 4+4+3+3+2 + 5+4+2+3+2+2 + 4+1+3+3+2 + 6+4+2 + 5+2+3 + 5+3+2 + 2+4+2+2+1 = 90
    expect(total).toBe(90);
  });

  it('should cover all 7 categories', () => {
    const usedCategories = new Set(checkEntries.map(([, c]) => c.category));
    for (const cat of CATEGORIES) {
      expect(usedCategories.has(cat)).toBe(true);
    }
  });
});

describe('Belt System', () => {
  it('should define all 5 belts', () => {
    expect(Object.keys(BELTS)).toHaveLength(5);
    expect(BELTS).toHaveProperty('white');
    expect(BELTS).toHaveProperty('yellow');
    expect(BELTS).toHaveProperty('green');
    expect(BELTS).toHaveProperty('brown');
    expect(BELTS).toHaveProperty('black');
  });

  it('should have correct belt thresholds', () => {
    expect(BELTS.white.min).toBe(0);
    expect(BELTS.yellow.min).toBe(20);
    expect(BELTS.green.min).toBe(40);
    expect(BELTS.brown.min).toBe(60);
    expect(BELTS.black.min).toBe(80);
  });

  describe('getBelt', () => {
    it('should return white for 0-19%', () => {
      expect(getBelt(0)).toBe('white');
      expect(getBelt(10)).toBe('white');
      expect(getBelt(19)).toBe('white');
    });

    it('should return yellow for 20-39%', () => {
      expect(getBelt(20)).toBe('yellow');
      expect(getBelt(30)).toBe('yellow');
      expect(getBelt(39)).toBe('yellow');
    });

    it('should return green for 40-59%', () => {
      expect(getBelt(40)).toBe('green');
      expect(getBelt(50)).toBe('green');
      expect(getBelt(59)).toBe('green');
    });

    it('should return brown for 60-79%', () => {
      expect(getBelt(60)).toBe('brown');
      expect(getBelt(70)).toBe('brown');
      expect(getBelt(79)).toBe('brown');
    });

    it('should return black for 80-100%', () => {
      expect(getBelt(80)).toBe('black');
      expect(getBelt(90)).toBe('black');
      expect(getBelt(100)).toBe('black');
    });
  });

  it('each belt should have label, title, and color', () => {
    for (const [, belt] of Object.entries(BELTS)) {
      expect(belt).toHaveProperty('label');
      expect(belt).toHaveProperty('title');
      expect(belt).toHaveProperty('color');
      expect(belt.color).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});
