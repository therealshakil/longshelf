/** Heading letters for long lists (spec 002 US3, spec 011). */
/** The first letter of a sort key, as a heading letter; anything else files under "#". */
export function headingLetter(sortKey: string): string {
	const c = sortKey.normalize('NFD').charAt(0).toUpperCase();
	return /[A-Z]/.test(c) ? c : '#';
}
