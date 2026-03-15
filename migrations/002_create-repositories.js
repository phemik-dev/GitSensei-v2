exports.up = (pgm) => {
  pgm.createTable('repositories', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('uuid_generate_v4()') },
    github_full_name: { type: 'text', notNull: true, unique: true },
    name: { type: 'text', notNull: true },
    owner: { type: 'text', notNull: true },
    description: { type: 'text' },
    url: { type: 'text', notNull: true },
    clone_url: { type: 'text', notNull: true },
    default_branch: { type: 'text', default: 'main' },
    is_private: { type: 'boolean', default: false },
    language: { type: 'text' },
    stars: { type: 'integer', default: 0 },
    forks: { type: 'integer', default: 0 },
    open_issues: { type: 'integer', default: 0 },
    last_push_at: { type: 'text' },
    quality_score: { type: 'integer', default: 0 },
    quality_grade: { type: 'text', default: 'unassessed' },
    quality_details: { type: 'jsonb' },
    last_assessed_at: { type: 'timestamp' },
    last_synced_at: { type: 'timestamp' },
    synced_by: { type: 'uuid', references: 'users' },
    created_at: { type: 'timestamp', default: pgm.func('NOW()') },
    updated_at: { type: 'timestamp', default: pgm.func('NOW()') },
  });

  pgm.createIndex('repositories', 'github_full_name');
  pgm.createIndex('repositories', 'quality_grade');
  pgm.createIndex('repositories', 'language');
};

exports.down = (pgm) => {
  pgm.dropTable('repositories');
};
