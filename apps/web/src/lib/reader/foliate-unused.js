// Stands in for two imports in Readest's foliate-js fork that only its own build resolves
// (vite.config.ts `resolve.alias`). `@pdfjs/pdf.min.mjs` loads PDFs, which Longshelf never opens
// (READABLE_FORMATS is EPUB and KEPUB). `construct-style-sheets-polyfill` backfills
// `adoptedStyleSheets` for fixed-layout books, which every browser Longshelf supports has natively.
export {};
