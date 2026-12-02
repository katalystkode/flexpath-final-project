import { useState, useMemo, useCallback, useLayoutEffect, useEffect } from "react";
import { computeCableTrajectories } from "../utils/patchCableUtils";

// Tracks live DOM row offsets (supporting mixed 1U & 3U rows) and computes SVG Bezier cable paths
export default function useCableLayout({
  containerRef,
  connections = [],
  patchRack = [],
  activeRack = [],
}) {
  const [layoutTick, setLayoutTick] = useState(0);

  // Re-measure row positions right after rack rows or connections mount/update in the DOM
  useLayoutEffect(() => {
    setLayoutTick((t) => t + 1);
  }, [containerRef, connections, patchRack]);

  // Recompute cable endpoints when the browser window resizes
  useEffect(() => {
    const handleResize = () => setLayoutTick((t) => t + 1);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Resolves the exact pixel Y-offset of a given rack row's module canvas inside #patch-rack-case
  const getRowTopOffset = useCallback(
    (row) => {
      const rowEl = containerRef?.current?.querySelector(`#patch-rack-row-${row}`);
      const canvasEl = containerRef?.current?.querySelector(
        `#patch-modules-container-${row}`
      );
      if (rowEl && canvasEl) {
        return rowEl.offsetTop + canvasEl.offsetTop;
      }
      if (rowEl) return rowEl.offsetTop;
      return null;
    },
    [containerRef]
  );

  // Memoize computed SVG path trajectories across all active patch connections
  const cablePaths = useMemo(() => {
    void layoutTick;
    return computeCableTrajectories({
      connections,
      patchRack,
      activeRack,
      getRowTopOffset,
    });
  }, [connections, patchRack, activeRack, getRowTopOffset, layoutTick]);

  return cablePaths;
}
