/**
 * Quality Analyzer — orchestrates the 30-point assessment.
 *
 * Fetches data from GitHub, delegates to category check modules,
 * calculates scores, and generates the coach plan and repo DNA.
 */

const logger = require('../utils/logger');
const { checks } = require('../data/qualityChecks');
const { getBelt } = require('../data/qualityChecks');
const { runFoundationChecks } = require('./checks/foundation');
const { runDocumentationChecks } = require('./checks/documentation');
const { runCodeHealthChecks } = require('./checks/codeHealth');
const { runTestingChecks } = require('./checks/testing');
const { runSecurityChecks } = require('./checks/security');
const { runCicdChecks } = require('./checks/cicd');
const { runCommunityChecks } = require('./checks/community');
const { generateCoachPlan } = require('./coachPlanGenerator');
const { buildRepoDna } = require('./repoDnaBuilder');

/**
 * Files worth fetching content for deep analysis.
 */
const CONTENT_FILES = [
  '.gitignore',
  'readme.md',
  'readme.rst',
  'readme.txt',
  'readme',
  'license',
  'license.md',
  'license.txt',
  'licence',
  'licence.md',
  '.eslintrc',
  '.eslintrc.js',
  '.eslintrc.json',
  '.eslintrc.yml',
  'eslint.config.js',
  'eslint.config.mjs',
  '.prettierrc',
  '.prettierrc.json',
  'prettier.config.js',
  'biome.json',
  '.editorconfig',
  'tsconfig.json',
  'jsconfig.json',
];

const CI_PREFIXES = ['.github/workflows/', '.circleci/', '.buildkite/'];
const CI_FILES = ['.travis.yml', '.gitlab-ci.yml', 'jenkinsfile', 'azure-pipelines.yml'];

/**
 * Identify files from the tree whose content we should fetch.
 */
function identifyFilesToRead(files, filesLower) {
  const toRead = new Set();

  for (let i = 0; i < filesLower.length; i++) {
    const fl = filesLower[i];
    const original = files[i];

    // Known content files
    if (CONTENT_FILES.includes(fl)) {
      toRead.add(original);
    }

    // CI config files
    if (CI_PREFIXES.some((p) => fl.startsWith(p)) || CI_FILES.includes(fl)) {
      toRead.add(original);
    }

    // Test files (sample up to 5 for assertion checking)
    if (/\.(test|spec)\.[jt]sx?$/.test(fl) && toRead.size < 50) {
      toRead.add(original);
    }
  }

  return [...toRead];
}

/**
 * Fetch file contents from GitHub in parallel.
 */
async function fetchFileContents(owner, repo, githubService, filePaths) {
  const contents = {};
  const batches = [];

  // Batch into groups of 10 to avoid hammering the API
  for (let i = 0; i < filePaths.length; i += 10) {
    batches.push(filePaths.slice(i, i + 10));
  }

  for (const batch of batches) {
    const results = await Promise.all(
      batch.map(async (path) => {
        try {
          const content = await githubService.getFileContent(owner, repo, path);
          return { path, content };
        } catch (_err) {
          return { path, content: null };
        }
      }),
    );
    for (const { path, content } of results) {
      if (content) {
        contents[path] = content;
        contents[path.toLowerCase()] = content;
      }
    }
  }

  return contents;
}

/**
 * Run the full 27-point quality assessment.
 */
async function analyzeRepo(owner, repo, githubService) {
  logger.info({ owner, repo }, 'Starting quality assessment');

  // 1. Fetch data from GitHub
  const [tree, repoInfo, commits, branches, tags] = await Promise.all([
    githubService.getTree(owner, repo),
    githubService.getRepo(owner, repo),
    githubService.getCommits(owner, repo),
    githubService.getBranches(owner, repo),
    githubService.getTags(owner, repo),
  ]);

  const treeEntries = tree.tree || [];
  const files = treeEntries.map((e) => e.path);
  const filesLower = files.map((f) => f.toLowerCase());
  const fileSizes = treeEntries.map((e) => e.size || 0);

  // 2. Fetch key file contents for deep analysis
  const filesToRead = identifyFilesToRead(files, filesLower);
  const fileContents = await fetchFileContents(owner, repo, githubService, filesToRead);

  // README content for quality check
  const readmeContent =
    fileContents['readme.md'] ||
    fileContents['README.md'] ||
    fileContents['readme.rst'] ||
    fileContents['readme'] ||
    null;

  // 3. Run all category checks
  const results = {};
  Object.assign(results, runFoundationChecks(files, filesLower, fileSizes, fileContents));
  Object.assign(
    results,
    runDocumentationChecks(files, filesLower, readmeContent, repoInfo, fileContents),
  );
  Object.assign(results, runCodeHealthChecks(files, filesLower, fileSizes, commits, fileContents));
  Object.assign(results, runTestingChecks(files, filesLower, fileContents));
  Object.assign(results, runSecurityChecks(files, filesLower, fileContents));
  Object.assign(results, runCicdChecks(files, filesLower, fileContents, branches));
  Object.assign(results, runCommunityChecks(files, filesLower, repoInfo, commits, tags));

  // 4. Calculate score
  const { score, grade, totalEarned, totalMax, checkResults, categoryScores } =
    calculateScore(results);

  // 5. Generate coach plan
  const coachPlan = generateCoachPlan(checkResults, categoryScores, score);

  // 6. Build repo DNA
  const languages = await githubService.getLanguages(owner, repo).catch(() => ({}));
  const repoDna = buildRepoDna(repoInfo, files, languages, commits, branches);

  logger.info({ owner, repo, score, grade }, 'Assessment complete');

  return {
    score,
    grade,
    totalEarned,
    totalMax,
    checks: checkResults,
    categories: categoryScores,
    coachPlan,
    repoDna,
  };
}

/**
 * Calculate weighted score and grade from check results.
 */
function calculateScore(results) {
  let totalEarned = 0;
  let totalMax = 0;
  const checkResults = [];
  const categoryTotals = {};

  for (const [key, result] of Object.entries(results)) {
    const def = checks[key];
    if (!def) {
      continue;
    }

    const earned = result.passed ? def.weight : 0;
    totalEarned += earned;
    totalMax += def.weight;

    checkResults.push({
      key,
      name: def.name,
      category: def.category,
      weight: def.weight,
      maxScore: def.weight,
      passed: result.passed,
      score: earned,
      detail: result.detail,
      evidence: result.evidence,
      what: def.what,
      why: def.why,
      how: def.how,
    });

    if (!categoryTotals[def.category]) {
      categoryTotals[def.category] = { earned: 0, max: 0 };
    }
    categoryTotals[def.category].earned += earned;
    categoryTotals[def.category].max += def.weight;
  }

  const score = totalMax > 0 ? Math.round((totalEarned / totalMax) * 100) : 0;
  const grade = getBelt(score);

  const categoryScores = {};
  for (const [cat, totals] of Object.entries(categoryTotals)) {
    categoryScores[cat] = {
      earned: totals.earned,
      max: totals.max,
      percentage: totals.max > 0 ? Math.round((totals.earned / totals.max) * 100) : 0,
    };
  }

  return { score, grade, totalEarned, totalMax, checkResults, categoryScores };
}

module.exports = {
  analyzeRepo,
  calculateScore,
  identifyFilesToRead,
  fetchFileContents,
};
