CREATE TABLE IF NOT EXISTS visits (planet TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0);
INSERT OR IGNORE INTO visits (planet, n) VALUES ('building', 0), ('learning', 0), ('exploring', 0);
CREATE TABLE IF NOT EXISTS planets (n INTEGER PRIMARY KEY, name TEXT, token TEXT NOT NULL, pick TEXT);
-- These keep the star list and the search quick however many visitors there are.
CREATE INDEX IF NOT EXISTS named_newest ON planets (n) WHERE name IS NOT NULL;
CREATE INDEX IF NOT EXISTS named_az ON planets (name COLLATE NOCASE) WHERE name IS NOT NULL;
