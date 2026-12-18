import { useId } from "react";
import { getDefaultControlSize } from "../../utils/moduleCalibrationUtils";

const ELECTRIC_PURPLE = "#c04dff";
const ELECTRIC_PURPLE_CORE = "#f0abfc";

export default function FaderControl({
  jack,
  isSelected,
  isLocked,
  isInteractive = true,
  value = 0,
  cursorClass = "",
  title,
  onClick,
  onMouseDown,
  onDoubleClick,
  onMouseEnter,
  onMouseLeave,
  onResizeMouseDown,
  onRotateMouseDown,
}) {
  const uid = useId().replace(/:/g, "");
  const faderLength = Number(jack.size) || getDefaultControlSize("fader");
  const rotation = typeof jack.rotation === "number" ? jack.rotation : 0;
  const clampedValue = Math.max(-50, Math.min(50, Number(value) || 0));
  const capTopPercent = 50 - clampedValue;

  const capBodyGradId = `fader-cap-body-${uid}`;
  const capTopFacetGradId = `fader-cap-top-${uid}`;
  const capBotFacetGradId = `fader-cap-bot-${uid}`;
  const capRimGradId = `fader-cap-rim-${uid}`;
  const capGlowId = `fader-line-glow-${uid}`;
  const handleGlowId = `fader-handle-glow-${uid}`;

  return (
    <div
      className={`${
        isInteractive ? "jack-wrapper pointer-events-auto" : "pointer-events-none"
      } fader-control ${isSelected ? "selected active" : ""} ${cursorClass}`}
      data-jack-id={jack.id}
      style={{
        left: `${jack.x}%`,
        top: `${jack.y}%`,
        height: `${faderLength / 16}rem`,
        transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
      }}
      title={title || `${jack.name} (FADER)`}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(jack.id);
      }}
      onMouseDown={onMouseDown}
      onDoubleClick={onDoubleClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="fader-track-bezel">
        <div className="fader-track-slot" />
      </div>

      <div className="fader-cap-travel">
        <div
          className="fader-cap"
          data-fader-cap="true"
          style={{ top: `${capTopPercent}%` }}
        >
          <svg
            className="fader-cap-svg overflow-visible"
            viewBox="0 0 44 28"
            width="100%"
            height="100%"
          >
            <defs>
              <linearGradient id={capRimGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#d8b4fe" stopOpacity="0.85" />
                <stop offset="45%" stopColor="#7e22ce" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#1e0536" stopOpacity="0.95" />
              </linearGradient>
              <linearGradient id={capTopFacetGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#a855f7" />
                <stop offset="55%" stopColor="#6b21a8" />
                <stop offset="100%" stopColor="#3b0764" />
              </linearGradient>
              <linearGradient id={capBodyGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#24053d" />
                <stop offset="50%" stopColor="#150326" />
                <stop offset="100%" stopColor="#24053d" />
              </linearGradient>
              <linearGradient id={capBotFacetGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#4c1d95" />
                <stop offset="50%" stopColor="#2e1065" />
                <stop offset="100%" stopColor="#17042b" />
              </linearGradient>
              <filter id={capGlowId} x="-40%" y="-80%" width="180%" height="260%">
                <feGaussianBlur stdDeviation="1.8" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <rect
              x="1.5"
              y="1.5"
              width="41"
              height="25"
              rx="4"
              fill={`url(#${capBodyGradId})`}
              stroke={`url(#${capRimGradId})`}
              strokeWidth="1.6"
            />

            <polygon
              points="3,2.5 41,2.5 38.5,10.5 5.5,10.5"
              fill={`url(#${capTopFacetGradId})`}
              opacity="0.92"
            />

            <polygon
              points="5.5,17.5 38.5,17.5 41,25.5 3,25.5"
              fill={`url(#${capBotFacetGradId})`}
              opacity="0.95"
            />

            <line x1="8" y1="6.5" x2="36" y2="6.5" stroke="#e9d5ff" strokeOpacity="0.28" strokeWidth="1" />
            <line x1="8" y1="21.5" x2="36" y2="21.5" stroke="#a855f7" strokeOpacity="0.22" strokeWidth="1" />

            <rect x="3.5" y="11" width="37" height="6" rx="1.5" fill="#090212" />
            <rect
              x="4.5"
              y="12.7"
              width="35"
              height="2.6"
              rx="1.3"
              fill={ELECTRIC_PURPLE}
              filter={`url(#${capGlowId})`}
            />
            <rect
              x="6"
              y="13.35"
              width="32"
              height="1.3"
              rx="0.65"
              fill={ELECTRIC_PURPLE_CORE}
            />
          </svg>
        </div>
      </div>

      {!isLocked && isInteractive && onRotateMouseDown && (
        <div
          className="fader-rotate-handle"
          title="Drag to Rotate Orientation (5° steps)"
          onMouseDown={(e) => onRotateMouseDown(e, jack)}
        >
          <svg viewBox="0 0 24 24" width="100%" height="100%" className="overflow-visible">
            <defs>
              <filter id={handleGlowId} x="-35%" y="-35%" width="170%" height="170%">
                <feDropShadow dx="0" dy="1.5" stdDeviation="2" floodColor="#000000" floodOpacity="0.9" />
                <feDropShadow dx="0" dy="0" stdDeviation="1.5" floodColor={ELECTRIC_PURPLE} floodOpacity="0.6" />
              </filter>
            </defs>
            <circle
              cx="12"
              cy="12"
              r="9.5"
              fill="#080b0f"
              stroke={ELECTRIC_PURPLE}
              strokeWidth="1.5"
              filter={`url(#${handleGlowId})`}
            />
            <path
              d="M 16.2 10.2 A 4.8 4.8 0 1 0 16.5 14.2"
              fill="none"
              stroke={ELECTRIC_PURPLE_CORE}
              strokeWidth="1.7"
              strokeLinecap="round"
            />
            <polyline
              points="13.4,10.4 16.5,10.5 16.7,7.4"
              fill="none"
              stroke={ELECTRIC_PURPLE_CORE}
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}

      {!isLocked && isInteractive && onResizeMouseDown && (
        <div
          className="fader-resize-handle"
          title="Drag to Resize Fader Length"
          onMouseDown={(e) => onResizeMouseDown(e, jack)}
        >
          <svg viewBox="0 0 24 24" width="100%" height="100%" className="overflow-visible">
            <circle
              cx="12"
              cy="12"
              r="9.5"
              fill="#080b0f"
              stroke={ELECTRIC_PURPLE}
              strokeWidth="1.5"
            />
            <path
              d="M 12 6.2 L 12 17.8 M 9 9 L 12 6 L 15 9 M 9 15 L 12 18 L 15 15"
              fill="none"
              stroke={ELECTRIC_PURPLE_CORE}
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}
    </div>
  );
}
