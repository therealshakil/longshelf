/**
 * Whether the app is offline (spec 006 R1, FR-012): no connection, or the library came from the
 * saved copy because the network didn't answer. The root layout works this out for the header and
 * writes it here, so shelves, search and the Download control agree with the header.
 */
let offline = $state(false);

const state = {
	get offline() {
		return offline;
	}
};

export function connection(): { readonly offline: boolean } {
	return state;
}

export function setOffline(value: boolean): void {
	offline = value;
}
