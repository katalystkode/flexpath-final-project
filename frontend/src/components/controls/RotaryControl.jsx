import { getDefaultControlSize } from "../../utils/moduleCalibrationUtils";

export default function RotaryControl({
  jack,
  isSelected,
  isLocked,
  isInteractive = true,
  angle = 0,
  cursorClass = "",
  title,
  onClick,
  onMouseDown,
  onDoubleClick,
  onMouseEnter,
  onMouseLeave,
  onResizeMouseDown,
}) {
  const isAtten = jack.type === "attenuator";
  const activeThemeColor = isAtten ? "#a6ff00" : "#39ff14";
  const knobDiameter = Number(jack.size) || getDefaultControlSize(jack.type);

  const bezelGradId = `bezel-grad-${jack.id}`;
  const faceGradId = `face-3d-grad-${jack.id}`;

  return (
    <div
      className={`${isInteractive ? "jack-wrapper pointer-events-auto" : "pointer-events-none"} knob-control ${
        isAtten ? "knob-control--atten" : "knob-control--knob"
      } ${isSelected ? "selected active" : ""} ${cursorClass}`}
      data-jack-id={jack.id}
      style={{
        width: `${knobDiameter / 16}rem`,
        height: `${knobDiameter / 16}rem`,
        left: `${jack.x}%`,
        top: `${jack.y}%`,
      }}
      title={title || `${jack.name} (${(jack.subType || jack.type).toUpperCase()})`}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(jack.id);
      }}
      onMouseDown={onMouseDown}
      onDoubleClick={onDoubleClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <svg
        className={`jack-svg knob-jack module-control-svg overflow-visible ${
          isSelected ? "active-control-glow" : ""
        }`}
        data-jack-id={jack.id}
        width="100%"
        height="100%"
        viewBox="0 0 70 70"
      >
        <defs>
          <linearGradient
            id={bezelGradId}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="10"
            x2="0"
            y2="60"
          >
            <stop offset="0%" stopColor="#4a5568" />
            <stop offset="50%" stopColor="#282e38" />
            <stop offset="100%" stopColor="#11141a" />
          </linearGradient>
          <radialGradient id={faceGradId} cx="30%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#414f65" />
            <stop offset="35%" stopColor="#222b38" />
            <stop offset="75%" stopColor="#0d1117" />
            <stop offset="95%" stopColor="#07090d" />
            <stop offset="100%" stopColor="#020305" />
          </radialGradient>
          <filter id="needle-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <circle
          cx="35"
          cy="35"
          r="27"
          fill="#05070a"
          stroke={`url(#${bezelGradId})`}
          strokeWidth="4.5"
          className="knob-metallic-bezel"
        />
        <circle cx="35" cy="35" r="22" fill={`url(#${faceGradId})`} stroke="none" />

        <g stroke={activeThemeColor} strokeWidth="1.4" opacity="0.85">
          <line x1="35" y1="15" x2="35" y2="18" />
          <line x1="45" y1="18" x2="43.5" y2="20.5" />
          <line x1="52" y1="25" x2="49.5" y2="26.5" />
          <line x1="55" y1="35" x2="52" y2="35" />
          <line x1="52" y1="45" x2="49.5" y2="43.5" />
          <line x1="45" y1="52" x2="43.5" y2="49.5" />
          <line x1="35" y1="55" x2="35" y2="52" />
          <line x1="25" y1="52" x2="26.5" y2="49.5" />
          <line x1="18" y1="45" x2="20.5" y2="43.5" />
          <line x1="15" y1="35" x2="18" y2="35" />
          <line x1="18" y1="25" x2="20.5" y2="26.5" />
          <line x1="25" y1="18" x2="26.5" y2="20.5" />
        </g>

        <g transform={`rotate(${angle || 0}, 35, 35)`}>
          <polygon
            points="31.5,35 38.5,35 35,6"
            fill={activeThemeColor}
            filter="url(#needle-glow)"
          />
        </g>
      </svg>

      {!isLocked && isInteractive && onResizeMouseDown && (
        <div
          className="knob-resize-handle"
          title="Drag to Resize"
          onMouseDown={(e) => onResizeMouseDown?.(e, jack)}
        >
          <svg
            viewBox="0 0 24 24"
            width="100%"
            height="100%"
            className="overflow-visible"
          >
            <filter
              id={`resize-arrow-glow-${jack.id}`}
              x="-30%"
              y="-30%"
              width="160%"
              height="160%"
            >
              <feDropShadow
                dx="0"
                dy="1.5"
                stdDeviation="2"
                floodColor="#000000"
                floodOpacity="0.9"
              />
              <feDropShadow
                dx="0"
                dy="0"
                stdDeviation="1.5"
                floodColor={activeThemeColor}
                floodOpacity="0.5"
              />
            </filter>
            <path
              d="M 4 4 L 4 11.5 L 7.5 9.5 L 14.5 16.5 L 12.5 20 L 20 20 L 20 12.5 L 16.5 14.5 L 9.5 7.5 L 11.5 4 Z"
              fill="#080b0f"
              stroke={activeThemeColor}
              strokeWidth="1.4"
              strokeLinejoin="round"
              strokeLinecap="round"
              filter={`url(#resize-arrow-glow-${jack.id})`}
            />
          </svg>
        </div>
      )}
    </div>
  );
}
