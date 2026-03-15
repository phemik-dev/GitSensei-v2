exports.up = (pgm) => {
  pgm.createTable('assessments', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('uuid_generate_v4()') },
    repo_id: { type: 'uuid', notNull: true, references: 'repositories', onDelete: 'CASCADE' },
    score: { type: 'integer', default: 0 },
    grade: { type: 'text', default: 'unassessed' },
    total_earned: { type: 'integer', default: 0 },
    total_max: { type: 'integer', default: 0 },
    details: { type: 'jsonb' },
    coach_plan: { type: 'jsonb' },
    repo_dna: { type: 'jsonb' },
    assessed_by: { type: 'uuid', references: 'users' },
    created_at: { type: 'timestamp', default: pgm.func('NOW()') },
  });

  pgm.createIndex('assessments', 'repo_id');

  pgm.createTable('quality_checks', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('uuid_generate_v4()') },
    assessment_id: {
      type: 'uuid',
      notNull: true,
      references: 'assessments',
      onDelete: 'CASCADE',
    },
    repo_id: { type: 'uuid', notNull: true, references: 'repositories', onDelete: 'CASCADE' },
    check_key: { type: 'text', notNull: true },
    check_name: { type: 'text', notNull: true },
    category: { type: 'text', notNull: true },
    weight: { type: 'integer', notNull: true },
    passed: { type: 'boolean', default: false },
    score: { type: 'integer', default: 0 },
    detail: { type: 'text' },
    evidence: { type: 'text' },
    created_at: { type: 'timestamp', default: pgm.func('NOW()') },
  });

  pgm.createIndex('quality_checks', 'assessment_id');
  pgm.createIndex('quality_checks', 'repo_id');
};

exports.down = (pgm) => {
  pgm.dropTable('quality_checks');
  pgm.dropTable('assessments');
};
