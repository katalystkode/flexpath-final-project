export default function JackControl({
  jack,
  isSelected,
  cursorClass = "",
  onClick,
  onMouseDown,
  onMouseEnter,
  onMouseLeave,
}) {
  if (jack?.type === "custom") return null;

  const isInput = jack.type === "input";
  const themeColor = isInput ? "#00f3ff" : "#ff0055";
  const darkBezelGradId = `dark-bezel-${jack.id}`;

  return (
    <div
      className={`jack-wrapper jack-control-box ${jack.type}-jack ${
        isSelected ? "selected active" : ""
      } ${cursorClass}`}
      data-jack-id={jack.id}
      style={{
        left: `${jack.x}%`,
        top: `${jack.y}%`,
      }}
      title={`${jack.name} (${jack.type.toUpperCase()})`}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(jack.id);
      }}
      onMouseDown={onMouseDown}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <svg
        className={`jack-svg ${jack.type}-jack module-control-svg overflow-visible ${
          isSelected ? "active-control-glow" : ""
        }`}
        data-jack-id={jack.id}
        width="100%"
        height="100%"
        viewBox="0 0 70 70"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id={darkBezelGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3b4453" />
            <stop offset="50%" stopColor="#1a202c" />
            <stop offset="100%" stopColor="#090c10" />
          </linearGradient>
          <clipPath id={`jack-center-cutout-${jack.id}`}>
            <path
              d="M 0 0 H 70 V 70 H 0 Z M 35 35 m -12 0 a 12 12 0 1 0 24 0 a 12 12 0 1 0 -24 0"
              clipRule="evenodd"
            />
          </clipPath>
        </defs>

        <g
          clipPath={`url(#jack-center-cutout-${jack.id})`}
          className="overflow-visible"
        >
          <circle
            cx="35"
            cy="35"
            r="25"
            fill="#05070a"
            stroke={`url(#${darkBezelGradId})`}
            strokeWidth="3.5"
          />
          <circle
            cx="35"
            cy="35"
            r="15"
            className="jack-inner-ring-glow"
            stroke={themeColor}
            strokeWidth="4.5"
            fill="none"
          />
        </g>
      </svg>
    </div>
  );
}
