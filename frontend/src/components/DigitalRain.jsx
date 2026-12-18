import { useContext, useEffect, useRef } from "react";
import { ModalContext } from "../context/ModalContext";
import { useTheme } from "../context/ThemeContext";
import {
  KATAKANA,
  MATRIX_GLYPHS,
  MATRIX_FONT_FAMILY,
  prefersReducedMotion,
  randomGlyph,
} from "../utils/matrixGlyphs";

const FONT_SIZE = 16;
const GLOW = 14;
const SPRITE_SIZE = FONT_SIZE + GLOW * 2;
const FADE_ALPHA = 0.15;
const MIN_ALPHA = 0.03;
const BG_COLOR = "rgb(10, 13, 18)";
const TRAIL_ROWS = 22;
const FRAME_MS = 165;

const randomSpeed = () => 0.55 + Math.random() * 0.45;

// Pre-render each glowing glyph once so frames copy images instead of blurring live.
// Katakana are mirrored like the film's original code.
function buildSprites() {
  const font = `500 ${FONT_SIZE}px ${MATRIX_FONT_FAMILY}`;
  const sprites = {};
  for (const ch of new Set(MATRIX_GLYPHS)) {
    const sprite = document.createElement("canvas");
    sprite.width = SPRITE_SIZE;
    sprite.height = SPRITE_SIZE;
    const g = sprite.getContext("2d");
    g.font = font;
    g.fillStyle = "#00ffcc";
    g.shadowColor = "#00ffcc";
    g.shadowBlur = GLOW;
    if (KATAKANA.includes(ch)) {
      g.translate(SPRITE_SIZE, 0);
      g.scale(-1, 1);
    }
    const x = GLOW + (FONT_SIZE - g.measureText(ch).width) / 2;
    g.fillText(ch, x, GLOW + FONT_SIZE);
    sprites[ch] = sprite;
  }
  return sprites;
}

export default function DigitalRain() {
  const canvasRef = useRef(null);
  const modalCtx = useContext(ModalContext);
  const themeCtx = useTheme();
  const isModalOpenRef = useRef(false);
  isModalOpenRef.current = Boolean(modalCtx?.activeModal);
  const isRainPausedRef = useRef(false);
  isRainPausedRef.current = Boolean(themeCtx?.isRainPaused);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let sprites = {};
    let columns = [];
    let interval = null;
    let cancelled = false;
    const reduceMotion = prefersReducedMotion();
    const startStatic = reduceMotion || isRainPausedRef.current;

    // Each column keeps its own glyph per row, so the rain reveals a fixed grid that slowly mutates
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const columnCount = Math.ceil(canvas.width / FONT_SIZE);
      const rowCount = Math.ceil(canvas.height / FONT_SIZE) + 1;
      columns = Array.from({ length: columnCount }, (_, i) => {
        const col = columns[i] || {
          y: startStatic ? Math.random() * (rowCount + TRAIL_ROWS) : 1,
          speed: randomSpeed(),
          cells: [],
        };
        col.cells = Array.from(
          { length: rowCount },
          (_, r) => col.cells[r] ?? randomGlyph()
        );
        return col;
      });
    };
    resizeCanvas();

    const drawGlyph = (ch, colIndex, row) => {
      ctx.drawImage(
        sprites[ch],
        colIndex * FONT_SIZE - GLOW,
        row * FONT_SIZE - FONT_SIZE - GLOW
      );
    };

    // Swap a glyph somewhere in a visible trail; the next frame redraws it at the right brightness
    const mutateTrailGlyph = () => {
      if (!columns.length) return;
      const col = columns[Math.floor(Math.random() * columns.length)];
      const row = Math.floor(col.y) - 1 - Math.floor(Math.random() * TRAIL_ROWS);
      if (row >= 1 && row < col.cells.length) col.cells[row] = randomGlyph();
    };

    // Redraw every trail from scratch each frame, fading glyphs by age, so nothing smears or ghosts
    const draw = (advance = true) => {
      // Pause canvas while a modal is open, paused in Settings, or the browser tab is hidden
      if (
        advance &&
        (isModalOpenRef.current || isRainPausedRef.current || document.hidden)
      ) {
        return;
      }

      if (advance) {
        const mutations = Math.ceil(columns.length * 0.15);
        for (let k = 0; k < mutations; k++) mutateTrailGlyph();
      }

      ctx.globalAlpha = 1;
      ctx.fillStyle = BG_COLOR;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      columns.forEach((col, i) => {
        if (advance) col.y += col.speed;
        const head = Math.floor(col.y);

        // Only restart once the whole trail has left the screen so it never pops out
        if (
          advance &&
          (head - TRAIL_ROWS) * FONT_SIZE > canvas.height &&
          Math.random() > 0.975
        ) {
          col.y = 0;
          col.speed = randomSpeed();
          return;
        }

        for (let dist = TRAIL_ROWS; dist >= 0; dist--) {
          const row = head - dist;
          if (row < 1 || row >= col.cells.length) continue;
          const alpha = (1 - FADE_ALPHA) ** (dist / col.speed);
          if (alpha < MIN_ALPHA) continue;
          ctx.globalAlpha = alpha;
          drawGlyph(col.cells[row], i, row);
        }
      });
      ctx.globalAlpha = 1;
    };

    const handleResize = () => {
      resizeCanvas();
      if (
        (reduceMotion || isRainPausedRef.current) &&
        Object.keys(sprites).length > 0
      ) {
        draw(false);
      }
    };
    window.addEventListener("resize", handleResize);

    // Explicitly load the rain font (it isn't used in the DOM) so sprites aren't baked in a fallback
    const fontReady = document.fonts
      ? document.fonts.load(`500 ${FONT_SIZE}px ${MATRIX_FONT_FAMILY}`, MATRIX_GLYPHS.join(""))
      : Promise.resolve();

    fontReady
      .catch((e) => console.error("Failed to load digital rain font:", e))
      .then(() => {
        if (cancelled) return;
        sprites = buildSprites();
        if (reduceMotion) {
          draw(false);
          return;
        }
        if (isRainPausedRef.current) {
          draw(false);
        }
        interval = setInterval(draw, FRAME_MS);
      });

    return () => {
      cancelled = true;
      clearInterval(interval);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full z-0 pointer-events-none block opacity-[0.85]"
    />
  );
}
