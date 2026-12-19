// COLOR HELPER UTILITIES
// Dynamically finds and colorizes CSS color names and hex codes inside custom control text and option lists.

const CSS_COLORS = [
  "red",
  "green",
  "blue",
  "yellow",
  "orange",
  "purple",
  "pink",
  "cyan",
  "magenta",
  "white",
  "black",
  "gray",
  "grey",
  "lime",
  "indigo",
  "violet",
  "teal",
  "gold",
  "silver",
  "maroon",
  "navy",
  "olive",
  "coral",
  "salmon",
  "mint",
  "aqua",
  "fuchsia",
  "crimson",
  "turquoise",
  "plum",
];

const COLOR_REGEX = new RegExp(
  `(#(?:[0-9a-f]{3}|[0-9a-f]{6})\\b|\\b(?:${CSS_COLORS.join("|")})\\b)`,
  "gi"
);

/**
 * Renders text as React elements with matching color names and hex codes colorized with a glowing text effect.
 */
export function renderColorizedText(text) {
  if (!text) return null;
  const str = String(text);

  const parts = str.split(COLOR_REGEX);
  return parts.map((part, index) => {
    if (!part) return null;
    const lower = part.toLowerCase();
    const isHex = part.startsWith("#");
    const isNamedColor = CSS_COLORS.includes(lower);

    if (isHex || isNamedColor) {
      if (lower === "black") {
        return (
          <span key={index} className="colorized-token-black">
            {part}
          </span>
        );
      }
      const colorVal = isHex ? part : lower === "mint" ? "#00ffc4" : lower;
      return (
        <span
          key={index}
          className="font-bold"
          style={{
            color: colorVal,
            filter: `drop-shadow(0 0 4px ${colorVal})`,
          }}
        >
          {part}
        </span>
      );
    }
    return part;
  });
}

// Extracts the first matching CSS color name or hex code from a label (used for LED tinting)
export function extractColorFromText(text, fallback = "#00ffc4") {
  if (!text) return fallback;
  const match = String(text).match(COLOR_REGEX);
  if (!match || !match[0]) return fallback;
  const token = match[0].toLowerCase();
  if (token === "mint") return "#00ffc4";
  if (token === "black") return "#64748b";
  return match[0];
}
