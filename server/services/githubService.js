const https = require('https');
const cache = require('../utils/cache');
const logger = require('../utils/logger');
const { AuthenticationError } = require('../utils/errors');

class GitHubService {
  constructor(token) {
    this.token = token;
    this.baseUrl = 'api.github.com';
  }

  /**
   * Core request method with caching for GET requests.
   */
  request(path, { method = 'GET', ttl = 300 } = {}) {
    const cacheKey = `github:${path}`;
    if (method === 'GET') {
      const cached = cache.get(cacheKey);
      if (cached) {
        return Promise.resolve(cached);
      }
    }

    return new Promise((resolve, reject) => {
      const req = https.request(
        {
          hostname: this.baseUrl,
          path,
          method,
          headers: {
            Authorization: `Bearer ${this.token}`,
            Accept: 'application/vnd.github.v3+json',
            'User-Agent': 'GitSensei/2.0',
          },
        },
        (res) => {
          let body = '';
          res.on('data', (chunk) => (body += chunk));
          res.on('end', () => {
            if (res.statusCode === 401) {
              reject(new AuthenticationError('GitHub token is invalid or expired'));
              return;
            }
            if (res.statusCode >= 400) {
              let message = body;
              try {
                const parsed = JSON.parse(body);
                message = parsed.message || body;
              } catch (_e) {
                // use raw body as message
              }
              reject(new Error(`GitHub API error (${res.statusCode}): ${message}`));
              return;
            }
            try {
              const data = JSON.parse(body);
              if (method === 'GET') {
                cache.set(cacheKey, data, ttl);
              }
              resolve(data);
            } catch (parseErr) {
              reject(new Error(`Failed to parse GitHub response: ${parseErr.message}`));
            }
          });
        },
      );
      req.on('error', (err) => {
        logger.error({ err, path }, 'GitHub API request failed');
        reject(err);
      });
      req.end();
    });
  }

  getUser() {
    return this.request('/user', { ttl: 600 });
  }

  listRepos(page = 1, perPage = 100) {
    return this.request(
      `/user/repos?per_page=${perPage}&page=${page}&sort=updated&affiliation=owner,collaborator`,
    );
  }

  getRepo(owner, repo) {
    return this.request(`/repos/${owner}/${repo}`);
  }

  async getTree(owner, repo, branch = 'HEAD') {
    let ref = branch;
    if (ref === 'HEAD') {
      const repoData = await this.getRepo(owner, repo);
      ref = repoData.default_branch || 'main';
    }
    return this.request(`/repos/${owner}/${repo}/git/trees/${ref}?recursive=1`);
  }

  async getFileContent(owner, repo, path) {
    try {
      const data = await this.request(`/repos/${owner}/${repo}/contents/${path}`);
      return data.content ? Buffer.from(data.content, 'base64').toString() : null;
    } catch (_err) {
      return null;
    }
  }

  getCommits(owner, repo, perPage = 10) {
    return this.request(`/repos/${owner}/${repo}/commits?per_page=${perPage}`);
  }

  getBranches(owner, repo) {
    return this.request(`/repos/${owner}/${repo}/branches`);
  }

  getTags(owner, repo) {
    return this.request(`/repos/${owner}/${repo}/tags`);
  }

  getLanguages(owner, repo) {
    return this.request(`/repos/${owner}/${repo}/languages`, { ttl: 600 });
  }

  invalidateRepo(owner, repo) {
    return cache.invalidatePattern(`/repos/${owner}/${repo}`);
  }

  clearCache() {
    return cache.clear();
  }
}

module.exports = GitHubService;
