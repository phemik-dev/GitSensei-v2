exports.up = (pgm) => {
  // Project status enum
  pgm.createType('project_status', ['active', 'archived', 'draft']);

  pgm.createTable('projects', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('uuid_generate_v4()') },
    name: { type: 'text', notNull: true },
    slug: { type: 'text', notNull: true, unique: true },
    description: { type: 'text' },
    status: { type: 'project_status', default: 'active' },
    tech_stack: { type: 'jsonb' },
    created_by: { type: 'uuid', references: 'users', onDelete: 'SET NULL' },
    created_at: { type: 'timestamp', default: pgm.func('NOW()') },
    updated_at: { type: 'timestamp', default: pgm.func('NOW()') },
  });
  pgm.createIndex('projects', 'slug');
  pgm.createIndex('projects', 'created_by');

  pgm.createTable('project_members', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('uuid_generate_v4()') },
    project_id: { type: 'uuid', notNull: true, references: 'projects', onDelete: 'CASCADE' },
    user_id: { type: 'uuid', notNull: true, references: 'users', onDelete: 'CASCADE' },
    role: { type: 'text', default: 'member' },
    joined_at: { type: 'timestamp', default: pgm.func('NOW()') },
  });
  pgm.addConstraint('project_members', 'project_members_unique', {
    unique: ['project_id', 'user_id'],
  });
  pgm.createIndex('project_members', 'project_id');
  pgm.createIndex('project_members', 'user_id');

  // Add project_id to repositories
  pgm.addColumn('repositories', {
    project_id: { type: 'uuid', references: 'projects', onDelete: 'SET NULL' },
  });
  pgm.createIndex('repositories', 'project_id');

  // Activity log
  pgm.createTable('activity_log', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('uuid_generate_v4()') },
    project_id: { type: 'uuid', references: 'projects', onDelete: 'SET NULL' },
    repo_id: { type: 'uuid', references: 'repositories', onDelete: 'SET NULL' },
    user_id: { type: 'uuid', references: 'users', onDelete: 'SET NULL' },
    action: { type: 'text', notNull: true },
    entity_type: { type: 'text' },
    entity_id: { type: 'uuid' },
    details: { type: 'jsonb' },
    created_at: { type: 'timestamp', default: pgm.func('NOW()') },
  });
  pgm.createIndex('activity_log', 'project_id');
  pgm.createIndex('activity_log', 'repo_id');
  pgm.createIndex('activity_log', 'user_id');
  pgm.createIndex('activity_log', 'created_at');
};

exports.down = (pgm) => {
  pgm.dropTable('activity_log');
  pgm.removeColumn('repositories', 'project_id');
  pgm.dropTable('project_members');
  pgm.dropTable('projects');
  pgm.dropType('project_status');
};
