# Contract: public gate and upload identity (spec 008)

## Who may reach what

| Path | Private (`PUBLIC_READING` unset) | Public (`PUBLIC_READING` = `"1"`) |
|---|---|---|
| Pages and static assets | owner's Access sign-in | anyone |
| `GET /api/catalog`, `/api/covers/*`, `/api/files/*` | owner | anyone |
| `GET /api/details`, `/api/portraits/*` | owner | anyone (amendment 2: writer pages, fed by the public lookups Worker) |
| `/api/details/status`, `/api/details/enabled` | owner | 404 (no Settings) |
| `/api/progress` (any method) | owner | 404 (FR-008) |
| `/api/ai/*` | owner | 404 (FR-009) |
| `/api/ingest/*` | CLI service token | CLI service token |
| anything else | owner | refused (403) |

Rules:
- Only the exact value `"1"` opens reading. A missing, empty or other value means the private rules
  (fail closed).
- The open list is explicit: a new route is closed on the public library until it's added.
- Public responses carry no cookies and no identity.
- `x-robots-tag: noindex, nofollow` stays on both (research R10).

## Caching (public only)

| Response | `cache-control` |
|---|---|
| `/api/covers/<sha>`, `/api/files/<sha>`, thumbnails | `public, max-age=31536000, immutable` (keyed by SHA-256) |
| `/api/catalog` (the current catalogue, with its SHA as the ETag) | `public, max-age=300`; revalidated by ETag after that |

(Corrected while building, 2026-11-29: the catalogue is one address with an ETag, not a pointer
plus a separate document.)

The private library keeps today's `private` caching.

## At the daily limit (FR-017)

When a catalogue or file request fails with Cloudflare's daily-limit error (1027) or any 5xx, the
app shows the resting page: "The library is resting until tomorrow. Books you've downloaded still
open." Wording set with the mock. No retry loop; it checks again on the next visit.

## Upload identity (FR-003a)

`POST /api/ingest/plan` gains a required field:

```json
{ "library": { "id": "<calibre library_id>", "name": "Calibre Showcase" }, "books": [ … ] }
```

| Mirror state | Plan request | Result |
|---|---|---|
| no `mirror_identity` row | any id | row written; plan continues |
| row with id X | id X | plan continues |
| row with id X | id Y | `409` `{ "error": "This mirror belongs to the library \"<name X>\". You sent \"<name Y>\". Check the target." }`; nothing changes, the upload lock isn't taken |
| any | no `library` field | `400` (an older CLI); message says to update the CLI |
