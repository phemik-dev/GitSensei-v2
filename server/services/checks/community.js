/**
 * Community checks: issues_enabled, recent_activity, has_releases, pr_template, topics.
 */

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

const PR_TEMPLATE_PATTERNS = [
  '.github/pull_request_template.md',
  '.github/pull_request_template',
  'pull_request_template.md',
  '.github/issue_template/',
  '.github/issue_template.md',
];

function runCommunityChecks(files, filesLower, repoInfo, commits, tags) {
  const results = {};

  results.issues_enabled = checkIssuesEnabled(repoInfo);
  results.recent_activity = checkRecentActivity(commits);
  results.has_releases = checkHasReleases(tags);
  results.pr_template = checkPrTemplate(filesLower);
  results.topics = checkTopics(repoInfo);

  return results;
}

function checkIssuesEnabled(repoInfo) {
  const enabled = repoInfo?.has_issues !== false;
  if (!enabled) {
    return { passed: false, detail: 'GitHub Issues are disabled', evidence: '' };
  }
  return { passed: true, detail: 'GitHub Issues are enabled', evidence: 'has_issues: true' };
}

function checkRecentActivity(commits) {
  if (!commits || commits.length === 0) {
    return { passed: false, detail: 'No commits found', evidence: '' };
  }

  const latestDate = commits[0]?.commit?.committer?.date || commits[0]?.commit?.author?.date;
  if (!latestDate) {
    return { passed: false, detail: 'Could not determine latest commit date', evidence: '' };
  }

  const commitDate = new Date(latestDate);
  const now = new Date();
  const daysSince = Math.floor((now - commitDate) / (24 * 60 * 60 * 1000));

  if (now - commitDate > NINETY_DAYS_MS) {
    return {
      passed: false,
      detail: `Last commit was ${daysSince} days ago (over 90-day threshold)`,
      evidence: `last commit: ${latestDate}`,
    };
  }

  return {
    passed: true,
    detail: `Last commit ${daysSince} days ago (within 90-day window)`,
    evidence: `last commit: ${latestDate}`,
  };
}

function checkHasReleases(tags) {
  if (!tags || tags.length === 0) {
    return { passed: false, detail: 'No release tags found', evidence: '' };
  }

  const tagNames = tags.map((t) => t.name);
  return {
    passed: true,
    detail: `${tags.length} release tag(s) found`,
    evidence: tagNames.slice(0, 5).join(', '),
  };
}

function checkPrTemplate(filesLower) {
  const found = PR_TEMPLATE_PATTERNS.find((p) =>
    p.endsWith('/') ? filesLower.some((f) => f.startsWith(p)) : filesLower.includes(p),
  );

  if (!found) {
    return { passed: false, detail: 'No PR or issue templates found', evidence: '' };
  }

  return {
    passed: true,
    detail: 'PR/issue templates found',
    evidence: found,
  };
}

function checkTopics(repoInfo) {
  const topics = repoInfo?.topics || [];
  if (topics.length === 0) {
    return { passed: false, detail: 'No repository topics set', evidence: '' };
  }
  return {
    passed: true,
    detail: `${topics.length} topic(s) set: ${topics.slice(0, 5).join(', ')}`,
    evidence: topics.join(', '),
  };
}

module.exports = { runCommunityChecks };
