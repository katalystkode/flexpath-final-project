import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion, randomGlyph } from "../../utils/matrixGlyphs";

const TICK_MS = 40;
const LEAD_TICKS = 8;
const START_DELAY_MS = 700;

// Scrambles text through matrix glyphs and settles it left to right, then hands off to doneClassName
export default function DecodeText({ text, doneClassName = "" }) {
  const [reduceMotion] = useState(prefersReducedMotion);
  const [tick, setTick] = useState(-1);
  const intervalRef = useRef(null);
  const chars = Array.from(text);
  const isDone = reduceMotion || tick >= chars.length + LEAD_TICKS;

  useEffect(() => {
    if (reduceMotion) return;
    const timeout = setTimeout(() => {
      intervalRef.current = setInterval(() => setTick((t) => t + 1), TICK_MS);
    }, START_DELAY_MS);
    return () => {
      clearTimeout(timeout);
      clearInterval(intervalRef.current);
    };
  }, [reduceMotion]);

  useEffect(() => {
    if (isDone) clearInterval(intervalRef.current);
  }, [isDone]);

  if (isDone) {
    return <span className={`decode-text ${doneClassName}`}>{text}</span>;
  }

  // Words stay unbreakable so the line never wraps mid-word while decoding
  let index = 0;
  const words = text.split(" ").map((word, w) => {
    const letters = Array.from(word).map((ch) => {
      const revealed = tick >= index + LEAD_TICKS;
      index += 1;
      return (
        <span
          key={index}
          className={revealed ? "decode-char" : "decode-char decode-char--scrambling"}
        >
          {revealed ? ch : randomGlyph()}
        </span>
      );
    });
    index += 1;
    return (
      <span key={w} className="whitespace-nowrap">
        {letters}
      </span>
    );
  });

  // The hidden copy of the real text holds the exact final size, so finishing the decode never shifts layout
  return (
    <span className="decode-text" aria-label={text}>
      <span className="decode-text-reserve" aria-hidden="true">
        {text}
      </span>
      <span className="decode-text-overlay notranslate" translate="no" aria-hidden="true">
        {words.flatMap((word, i) => (i === 0 ? [word] : [" ", word]))}
      </span>
    </span>
  );
}
