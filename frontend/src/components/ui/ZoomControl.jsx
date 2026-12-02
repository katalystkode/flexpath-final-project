export default function ZoomControl({ 
  zoomScale, 
  zoomIn, 
  zoomOut, 
  handleSliderChange,
  minScale = 1.0,
  maxScale = 2.5,
}) {
  const minVal = Math.round(minScale * 100);
  const maxVal = Math.round(maxScale * 100);

  return (
    <div className="zoom-control-panel">
      <button
        type="button"
        className="zoom-action-btn"
        onClick={zoomIn}
        title="Zoom In"
      >
        +
      </button>

      <input
        type="range"
        id="module-zoom-slider"
        min={minVal}
        max={maxVal}
        step="5"
        value={Math.round(zoomScale * 100)}
        onChange={handleSliderChange}
        title="Zoom Level"
      />

      <button
        type="button"
        className="zoom-action-btn"
        onClick={zoomOut}
        title="Zoom Out"
      >
        -
      </button>

      <span id="zoom-percentage-readout">
        {Math.round(zoomScale * 100)}%
      </span>
    </div>
  );
}