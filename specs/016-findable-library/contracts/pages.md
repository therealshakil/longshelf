# Contract: what each address answers

On a public library. The private library answers as it does today, apart from writer names working in links.

| Address | Status | Listed when open | Text without scripts |
|---|---|---|---|
| `/` | 200 | yes | Name, line, links to every collection, genre and writer |
| `/about`, `/takedown`, `/opds-feed` | 200 | yes | The page's own text |
| `/book/<id>` | 200 or 404 | yes, every book | Title, writers, year, language, genres, collections, source, description and period passages if any, links |
| `/library/authors/<name>` | 200 or 404 | yes | Name, dates, biography with its credit, related writers, books here |
| `/library/authors/<old name or number>` | 301 to the name | no | None |
| `/library/shelf/<kind>/<id>` | 200 or 404 | yes | Name, count, its books |
| `/read/<id>`, `/search`, `/settings/*`, `/design/*` | as today | no | None |
| `/api/*`, `/opds/*` | as today | no | Not a page |
| `/sitemap.xml` | 200 open, 404 closed | no | Every listed address, once |
| `/robots.txt` | 200 | no | See below |

**Header.** `x-robots-tag` is `noindex, nofollow` on everything while closed. While open it's absent on listed
pages and `noindex` on the rest.

**Head tags** on every page in the first five rows with text: `title`, `description`, `canonical`, `og:title`,
`og:description`, `og:url`, `og:type`, `og:site_name`, `twitter:card`, and `og:image` with `og:image:alt` when
there's a picture.

**`robots.txt`**

- Private, or any build that isn't public: `User-agent: *`, `Disallow: /`.
- Public: crawling allowed, the search-yes, training-no signal, the named training crawlers disallowed, and the
  sitemap's address while open.

**Safety**

- Everything from the library is escaped. Descriptions hold HTML from Calibre, so they become plain text.
- If building the text fails, the page is served as today with `noindex`. A visitor never sees an error because
  of this feature.
