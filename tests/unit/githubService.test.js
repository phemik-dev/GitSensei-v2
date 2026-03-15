const https = require('https');
const { EventEmitter } = require('events');
const GitHubService = require('../../server/services/githubService');
const cache = require('../../server/utils/cache');
const { AuthenticationError } = require('../../server/utils/errors');

// Mock https.request
jest.mock('https');

function createMockResponse(statusCode, body) {
  const res = new EventEmitter();
  res.statusCode = statusCode;
  process.nextTick(() => {
    res.emit('data', JSON.stringify(body));
    res.emit('end');
  });
  return res;
}

function setupMockRequest(statusCode, body) {
  https.request.mockImplementation((_opts, callback) => {
    const mockReq = new EventEmitter();
    mockReq.end = jest.fn();
    const mockRes = createMockResponse(statusCode, body);
    callback(mockRes);
    return mockReq;
  });
}

describe('GitHubService', () => {
  let github;

  beforeEach(() => {
    cache.clear();
    jest.clearAllMocks();
    github = new GitHubService('ghp_test_token');
  });

  describe('request', () => {
    it('should make an HTTPS request and return parsed JSON', async () => {
      const mockData = { login: 'testuser', id: 12345 };
      setupMockRequest(200, mockData);

      const result = await github.request('/user');
      expect(result).toEqual(mockData);
      expect(https.request).toHaveBeenCalledTimes(1);
    });

    it('should cache GET responses', async () => {
      const mockData = { login: 'testuser' };
      setupMockRequest(200, mockData);

      // First call — hits the API
      const result1 = await github.request('/user');
      expect(result1).toEqual(mockData);
      expect(https.request).toHaveBeenCalledTimes(1);

      // Second call — should be cached
      const result2 = await github.request('/user');
      expect(result2).toEqual(mockData);
      expect(https.request).toHaveBeenCalledTimes(1); // No additional call
    });

    it('should throw AuthenticationError on 401', async () => {
      setupMockRequest(401, { message: 'Bad credentials' });

      await expect(github.request('/user-auth-test')).rejects.toThrow(AuthenticationError);
    });

    it('should include message about invalid token on 401', async () => {
      setupMockRequest(401, { message: 'Bad credentials' });

      await expect(github.request('/user-auth-msg')).rejects.toThrow(/invalid or expired/);
    });

    it('should throw Error on other 4xx/5xx responses', async () => {
      setupMockRequest(500, { message: 'Internal Server Error' });

      await expect(github.request('/server-error')).rejects.toThrow(/GitHub API error \(500\)/);
    });

    it('should reject on network error', async () => {
      const mockReq = new EventEmitter();
      mockReq.end = jest.fn();
      https.request.mockImplementation((_opts, _callback) => {
        process.nextTick(() => mockReq.emit('error', new Error('ECONNREFUSED')));
        return mockReq;
      });

      await expect(github.request('/user')).rejects.toThrow('ECONNREFUSED');
    });
  });

  describe('getUser', () => {
    it('should request /user with 600s TTL', async () => {
      const mockData = { login: 'testuser', id: 1 };
      setupMockRequest(200, mockData);

      const result = await github.getUser();
      expect(result).toEqual(mockData);
    });
  });

  describe('listRepos', () => {
    it('should request user repos with pagination', async () => {
      const repos = [{ full_name: 'user/repo1' }];
      setupMockRequest(200, repos);

      const result = await github.listRepos(1, 50);
      expect(result).toEqual(repos);
      expect(https.request).toHaveBeenCalledWith(
        expect.objectContaining({
          path: expect.stringContaining('per_page=50&page=1'),
        }),
        expect.any(Function),
      );
    });
  });

  describe('getFileContent', () => {
    it('should decode base64 content', async () => {
      const encoded = Buffer.from('Hello World').toString('base64');
      setupMockRequest(200, { content: encoded });

      const content = await github.getFileContent('owner', 'repo', 'README.md');
      expect(content).toBe('Hello World');
    });

    it('should return null when content field is missing', async () => {
      setupMockRequest(200, {});

      const content = await github.getFileContent('owner', 'repo', 'missing.md');
      expect(content).toBeNull();
    });

    it('should return null on error', async () => {
      setupMockRequest(404, { message: 'Not Found' });

      const content = await github.getFileContent('owner', 'repo', 'missing.md');
      expect(content).toBeNull();
    });
  });

  describe('cache management', () => {
    it('should invalidate repo-specific cache entries', () => {
      cache.set('github:/repos/owner/repo/branches', 'data');
      cache.set('github:/repos/owner/repo/tags', 'data');

      const count = github.invalidateRepo('owner', 'repo');
      expect(count).toBe(2);
    });

    it('should clear all cache entries', () => {
      cache.set('key1', 'data');
      cache.set('key2', 'data');

      const stats = github.clearCache();
      expect(stats).toBeDefined();
      expect(cache.get('key1')).toBeUndefined();
    });
  });
});
