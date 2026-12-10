# OPDS schemas

For the on-demand schema check, `pnpm --filter web test:opds` (spec 009 research R6, task T024).

- `opds-1.2.rnc`: the OPDS 1.2 RELAX NG schema, from
  [opds-community/specs, schema/1.2/opds.rnc](https://github.com/opds-community/specs/blob/master/schema/1.2/opds.rnc),
  saved 2026-12-10.
- `atom.rnc`: the Atom schema it includes, from
  [opds-community/opds-validator, res/atom.rnc](https://github.com/opds-community/opds-validator/blob/master/res/atom.rnc),
  saved 2026-12-10.

The check runs `jing -c`, which reads compact syntax directly. Install it once with
`! pkexec apt install jing`.
