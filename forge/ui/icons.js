// Little shapes for types (so colour is never the only cue) and the star stamp.
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const SHAPES = {
  Int: '<circle cx="8" cy="8" r="6.2"/>',
  Bool: '<path d="M8 1.5 14.5 8 8 14.5 1.5 8z"/>',
  Text: '<rect x="2" y="2" width="12" height="12" rx="3"/>',
  Fraction: '<path d="M8 1.8 14.6 14H1.4z"/>',
};

export const shape = (t) => (t ? `<svg class="sh" viewBox="0 0 16 16" aria-hidden="true">${SHAPES[t]}</svg>` : '');
// Before a player has met types, they're called by plain words instead.
const PLAIN = { Int: 'number', Bool: 'true or false', Text: 'words', Fraction: 'fraction' };
let plain = false;
export const setPlainTypes = (on) => { plain = on; };
export const typeName = (t) => (plain ? PLAIN[t] : t);
export const typeChip = (t) => `<span class="tyc t-${t}">${shape(t)}${typeName(t)}</span>`;
export const isPlain = () => plain;

export const STAR = '<svg viewBox="0 0 64 64"><path d="M32 3l8.6 17.5 19.3 2.8-14 13.6 3.3 19.2L32 47l-17.2 9.1 3.3-19.2-14-13.6 19.3-2.8z" fill="#ffd43b" stroke="#f59f00" stroke-width="3" stroke-linejoin="round"/></svg>';
