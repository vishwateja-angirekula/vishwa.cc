CREATE TABLE IF NOT EXISTS visits (planet TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0);
INSERT OR IGNORE INTO visits (planet, n) VALUES ('building', 0), ('learning', 0), ('exploring', 0);
CREATE TABLE IF NOT EXISTS planets (n INTEGER PRIMARY KEY, name TEXT, token TEXT NOT NULL, pick TEXT);
