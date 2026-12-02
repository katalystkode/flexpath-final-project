import {
  useRef,
  useState,
  useLayoutEffect,
  useEffect,
  useCallback,
} from "react";

// WORKSPACE PAN & SCROLL HOOK
// Handles click-and-drag panning, horizontal side-scrolling, touch-swipe navigation blocking, and zoom layout scaling

export default function useWorkspacePan(zoomScale = 1.0, handleZoomWheel) {
  const canvasRef = useRef(null);
  const editorRef = useRef(null);
  const [contentSize, setContentSize] = useState({ width: 0, height: 0 });

  // Pan / Grab-to-scroll state
  const [isPanning, setIsPanning] = useState(false);
  const isPanningRef = useRef(false);
  const panStartRef = useRef({
    x: 0,
    y: 0,
    scrollLeft: 0,
    scrollTop: 0,
    moved: false,
  });

  // Synchronously measure natural unscaled size before paint on every render
  // so switching between 1-row and 2-row patches never paints with stale bounding box dimensions
  // (intentionally has no dependency list; it only sets state when the measured size changed)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if (
      w > 0 &&
      h > 0 &&
      (contentSize.width !== w || contentSize.height !== h)
    ) {
      setContentSize({ width: w, height: h });
    }
  });

  // Also observe asynchronous element resizes (e.g. image loads)
  useLayoutEffect(() => {
    if (!editorRef.current) return;
    const el = editorRef.current;

    const measure = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w > 0 && h > 0) {
        setContentSize((prev) => {
          if (prev.width === w && prev.height === h) return prev;
          return { width: w, height: h };
        });
      }
    };

    let ro;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        measure();
      });
      ro.observe(el);
    }

    return () => {
      if (ro) ro.disconnect();
    };
  }, []);

  // Mouse pan initiation (left button on empty space, or middle button anywhere)
  const handleMouseDown = useCallback((e) => {
    if (e.button !== 0 && e.button !== 1) return;

    // Do not initiate panning on interactive controls
    const isMiddle = e.button === 1;
    const isInteractive = e.target.closest(
      "button, input, select, textarea, .jack-wrapper, .knob-control, .zoom-control-panel, .card-delete-btn, [draggable='true']",
    );

    if (isInteractive && !isMiddle) {
      return;
    }

    if (!canvasRef.current) return;

    isPanningRef.current = true;
    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      scrollLeft: canvasRef.current.scrollLeft,
      scrollTop: canvasRef.current.scrollTop,
      moved: false,
    };
    setIsPanning(true);
  }, []);

  // Global mousemove & mouseup during pan drag
  useEffect(() => {
    if (!isPanning) return;

    const handleMouseMove = (e) => {
      if (!isPanningRef.current || !canvasRef.current) return;
      const dx = e.clientX - panStartRef.current.x;
      const dy = e.clientY - panStartRef.current.y;

      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        panStartRef.current.moved = true;
      }

      canvasRef.current.scrollLeft = panStartRef.current.scrollLeft - dx;
      canvasRef.current.scrollTop = panStartRef.current.scrollTop - dy;
    };

    const handleMouseUp = () => {
      isPanningRef.current = false;
      setIsPanning(false);
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: false });
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isPanning]);

  // Click capture to suppress click selection/deselection when dragging to pan
  const handleClickCapture = useCallback((e) => {
    if (panStartRef.current.moved) {
      e.stopPropagation();
      e.preventDefault();
      panStartRef.current.moved = false;
    }
  }, []);

  // Canvas wheel listener: Ctrl/Cmd to Zoom, Shift for horizontal scroll, overscroll navigation blocking
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onWheel = (e) => {
      // 1. Zoom via Ctrl/Cmd
      if (e.ctrlKey || e.metaKey) {
        handleZoomWheel?.(e);
        return;
      }

      // 2. Shift + Wheel = Side-scroll horizontally
      if (e.shiftKey) {
        e.preventDefault();
        canvas.scrollLeft += e.deltaY;
        return;
      }

      // 3. Block accidental swipe-to-navigate history navigation on touchpads at boundaries
      if (Math.abs(e.deltaX) > 0) {
        const isAtLeft = canvas.scrollLeft <= 0 && e.deltaX < 0;
        const isAtRight =
          canvas.scrollLeft + canvas.clientWidth >= canvas.scrollWidth - 1 &&
          e.deltaX > 0;

        if (isAtLeft || isAtRight) {
          e.preventDefault();
        }
      }
    };

    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      canvas.removeEventListener("wheel", onWheel);
    };
  }, [handleZoomWheel]);

  // Scaled layout dimensions
  const scaledWidth =
    contentSize.width > 0 ? Math.round(contentSize.width * zoomScale) : null;
  const scaledHeight =
    contentSize.height > 0 ? Math.round(contentSize.height * zoomScale) : null;

  // Pre-computed dynamic styles for the zoom layout
  const wrapperStyle = {
    width: scaledWidth ? `${scaledWidth}px` : "fit-content",
    height: scaledHeight ? `${scaledHeight}px` : "fit-content",
    minWidth: scaledWidth ? `${scaledWidth}px` : "fit-content",
    minHeight: scaledHeight ? `${scaledHeight}px` : "fit-content",
  };

  const editorStyle = {
    transform: `scale(${zoomScale})`,
    transformOrigin: "top left",
    position: scaledWidth ? "absolute" : "relative",
    top: 0,
    left: 0,
    margin: 0,
    width: "max-content",
    height: "max-content",
  };

  // Ready-to-spread props for the outer canvas container
  const panProps = {
    ref: canvasRef,
    className: `canvas-container custom-scrollbar w-full h-full ${isPanning ? "panning" : ""}`,
    onMouseDown: handleMouseDown,
    onClickCapture: handleClickCapture,
  };

  return {
    panProps,
    editorRef,
    wrapperStyle,
    editorStyle,
  };
}
