const {
  generateCoachPlan,
  calculateNextBelt,
  calculatePointsToNext,
  calculateWeakCategories,
} = require('../../server/services/coachPlanGenerator');

function makeCheckResult(overrides = {}) {
  return {
    key: 'test_check',
    name: 'Test Check',
    category: 'foundation',
    weight: 3,
    maxScore: 3,
    passed: false,
    score: 0,
    detail: 'Not passed',
    evidence: '',
    what: 'Tests something',
    why: 'It matters',
    how: 'Fix it',
    ...overrides,
  };
}

describe('Coach Plan Generator', () => {
  describe('generateCoachPlan', () => {
    it('should separate quick wins from high impact items', () => {
      const checkResults = [
        makeCheckResult({ key: 'easy', maxScore: 2, weight: 2, passed: false }),
        makeCheckResult({ key: 'hard', maxScore: 5, weight: 5, passed: false }),
        makeCheckResult({ key: 'medium', maxScore: 3, weight: 3, passed: false }),
        makeCheckResult({ key: 'passing', maxScore: 4, weight: 4, passed: true, score: 4 }),
      ];
      const categoryScores = {
        foundation: { earned: 4, max: 14, percentage: 29 },
      };

      const plan = generateCoachPlan(checkResults, categoryScores, 29);

      expect(plan.quickWins).toHaveLength(2); // weight 2 and 3
      expect(plan.highImpact).toHaveLength(1); // weight 5
      expect(plan.quickWins.every((c) => c.weight <= 3)).toBe(true);
      expect(plan.highImpact.every((c) => c.weight >= 4)).toBe(true);
    });

    it('should calculate total improvements', () => {
      const checkResults = [
        makeCheckResult({ passed: false }),
        makeCheckResult({ passed: false }),
        makeCheckResult({ passed: true, score: 3 }),
      ];
      const plan = generateCoachPlan(checkResults, {}, 33);
      expect(plan.totalImprovements).toBe(2);
    });

    it('should include a training plan ordered by weight', () => {
      const checkResults = [
        makeCheckResult({ key: 'low', maxScore: 1, passed: false }),
        makeCheckResult({ key: 'high', maxScore: 6, passed: false }),
        makeCheckResult({ key: 'mid', maxScore: 3, passed: false }),
      ];
      const plan = generateCoachPlan(checkResults, {}, 10);

      expect(plan.trainingPlan).toHaveLength(3);
      // Sorted by weight desc (high impact first)
      expect(plan.trainingPlan[0].key).toBe('high');
      expect(plan.trainingPlan[0].step).toBe(1);
    });

    it('should include a summary', () => {
      const checkResults = [
        makeCheckResult({ passed: true, score: 3 }),
        makeCheckResult({ passed: false }),
      ];
      const plan = generateCoachPlan(checkResults, {}, 50);
      expect(typeof plan.summary).toBe('string');
      expect(plan.summary.length).toBeGreaterThan(10);
    });

    it('should assign effort levels', () => {
      const checkResults = [
        makeCheckResult({ key: 'easy', maxScore: 2, passed: false }),
        makeCheckResult({ key: 'medium', maxScore: 4, passed: false }),
        makeCheckResult({ key: 'hard', maxScore: 6, passed: false }),
      ];
      const plan = generateCoachPlan(checkResults, {}, 0);

      const easyItem = plan.quickWins.find((c) => c.key === 'easy');
      expect(easyItem.effort).toBe('low');

      const medItem = plan.highImpact.find((c) => c.key === 'medium');
      expect(medItem.effort).toBe('medium');

      const hardItem = plan.highImpact.find((c) => c.key === 'hard');
      expect(hardItem.effort).toBe('high');
    });
  });

  describe('calculateNextBelt', () => {
    it('should return yellow for 0-19%', () => {
      expect(calculateNextBelt(0).belt).toBe('yellow');
      expect(calculateNextBelt(10).belt).toBe('yellow');
      expect(calculateNextBelt(19).belt).toBe('yellow');
    });

    it('should return green for 20-39%', () => {
      expect(calculateNextBelt(20).belt).toBe('green');
      expect(calculateNextBelt(39).belt).toBe('green');
    });

    it('should return brown for 40-59%', () => {
      expect(calculateNextBelt(40).belt).toBe('brown');
      expect(calculateNextBelt(59).belt).toBe('brown');
    });

    it('should return black for 60-79%', () => {
      expect(calculateNextBelt(60).belt).toBe('black');
      expect(calculateNextBelt(79).belt).toBe('black');
    });

    it('should indicate achieved for 80+%', () => {
      expect(calculateNextBelt(80).achieved).toBe(true);
      expect(calculateNextBelt(100).achieved).toBe(true);
    });

    it('should not be achieved below 80%', () => {
      expect(calculateNextBelt(79).achieved).toBe(false);
    });
  });

  describe('calculatePointsToNext', () => {
    it('should return 0 needed when at black belt', () => {
      const checkResults = [makeCheckResult({ passed: true, score: 3, maxScore: 3 })];
      const result = calculatePointsToNext(85, checkResults);
      expect(result.needed).toBe(0);
    });

    it('should calculate points needed for next belt', () => {
      const checkResults = [
        makeCheckResult({ passed: true, score: 4, maxScore: 4 }),
        makeCheckResult({ passed: false, score: 0, maxScore: 6 }),
      ];
      // Total max = 10, earned = 4, percentage = 40%
      // Next belt = brown (60%), target earned = ceil(0.6 * 10) = 6
      // Needed = 6 - 4 = 2
      const result = calculatePointsToNext(40, checkResults);
      expect(result.needed).toBe(2);
      expect(result.possiblePoints).toBe(6);
      expect(result.belt).toBe('brown');
    });

    it('should report possible points from failed checks', () => {
      const checkResults = [
        makeCheckResult({ passed: false, score: 0, maxScore: 5 }),
        makeCheckResult({ passed: false, score: 0, maxScore: 3 }),
        makeCheckResult({ passed: true, score: 2, maxScore: 2 }),
      ];
      const result = calculatePointsToNext(20, checkResults);
      expect(result.possiblePoints).toBe(8);
    });
  });

  describe('calculateWeakCategories', () => {
    it('should sort categories by percentage ascending', () => {
      const categoryScores = {
        testing: { earned: 0, max: 12, percentage: 0 },
        foundation: { earned: 10, max: 16, percentage: 63 },
        security: { earned: 3, max: 10, percentage: 30 },
      };
      const weak = calculateWeakCategories(categoryScores);
      expect(weak[0].category).toBe('testing');
      expect(weak[1].category).toBe('security');
      expect(weak[2].category).toBe('foundation');
    });

    it('should exclude 100% categories', () => {
      const categoryScores = {
        foundation: { earned: 16, max: 16, percentage: 100 },
        testing: { earned: 6, max: 12, percentage: 50 },
      };
      const weak = calculateWeakCategories(categoryScores);
      expect(weak).toHaveLength(1);
      expect(weak[0].category).toBe('testing');
    });
  });
});
