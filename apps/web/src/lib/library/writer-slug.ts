/** A writer's address made from their name (spec 016 FR-001). Shared by the server and the app. */
import { shelfSlug } from '@longshelf/shared/library';

export const writerSlug = (a: { id: string; name: string }): string =>
	shelfSlug(a.name) || `writer-${shelfSlug(a.id)}`;
