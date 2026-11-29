-- Spec 007 author lookups (specs/007-open-library/data-model.md, DR-0014). Additive only.
-- Written by the lookups Worker; the app reads them for /api/details/status.

-- One row per book looked up, hit or miss.
CREATE TABLE work_detail (
	book_id TEXT PRIMARY KEY,
	isbn TEXT NOT NULL,
	ol_work TEXT,
	matched_by TEXT CHECK (matched_by IN ('isbn', 'title')),
	first_year INTEGER,
	ol_authors TEXT,
	fetched_at TEXT NOT NULL
);

-- One row per Calibre author considered.
CREATE TABLE author_detail (
	author_id TEXT PRIMARY KEY,
	state TEXT NOT NULL CHECK (state IN ('matched', 'unmatched', 'conflict')),
	via_book_id TEXT,
	ol_author TEXT,
	wikidata TEXT,
	details TEXT,
	photo_sha256 TEXT,
	fetched_at TEXT NOT NULL
);

-- Books waiting for a lookup.
CREATE TABLE lookup_queue (
	book_id TEXT PRIMARY KEY,
	step TEXT NOT NULL CHECK (step IN ('work', 'author')),
	tries INTEGER NOT NULL DEFAULT 0,
	next_at TEXT NOT NULL
);
CREATE INDEX lookup_queue_next ON lookup_queue (next_at);

-- The service's switch and its current details document. One row.
CREATE TABLE lookup_state (
	id INTEGER PRIMARY KEY CHECK (id = 1),
	enabled INTEGER NOT NULL DEFAULT 1,
	last_run_at TEXT,
	paused TEXT,
	details_sha256 TEXT,
	previous_sha256 TEXT
);
INSERT INTO lookup_state (id) VALUES (1);
