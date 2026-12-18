// Glyph set for the matrix-style digital rain and decode text effects
export const KATAKANA =
  "ｦｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ";
export const MATRIX_GLYPHS = Array.from(`${KATAKANA}0123456789KAOTICSYNHMRXZ`);
export const MATRIX_FONT_FAMILY = '"Noto Sans JP", monospace';

export const randomGlyph = () =>
  MATRIX_GLYPHS[Math.floor(Math.random() * MATRIX_GLYPHS.length)];

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
