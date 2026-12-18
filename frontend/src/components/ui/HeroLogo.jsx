import logo from "../../assets/images/logo/matrix-io-logo.png";

// Matrix I/O logo with boot-up scanline reveal and subtle 3D extrusion
export default function HeroLogo({ compact = false }) {
  return (
    <div
      className={`hero-logo transition-all duration-500 ease-in-out ${
        compact ? "" : "-mt-[clamp(18px,2.3vw,42px)]"
      }`}
    >
      <img
        src={logo}
        alt="MATRIX IO"
        className={`hero-logo-img w-auto object-contain transition-all duration-500 ease-in-out ${
          compact
            ? "max-h-[clamp(36px,3.5vw,64px)]"
            : "max-h-[clamp(130px,14vw,250px)]"
        }`}
      />
    </div>
  );
}
