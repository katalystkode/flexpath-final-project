import { useEffect } from "react";
import { ROW_CAPACITY_HP } from "../utils/patchLayoutUtils";

// Nudges the selected Patch Studio module left or right in 1 HP increments via ArrowLeft / ArrowRight
export default function useModuleKeyboardNudge({
  patchRack = [],
  selectedModuleId = null,
  isLocked = false,
  moveModuleHp,
  caseHp = ROW_CAPACITY_HP,
}) {
  // Listen for horizontal arrow keys globally while ignoring keystrokes inside form inputs
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (isLocked || !selectedModuleId) return;
      if (e.target.matches("input, textarea, select")) return;

      const mod = patchRack.find(
        (m) => String(m.instanceId) === String(selectedModuleId)
      );
      if (!mod) return;

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        const currentHp = mod.hpPosition ?? 0;
        if (currentHp > 0) {
          moveModuleHp?.(mod.instanceId, mod.row ?? 0, currentHp - 1);
        }
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        const currentHp = mod.hpPosition ?? 0;
        const modHp = Number(mod.hp) || 10;
        if (currentHp + modHp < caseHp) {
          moveModuleHp?.(mod.instanceId, mod.row ?? 0, currentHp + 1);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLocked, selectedModuleId, patchRack, moveModuleHp, caseHp]);
}
