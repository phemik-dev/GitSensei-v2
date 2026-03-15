/**
 * Coach Plan Generator — creates a prioritized improvement plan from assessment results.
 */

const { BELTS, getBelt } = require('../data/qualityChecks');

/**
 * Generate a complete coach plan from assessment check results.
 */
function generateCoachPlan(checkResults, categoryScores, percentage) {
  const failedChecks = checkResults.filter((c) => !c.passed);
  failedChecks.sort((a, b) => b.maxScore - a.maxScore);

  const quickWins = failedChecks
    .filter((c) => c.maxScore <= 3)
    .map((c) => ({
      key: c.key,
      name: c.name,
      category: c.category,
      weight: c.maxScore,
      how: c.how,
      effort: 'low',
    }));

  const highImpact = failedChecks
    .filter((c) => c.maxScore >= 4)
    .map((c) => ({
      key: c.key,
      name: c.name,
      category: c.category,
      weight: c.maxScore,
      how: c.how,
      effort: c.maxScore >= 5 ? 'high' : 'medium',
    }));

  const weakCategories = calculateWeakCategories(categoryScores);
  const nextBelt = calculateNextBelt(percentage);
  const pointsToNext = calculatePointsToNext(percentage, checkResults);
  const trainingPlan = buildTrainingPlan(failedChecks);
  const summary = generateSummary(percentage, nextBelt, failedChecks);

  return {
    quickWins,
    highImpact,
    weakCategories,
    nextBelt,
    pointsToNext,
    trainingPlan,
    summary,
    totalImprovements: failedChecks.length,
  };
}

/**
 * Identify weakest categories sorted by percentage ascending.
 */
function calculateWeakCategories(categoryScores) {
  return Object.entries(categoryScores)
    .map(([category, data]) => ({
      category,
      ...data,
    }))
    .sort((a, b) => a.percentage - b.percentage)
    .filter((c) => c.percentage < 100);
}

/**
 * Calculate the next belt to achieve.
 */
function calculateNextBelt(percentage) {
  if (percentage >= 80) {
    return { belt: 'black', label: BELTS.black.label, achieved: true };
  }
  if (percentage >= 60) {
    return { belt: 'black', label: BELTS.black.label, threshold: 80, achieved: false };
  }
  if (percentage >= 40) {
    return { belt: 'brown', label: BELTS.brown.label, threshold: 60, achieved: false };
  }
  if (percentage >= 20) {
    return { belt: 'green', label: BELTS.green.label, threshold: 40, achieved: false };
  }
  return { belt: 'yellow', label: BELTS.yellow.label, threshold: 20, achieved: false };
}

/**
 * Calculate how many points are needed to reach the next belt.
 */
function calculatePointsToNext(percentage, checkResults) {
  const nextBelt = calculateNextBelt(percentage);
  if (nextBelt.achieved) {
    return { needed: 0, possiblePoints: 0, belt: 'black' };
  }

  const totalMax = checkResults.reduce((sum, c) => sum + c.maxScore, 0);
  const totalEarned = checkResults.reduce((sum, c) => sum + c.score, 0);
  const targetEarned = Math.ceil((nextBelt.threshold / 100) * totalMax);
  const needed = Math.max(0, targetEarned - totalEarned);

  // Available points from failed checks
  const possiblePoints = checkResults
    .filter((c) => !c.passed)
    .reduce((sum, c) => sum + c.maxScore, 0);

  return { needed, possiblePoints, belt: nextBelt.belt };
}

/**
 * Build an ordered training plan — fix high-weight items first.
 */
function buildTrainingPlan(failedChecks) {
  return failedChecks.map((c, index) => ({
    step: index + 1,
    key: c.key,
    name: c.name,
    category: c.category,
    weight: c.maxScore,
    what: c.what,
    why: c.why,
    how: c.how,
    effort: c.maxScore >= 5 ? 'high' : c.maxScore >= 3 ? 'medium' : 'low',
  }));
}

/**
 * Generate a human-readable summary of the assessment.
 */
function generateSummary(percentage, nextBelt, failedChecks) {
  const currentBelt = getBelt(percentage);
  const beltInfo = BELTS[currentBelt];
  const totalFailed = failedChecks.length;

  if (nextBelt.achieved) {
    return `Congratulations! Your repository has achieved ${beltInfo.label} (${percentage}%). You are practicing excellent code quality with ${27 - totalFailed}/27 checks passing.`;
  }

  return (
    `Your repository is at ${beltInfo.label} (${percentage}%) with ${27 - totalFailed}/27 checks passing. ` +
    `To reach ${nextBelt.label}, focus on the ${totalFailed} failing check(s). ` +
    `Start with the high-impact items for the biggest score improvement.`
  );
}

module.exports = {
  generateCoachPlan,
  calculateNextBelt,
  calculatePointsToNext,
  calculateWeakCategories,
};
