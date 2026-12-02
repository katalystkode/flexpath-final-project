export default function Button({
  children,
  variant = "default",
  onClick,
  type = "button",
  disabled = false,
  className = "",
}) {
  const baseStyles =
    "font-mono font-semibold tracking-wider rounded-[6px] cursor-pointer flex items-center justify-center text-center";

  const variants = {
    default: "btn-default",
    danger: "btn-danger",
    secondary: "secondary-btn",
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`${baseStyles} ${variants[variant] || variants.default} ${className}`}
    >
      {children}
    </button>
  );
}
