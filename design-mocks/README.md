# Design mocks

Static HTML mocks for design review with Impeccable live mode. Not app code.

**Status: approved reference (owner sign-off 2026-11-23).** The built app and `apps/web/DESIGN.md` are now the source of truth. The "Mock state" links are review controls, not product UI, and `pnpm design:compare` hides them. The mocks predate the Longshelf name.

Serve from the repo root with `apps/web/node_modules/.bin/vite design-mocks --port 8411 --strictPort --host 127.0.0.1` and open http://127.0.0.1:8411/. Vite reloads the page when an HTML file changes and swaps `styles.css` in place.

## Sample data

Titles, authors and covers come from [Standard Ebooks](https://standardebooks.org/), whose
text and cover art are in the U.S. public domain and whose own work is dedicated to the public
domain (source: https://standardebooks.org/about). Fetched 2026-11-18 from the popularity
listing; `se-books.json` links each book to its page.

Collections, reading progress, dates, suggestions and genre counts are invented for the mock.

Author photo: `authors/jane-austen.jpg`, Cassandra Austen’s sketch of Jane Austen (about 1810), public domain per Wikimedia Commons (https://commons.wikimedia.org/wiki/File:CassandraAusten-JaneAusten(c.1810)_hires.jpg); Commons notes that a third party has made copyright claims over reproductions. Biography text is a short summary written for the mock.

Showcase mock (`showcase.html`, spec 008 T002): covers of books by writers of African descent from [Standard Ebooks](https://standardebooks.org/), fetched 2026-11-30, public domain on the same terms as above. Titles, counts, regions and sources are from `docs/showcase/first-release.csv`; the collections and the book description are written for the mock.

Showcase writer portraits (`authors/`, fetched 2026-11-30): each is the lead image of the writer's English Wikipedia article, kept only where Wikimedia Commons marks it public domain, at 400px. Sources: [Hurston](https://commons.wikimedia.org/wiki/File:Hurston-Zora-Neale-LOC.jpg), [Douglass](https://commons.wikimedia.org/wiki/File:Frederick_Douglass_%28circa_1879%29_%28cropped%29.jpg), [Wheatley](https://commons.wikimedia.org/wiki/File:Phillis_Wheatley_frontispiece.jpg), [Du Bois](https://commons.wikimedia.org/wiki/File:W.E.B._Du_Bois_by_James_E._Purdy%2C_1907_%283x4%29.jpg), [Chesnutt](https://commons.wikimedia.org/wiki/File:Charles_W_Chesnutt_40.jpg), [Hughes](https://commons.wikimedia.org/wiki/File:Langston_Hughes_by_Carl_Van_Vechten_Trim.jpg), [Larsen](https://commons.wikimedia.org/wiki/File:NellaLarsen1928.jpg), [McKay](https://commons.wikimedia.org/wiki/File:Claude_McKay_James_L._Allen_Portrait_Edit.jpg), [Dunbar](https://commons.wikimedia.org/wiki/File:Paul_Laurence_Dunbar_circa_1890.jpg), [Seacole](https://commons.wikimedia.org/wiki/File:Mary_Jane_Seacole.jpeg), [Thurman](https://commons.wikimedia.org/wiki/File:WallaceThurman.jpeg), [Fauset](https://commons.wikimedia.org/wiki/File:Negro_Poets_and_Their_Poems-0182.jpg). The Hurston bio in the mock is written for it, not copied from Wikipedia.

Text settings mock (`reader-settings.html`, spec 010): approved by the owner 2026-12-01. Reading text is from Middlemarch (Standard Ebooks, public domain), as in `reader.html`.

Promo site mock (`promo-site.html`, spec 017): approved by the owner 2026-12-16 ("The Three-Part System Sheet"). Uses five public-domain Standard Ebooks covers in `promo-covers/` (*The Souls of Black Folk*, *Narrative of the Life of Frederick Douglass*, *Quicksand*, *Not Without Laughter*, *Cane*), carried into production by `apps/site`.
