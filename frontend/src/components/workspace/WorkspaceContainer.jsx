import useZoom from "../../hooks/useZoom";
import useWorkspacePan from "../../hooks/useWorkspacePan";
import ZoomControl from "../ui/ZoomControl";

// GENERIC WORKSPACE CONTAINER WITH ZOOM CONTROL & HORIZONTAL / VERTICAL PANNING

export default function WorkspaceContainer({
  children,
  onClick,
  onMouseDown,
  storageKey = "eurorack_workspace_zoom",
  initialScale = 1.0,
  baseScale = 1.0,
  minScale = 1.0,
  maxScale = 2.5,
  step = 0.05,
  editorClassName = "",
  canvasClassName = "",
}) {
  const zoom = useZoom(initialScale, minScale, maxScale, step, storageKey);
  const { panProps, editorRef, wrapperStyle, editorStyle } = useWorkspacePan(
    zoom.zoomScale * baseScale,
    zoom.handleWheel
  );

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      onClick={onClick}
      onMouseDown={onMouseDown}
    >
      <div {...panProps} className={`${panProps.className} ${canvasClassName}`}>
        <div
          className="zoom-content-wrapper relative shrink-0 overflow-visible"
          style={wrapperStyle}
        >
          <div
            ref={editorRef}
            id="module-editor-container"
            className={`editor-container overflow-visible ${editorClassName}`}
            style={editorStyle}
          >
            {children}
          </div>
        </div>
      </div>

      <ZoomControl
        zoomScale={zoom.zoomScale}
        zoomIn={zoom.zoomIn}
        zoomOut={zoom.zoomOut}
        handleSliderChange={zoom.handleSliderChange}
        minScale={minScale}
        maxScale={maxScale}
      />
    </div>
  );
}
