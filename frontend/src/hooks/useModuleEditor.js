import { useContext } from "react";
import { RackContext } from "../context/RackContext";
import { useAuth } from "../context/AuthContext";
import {
  DEFAULT_CALIBRATION,
  cloneCalibration,
  isForeignModule,
  isSameModuleModel,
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

  // Saves the newly resized rotary diameter as the default for future knobs/attenuators and commits it
  const handleResizeKnob = (jackId, newSize) => {
    if (!currentModule) return;
    const targetJack = currentModule.calibration?.jacks?.find((j) => j.id === jackId);
    const sizeKey = targetJack?.type === "attenuator" ? "last_attenuator_size" : "last_knob_size";
    try {
      localStorage.setItem(sizeKey, String(newSize));
    } catch (e) {
      console.error("Failed to save resized rotary size to localStorage:", e);
    }

    const updatedJacks = (currentModule.calibration?.jacks || []).map((j) =>
      j.id === jackId ? { ...j, size: newSize } : j
    );
    commitCalibration({ ...currentModule.calibration, jacks: updatedJacks });
  };

  // Commits updated percentage (x, y) coordinates after dragging a jack or rotary control on the faceplate
  const handleUpdateCoordinates = (jackId, xPercent, yPercent, recordHistory = true) => {
    if (!currentModule) return;
    const updatedJacks = (currentModule.calibration?.jacks || []).map((j) =>
      j.id === jackId ? { ...j, x: xPercent, y: yPercent } : j
    );
    commitCalibration({ ...currentModule.calibration, jacks: updatedJacks }, recordHistory);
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
    handleResizeKnob,
    handleUpdateCoordinates,
    addControl,
    addCustomControl,
    toggleCalibrationLock,
  };
}
