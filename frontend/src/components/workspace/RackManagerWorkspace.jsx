import { useContext, useEffect } from "react";
import { RackContext } from "../../context/RackContext";
import { ModalContext } from "../../context/ModalContext";
import { useTheme } from "../../context/ThemeContext";
import useControlKeyboardShortcuts from "../../hooks/useControlKeyboardShortcuts";
import { getRackManagerFaceplateHeightRem } from "../../utils/patchLayoutUtils";
import WorkspaceContainer from "./WorkspaceContainer";
import ControlOverlay from "./ControlOverlay";
import ControlShortcutHelper from "../ui/ControlShortcutHelper";

export default function RackManagerWorkspace() {
  const {
    activeRack,
    activeModule,
    selectedJackId,
    setSelectedJackId,
    setRackSidebarTab,
  } = useContext(RackContext);
  const { activeModal, openModal } = useContext(ModalContext);
  const { theme } = useTheme();
  const isMatrix = theme === "matrix";
  const faceplateHeightRem = getRackManagerFaceplateHeightRem(activeModule);
  const showControlHelper =
    Boolean(activeModule) && activeModule.calibration?.isLocked !== true;

  useControlKeyboardShortcuts({
    activeModule,
    selectedJackId,
    isModalOpen: Boolean(activeModal),
    onDeleteControl: (item) => openModal("deleteControl", { item }),
  });

  // Global listener to deselect control on mousedown anywhere except the control itself or sidebar
  useEffect(() => {
    if (!selectedJackId) return;

    const handleGlobalMouseDown = (e) => {
      if (
        e.target.closest(
          ".jack-wrapper, .zoom-control-panel, .rack-controls-helper, aside, .modal"
        )
      ) {
        return;
      }
      setSelectedJackId(null);
    };

    window.addEventListener("mousedown", handleGlobalMouseDown);
    return () => {
      window.removeEventListener("mousedown", handleGlobalMouseDown);
    };
  }, [selectedJackId, setSelectedJackId]);

  const handleWorkspaceMouseDown = (e) => {
    // Deselect if mousedown is anywhere except a jack/knob or zoom control
    if (
      !e.target.closest(
        ".jack-wrapper, .zoom-control-panel, .rack-controls-helper"
      )
    ) {
      setSelectedJackId(null);
    }
  };

  return (
    <div className="relative w-full h-full">
      <WorkspaceContainer
        storageKey="eurorack_rack_manager_zoom_v2"
      initialScale={1.0}
      baseScale={1.1}
      minScale={0.5}
      maxScale={2.5}
      step={0.05}
      canvasClassName="!p-4 !pb-0"
      editorClassName={`!py-[1.5rem] !px-[2.125rem] !rounded-2xl border border-white/[0.08] ${
        activeModule ? "!min-h-0 !min-w-0" : "!min-w-[18rem] !min-h-[32rem]"
      }`}
      onClick={handleWorkspaceMouseDown}
      onMouseDown={handleWorkspaceMouseDown}
    >
      {activeModule ? (
        <div
          id="module-wrapper"
          key={activeModule.instanceId || activeModule.id}
        >
          <div className={`module-frame ${isMatrix ? "matrix-active" : ""}`}>
            {isMatrix && <div className="module-glass-sweep"></div>}
            <img
              id="module-img"
              className="faceplate-img"
              src={activeModule.image}
              alt={activeModule.name}
              draggable="false"
              style={{
                height: `${faceplateHeightRem}rem`,
                maxHeight: `${faceplateHeightRem}rem`,
              }}
            />
          </div>

          {/* RENDER JACKS & KNOBS VIA CONTROL OVERLAY */}
          <ControlOverlay
            moduleData={activeModule}
            selectedJackId={selectedJackId}
            onSelectControl={(jackId) => {
              setSelectedJackId(jackId);
              if (jackId) {
                setRackSidebarTab?.("calibration");
              }
            }}
          />
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center text-center text-[#8a99ad] max-w-[13.75rem]">
          <div className="w-14 h-14 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl flex items-center justify-center mb-3 text-[#00ffc4] shadow-[0_8px_24px_rgba(0,0,0,0.4),0_0_20px_rgba(0,255,196,0.12),inset_0_1px_0_rgba(255,255,255,0.18)]">
            <i className="bi bi-sliders text-2xl" />
          </div>
          <h4 className="text-white/90 font-mono text-[1.0156rem] uppercase tracking-wider mb-1.5 font-semibold">
            {activeRack?.length > 0 ? "No Module Selected" : "Active Rack Is Empty"}
          </h4>
          <p className="text-[0.9125rem] text-[#8a99ad]">
            {activeRack?.length > 0
              ? "Select a module from your Active Rack in the sidebar to inspect and calibrate its faceplate."
              : "Search the module database in the top search bar to add modules to your Active Rack."}
          </p>
        </div>
        )}
      </WorkspaceContainer>

      {showControlHelper && <ControlShortcutHelper />}
    </div>
  );
}