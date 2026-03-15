const {
  AppError,
  NotFoundError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  ConflictError,
  RateLimitError,
} = require('../../server/utils/errors');

describe('Custom Error Hierarchy', () => {
  describe('AppError', () => {
    it('should have the correct statusCode and message', () => {
      const error = new AppError('Something went wrong', 500);
      expect(error.message).toBe('Something went wrong');
      expect(error.statusCode).toBe(500);
    });

    it('should default isOperational to true', () => {
      const error = new AppError('Operational error', 400);
      expect(error.isOperational).toBe(true);
    });

    it('should allow isOperational to be set to false', () => {
      const error = new AppError('Programming error', 500, false);
      expect(error.isOperational).toBe(false);
    });

    it('should be an instance of Error', () => {
      const error = new AppError('Test', 500);
      expect(error).toBeInstanceOf(Error);
    });

    it('should capture a stack trace', () => {
      const error = new AppError('Test', 500);
      expect(error.stack).toBeDefined();
      expect(error.stack).toContain('errors.test.js');
    });
  });

  describe('NotFoundError', () => {
    it('should have statusCode 404', () => {
      const error = new NotFoundError('User');
      expect(error.statusCode).toBe(404);
    });

    it('should format message with entity name', () => {
      const error = new NotFoundError('Repository');
      expect(error.message).toBe('Repository not found');
    });

    it('should be an instance of AppError', () => {
      const error = new NotFoundError('User');
      expect(error).toBeInstanceOf(AppError);
    });

    it('should be operational', () => {
      const error = new NotFoundError('User');
      expect(error.isOperational).toBe(true);
    });
  });

  describe('ValidationError', () => {
    it('should have statusCode 400', () => {
      const error = new ValidationError('Invalid email format');
      expect(error.statusCode).toBe(400);
    });

    it('should have the provided message', () => {
      const error = new ValidationError('Password too short');
      expect(error.message).toBe('Password too short');
    });

    it('should be an instance of AppError', () => {
      const error = new ValidationError('Invalid');
      expect(error).toBeInstanceOf(AppError);
    });
  });

  describe('AuthenticationError', () => {
    it('should have statusCode 401', () => {
      const error = new AuthenticationError();
      expect(error.statusCode).toBe(401);
    });

    it('should have a default message', () => {
      const error = new AuthenticationError();
      expect(error.message).toBe('Not authenticated');
    });

    it('should allow a custom message', () => {
      const error = new AuthenticationError('Token expired');
      expect(error.message).toBe('Token expired');
    });

    it('should be an instance of AppError', () => {
      const error = new AuthenticationError();
      expect(error).toBeInstanceOf(AppError);
    });
  });

  describe('AuthorizationError', () => {
    it('should have statusCode 403', () => {
      const error = new AuthorizationError();
      expect(error.statusCode).toBe(403);
    });

    it('should have a default message', () => {
      const error = new AuthorizationError();
      expect(error.message).toBe('Not authorized');
    });

    it('should allow a custom message', () => {
      const error = new AuthorizationError('Admin only');
      expect(error.message).toBe('Admin only');
    });

    it('should be an instance of AppError', () => {
      const error = new AuthorizationError();
      expect(error).toBeInstanceOf(AppError);
    });
  });

  describe('ConflictError', () => {
    it('should have statusCode 409', () => {
      const error = new ConflictError('Email already registered');
      expect(error.statusCode).toBe(409);
    });

    it('should have the provided message', () => {
      const error = new ConflictError('Duplicate entry');
      expect(error.message).toBe('Duplicate entry');
    });

    it('should be an instance of AppError', () => {
      const error = new ConflictError('Conflict');
      expect(error).toBeInstanceOf(AppError);
    });
  });

  describe('RateLimitError', () => {
    it('should have statusCode 429', () => {
      const error = new RateLimitError();
      expect(error.statusCode).toBe(429);
    });

    it('should have a fixed message', () => {
      const error = new RateLimitError();
      expect(error.message).toBe('Rate limit exceeded');
    });

    it('should be an instance of AppError', () => {
      const error = new RateLimitError();
      expect(error).toBeInstanceOf(AppError);
    });
  });
});
