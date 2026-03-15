const cache = require('../../server/utils/cache');

describe('Cache Utility', () => {
  beforeEach(() => {
    cache.clear();
  });

  describe('set/get', () => {
    it('should store and retrieve a value', () => {
      cache.set('key1', { data: 'hello' });
      expect(cache.get('key1')).toEqual({ data: 'hello' });
    });

    it('should return undefined for a missing key', () => {
      expect(cache.get('nonexistent')).toBeUndefined();
    });

    it('should overwrite an existing key', () => {
      cache.set('key1', 'first');
      cache.set('key1', 'second');
      expect(cache.get('key1')).toBe('second');
    });

    it('should support custom TTL', () => {
      cache.set('short-ttl', 'value', 1); // 1 second
      expect(cache.get('short-ttl')).toBe('value');
    });
  });

  describe('TTL expiry', () => {
    it('should expire keys after TTL', async () => {
      cache.set('expiring', 'value', 1); // 1 second TTL
      expect(cache.get('expiring')).toBe('value');

      // Wait for expiry
      await new Promise((resolve) => setTimeout(resolve, 1100));
      expect(cache.get('expiring')).toBeUndefined();
    });
  });

  describe('del', () => {
    it('should delete a specific key', () => {
      cache.set('to-delete', 'value');
      cache.del('to-delete');
      expect(cache.get('to-delete')).toBeUndefined();
    });

    it('should not throw when deleting a nonexistent key', () => {
      expect(() => cache.del('nonexistent')).not.toThrow();
    });
  });

  describe('invalidatePattern', () => {
    it('should delete keys matching a pattern', () => {
      cache.set('github:/repos/owner/repo/branches', 'branches');
      cache.set('github:/repos/owner/repo/tags', 'tags');
      cache.set('github:/repos/other/repo/tags', 'other-tags');

      const count = cache.invalidatePattern('/repos/owner/repo');
      expect(count).toBe(2);
      expect(cache.get('github:/repos/owner/repo/branches')).toBeUndefined();
      expect(cache.get('github:/repos/owner/repo/tags')).toBeUndefined();
      expect(cache.get('github:/repos/other/repo/tags')).toBe('other-tags');
    });

    it('should return 0 when no keys match', () => {
      cache.set('key1', 'value');
      const count = cache.invalidatePattern('nonexistent-pattern');
      expect(count).toBe(0);
    });
  });

  describe('clear', () => {
    it('should remove all keys', () => {
      cache.set('a', 1);
      cache.set('b', 2);
      cache.set('c', 3);

      const stats = cache.clear();
      expect(stats).toBeDefined();
      expect(cache.get('a')).toBeUndefined();
      expect(cache.get('b')).toBeUndefined();
      expect(cache.get('c')).toBeUndefined();
    });
  });

  describe('stats', () => {
    it('should return cache statistics', () => {
      const stats = cache.stats();
      expect(stats).toHaveProperty('hits');
      expect(stats).toHaveProperty('misses');
      expect(stats).toHaveProperty('keys');
    });

    it('should track hits and misses', () => {
      cache.clear();
      cache.set('hit-key', 'value');
      cache.get('hit-key'); // hit
      cache.get('miss-key'); // miss

      const stats = cache.stats();
      expect(stats.hits).toBeGreaterThanOrEqual(1);
      expect(stats.misses).toBeGreaterThanOrEqual(1);
    });
  });
});
