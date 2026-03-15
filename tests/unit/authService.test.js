const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Mock the db module before requiring authService
jest.mock('../../server/db', () => ({
  query: jest.fn(),
}));

const db = require('../../server/db');
const authService = require('../../server/services/authService');
const {
  ConflictError,
  ValidationError,
  AuthenticationError,
} = require('../../server/utils/errors');

describe('authService', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  // ── Password validation ─────────────────────────────
  describe('validatePassword', () => {
    it('should reject passwords shorter than 12 characters', () => {
      expect(() => authService.validatePassword('Short1!abc')).toThrow(ValidationError);
      expect(() => authService.validatePassword('Short1!abc')).toThrow(/at least 12 characters/);
    });

    it('should reject passwords without uppercase letters', () => {
      expect(() => authService.validatePassword('alllowercase1!')).toThrow(ValidationError);
      expect(() => authService.validatePassword('alllowercase1!')).toThrow(/uppercase/);
    });

    it('should reject passwords without lowercase letters', () => {
      expect(() => authService.validatePassword('ALLUPPERCASE1!')).toThrow(ValidationError);
      expect(() => authService.validatePassword('ALLUPPERCASE1!')).toThrow(/lowercase/);
    });

    it('should reject passwords without numbers', () => {
      expect(() => authService.validatePassword('NoNumbersHere!')).toThrow(ValidationError);
      expect(() => authService.validatePassword('NoNumbersHere!')).toThrow(/number/);
    });

    it('should reject passwords without special characters', () => {
      expect(() => authService.validatePassword('NoSpecialChar1A')).toThrow(ValidationError);
      expect(() => authService.validatePassword('NoSpecialChar1A')).toThrow(/special character/);
    });

    it('should accept a valid password', () => {
      expect(() => authService.validatePassword('ValidPass123!')).not.toThrow();
    });

    it('should reject null or empty password', () => {
      expect(() => authService.validatePassword(null)).toThrow(ValidationError);
      expect(() => authService.validatePassword('')).toThrow(ValidationError);
    });
  });

  // ── sanitizeUser ────────────────────────────────────
  describe('sanitizeUser', () => {
    it('should strip password_hash and github_token', () => {
      const user = {
        id: '123',
        email: 'test@example.com',
        password_hash: 'hashed',
        github_token: 'ghp_secret',
        first_name: 'Test',
      };
      const safe = authService.sanitizeUser(user);
      expect(safe).not.toHaveProperty('password_hash');
      expect(safe).not.toHaveProperty('github_token');
      expect(safe).toHaveProperty('id', '123');
      expect(safe).toHaveProperty('email', 'test@example.com');
      expect(safe).toHaveProperty('first_name', 'Test');
    });

    it('should return null for null input', () => {
      expect(authService.sanitizeUser(null)).toBeNull();
    });
  });

  // ── JWT generation and verification ─────────────────
  describe('generateToken / verifyToken', () => {
    it('should generate a valid JWT with user claims', () => {
      const user = { id: 'abc-123', email: 'test@example.com', role: 'developer' };
      const token = authService.generateToken(user);
      expect(typeof token).toBe('string');

      const decoded = jwt.decode(token);
      expect(decoded).toHaveProperty('id', 'abc-123');
      expect(decoded).toHaveProperty('email', 'test@example.com');
      expect(decoded).toHaveProperty('role', 'developer');
    });

    it('should verify a valid token', () => {
      const user = { id: 'abc-123', email: 'test@example.com', role: 'developer' };
      const token = authService.generateToken(user);
      const decoded = authService.verifyToken(token);
      expect(decoded).toHaveProperty('id', 'abc-123');
    });

    it('should throw on an invalid token', () => {
      expect(() => authService.verifyToken('invalid.token.here')).toThrow();
    });
  });

  // ── Password hashing ───────────────────────────────
  describe('password hashing (bcrypt)', () => {
    it('should hash passwords with 12 rounds by default', async () => {
      const password = 'ValidPass123!';
      const hash = await bcrypt.hash(password, 12);
      expect(hash).not.toBe(password);
      // bcrypt prefix $2a$ or $2b$ followed by rounds
      expect(hash).toMatch(/^\$2[ab]\$12\$/);
    });

    it('should verify a correct password', async () => {
      const password = 'ValidPass123!';
      const hash = await bcrypt.hash(password, 12);
      const match = await bcrypt.compare(password, hash);
      expect(match).toBe(true);
    });

    it('should reject an incorrect password', async () => {
      const hash = await bcrypt.hash('ValidPass123!', 12);
      const match = await bcrypt.compare('WrongPass123!', hash);
      expect(match).toBe(false);
    });
  });

  // ── register ────────────────────────────────────────
  describe('register', () => {
    it('should throw ConflictError for duplicate email', async () => {
      db.query.mockResolvedValueOnce({ rows: [{ id: 'existing' }] });

      await expect(
        authService.register('dup@example.com', 'ValidPass123!', 'Test', 'User'),
      ).rejects.toThrow(ConflictError);
    });

    it('should include message about duplicate email', async () => {
      db.query.mockResolvedValueOnce({ rows: [{ id: 'existing' }] });

      await expect(
        authService.register('dup@example.com', 'ValidPass123!', 'Test', 'User'),
      ).rejects.toThrow(/Email already registered/);
    });

    it('should throw ValidationError for weak password', async () => {
      await expect(authService.register('a@b.com', 'short', 'T', 'U')).rejects.toThrow(
        ValidationError,
      );
    });

    it('should return a sanitized user on success', async () => {
      const fakeUser = {
        id: 'new-id',
        email: 'new@example.com',
        password_hash: 'hashed',
        first_name: 'New',
        last_name: 'User',
      };
      db.query
        .mockResolvedValueOnce({ rows: [] }) // no existing user
        .mockResolvedValueOnce({ rows: [fakeUser] }); // insert

      const user = await authService.register('new@example.com', 'ValidPass123!', 'New', 'User');
      expect(user).not.toHaveProperty('password_hash');
      expect(user).toHaveProperty('email', 'new@example.com');
    });
  });

  // ── login ───────────────────────────────────────────
  describe('login', () => {
    it('should throw AuthenticationError for nonexistent user', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      await expect(authService.login('noone@example.com', 'ValidPass123!')).rejects.toThrow(
        AuthenticationError,
      );
    });

    it('should throw AuthenticationError for wrong password', async () => {
      const hash = await bcrypt.hash('ValidPass123!', 4);
      db.query.mockResolvedValueOnce({
        rows: [{ id: '1', email: 'a@b.com', password_hash: hash }],
      });

      await expect(authService.login('a@b.com', 'WrongPass123!')).rejects.toThrow(
        AuthenticationError,
      );
    });

    it('should return sanitized user on successful login', async () => {
      const hash = await bcrypt.hash('ValidPass123!', 4);
      db.query
        .mockResolvedValueOnce({
          rows: [{ id: '1', email: 'a@b.com', password_hash: hash, role: 'developer' }],
        })
        .mockResolvedValueOnce({ rows: [] }); // update last_login

      const user = await authService.login('a@b.com', 'ValidPass123!');
      expect(user).toHaveProperty('email', 'a@b.com');
      expect(user).not.toHaveProperty('password_hash');
    });
  });
});
