/**
 * Documentation checks: readme_exists, readme_quality, description, license, changelog, contributing.
 */

const LICENSE_TYPES = [
  { pattern: /MIT License/i, name: 'MIT' },
  { pattern: /Apache License/i, name: 'Apache' },
  { pattern: /GNU General Public License/i, name: 'GPL' },
  { pattern: /GNU Lesser General Public/i, name: 'LGPL' },
  { pattern: /BSD \d-Clause/i, name: 'BSD' },
  { pattern: /Mozilla Public License/i, name: 'MPL' },
  { pattern: /ISC License/i, name: 'ISC' },
  { pattern: /The Unlicense/i, name: 'Unlicense' },
  { pattern: /Creative Commons/i, name: 'CC' },
];

function runDocumentationChecks(files, filesLower, readmeContent, repoInfo, fileContents) {
  const results = {};

  results.readme_exists = checkReadmeExists(filesLower);
  results.readme_quality = checkReadmeQuality(readmeContent);
  results.description = checkDescription(repoInfo);
  results.license = checkLicense(filesLower, fileContents);
  results.changelog = checkChangelog(filesLower);
  results.contributing = checkContributing(filesLower);

  return results;
}

function checkReadmeExists(filesLower) {
  const readmePatterns = ['readme.md', 'readme.rst', 'readme.txt', 'readme'];
  const found = readmePatterns.find((p) => filesLower.includes(p));
  if (!found) {
    return { passed: false, detail: 'No README file found', evidence: '' };
  }
  return { passed: true, detail: 'README file exists', evidence: found };
}

function checkReadmeQuality(readmeContent) {
  if (!readmeContent) {
    return { passed: false, detail: 'No README content to analyze', evidence: '' };
  }

  let score = 0;
  const maxPoints = 5;
  const evidence = [];

  // 1. Length check (500+ characters)
  if (readmeContent.length >= 500) {
    score++;
    evidence.push(`length: ${readmeContent.length} chars`);
  }

  // 2. Has section headings
  const headings = (readmeContent.match(/^#{1,3}\s+.+/gm) || []).length;
  if (headings >= 3) {
    score++;
    evidence.push(`${headings} headings`);
  }

  // 3. Has installation/setup instructions
  const hasInstall = /install|setup|getting started|quick start/i.test(readmeContent);
  if (hasInstall) {
    score++;
    evidence.push('installation section');
  }

  // 4. Has code examples (fenced code blocks)
  const codeBlocks = (readmeContent.match(/```[\s\S]*?```/g) || []).length;
  if (codeBlocks >= 1) {
    score++;
    evidence.push(`${codeBlocks} code blocks`);
  }

  // 5. Has usage section
  const hasUsage = /usage|how to use|examples|api/i.test(readmeContent);
  if (hasUsage) {
    score++;
    evidence.push('usage section');
  }

  const passed = score >= 3;
  return {
    passed,
    detail: `README quality score: ${score}/${maxPoints} (${evidence.join(', ')})`,
    evidence: evidence.join(', ') || 'minimal content',
  };
}

function checkDescription(repoInfo) {
  const desc = repoInfo?.description;
  if (!desc || desc.trim().length === 0) {
    return { passed: false, detail: 'No repository description set on GitHub', evidence: '' };
  }
  return {
    passed: true,
    detail: `Repository description set: "${desc.substring(0, 80)}"`,
    evidence: desc.substring(0, 120),
  };
}

function checkLicense(filesLower, fileContents) {
  const licenseFiles = ['license', 'license.md', 'license.txt', 'licence', 'licence.md'];
  const found = licenseFiles.find((f) => filesLower.includes(f));
  if (!found) {
    return { passed: false, detail: 'No LICENSE file found', evidence: '' };
  }

  // Try to identify the license type from content
  const content = fileContents[found] || '';
  if (content) {
    for (const lt of LICENSE_TYPES) {
      if (lt.pattern.test(content)) {
        return {
          passed: true,
          detail: `License found: ${lt.name}`,
          evidence: `${found} (${lt.name})`,
        };
      }
    }
  }

  return { passed: true, detail: 'LICENSE file found', evidence: found };
}

function checkChangelog(filesLower) {
  const patterns = ['changelog.md', 'changelog', 'changes.md', 'history.md'];
  const found = patterns.find((p) => filesLower.includes(p));
  if (!found) {
    return { passed: false, detail: 'No CHANGELOG file found', evidence: '' };
  }
  return { passed: true, detail: 'Changelog found', evidence: found };
}

function checkContributing(filesLower) {
  const patterns = ['contributing.md', 'contributing', '.github/contributing.md', 'contribute.md'];
  const found = patterns.find((p) => filesLower.includes(p));
  if (!found) {
    return { passed: false, detail: 'No CONTRIBUTING guide found', evidence: '' };
  }
  return { passed: true, detail: 'Contributing guide found', evidence: found };
}

module.exports = { runDocumentationChecks, checkReadmeQuality };
