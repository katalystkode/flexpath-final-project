import { useNavigate, useLocation } from "react-router-dom";
import logo from "../assets/images/logo/matrix-io-logo.png";
import Button from "./ui/Button";

export default function NotFound() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="absolute inset-0 z-10 grid place-items-center p-6 select-none">
      <div className="matrix-glass-card relative z-10 flex flex-col items-center justify-center w-full max-w-[clamp(340px,46vw,780px)] p-[clamp(1.75rem,3vw,3.25rem)] rounded-2xl text-center">
        {/* LOGO */}
        <img
          src={logo}
          alt="MATRIX IO"
          className="w-auto object-contain max-h-[clamp(75px,8vw,130px)] mb-2 drop-shadow-[0_0_12px_rgba(0,255,204,0.45)]"
        />

        {/* GLOWING 404 READOUT */}
        <div className="relative flex items-center justify-center my-1">
          <span className="font-mono font-black text-[clamp(3.25rem,6vw,5.25rem)] leading-none tracking-[0.14em] text-[#00ffc4] [text-shadow:0_0_18px_rgba(0,255,196,0.55),0_0_42px_rgba(0,255,196,0.25)]">
            404
          </span>
        </div>

        <h1 className="font-mono text-[clamp(0.85rem,1.15vw,1.2rem)] font-bold text-[#ff3366] tracking-[0.18em] uppercase mt-1 mb-2 drop-shadow-[0_0_8px_rgba(255,51,102,0.45)]">
          Signal Path Not Found // Unpatched Route
        </h1>

        {/* INVALID ROUTE TERMINAL BADGE */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#080c12]/80 border border-[#00ffc4]/30 font-mono text-xs text-[#8a94a6] mb-4 max-w-full overflow-hidden">
          <i className="bi bi-plug-fill text-[#ff3366] shrink-0"></i>
          <span className="truncate">
            UNPATCHED ROUTE:{" "}
            <strong className="text-[#00ffc4]">{location.pathname}</strong>
          </span>
        </div>

        <p className="font-sans text-sm text-[#94a3b8] max-w-md mb-6 leading-relaxed">
          The requested frequency coordinates do not correspond to an active
          module or workspace in the Matrix I/O system.
        </p>

        {/* ACTION BUTTON */}
        <div className="w-full max-w-[clamp(240px,22vw,360px)]">
          <Button
            variant="default"
            className="w-full py-[clamp(0.65rem,0.9vw,1rem)] text-[clamp(0.8rem,1vw,1.05rem)]"
            onClick={() => navigate("/", { replace: true })}
          >
            RETURN TO HOME
          </Button>
        </div>
      </div>
    </div>
  );
}
