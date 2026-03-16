/* GitSensei v2 — Frontend Application
   ====================================================================
   Single-page application with hash-based routing.
   Pages: Login, Dashboard, Repos, Repo Detail, Projects, Project Detail,
          Activity, Settings
   ==================================================================== */

(function () {
  'use strict';

  // ── Configuration ───────────────────────────────────────
  const API_BASE = '/v2/api';
  let csrfToken = '';
  let currentUser = null;

  const BELT_CONFIG = {
    black:  { min: 80, label: 'Black Belt',  title: 'Master',       color: 'var(--belt-black)' },
    brown:  { min: 60, label: 'Brown Belt',  title: 'Expert',       color: 'var(--belt-brown)' },
    green:  { min: 40, label: 'Green Belt',  title: 'Practitioner', color: 'var(--belt-green)' },
    yellow: { min: 20, label: 'Yellow Belt',  title: 'Apprentice',  color: 'var(--belt-yellow)' },
    white:  { min: 0,  label: 'White Belt',  title: 'Beginner',     color: 'var(--belt-white)' },
  };

  const BELT_COLORS_RAW = {
    black: '#e6edf3', brown: '#a0522d', green: '#3fb950',
    yellow: '#d29922', white: '#8b949e',
  };

  const CATEGORY_LABELS = {
    foundation: 'Foundation', documentation: 'Documentation',
    code_health: 'Code Health', testing: 'Testing',
    security: 'Security', cicd: 'CI/CD', community: 'Community',
  };

  const LANG_COLORS = {
    JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5',
    PHP: '#4F5D95', Ruby: '#701516', Go: '#00ADD8', Rust: '#dea584',
    Java: '#b07219', 'C#': '#178600', 'C++': '#f34b7d', C: '#555555',
    Shell: '#89e051', HTML: '#e34c26', CSS: '#563d7c', Swift: '#F05138',
    Kotlin: '#A97BFF', Dart: '#00B4AB', Vue: '#41b883', Svelte: '#ff3e00',
  };

  // ── DOM References ──────────────────────────────────────
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const elApp = $('#app-layout');
  const elAuth = $('#auth-page');
  const elMain = $('#main-content');
  const elLoading = $('#loading-overlay');
  const elToasts = $('#toasts');
  const elSidebar = $('#sidebar');
  const elModal = $('#modal-backdrop');
  const elModalTitle = $('#modal-title');
  const elModalBody = $('#modal-body');

  // ── API Helper ──────────────────────────────────────────
  async function api(endpoint, method, data) {
    method = method || 'GET';
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    };
    if (method !== 'GET') {
      opts.headers['X-CSRF-Token'] = csrfToken;
    }
    if (data) opts.body = JSON.stringify(data);
    const res = await fetch(API_BASE + endpoint, opts);
    let json;
    try { json = await res.json(); } catch (_e) { json = {}; }
    if (!res.ok) {
      const msg = json.message || json.error || ('HTTP ' + res.status);
      throw new Error(msg);
    }
    return json;
  }

  async function initCsrf() {
    try {
      const data = await api('/auth/csrf-token');
      csrfToken = data.csrfToken;
    } catch (_e) { /* not critical on GET-only pages */ }
  }

  // ── Toast Notifications ─────────────────────────────────
  function toast(message, type) {
    type = type || 'info';
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = message;
    elToasts.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transform = 'translateX(60px)';
      setTimeout(function () { el.remove(); }, 300);
    }, 4000);
  }

  // ── Loading State ───────────────────────────────────────
  let loadingCount = 0;
  function showLoading() {
    loadingCount++;
    elLoading.classList.remove('hidden');
  }
  function hideLoading() {
    loadingCount = Math.max(0, loadingCount - 1);
    if (loadingCount === 0) elLoading.classList.add('hidden');
  }

  // ── Modal ───────────────────────────────────────────────
  function openModal(title, bodyHtml) {
    elModalTitle.textContent = title;
    elModalBody.innerHTML = bodyHtml;
    elModal.classList.remove('hidden');
  }
  function closeModal() {
    elModal.classList.add('hidden');
    elModalBody.innerHTML = '';
  }

  // ── Theme Toggle ────────────────────────────────────────
  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('gs-theme', next);
    var btn = $('#theme-toggle');
    if (btn) btn.textContent = next === 'light' ? '\u2600' : '\u263E';
  }

  // ── Belt Helpers ────────────────────────────────────────
  function getBeltGrade(score) {
    if (score >= 80) return 'black';
    if (score >= 60) return 'brown';
    if (score >= 40) return 'green';
    if (score >= 20) return 'yellow';
    return 'white';
  }

  function renderBeltBadge(score, grade) {
    if (score == null || grade == null) {
      return '<span class="belt-badge belt-badge-unassessed">Unassessed</span>';
    }
    return '<span class="belt-badge belt-badge-' + esc(grade) + '">' +
      Math.round(score) + '% ' + esc(grade) + '</span>';
  }

  function renderBeltRingSvg(score, grade, size) {
    size = size || 120;
    var belt = BELT_CONFIG[grade] || BELT_CONFIG.white;
    var rawColor = BELT_COLORS_RAW[grade] || '#8b949e';
    var r = (size / 2) - 8;
    var circ = 2 * Math.PI * r;
    var pct = Math.max(0, Math.min(100, score || 0));
    var offset = circ - (pct / 100) * circ;
    return '<div class="belt-ring-container">' +
      '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' +
      '<circle cx="' + (size/2) + '" cy="' + (size/2) + '" r="' + r + '" ' +
        'stroke="var(--bg-tertiary)" stroke-width="6" fill="none"/>' +
      '<circle cx="' + (size/2) + '" cy="' + (size/2) + '" r="' + r + '" ' +
        'stroke="' + rawColor + '" stroke-width="6" fill="none" ' +
        'stroke-linecap="round" stroke-dasharray="' + circ + '" ' +
        'stroke-dashoffset="' + offset + '" ' +
        'transform="rotate(-90 ' + (size/2) + ' ' + (size/2) + ')"/>' +
      '<text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" ' +
        'fill="' + rawColor + '" font-family="Oswald,sans-serif" font-size="' + (size * 0.22) + '" font-weight="700">' +
        Math.round(pct) + '%</text>' +
      '</svg>' +
      '<div class="belt-ring-label" style="color:' + rawColor + '">' + esc(belt.label) + '</div>' +
      '<div class="belt-ring-title">' + esc(belt.title) + '</div>' +
      '</div>';
  }

  // ── Escape HTML ─────────────────────────────────────────
  function esc(str) {
    if (str == null) return '';
    var d = document.createElement('div');
    d.textContent = String(str);
    return d.innerHTML;
  }

  // ── Format Date ─────────────────────────────────────────
  function fmtDate(d) {
    if (!d) return '—';
    var dt = new Date(d);
    return dt.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }
  function fmtDateTime(d) {
    if (!d) return '—';
    var dt = new Date(d);
    return dt.toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  // ── Routing ─────────────────────────────────────────────
  function navigate(hash) {
    window.location.hash = hash;
  }

  function getRoute() {
    var h = window.location.hash || '#/dashboard';
    return h.slice(1); // strip #
  }

  async function handleRoute() {
    var route = getRoute();
    var parts = route.split('/').filter(Boolean);

    // Update active nav
    $$('.nav-item').forEach(function (el) {
      el.classList.remove('active');
      if (el.dataset.page && route.startsWith('/' + el.dataset.page)) {
        el.classList.add('active');
      }
    });

    try {
      if (parts[0] === 'dashboard') {
        await renderDashboard();
      } else if (parts[0] === 'repos' && parts[1]) {
        await renderRepoDetail(parts[1]);
      } else if (parts[0] === 'repos') {
        await renderRepos();
      } else if (parts[0] === 'projects' && parts[1]) {
        await renderProjectDetail(parts[1]);
      } else if (parts[0] === 'projects') {
        await renderProjects();
      } else if (parts[0] === 'activity') {
        await renderActivity();
      } else if (parts[0] === 'settings') {
        await renderSettings();
      } else {
        await renderDashboard();
      }
    } catch (err) {
      elMain.innerHTML = '<div class="empty-state"><div class="empty-state-icon">&#9888;</div>' +
        '<div class="empty-state-title">Error</div>' +
        '<div class="empty-state-text">' + esc(err.message) + '</div></div>';
    }
  }

  // ── Auth ────────────────────────────────────────────────
  async function checkAuth() {
    try {
      var data = await api('/auth/me');
      currentUser = data.user;
      return true;
    } catch (_e) {
      currentUser = null;
      return false;
    }
  }

  function showApp() {
    elAuth.classList.add('hidden');
    elApp.style.display = 'flex';
    if (currentUser) {
      $('#user-name').textContent = (currentUser.first_name || '') + ' ' + (currentUser.last_name || '');
      $('#user-email').textContent = currentUser.email || '';
    }
    var theme = document.documentElement.getAttribute('data-theme');
    $('#theme-toggle').textContent = theme === 'light' ? '\u2600' : '\u263E';
  }

  function showAuth() {
    elApp.style.display = 'none';
    elAuth.classList.remove('hidden');
  }

  // ── Dashboard ───────────────────────────────────────────
  async function renderDashboard() {
    showLoading();
    try {
      var data = await api('/dashboard');
      var s = data.stats || {};
      var beltDist = s.belt_distribution || {};
      var langDist = s.language_distribution || {};
      var recentActivity = s.recent_activity || [];

      var html = '<div class="page-header"><h2>Dashboard</h2>' +
        '<div style="display:flex;gap:10px">' +
        '<button class="btn btn-primary" id="btn-sync-dash">Sync Repos</button>' +
        '<button class="btn" id="btn-new-project-dash">New Project</button>' +
        '</div></div>';

      // Stats cards
      html += '<div class="stats-grid">';
      html += statCard(s.total_repos || 0, 'Total Repos');
      html += statCard(s.total_projects || 0, 'Total Projects');
      html += statCard(s.average_score != null ? Math.round(s.average_score) + '%' : '—', 'Average Score');
      html += statCard(s.total_assessed || 0, 'Total Assessed');
      html += '</div>';

      html += '<div class="grid-2">';

      // Belt distribution
      html += '<div class="card"><div class="card-header"><h3>Belt Distribution</h3></div>';
      html += '<div class="belt-chart">';
      var maxBelt = 0;
      ['black','brown','green','yellow','white'].forEach(function (b) {
        if ((beltDist[b] || 0) > maxBelt) maxBelt = beltDist[b];
      });
      ['black','brown','green','yellow','white'].forEach(function (b) {
        var count = beltDist[b] || 0;
        var pct = maxBelt > 0 ? (count / maxBelt * 100) : 0;
        html += '<div class="belt-chart-row">' +
          '<div class="belt-chart-label" style="color:' + BELT_COLORS_RAW[b] + '">' +
          b.charAt(0).toUpperCase() + b.slice(1) + '</div>' +
          '<div class="belt-chart-bar"><div class="belt-chart-fill" style="width:' + pct +
          '%;background:' + BELT_COLORS_RAW[b] + '"></div></div>' +
          '<div class="belt-chart-count">' + count + '</div></div>';
      });
      html += '</div></div>';

      // Language distribution
      html += '<div class="card"><div class="card-header"><h3>Languages</h3></div>';
      if (Object.keys(langDist).length === 0) {
        html += '<div class="text-muted" style="font-size:0.9rem">No language data yet</div>';
      } else {
        html += '<div class="lang-list">';
        var langs = Object.entries(langDist).sort(function (a, b) { return b[1] - a[1]; });
        langs.slice(0, 10).forEach(function (entry) {
          var color = LANG_COLORS[entry[0]] || '#8b949e';
          html += '<div class="lang-item"><div class="lang-dot" style="background:' + color + '"></div>' +
            '<div class="lang-name">' + esc(entry[0]) + '</div>' +
            '<div class="lang-count">' + entry[1] + '</div></div>';
        });
        html += '</div>';
      }
      html += '</div>';
      html += '</div>'; // end grid-2

      // Recent activity
      html += '<div class="card"><div class="card-header"><h3>Recent Activity</h3></div>';
      if (recentActivity.length === 0) {
        html += '<div class="text-muted" style="font-size:0.9rem">No recent activity</div>';
      } else {
        recentActivity.slice(0, 10).forEach(function (a) {
          html += '<div class="activity-item">' +
            '<div class="activity-dot"></div>' +
            '<div class="activity-content">' +
            '<div class="activity-action">' + esc(a.action) + '</div>' +
            '<div class="activity-details">' + esc(a.details || '') + '</div>' +
            '</div>' +
            '<div class="activity-time">' + fmtDateTime(a.created_at) + '</div>' +
            '</div>';
        });
      }
      html += '</div>';

      elMain.innerHTML = html;

      // Button events
      var syncBtn = $('#btn-sync-dash');
      if (syncBtn) syncBtn.addEventListener('click', syncRepos);
      var newProjBtn = $('#btn-new-project-dash');
      if (newProjBtn) newProjBtn.addEventListener('click', showCreateProjectModal);
    } finally {
      hideLoading();
    }
  }

  function statCard(value, label) {
    return '<div class="stat-card"><div class="stat-value">' + esc(String(value)) +
      '</div><div class="stat-label">' + esc(label) + '</div></div>';
  }

  // ── Repositories Page ───────────────────────────────────
  async function renderRepos() {
    showLoading();
    try {
      var data = await api('/repos');
      var repos = data.repos || [];

      var html = '<div class="page-header"><h2>Repositories</h2>' +
        '<button class="btn btn-primary" id="btn-sync-repos">Sync from GitHub</button></div>';

      // Search & filters
      html += '<div class="search-bar">' +
        '<input type="text" id="repo-search" placeholder="Search repositories...">' +
        '<select id="repo-lang-filter"><option value="">All Languages</option></select>' +
        '<select id="repo-belt-filter"><option value="">All Belts</option>' +
        '<option value="black">Black</option><option value="brown">Brown</option>' +
        '<option value="green">Green</option><option value="yellow">Yellow</option>' +
        '<option value="white">White</option></select>' +
        '<select id="repo-sort"><option value="name">Name</option>' +
        '<option value="score">Score</option><option value="updated">Updated</option></select>' +
        '</div>';

      html += '<div class="grid-3" id="repos-grid">';
      if (repos.length === 0) {
        html += '<div class="empty-state" style="grid-column:1/-1">' +
          '<div class="empty-state-icon">&#128193;</div>' +
          '<div class="empty-state-title">No repositories yet</div>' +
          '<div class="empty-state-text">Connect your GitHub account and sync your repositories to get started.</div>' +
          '</div>';
      } else {
        repos.forEach(function (r) { html += repoCardHtml(r); });
      }
      html += '</div>';

      elMain.innerHTML = html;

      // Populate language filter
      var langSet = new Set();
      repos.forEach(function (r) { if (r.language) langSet.add(r.language); });
      var langSelect = $('#repo-lang-filter');
      langSet.forEach(function (l) {
        var opt = document.createElement('option');
        opt.value = l; opt.textContent = l;
        langSelect.appendChild(opt);
      });

      // Store repos for filtering
      elMain._repos = repos;

      // Event listeners
      $('#btn-sync-repos').addEventListener('click', syncRepos);
      $('#repo-search').addEventListener('input', filterRepos);
      $('#repo-lang-filter').addEventListener('change', filterRepos);
      $('#repo-belt-filter').addEventListener('change', filterRepos);
      $('#repo-sort').addEventListener('change', filterRepos);

      // Repo card clicks
      bindRepoCardClicks();
    } finally {
      hideLoading();
    }
  }

  function repoCardHtml(r) {
    var grade = r.quality_grade || null;
    var score = r.quality_score != null ? r.quality_score : null;
    return '<div class="repo-card" data-repo-id="' + esc(r.id) + '">' +
      '<div class="repo-card-header">' +
      '<div class="repo-card-name">' + esc(r.name) + '</div>' +
      renderBeltBadge(score, grade) +
      '</div>' +
      '<div class="repo-card-meta">' +
      (r.language ? '<span>' + esc(r.language) + '</span>' : '') +
      '<span>&#9733; ' + (r.stargazers_count || 0) + '</span>' +
      (r.last_assessed_at ? '<span>Assessed ' + fmtDate(r.last_assessed_at) + '</span>' : '') +
      '</div></div>';
  }

  function filterRepos() {
    var repos = elMain._repos || [];
    var search = ($('#repo-search') || {}).value || '';
    var lang = ($('#repo-lang-filter') || {}).value || '';
    var belt = ($('#repo-belt-filter') || {}).value || '';
    var sort = ($('#repo-sort') || {}).value || 'name';

    search = search.toLowerCase();
    var filtered = repos.filter(function (r) {
      if (search && r.name.toLowerCase().indexOf(search) === -1) return false;
      if (lang && r.language !== lang) return false;
      if (belt && r.quality_grade !== belt) return false;
      return true;
    });

    filtered.sort(function (a, b) {
      if (sort === 'score') return (b.quality_score || 0) - (a.quality_score || 0);
      if (sort === 'updated') return new Date(b.updated_at || 0) - new Date(a.updated_at || 0);
      return (a.name || '').localeCompare(b.name || '');
    });

    var grid = $('#repos-grid');
    if (!grid) return;
    if (filtered.length === 0) {
      grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1">' +
        '<div class="empty-state-title">No matches</div>' +
        '<div class="empty-state-text">Try adjusting your search or filters.</div></div>';
    } else {
      grid.innerHTML = filtered.map(repoCardHtml).join('');
    }
    bindRepoCardClicks();
  }

  function bindRepoCardClicks() {
    $$('.repo-card').forEach(function (el) {
      el.addEventListener('click', function () {
        navigate('#/repos/' + el.dataset.repoId);
      });
    });
  }

  async function syncRepos() {
    showLoading();
    try {
      var data = await api('/repos/sync', 'POST');
      toast('Repositories synced! ' + (data.message || ''), 'success');
      await handleRoute();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      hideLoading();
    }
  }

  // ── Repo Detail Page ────────────────────────────────────
  async function renderRepoDetail(id) {
    showLoading();
    try {
      var repoData = await api('/repos/' + id);
      var repo = repoData.repo;

      var html = '<a class="back-link" href="#/repos">&larr; Back to Repositories</a>';

      // Header
      html += '<div class="repo-detail-header">';

      // Try to load quality
      var assessment = null;
      try {
        var qData = await api('/repos/' + id + '/quality');
        assessment = qData.assessment;
      } catch (_e) { /* no assessment yet */ }

      var grade = assessment ? assessment.grade : (repo.quality_grade || null);
      var score = assessment ? assessment.score : (repo.quality_score != null ? repo.quality_score : null);

      // Belt ring
      if (score != null && grade) {
        html += renderBeltRingSvg(score, grade, 140);
      } else {
        html += '<div class="belt-ring-container">' +
          '<div style="width:140px;height:140px;display:flex;align-items:center;justify-content:center;' +
          'border:4px solid var(--bg-tertiary);border-radius:50%;color:var(--text-muted);font-size:0.9rem">' +
          'Not assessed</div></div>';
      }

      html += '<div class="repo-detail-info"><h2>' + esc(repo.name) + '</h2>';
      html += '<div class="repo-detail-meta">';
      if (repo.language) html += '<span>' + esc(repo.language) + '</span>';
      html += '<span>&#9733; ' + (repo.stargazers_count || 0) + '</span>';
      html += '<span>&#127860; ' + (repo.forks_count || 0) + '</span>';
      if (repo.html_url) html += '<span><a href="' + esc(repo.html_url) + '" target="_blank" rel="noopener">View on GitHub</a></span>';
      html += '</div>';
      html += '<button class="btn btn-primary" id="btn-run-assess">Run Assessment</button>';
      html += '</div></div>';

      // Tabs
      html += '<div class="tabs">' +
        '<button class="tab-btn active" data-tab="quality">Quality</button>' +
        '<button class="tab-btn" data-tab="coach">Coach</button>' +
        '<button class="tab-btn" data-tab="history">History</button>' +
        '</div>';

      // Quality tab
      html += '<div class="tab-content active" id="tab-quality">';
      if (assessment) {
        html += renderQualityTab(assessment);
      } else {
        html += '<div class="empty-state"><div class="empty-state-icon">&#128270;</div>' +
          '<div class="empty-state-title">No assessment yet</div>' +
          '<div class="empty-state-text">Run an assessment to see quality metrics for this repository.</div></div>';
      }
      html += '</div>';

      // Coach tab
      html += '<div class="tab-content" id="tab-coach"></div>';

      // History tab
      html += '<div class="tab-content" id="tab-history"></div>';

      elMain.innerHTML = html;

      // Tab switching
      $$('.tab-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          $$('.tab-btn').forEach(function (b) { b.classList.remove('active'); });
          $$('.tab-content').forEach(function (c) { c.classList.remove('active'); });
          btn.classList.add('active');
          var tab = btn.dataset.tab;
          var tabEl = $('#tab-' + tab);
          if (tabEl) tabEl.classList.add('active');

          if (tab === 'coach' && !tabEl._loaded) {
            loadCoachTab(id, tabEl);
          }
          if (tab === 'history' && !tabEl._loaded) {
            loadHistoryTab(id, tabEl);
          }
        });
      });

      // Run assessment button
      $('#btn-run-assess').addEventListener('click', async function () {
        showLoading();
        try {
          await api('/repos/' + id + '/assess', 'POST');
          toast('Assessment complete!', 'success');
          await renderRepoDetail(id);
        } catch (err) {
          toast(err.message, 'error');
        } finally {
          hideLoading();
        }
      });

    } finally {
      hideLoading();
    }
  }

  function renderQualityTab(assessment) {
    var html = '';
    var categories = assessment.categories || {};
    var checks = assessment.checks || {};

    // Category breakdown
    html += '<h3 style="font-family:var(--font-heading);font-size:1.1rem;margin-bottom:16px">Category Breakdown</h3>';
    Object.keys(CATEGORY_LABELS).forEach(function (cat) {
      var catData = categories[cat];
      if (!catData) return;
      var pct = catData.max_score > 0 ? Math.round((catData.score / catData.max_score) * 100) : 0;
      var barColor = pct >= 80 ? 'var(--success)' : pct >= 60 ? 'var(--belt-brown)' :
        pct >= 40 ? 'var(--belt-green)' : pct >= 20 ? 'var(--warning)' : 'var(--danger)';
      html += '<div class="progress-bar-container">' +
        '<div class="progress-bar-header"><span class="label">' + esc(CATEGORY_LABELS[cat]) +
        '</span><span class="value">' + catData.score + '/' + catData.max_score + ' (' + pct + '%)</span></div>' +
        '<div class="progress-bar"><div class="progress-bar-fill" style="width:' + pct + '%;background:' + barColor + '"></div></div>' +
        '</div>';
    });

    // Individual checks grouped by category
    html += '<h3 style="font-family:var(--font-heading);font-size:1.1rem;margin:28px 0 16px">All Checks</h3>';
    Object.keys(CATEGORY_LABELS).forEach(function (cat) {
      var catChecks = [];
      Object.keys(checks).forEach(function (key) {
        if (checks[key].category === cat) {
          catChecks.push(Object.assign({ key: key }, checks[key]));
        }
      });
      if (catChecks.length === 0) return;
      html += '<div class="check-group"><div class="check-group-title">' + esc(CATEGORY_LABELS[cat]) + '</div>';
      catChecks.forEach(function (c) {
        var passed = c.passed || c.pass;
        html += '<div class="check-item">' +
          '<div class="check-icon ' + (passed ? 'pass' : 'fail') + '">' +
          (passed ? '&#10003;' : '&#10007;') + '</div>' +
          '<div class="check-info"><div class="check-name">' + esc(c.name) + '</div>' +
          '<div class="check-detail">' + esc(c.detail || c.what || '') + '</div></div>' +
          '<div class="check-weight">w' + (c.weight || 0) + '</div>' +
          '</div>';
      });
      html += '</div>';
    });

    return html;
  }

  async function loadCoachTab(repoId, tabEl) {
    tabEl.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-muted)"><div class="spinner" style="margin:0 auto"></div></div>';
    try {
      var data = await api('/repos/' + repoId + '/coach');
      var plan = data.coachPlan;
      if (!plan) {
        tabEl.innerHTML = '<div class="empty-state"><div class="empty-state-icon">&#127919;</div>' +
          '<div class="empty-state-title">No coach plan available</div>' +
          '<div class="empty-state-text">Run an assessment first to get coaching recommendations.</div></div>';
        tabEl._loaded = true;
        return;
      }

      var html = '';

      // Summary
      if (plan.summary) {
        html += '<div class="coach-summary">' + esc(plan.summary) + '</div>';
      }

      // Stats
      html += '<div class="coach-stats">';
      if (plan.current_score != null) {
        html += '<div class="coach-stat"><div class="coach-stat-value">' + Math.round(plan.current_score) + '%</div>' +
          '<div class="coach-stat-label">Current Score</div></div>';
      }
      if (plan.points_to_next_belt != null) {
        html += '<div class="coach-stat"><div class="coach-stat-value">+' + plan.points_to_next_belt + '</div>' +
          '<div class="coach-stat-label">Points to Next Belt</div></div>';
      }
      if (plan.next_belt) {
        html += '<div class="coach-stat"><div class="coach-stat-value" style="color:' +
          (BELT_COLORS_RAW[plan.next_belt] || 'var(--accent)') + '">' +
          esc(plan.next_belt.charAt(0).toUpperCase() + plan.next_belt.slice(1)) + '</div>' +
          '<div class="coach-stat-label">Next Belt</div></div>';
      }
      html += '</div>';

      // Quick wins
      if (plan.quick_wins && plan.quick_wins.length > 0) {
        html += '<div class="coach-section"><h3>Quick Wins</h3>';
        plan.quick_wins.forEach(function (item) {
          html += '<div class="coach-item quick-win"><div class="coach-item-name">' + esc(item.name) + '</div>' +
            '<div class="coach-item-detail">' + esc(item.how || item.what || '') + '</div></div>';
        });
        html += '</div>';
      }

      // High impact
      if (plan.high_impact && plan.high_impact.length > 0) {
        html += '<div class="coach-section"><h3>High Impact</h3>';
        plan.high_impact.forEach(function (item) {
          html += '<div class="coach-item high-impact"><div class="coach-item-name">' + esc(item.name) + '</div>' +
            '<div class="coach-item-detail">' + esc(item.how || item.what || '') + '</div></div>';
        });
        html += '</div>';
      }

      // Training plan
      if (plan.training_plan && plan.training_plan.length > 0) {
        html += '<div class="coach-section"><h3>Training Plan</h3>';
        plan.training_plan.forEach(function (item, i) {
          html += '<div class="coach-item"><div class="coach-item-name">' + (i + 1) + '. ' + esc(item.name) + '</div>' +
            '<div class="coach-item-detail">' + esc(item.how || item.what || '') + '</div></div>';
        });
        html += '</div>';
      }

      // Weakest categories
      if (plan.weakest_categories && plan.weakest_categories.length > 0) {
        html += '<div class="coach-section"><h3>Weakest Categories</h3>';
        plan.weakest_categories.forEach(function (cat) {
          var label = CATEGORY_LABELS[cat.category] || cat.category;
          var pct = cat.max > 0 ? Math.round((cat.score / cat.max) * 100) : 0;
          html += '<div class="progress-bar-container">' +
            '<div class="progress-bar-header"><span class="label">' + esc(label) +
            '</span><span class="value">' + pct + '%</span></div>' +
            '<div class="progress-bar"><div class="progress-bar-fill" style="width:' + pct + '%;background:var(--danger)"></div></div></div>';
        });
        html += '</div>';
      }

      tabEl.innerHTML = html;
      tabEl._loaded = true;
    } catch (err) {
      tabEl.innerHTML = '<div class="empty-state"><div class="empty-state-title">Could not load coach plan</div>' +
        '<div class="empty-state-text">' + esc(err.message) + '</div></div>';
      tabEl._loaded = true;
    }
  }

  async function loadHistoryTab(repoId, tabEl) {
    tabEl.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-muted)"><div class="spinner" style="margin:0 auto"></div></div>';
    try {
      var data = await api('/repos/' + repoId + '/quality/history');
      var history = data.history || [];

      if (history.length === 0) {
        tabEl.innerHTML = '<div class="empty-state"><div class="empty-state-icon">&#128203;</div>' +
          '<div class="empty-state-title">No assessment history</div>' +
          '<div class="empty-state-text">Past assessments will appear here.</div></div>';
        tabEl._loaded = true;
        return;
      }

      var html = '<div class="card">';
      history.forEach(function (h) {
        var grade = h.grade || getBeltGrade(h.score || 0);
        var rawColor = BELT_COLORS_RAW[grade] || '#8b949e';
        html += '<div class="history-item">' +
          '<div class="history-date">' + fmtDateTime(h.assessed_at || h.created_at) + '</div>' +
          '<div class="history-score" style="color:' + rawColor + '">' + Math.round(h.score || 0) + '%</div>' +
          renderBeltBadge(h.score, grade) +
          '</div>';
      });
      html += '</div>';

      tabEl.innerHTML = html;
      tabEl._loaded = true;
    } catch (err) {
      tabEl.innerHTML = '<div class="empty-state"><div class="empty-state-title">Could not load history</div>' +
        '<div class="empty-state-text">' + esc(err.message) + '</div></div>';
      tabEl._loaded = true;
    }
  }

  // ── Projects Page ───────────────────────────────────────
  async function renderProjects() {
    showLoading();
    try {
      var data = await api('/projects');
      var projects = data.projects || [];

      var html = '<div class="page-header"><h2>Projects</h2>' +
        '<button class="btn btn-primary" id="btn-create-project">New Project</button></div>';

      html += '<div class="grid-3" id="projects-grid">';
      if (projects.length === 0) {
        html += '<div class="empty-state" style="grid-column:1/-1">' +
          '<div class="empty-state-icon">&#128188;</div>' +
          '<div class="empty-state-title">No projects yet</div>' +
          '<div class="empty-state-text">Create a project to group repositories and team members together.</div></div>';
      } else {
        projects.forEach(function (p) {
          var statusClass = (p.status || 'active').toLowerCase();
          html += '<div class="project-card" data-project-id="' + esc(p.id) + '">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">' +
            '<div class="project-card-name">' + esc(p.name) + '</div>' +
            '<span class="project-status ' + esc(statusClass) + '">' + esc(p.status || 'active') + '</span>' +
            '</div>' +
            '<div class="project-card-desc">' + esc(p.description || 'No description') + '</div>' +
            '<div class="project-card-meta">' +
            '<span>' + (p.member_count || 0) + ' members</span>' +
            '<span>' + (p.repo_count || 0) + ' repos</span>' +
            (p.tech_stack ? '<span>' + esc(p.tech_stack) + '</span>' : '') +
            '</div></div>';
        });
      }
      html += '</div>';

      elMain.innerHTML = html;

      $('#btn-create-project').addEventListener('click', showCreateProjectModal);

      $$('.project-card').forEach(function (el) {
        el.addEventListener('click', function () {
          navigate('#/projects/' + el.dataset.projectId);
        });
      });
    } finally {
      hideLoading();
    }
  }

  function showCreateProjectModal() {
    var bodyHtml = '<form id="create-project-form">' +
      '<div class="form-group"><label for="proj-name">Project Name</label>' +
      '<input type="text" id="proj-name" required placeholder="My Project"></div>' +
      '<div class="form-group"><label for="proj-desc">Description</label>' +
      '<textarea id="proj-desc" rows="3" placeholder="What is this project about?"></textarea></div>' +
      '<div class="form-group"><label for="proj-tech">Tech Stack</label>' +
      '<input type="text" id="proj-tech" placeholder="e.g. Node.js, React, PostgreSQL"></div>' +
      '<button type="submit" class="btn btn-primary btn-full">Create Project</button>' +
      '</form>';
    openModal('New Project', bodyHtml);

    $('#create-project-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      showLoading();
      try {
        await api('/projects', 'POST', {
          name: $('#proj-name').value,
          description: $('#proj-desc').value,
          tech_stack: $('#proj-tech').value,
        });
        closeModal();
        toast('Project created!', 'success');
        await handleRoute();
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        hideLoading();
      }
    });
  }

  // ── Project Detail Page ─────────────────────────────────
  async function renderProjectDetail(id) {
    showLoading();
    try {
      var data = await api('/projects/' + id);
      var project = data.project;
      var members = project.members || [];
      var repos = project.repos || [];

      var html = '<a class="back-link" href="#/projects">&larr; Back to Projects</a>';

      // Header
      var statusClass = (project.status || 'active').toLowerCase();
      html += '<div class="project-header"><h2>' + esc(project.name) + '</h2>' +
        '<div class="project-desc">' + esc(project.description || '') + '</div>' +
        '<div class="project-header-meta">' +
        '<span class="project-status ' + esc(statusClass) + '">' + esc(project.status || 'active') + '</span>' +
        (project.tech_stack ? '<span class="text-muted">' + esc(project.tech_stack) + '</span>' : '') +
        '</div></div>';

      html += '<div class="grid-2">';

      // Members
      html += '<div class="card"><div class="card-header"><h3>Members</h3>' +
        '<button class="btn btn-sm" id="btn-add-member">Add Member</button></div>';
      if (members.length === 0) {
        html += '<div class="text-muted" style="font-size:0.9rem">No members yet</div>';
      } else {
        html += '<div class="member-list">';
        members.forEach(function (m) {
          html += '<div class="member-item"><div>' +
            '<div class="member-name">' + esc(m.first_name || m.email || 'User') + ' ' + esc(m.last_name || '') + '</div>' +
            '<div class="member-role">' + esc(m.role || 'member') + '</div>' +
            '</div></div>';
        });
        html += '</div>';
      }
      html += '</div>';

      // Repos
      html += '<div class="card"><div class="card-header"><h3>Repositories</h3>' +
        '<button class="btn btn-sm" id="btn-add-repo">Add Repo</button></div>';
      if (repos.length === 0) {
        html += '<div class="text-muted" style="font-size:0.9rem">No repositories assigned</div>';
      } else {
        repos.forEach(function (r) {
          var grade = r.quality_grade || null;
          var score = r.quality_score != null ? r.quality_score : null;
          html += '<div class="repo-card" data-repo-id="' + esc(r.id) + '" style="margin-bottom:10px">' +
            '<div class="repo-card-header"><div class="repo-card-name">' + esc(r.name) + '</div>' +
            renderBeltBadge(score, grade) + '</div></div>';
        });
      }
      html += '</div>';

      html += '</div>'; // end grid-2

      elMain.innerHTML = html;

      // Add member button
      $('#btn-add-member').addEventListener('click', function () {
        openModal('Add Member', '<form id="add-member-form">' +
          '<div class="form-group"><label for="member-user-id">User ID</label>' +
          '<input type="text" id="member-user-id" required placeholder="User UUID"></div>' +
          '<div class="form-group"><label for="member-role">Role</label>' +
          '<select id="member-role"><option value="member">Member</option>' +
          '<option value="lead">Lead</option><option value="admin">Admin</option></select></div>' +
          '<button type="submit" class="btn btn-primary btn-full">Add Member</button></form>');

        $('#add-member-form').addEventListener('submit', async function (e) {
          e.preventDefault();
          showLoading();
          try {
            await api('/projects/' + id + '/members', 'POST', {
              user_id: $('#member-user-id').value,
              role: $('#member-role').value,
            });
            closeModal();
            toast('Member added!', 'success');
            await renderProjectDetail(id);
          } catch (err) { toast(err.message, 'error'); }
          finally { hideLoading(); }
        });
      });

      // Add repo button
      $('#btn-add-repo').addEventListener('click', async function () {
        showLoading();
        try {
          var repoData = await api('/repos');
          var allRepos = repoData.repos || [];
          var assignedIds = new Set(repos.map(function (r) { return r.id; }));
          var available = allRepos.filter(function (r) { return !assignedIds.has(r.id); });

          var formHtml = '<form id="assign-repo-form">';
          if (available.length === 0) {
            formHtml += '<div class="text-muted">No unassigned repositories available.</div>';
          } else {
            formHtml += '<div class="form-group"><label for="assign-repo-select">Repository</label>' +
              '<select id="assign-repo-select">';
            available.forEach(function (r) {
              formHtml += '<option value="' + esc(r.id) + '">' + esc(r.name) + '</option>';
            });
            formHtml += '</select></div>' +
              '<button type="submit" class="btn btn-primary btn-full">Assign Repository</button>';
          }
          formHtml += '</form>';
          openModal('Add Repository', formHtml);

          if (available.length > 0) {
            $('#assign-repo-form').addEventListener('submit', async function (e) {
              e.preventDefault();
              showLoading();
              try {
                var repoId = $('#assign-repo-select').value;
                await api('/repos/' + repoId + '/project', 'POST', { project_id: id });
                closeModal();
                toast('Repository assigned!', 'success');
                await renderProjectDetail(id);
              } catch (err) { toast(err.message, 'error'); }
              finally { hideLoading(); }
            });
          }
        } catch (err) { toast(err.message, 'error'); }
        finally { hideLoading(); }
      });

      // Repo card clicks within project
      $$('.repo-card').forEach(function (el) {
        el.addEventListener('click', function () {
          navigate('#/repos/' + el.dataset.repoId);
        });
      });
    } finally {
      hideLoading();
    }
  }

  // ── Activity Page ───────────────────────────────────────
  async function renderActivity() {
    showLoading();
    try {
      var data = await api('/activity?limit=50');
      var activities = data.activities || [];

      var html = '<div class="page-header"><h2>Activity</h2></div>';

      html += '<div class="card">';
      if (activities.length === 0) {
        html += '<div class="empty-state"><div class="empty-state-icon">&#128337;</div>' +
          '<div class="empty-state-title">No activity yet</div>' +
          '<div class="empty-state-text">Actions like syncing repos, running assessments, and managing projects will appear here.</div></div>';
      } else {
        activities.forEach(function (a) {
          html += '<div class="activity-item">' +
            '<div class="activity-dot"></div>' +
            '<div class="activity-content">' +
            '<div class="activity-action">' + esc(a.action) + '</div>' +
            '<div class="activity-details">' + esc(a.details || '') + '</div>' +
            '</div>' +
            '<div class="activity-time">' + fmtDateTime(a.created_at) + '</div>' +
            '</div>';
        });
      }
      html += '</div>';

      elMain.innerHTML = html;
    } finally {
      hideLoading();
    }
  }

  // ── Settings Page ───────────────────────────────────────
  async function renderSettings() {
    showLoading();
    try {
      // Refresh user data
      var userData = await api('/auth/me');
      currentUser = userData.user;

      var html = '<div class="page-header"><h2>Settings</h2></div>';

      // Profile section
      html += '<div class="settings-section"><h3>Profile</h3>' +
        '<form id="profile-form">' +
        '<div class="form-group"><label for="settings-first-name">First Name</label>' +
        '<input type="text" id="settings-first-name" value="' + esc(currentUser.first_name || '') + '" required></div>' +
        '<div class="form-group"><label for="settings-last-name">Last Name</label>' +
        '<input type="text" id="settings-last-name" value="' + esc(currentUser.last_name || '') + '"></div>' +
        '<div class="form-group"><label>Email</label>' +
        '<input type="email" value="' + esc(currentUser.email || '') + '" disabled></div>' +
        '<button type="submit" class="btn btn-primary">Update Profile</button>' +
        '</form></div>';

      // GitHub connection
      html += '<div class="settings-section"><h3>GitHub Connection</h3>';
      if (currentUser.github_login) {
        html += '<div class="github-status">' +
          '<div class="status-dot connected"></div>' +
          '<div>Connected as <strong>@' + esc(currentUser.github_login) + '</strong></div>' +
          '</div>';
      } else {
        html += '<div class="github-status">' +
          '<div class="status-dot disconnected"></div>' +
          '<div>Not connected</div></div>' +
          '<form id="github-connect-form" style="margin-top:12px">' +
          '<div class="form-group"><label for="settings-pat">GitHub Personal Access Token</label>' +
          '<input type="password" id="settings-pat" required placeholder="ghp_...">' +
          '<small class="form-hint">Needs repo scope. Create at github.com/settings/tokens</small></div>' +
          '<button type="submit" class="btn btn-primary">Connect GitHub</button>' +
          '</form>';
      }
      html += '</div>';

      elMain.innerHTML = html;

      // Profile form submit
      $('#profile-form').addEventListener('submit', async function (e) {
        e.preventDefault();
        showLoading();
        try {
          await api('/auth/profile', 'PUT', {
            first_name: $('#settings-first-name').value,
            last_name: $('#settings-last-name').value,
          });
          toast('Profile updated!', 'success');
          // Refresh sidebar name
          var meData = await api('/auth/me');
          currentUser = meData.user;
          $('#user-name').textContent = (currentUser.first_name || '') + ' ' + (currentUser.last_name || '');
        } catch (err) { toast(err.message, 'error'); }
        finally { hideLoading(); }
      });

      // GitHub connect form
      var ghForm = $('#github-connect-form');
      if (ghForm) {
        ghForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          showLoading();
          try {
            await api('/auth/github/connect', 'POST', {
              github_token: $('#settings-pat').value,
            });
            toast('GitHub connected!', 'success');
            await renderSettings();
          } catch (err) { toast(err.message, 'error'); }
          finally { hideLoading(); }
        });
      }
    } finally {
      hideLoading();
    }
  }

  // ── Event Bindings ──────────────────────────────────────
  function bindEvents() {
    // Auth tabs
    $$('.auth-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        $$('.auth-tab').forEach(function (t) { t.classList.remove('active'); });
        tab.classList.add('active');
        var target = tab.dataset.tab;
        if (target === 'login') {
          $('#login-form').classList.remove('hidden');
          $('#register-form').classList.add('hidden');
        } else {
          $('#login-form').classList.add('hidden');
          $('#register-form').classList.remove('hidden');
        }
      });
    });

    // Login form
    $('#login-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      showLoading();
      try {
        var data = await api('/auth/login', 'POST', {
          email: $('#login-email').value,
          password: $('#login-password').value,
        });
        currentUser = data.user;
        await initCsrf();
        showApp();
        navigate('#/dashboard');
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        hideLoading();
      }
    });

    // Register form
    $('#register-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      showLoading();
      try {
        var data = await api('/auth/register', 'POST', {
          email: $('#reg-email').value,
          password: $('#reg-password').value,
          first_name: $('#reg-first-name').value,
          last_name: $('#reg-last-name').value,
        });
        currentUser = data.user;
        await initCsrf();
        showApp();
        navigate('#/dashboard');
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        hideLoading();
      }
    });

    // Theme toggle
    $('#theme-toggle').addEventListener('click', toggleTheme);

    // Mobile sidebar toggle
    $('#mobile-toggle').addEventListener('click', function () {
      elSidebar.classList.toggle('open');
    });

    // Close sidebar when clicking a nav item on mobile
    $$('.nav-item').forEach(function (item) {
      item.addEventListener('click', function () {
        if (window.innerWidth <= 768) {
          elSidebar.classList.remove('open');
        }
      });
    });

    // Logout
    $('#nav-logout').addEventListener('click', async function (e) {
      e.preventDefault();
      try {
        await api('/auth/logout', 'POST');
      } catch (_e) { /* ok */ }
      currentUser = null;
      showAuth();
    });

    // Modal close
    $('#modal-close').addEventListener('click', closeModal);
    elModal.addEventListener('click', function (e) {
      if (e.target === elModal) closeModal();
    });

    // Hash change routing
    window.addEventListener('hashchange', handleRoute);
  }

  // ── Init ────────────────────────────────────────────────
  async function init() {
    showLoading();
    bindEvents();
    try {
      await initCsrf();
      var authed = await checkAuth();
      if (authed) {
        showApp();
        if (!window.location.hash || window.location.hash === '#' || window.location.hash === '#/') {
          window.location.hash = '#/dashboard';
        }
        await handleRoute();
      } else {
        showAuth();
      }
    } catch (err) {
      showAuth();
    } finally {
      hideLoading();
    }
  }

  // Start the application
  init();
})();
