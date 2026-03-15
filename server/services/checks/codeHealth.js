/**
 * Code health checks: linter, editorconfig, file_hygiene, commit_quality, no_large_files.
 */

const LINTER_CONFIGS = [
  '.eslintrc',
  '.eslintrc.js',
  '.eslintrc.json',
  '.eslintrc.yml',
  '.eslintrc.yaml',
  'eslint.config.js',
  'eslint.config.mjs',
  '.prettierrc',
  '.prettierrc.js',
  '.prettierrc.json',
  '.prettierrc.yml',
  'prettier.config.js',
  'biome.json',
  'biome.jsonc',
  '.php-cs-fixer.php',
  '.rubocop.yml',
  'pyproject.toml',
  '.flake8',
  '.pylintrc',
  'ruff.toml',
  '.stylelintrc',
  '.stylelintrc.json',
];

const JUNK_PATTERNS = [
  '.ds_store',
  'thumbs.db',
  '.idea/',
  '.vscode/settings.json',
  '*.log',
  'desktop.ini',
  '.swp',
  '.swo',
  '~',
];

const POOR_COMMITS = [
  /^fix$/i,
  /^update$/i,
  /^wip$/i,
  /^changes$/i,
  /^stuff$/i,
  /^test$/i,
  /^asdf/i,
  /^tmp$/i,
  /^\.$/,
  /^initial commit$/i,
  /^first commit$/i,
  /^commit$/i,
  /^save$/i,
  /^work in progress$/i,
  /^minor$/i,
];

const CONVENTIONAL_PATTERN =
  /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\(.+\))?!?:\s/;

const ONE_MB = 1024 * 1024;

function runCodeHealthChecks(files, filesLower, fileSizes, commits, fileContents) {
  const results = {};

  results.linter = checkLinter(filesLower, fileContents);
  results.editorconfig = checkEditorconfig(filesLower);
  results.file_hygiene = checkFileHygiene(filesLower);
  results.commit_quality = checkCommitQuality(commits);
  results.no_large_files = checkNoLargeFiles(files, fileSizes);

  return results;
}

function checkLinter(filesLower, fileContents) {
  const found = LINTER_CONFIGS.filter((c) => filesLower.includes(c.toLowerCase()));
  if (found.length === 0) {
    return { passed: false, detail: 'No linter or formatter configuration found', evidence: '' };
  }

  // Verify at least one config has real content (not empty)
  let hasRules = false;
  for (const configFile of found) {
    const content = fileContents[configFile] || fileContents[configFile.toLowerCase()] || '';
    if (content.length > 10) {
      // Check for actual rules or config
      if (/rules|extends|plugins|semi|indent|quotes|overrides|include|exclude/i.test(content)) {
        hasRules = true;
        break;
      }
    }
  }

  if (!hasRules) {
    // Still pass if config exists — it may be loaded from package.json
    return {
      passed: true,
      detail: `Linter config found: ${found.join(', ')} (could not verify rules in content)`,
      evidence: found.join(', '),
    };
  }

  return {
    passed: true,
    detail: `Linter config with rules found: ${found.join(', ')}`,
    evidence: found.join(', '),
  };
}

function checkEditorconfig(filesLower) {
  if (!filesLower.includes('.editorconfig')) {
    return { passed: false, detail: 'No .editorconfig file found', evidence: '' };
  }
  return { passed: true, detail: '.editorconfig found', evidence: '.editorconfig' };
}

function checkFileHygiene(filesLower) {
  const junkFound = [];
  for (const file of filesLower) {
    for (const pattern of JUNK_PATTERNS) {
      if (pattern.startsWith('.') && file.endsWith(pattern)) {
        junkFound.push(file);
      } else if (pattern.endsWith('/') && file.includes(pattern)) {
        junkFound.push(file);
      }
    }
  }

  if (junkFound.length > 0) {
    return {
      passed: false,
      detail: `Found ${junkFound.length} junk file(s) in repository`,
      evidence: junkFound.slice(0, 5).join(', '),
    };
  }

  return { passed: true, detail: 'No junk files detected', evidence: 'clean' };
}

function checkCommitQuality(commits) {
  if (!commits || commits.length === 0) {
    return { passed: false, detail: 'No commits to analyze', evidence: '' };
  }

  let descriptive = 0;
  let conventional = 0;
  const total = commits.length;

  for (const commit of commits) {
    const msg = commit.commit?.message?.split('\n')[0] || '';
    const isPoor = POOR_COMMITS.some((p) => p.test(msg.trim()));
    if (!isPoor && msg.trim().length > 5) {
      descriptive++;
    }
    if (CONVENTIONAL_PATTERN.test(msg.trim())) {
      conventional++;
    }
  }

  const ratio = descriptive / total;
  const passed = ratio >= 0.6;
  const pct = Math.round(ratio * 100);
  const convNote = conventional > 0 ? `, ${conventional} conventional commits` : '';

  return {
    passed,
    detail: `${pct}% descriptive commits (${descriptive}/${total})${convNote}`,
    evidence: `${descriptive}/${total} descriptive${convNote}`,
  };
}

function checkNoLargeFiles(files, fileSizes) {
  const large = [];
  for (let i = 0; i < files.length; i++) {
    const size = fileSizes[i] || 0;
    if (size > ONE_MB) {
      large.push(`${files[i]} (${(size / ONE_MB).toFixed(1)}MB)`);
    }
  }

  if (large.length > 0) {
    return {
      passed: false,
      detail: `Found ${large.length} file(s) over 1MB`,
      evidence: large.slice(0, 5).join(', '),
    };
  }

  return { passed: true, detail: 'No files over 1MB', evidence: 'all files under limit' };
}

module.exports = { runCodeHealthChecks, checkCommitQuality };
