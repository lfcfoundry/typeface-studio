// Start-up of the words reader, and the "Try another" step counter.
// The reader itself is understand.js; its word table (words-data.js) is unpacked once, after first paint.
import { warmWords } from './brief.js';
import { warmStyle } from './style.js';
let VARIANT = 0;
export function setVariant(n) { VARIANT = Math.max(0, n | 0); }
export function getVariant() { return VARIANT; }
export function warmMood() { return Promise.all([warmWords(), warmStyle()]); }
export const initMood = warmMood;
