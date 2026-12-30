/**
 * The in-house line icon set: one 24px grid, one stroke, drawn as bare path
 * data so a page can colour and size it however its own section needs.
 *
 * Lived in the homepage until the welcome page wanted the same four marks for
 * the same four claims. Two callers, one copy — a second hand-kept set would
 * drift the moment either page redrew a glyph.
 */
export const ICON_PATHS = {
  capture:
    'M10.5 4.5h5A3 3 0 0 1 18.5 7.5v5a3 3 0 0 1-3 3h-5a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3ZM7 9.5H6.5a3 3 0 0 0-3 3v5a3 3 0 0 0 3 3h5a3 3 0 0 0 3-3v-.5',
  pen: 'm4.5 20 1.1-4L16.4 5.2a1.9 1.9 0 0 1 2.7 2.7L8.3 18.7 4.5 20ZM14 7.6l2.7 2.7',
  export: 'M12 4v11M7 10.5l5 5 5-5M4.5 19.5h15',
  record: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M6.5 11h11a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 17.5 20h-11A1.5 1.5 0 0 1 5 18.5v-6A1.5 1.5 0 0 1 6.5 11Z',
  terminal: 'm5 7 5 5-5 5M12.5 17H19',
  send: 'M20 4 3.5 10.5l7 3 3 7L20 4ZM10.5 13.5 20 4',
} as const;
