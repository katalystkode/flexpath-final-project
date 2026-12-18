import { renderColorizedText } from "../../utils/colorUtils";

export default function ColorKeywordTip() {
  return (
    <div className="modal-color-tip">
      <div className="modal-color-tip-header">
        <i className="bi bi-lightbulb-fill" aria-hidden="true" />
        <span>TIP</span>
      </div>
      <span>Typing a color name turns the word that color.</span>
      <span>Ideal for LED&apos;s!</span>
      <span className="modal-color-tip-example">
        e.g. Resonator Type: {renderColorizedText("Modal (Cyan)")}
      </span>
    </div>
  );
}
