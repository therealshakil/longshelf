-- Spec 016 (data-model.md): writers' named addresses, and each writer's details as published, after
-- the owner's corrections. Used by a public library only. Additive only.
CREATE TABLE writer_address (
	slug TEXT PRIMARY KEY,
	author_id TEXT NOT NULL,
	name TEXT NOT NULL,
	current INTEGER NOT NULL
);
CREATE INDEX writer_address_author ON writer_address (author_id);
ALTER TABLE author_detail ADD COLUMN published TEXT;
-- The catalogue the addresses were last brought up to date with. One row.
CREATE TABLE writer_address_state (
	id INTEGER PRIMARY KEY CHECK (id = 1),
	catalogue TEXT NOT NULL
);
