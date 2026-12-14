// Match the canonical composed form so a decomposed accent can use its precomposed glyph.
export function missingCodepoints(text, supported) {
  const normalized = String(text ?? '').normalize('NFC');
  return [...new Set(Array.from(normalized)
    .filter(ch => !/[\n\r\t]/.test(ch) && !supported.has(ch.codePointAt(0))))];
}
