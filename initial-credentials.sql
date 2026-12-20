-- For an existing database only. Never replace a changed credential with a guessed one.
BEGIN;
CREATE TABLE IF NOT EXISTS initial_credentials (
  id text PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
  encoded text NOT NULL
);
INSERT INTO initial_credentials(id,encoded)
SELECT id,pw FROM students
 WHERE profile->>'state'='최초'
   AND profile->>'changed' IS NULL AND profile->>'reset' IS NULL
   AND pw LIKE '$argon2id$%'
ON CONFLICT(id) DO NOTHING;
COMMIT;
-- A nonzero count requires the verified issuance archive. Do not generate substitutes.
SELECT count(*) AS missing_issued_credentials
  FROM students s LEFT JOIN initial_credentials a USING(id)
 WHERE a.id IS NULL AND s.id ~ '^ssafy17_[0-9]{4}$';
