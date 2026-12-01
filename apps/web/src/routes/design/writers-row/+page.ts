import { createSampleLibrary } from '@longshelf/shared/sample';
import type { PageLoad } from './$types';

// Loaded before render, so the row is there on the first paint (and in screenshots).
export const load: PageLoad = async () => ({ authors: await createSampleLibrary().authors() });
