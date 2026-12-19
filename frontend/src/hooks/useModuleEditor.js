import { useContext } from "react";
import { RackContext } from "../context/RackContext";
import { useAuth } from "../context/AuthContext";
import {
  DEFAULT_CALIBRATION,
  cloneCalibration,
  isButtonControl,
  isForeignModule,
  isSameModuleModel,
  saveRecentControlSize,
  syncCalibrationToRack,
} from "../utils/moduleCalibrationUtils";

// Provides calibration editing actions (add, move, resize, lock) for the active or specified module
export function useModuleEditor(targetModule) {
  const { activeModule, setActiveRack, setActiveModule, isEditingForeign } =
    useContext(RackContext);
  const { currentUser } = useAuth();
  const activeUserLower = String(currentUser?.username || "").trim().toLowerCase();
  const currentModule = targetModule || activeModule;

  // Updates calibration on activeModule and propagates it to own rack duplicates (never touching own rack when editing another user's module)
  const commitCalibration = (updatedCalibration, recordHistory = true) => {
    if (!currentModule) return;
    const clonedCal = cloneCalibration(updatedCalibration);

    if (isEditingForeign || isForeignModule(currentModule, activeUserLower)) {
      setActiveModule({ ...currentModule, calibration: clonedCal }, recordHistory);
      return;
    }

    if (activeModule && isSameModuleModel(activeModule, currentModule)) {
      setActiveModule({ ...activeModule, calibration: clonedCal }, recordHistory);
    }
    setActiveRack(
      (prevRack) => syncCalibrationToRack(prevRack, currentModule, clonedCal),
      recordHistory
    );
  };

  // Saves the newly resized control diameter or fader length as the default for future controls and commits it
  const handleResizeControl = (jackId, newSize, recordHistory = true) => {
    if (!currentModule) return;
    const cal = currentModule.calibration || DEFAULT_CALIBRATION;
    const targetJack = (cal.jacks || []).find((j) => j.id === jackId);
    if (targetJack) {
      saveRecentControlSize(targetJack.type, newSize);
      const updatedJacks = (cal.jacks || []).map((j) =>
        j.id === jackId ? { ...j, size: newSize } : j
      );
      commitCalibration({ ...cal, jacks: updatedJacks }, recordHistory);
      return;
    }

    const targetCustom = (cal.customControls || []).find((c) => c.id === jackId);
    if (targetCustom && isButtonControl(targetCustom)) {
      saveRecentControlSize("button", newSize);
    }
    const updatedCustom = (cal.customControls || []).map((c) =>
      c.id === jackId ? { ...c, size: newSize } : c
    );
    commitCalibration({ ...cal, customControls: updatedCustom }, recordHistory);
  };

  // Commits a fader's updated orientation angle (-90 to +90 deg in 5° steps)
  const handleRotateFader = (jackId, newRotation) => {
    if (!currentModule) return;
    const updatedJacks = (currentModule.calibration?.jacks || []).map((j) =>
      j.id === jackId ? { ...j, rotation: newRotation } : j
    );
    commitCalibration({ ...currentModule.calibration, jacks: updatedJacks });
  };

  // Commits updated percentage (x, y) coordinates after dragging a control or OLED display on the faceplate
  const handleUpdateCoordinates = (jackId, xPercent, yPercent, recordHistory = true) => {
    if (!currentModule) return;
    const cal = currentModule.calibration || DEFAULT_CALIBRATION;
    const isInJacks = (cal.jacks || []).some((j) => j.id === jackId);
    if (isInJacks) {
      const updatedJacks = (cal.jacks || []).map((j) =>
        j.id === jackId ? { ...j, x: xPercent, y: yPercent } : j
      );
      commitCalibration({ ...cal, jacks: updatedJacks }, recordHistory);
      return;
    }

    const updatedCustom = (cal.customControls || []).map((c) =>
      c.id === jackId ? { ...c, x: xPercent, y: yPercent } : c
    );
    commitCalibration({ ...cal, customControls: updatedCustom }, recordHistory);
  };

  // Commits freeform width and height (in 1/16 rem units) for an OLED display box
  const handleResizeBox = (controlId, width, height) => {
    if (!currentModule) return;
    const cal = currentModule.calibration || DEFAULT_CALIBRATION;
    const updatedCustom = (cal.customControls || []).map((c) =>
      c.id === controlId ? { ...c, width, height } : c
    );
    commitCalibration({ ...cal, customControls: updatedCustom });
  };

  // Appends a newly plotted input jack, output jack, knob, or attenuator to the module's calibration
  const addControl = (newControl) => {
    if (!currentModule) return;
    const cal = currentModule.calibration || DEFAULT_CALIBRATION;
    commitCalibration({ ...cal, jacks: [...(cal.jacks || []), newControl] });
  };

  // Appends a custom sidebar parameter (dropdown or text note) to the module's calibration
  const addCustomControl = (newControl) => {
    if (!currentModule) return;
    const cal = currentModule.calibration || DEFAULT_CALIBRATION;
    commitCalibration({ ...cal, customControls: [...(cal.customControls || []), newControl] });
  };

  // Toggles calibration lock to prevent accidental edits on finished modules
  const toggleCalibrationLock = () => {
    if (!currentModule) return;
    const cal = currentModule.calibration || DEFAULT_CALIBRATION;
    commitCalibration({ ...cal, isLocked: !cal.isLocked });
  };

  return {
    commitCalibration,
    handleResizeControl,
    handleResizeBox,
    handleRotateFader,
    handleUpdateCoordinates,
    addControl,
    addCustomControl,
    toggleCalibrationLock,
  };
}
