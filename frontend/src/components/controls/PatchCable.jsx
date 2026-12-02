import { JACK_RING_RADIUS } from "../../utils/patchCableUtils";

// Helper to compute lighter / darker 3D shading stops for any hex color
function adjustBrightness(hex, percent) {
  if (!hex || typeof hex !== "string" || !hex.startsWith("#")) {
    return hex || "#00ffc4";
  }
  let cleanHex = hex.replace("#", "");
  if (cleanHex.length === 3) {
    cleanHex = cleanHex
      .split("")
      .map((c) => c + c)
      .join("");
  }
  const num = parseInt(cleanHex, 16);
  if (isNaN(num)) return hex;

  let r = (num >> 16) + Math.round(255 * (percent / 100));
  let g = ((num >> 8) & 0x00ff) + Math.round(255 * (percent / 100));
  let b = (num & 0x0000ff) + Math.round(255 * (percent / 100));

  r = Math.min(255, Math.max(0, r));
  g = Math.min(255, Math.max(0, g));
  b = Math.min(255, Math.max(0, b));

  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

// Renders a 3D SVG Bezier patch cable and matching hollow source/destination jack plug rings
export default function PatchCable({
  cable,
  isSelected = false,
  isHovered = false,
  isDimmed = false,
  onSelect,
  onHover,
}) {
  const cableWidth = isSelected ? 8.5 : isHovered ? 8 : 7;
  const ringStrokeWidth = isSelected ? 7 : isHovered ? 6.5 : 5.5;
  const ringRadius = JACK_RING_RADIUS;

  const isDarkColor =
    cable.color === "#1a1a1a" ||
    cable.color === "#000000" ||
    cable.color === "#11141a" ||
    cable.color?.toLowerCase() === "black";
  const glowColor = isDarkColor ? "#00ffc4" : cable.color;

  const isWhite =
    cable.color === "#ffffff" ||
    cable.color?.toLowerCase() === "white" ||
    cable.color?.toLowerCase() === "#fff";

  const highlightColor = isDarkColor
    ? "#5a6678"
    : isWhite
    ? "#ffffff"
    : adjustBrightness(cable.color, 32);

  const midtoneColor = isWhite ? "#e2e8f0" : cable.color;

  const shadowColor = isDarkColor
    ? "#05070a"
    : isWhite
    ? "#94a3b8"
    : adjustBrightness(cable.color, -35);

  const safeId = (
    cable.id || `${cable.fromJackId || "x1"}-${cable.toJackId || "x2"}`
  ).replace(/[^a-zA-Z0-9-_]/g, "_");
  const cableGradId = `cable-3d-${safeId}`;
  const auraStyle = { filter: `drop-shadow(0 0 6px ${glowColor})` };

  return (
    <g
      className={`patch-cable-group ${isSelected ? "selected" : ""} ${
        isHovered ? "hovered" : ""
      }`}
      style={isDimmed ? { opacity: isHovered ? 0.75 : 0.3 } : undefined}
      onMouseEnter={() => onHover?.(true)}
      onMouseLeave={() => onHover?.(false)}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.();
      }}
    >
      <title>{`${cable.fromName} ➔ ${cable.toName}`}</title>

      <defs>
        <linearGradient id={cableGradId} x1="25%" y1="0%" x2="75%" y2="100%">
          <stop offset="0%" stopColor={highlightColor} />
          <stop offset="45%" stopColor={midtoneColor} />
          <stop offset="100%" stopColor={shadowColor} />
        </linearGradient>
      </defs>

      {/* INVISIBLE WIDE HIT-TESTING STROKE FOR SMOOTH HOVER & CLICK */}
      <path
        d={cable.d}
        fill="none"
        stroke="transparent"
        strokeWidth="24"
        strokeLinecap="round"
        className="patch-cable-hit"
      />

      {/* SUBTLE SELECTION / HOVER COLOR GLOW AURA */}
      {(isSelected || isHovered) && (
        <>
          <path
            d={cable.d}
            fill="none"
            stroke={glowColor}
            strokeWidth={cableWidth + 6}
            strokeLinecap="round"
            opacity={isSelected ? 0.45 : 0.25}
            className="patch-cable-aura"
            style={auraStyle}
          />
          <circle
            cx={cable.x1}
            cy={cable.y1}
            r={ringRadius + 4}
            fill="none"
            stroke={glowColor}
            strokeWidth="2"
            opacity={isSelected ? 0.9 : 0.5}
            className="patch-cable-aura"
            style={auraStyle}
          />
          <circle
            cx={cable.x2}
            cy={cable.y2}
            r={ringRadius + 4}
            fill="none"
            stroke={glowColor}
            strokeWidth="2"
            opacity={isSelected ? 0.9 : 0.5}
            className="patch-cable-aura"
            style={auraStyle}
          />
        </>
      )}

      {/* 3D CABLE STRAND */}
      <path
        d={cable.d}
        fill="none"
        stroke={`url(#${cableGradId})`}
        strokeWidth={cableWidth}
        strokeLinecap="round"
        opacity={isSelected ? 1.0 : 0.95}
        className={`patch-cable-strand ${
          isDarkColor ? "patch-cable-strand--dark" : ""
        }`}
      />

      {/* SOURCE JACK CONNECTION: 3D HOLLOW PLUG RING */}
      <circle
        cx={cable.x1}
        cy={cable.y1}
        r={ringRadius}
        fill="none"
        stroke={`url(#${cableGradId})`}
        strokeWidth={ringStrokeWidth}
        opacity={isSelected ? 1.0 : 0.95}
        className={`patch-cable-ring ${
          isDarkColor ? "patch-cable-ring--dark" : ""
        }`}
      />
      <circle
        cx={cable.x1}
        cy={cable.y1}
        r={ringRadius - ringStrokeWidth / 2 + 0.5}
        fill="none"
        stroke="rgba(255, 255, 255, 0.3)"
        strokeWidth="0.8"
        className="pointer-events-none"
      />

      {/* DESTINATION JACK CONNECTION: 3D HOLLOW PLUG RING */}
      <circle
        cx={cable.x2}
        cy={cable.y2}
        r={ringRadius}
        fill="none"
        stroke={`url(#${cableGradId})`}
        strokeWidth={ringStrokeWidth}
        opacity={isSelected ? 1.0 : 0.95}
        className={`patch-cable-ring ${
          isDarkColor ? "patch-cable-ring--dark" : ""
        }`}
      />
      <circle
        cx={cable.x2}
        cy={cable.y2}
        r={ringRadius - ringStrokeWidth / 2 + 0.5}
        fill="none"
        stroke="rgba(255, 255, 255, 0.3)"
        strokeWidth="0.8"
        className="pointer-events-none"
      />
    </g>
  );
}
