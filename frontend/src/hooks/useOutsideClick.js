import { useEffect } from "react";

// Fires onOutsideClick whenever a mousedown occurs outside the given ref element or CSS selector
export default function useOutsideClick(target, onOutsideClick, isActive = true) {
  // Attach document mousedown listener only while the dropdown or popover is open
  useEffect(() => {
    if (!isActive) return;

    const handleMouseDown = (e) => {
      if (!target) return;

      // Support either a React ref object or a CSS selector string
      if (typeof target === "string") {
        if (!e.target.closest?.(target)) {
          onOutsideClick?.(e);
        }
      } else if (target.current && !target.current.contains(e.target)) {
        onOutsideClick?.(e);
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, [target, onOutsideClick, isActive]);
}
