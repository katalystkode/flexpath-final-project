import { useContext, useEffect, useRef } from "react";
import { ModalContext } from "../context/ModalContext";

export default function DigitalRain() {
  const canvasRef = useRef(null);
  const modalCtx = useContext(ModalContext);
  const isModalOpenRef = useRef(false);
  isModalOpenRef.current = Boolean(modalCtx?.activeModal);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    const characters = "01010101010101010101XYZKAOTICSYNTHMATRIXIO";
    const fontSize = 16;
    let drops = [];

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const columns = Math.ceil(canvas.width / fontSize);
      if (columns > drops.length) {
        drops = [...drops, ...Array(columns - drops.length).fill(1)];
      } else {
        drops = drops.slice(0, columns);
      }
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const draw = () => {
      // Pause canvas while a modal is open so modal typing stays lag-free
      if (isModalOpenRef.current) return;

      // Turn off shadow blur so the background clearing rect stays dark/transparent black
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(10, 13, 18, 0.15)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Turn ON shadow blur and color specifically for the glowing text glyphs
      ctx.shadowBlur = 14;
      ctx.shadowColor = "#00ffcc";

      ctx.fillStyle = "#00ffcc";
      ctx.font = `${fontSize}px "JetBrains Mono", monospace`;

      for (let i = 0; i < drops.length; i++) {
        const text = characters.charAt(
          Math.floor(Math.random() * characters.length)
        );

        ctx.fillText(text, i * fontSize, drops[i] * fontSize);

        if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i]++;
      }
    };

    const interval = setInterval(draw, 165);

    return () => {
      clearInterval(interval);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full z-0 pointer-events-none block opacity-[0.85]"
    />
  );
}
