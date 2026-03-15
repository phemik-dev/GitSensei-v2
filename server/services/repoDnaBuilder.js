/**
 * Repo DNA Builder — detects project type, framework, and architecture from the file tree.
 */

const FRAMEWORKS = [
  {
    files: ['next.config.js', 'next.config.mjs', 'next.config.ts'],
    name: 'Next.js',
    type: 'fullstack',
  },
  { files: ['nuxt.config.js', 'nuxt.config.ts'], name: 'Nuxt.js', type: 'fullstack' },
  { files: ['svelte.config.js'], name: 'SvelteKit', type: 'fullstack' },
  { files: ['remix.config.js'], name: 'Remix', type: 'fullstack' },
  { files: ['astro.config.mjs', 'astro.config.js'], name: 'Astro', type: 'frontend' },
  { files: ['vite.config.js', 'vite.config.ts'], name: 'Vite', type: 'frontend' },
  { files: ['angular.json'], name: 'Angular', type: 'frontend' },
  { files: ['vue.config.js'], name: 'Vue CLI', type: 'frontend' },
  { files: ['gatsby-config.js'], name: 'Gatsby', type: 'frontend' },
  { files: ['nest-cli.json'], name: 'NestJS', type: 'backend' },
  { files: ['manage.py'], name: 'Django', type: 'backend' },
  { files: ['artisan'], name: 'Laravel', type: 'backend' },
  { files: ['Gemfile'], name: 'Ruby (Bundler)', type: 'backend' },
  { files: ['config/routes.rb'], name: 'Rails', type: 'backend' },
  { files: ['mix.exs'], name: 'Elixir', type: 'backend' },
  { files: ['Cargo.toml'], name: 'Rust (Cargo)', type: 'backend' },
  { files: ['go.mod'], name: 'Go', type: 'backend' },
];

const ARCHITECTURES = [
  { dirs: ['src', 'tests', 'docs'], name: 'Standard' },
  { dirs: ['server', 'client'], name: 'Client-Server' },
  { dirs: ['packages', 'apps'], name: 'Monorepo' },
  { dirs: ['services', 'libs'], name: 'Monorepo (NX-style)' },
  { dirs: ['cmd', 'internal', 'pkg'], name: 'Go Standard Layout' },
  { dirs: ['app', 'config', 'db'], name: 'MVC' },
  { dirs: ['components', 'pages', 'lib'], name: 'Component-Based' },
  { dirs: ['routes', 'services', 'middleware'], name: 'Service Layer' },
];

/**
 * Build a "DNA profile" of the repository.
 */
function buildRepoDna(repoInfo, files, languages, commits, branches) {
  const filesLower = files.map((f) => f.toLowerCase());
  const topDirs = extractTopDirs(files);

  const detectedFrameworks = detectFrameworks(filesLower);
  const architecture = detectArchitecture(topDirs);
  const projectType = detectProjectType(detectedFrameworks, filesLower);
  const languageBreakdown = buildLanguageBreakdown(languages);
  const repoStats = buildRepoStats(repoInfo, files, commits, branches);

  return {
    projectType,
    frameworks: detectedFrameworks,
    architecture,
    languages: languageBreakdown,
    stats: repoStats,
  };
}

function extractTopDirs(files) {
  const dirs = new Set();
  for (const f of files) {
    const parts = f.split('/');
    if (parts.length > 1) {
      dirs.add(parts[0].toLowerCase());
    }
  }
  return [...dirs];
}

function detectFrameworks(filesLower) {
  const detected = [];
  for (const fw of FRAMEWORKS) {
    const found = fw.files.some((f) => filesLower.includes(f.toLowerCase()));
    if (found) {
      detected.push({ name: fw.name, type: fw.type });
    }
  }
  return detected;
}

function detectArchitecture(topDirs) {
  for (const arch of ARCHITECTURES) {
    const matchCount = arch.dirs.filter((d) => topDirs.includes(d)).length;
    if (matchCount >= 2) {
      return { name: arch.name, matchedDirs: arch.dirs.filter((d) => topDirs.includes(d)) };
    }
  }
  return { name: 'Flat / Unstructured', matchedDirs: [] };
}

function detectProjectType(frameworks, filesLower) {
  if (frameworks.length > 0) {
    const types = [...new Set(frameworks.map((f) => f.type))];
    if (types.includes('fullstack')) {
      return 'fullstack';
    }
    if (types.includes('backend') && types.includes('frontend')) {
      return 'fullstack';
    }
    return types[0] || 'unknown';
  }

  // Heuristic from files
  const hasServer = filesLower.some((f) => /server\.|express|fastify|koa/.test(f));
  const hasFrontend = filesLower.some((f) => /index\.html|components\/|pages\//.test(f));

  if (hasServer && hasFrontend) {
    return 'fullstack';
  }
  if (hasServer) {
    return 'backend';
  }
  if (hasFrontend) {
    return 'frontend';
  }

  // Check for common library patterns
  if (filesLower.includes('setup.py') || filesLower.includes('setup.cfg')) {
    return 'library';
  }

  return 'unknown';
}

function buildLanguageBreakdown(languages) {
  if (!languages || typeof languages !== 'object') {
    return [];
  }
  const total = Object.values(languages).reduce((sum, bytes) => sum + bytes, 0);
  if (total === 0) {
    return [];
  }

  return Object.entries(languages)
    .map(([name, bytes]) => ({
      name,
      bytes,
      percentage: Math.round((bytes / total) * 100),
    }))
    .sort((a, b) => b.bytes - a.bytes);
}

function buildRepoStats(repoInfo, files, commits, branches) {
  return {
    totalFiles: files.length,
    stars: repoInfo?.stargazers_count || 0,
    forks: repoInfo?.forks_count || 0,
    openIssues: repoInfo?.open_issues_count || 0,
    defaultBranch: repoInfo?.default_branch || 'main',
    isPrivate: repoInfo?.private || false,
    branchCount: branches?.length || 0,
    recentCommits: commits?.length || 0,
    createdAt: repoInfo?.created_at || null,
    updatedAt: repoInfo?.updated_at || null,
  };
}

module.exports = { buildRepoDna, detectFrameworks, detectArchitecture };
