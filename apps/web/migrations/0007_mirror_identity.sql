-- Spec 008 (FR-003a, data-model.md): the Calibre library this mirror was first filled from.
-- One row. Later uploads from any other library are refused. Additive only.
CREATE TABLE mirror_identity (
	id INTEGER PRIMARY KEY CHECK (id = 1),
	library_id TEXT NOT NULL,
	library_name TEXT,
	first_seen_at TEXT NOT NULL
);
