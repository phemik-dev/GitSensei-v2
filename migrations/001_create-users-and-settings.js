exports.up = (pgm) => {
  // Enable UUID extension
  pgm.sql('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');

  // Create user role enum
  pgm.createType('user_role', ['admin', 'lead', 'developer', 'reviewer', 'viewer']);

  // Users table
  pgm.createTable('users', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('uuid_generate_v4()') },
    email: { type: 'text', notNull: true, unique: true },
    password_hash: { type: 'text' }, // nullable for GitHub-only users
    first_name: { type: 'text' },
    last_name: { type: 'text' },
    role: { type: 'user_role', default: 'developer' },
    github_id: { type: 'text', unique: true },
    github_login: { type: 'text' },
    github_avatar: { type: 'text' },
    github_token: { type: 'text' },
    is_active: { type: 'boolean', default: true },
    last_login: { type: 'timestamp' },
    created_at: { type: 'timestamp', default: pgm.func('NOW()') },
    updated_at: { type: 'timestamp', default: pgm.func('NOW()') },
  });

  pgm.createIndex('users', 'email');
  pgm.createIndex('users', 'github_id');

  // Settings table (key-value store)
  pgm.createTable('settings', {
    key: { type: 'text', primaryKey: true },
    value: { type: 'text', notNull: true },
    updated_at: { type: 'timestamp', default: pgm.func('NOW()') },
  });
};

exports.down = (pgm) => {
  pgm.dropTable('settings');
  pgm.dropTable('users');
  pgm.dropType('user_role');
};
