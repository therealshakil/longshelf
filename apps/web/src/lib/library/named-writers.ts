/**
 * The writers the About copy names, as Calibre spells them. Their pages are found by name when the
 * page loads, not by Calibre's author number, so merging or re-adding an author in Calibre can't
 * quietly point a link at the wrong writer. A name not found shows as plain text.
 */
export const NAMED_WRITERS = [
	'Phillis Wheatley',
	'Frederick Douglass',
	'W. E. B. Du Bois',
	'Alexander Pushkin',
	'Alexandre Dumas (père)',
	'Machado de Assis',
	'Sol Plaatje'
] as const;
