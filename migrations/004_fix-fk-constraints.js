/**
 * Fix missing ON DELETE clauses for user-referencing foreign keys.
 * Without these, deleting a user would fail with FK violation errors
 * on assessments.assessed_by and repositories.synced_by.
 */

exports.up = (pgm) => {
  // assessments.assessed_by: drop and recreate with SET NULL
  pgm.sql(`
    ALTER TABLE assessments 
    DROP CONSTRAINT IF EXISTS assessments_assessed_by_fkey
  `);
  pgm.sql(`
    ALTER TABLE assessments 
    ADD CONSTRAINT assessments_assessed_by_fkey 
    FOREIGN KEY (assessed_by) REFERENCES users(id) ON DELETE SET NULL
  `);

  // repositories.synced_by: drop and recreate with SET NULL
  pgm.sql(`
    ALTER TABLE repositories 
    DROP CONSTRAINT IF EXISTS repositories_synced_by_fkey
  `);
  pgm.sql(`
    ALTER TABLE repositories 
    ADD CONSTRAINT repositories_synced_by_fkey 
    FOREIGN KEY (synced_by) REFERENCES users(id) ON DELETE SET NULL
  `);
};

exports.down = (pgm) => {
  // Revert to original constraints without ON DELETE
  pgm.sql(`
    ALTER TABLE assessments 
    DROP CONSTRAINT IF EXISTS assessments_assessed_by_fkey
  `);
  pgm.sql(`
    ALTER TABLE assessments 
    ADD CONSTRAINT assessments_assessed_by_fkey 
    FOREIGN KEY (assessed_by) REFERENCES users(id)
  `);

  pgm.sql(`
    ALTER TABLE repositories 
    DROP CONSTRAINT IF EXISTS repositories_synced_by_fkey
  `);
  pgm.sql(`
    ALTER TABLE repositories 
    ADD CONSTRAINT repositories_synced_by_fkey 
    FOREIGN KEY (synced_by) REFERENCES users(id)
  `);
};
