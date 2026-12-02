import { createContext, useState, useContext } from "react";
import { useActiveRack } from "../hooks/useActiveRack";
import { useAuth } from "./AuthContext";
import { DataContext } from "./DataContext";

// RACK CONTEXT
// Manages the active workspace state that updates frequently:
// active rack, active module, calibration, jack selection, sidebar tab, and undo/redo history.
export const RackContext = createContext();

export function RackProvider({ children }) {
  const { currentUser, isAdmin } = useAuth();
  const { allModules } = useContext(DataContext);
  const rack = useActiveRack(currentUser?.username, allModules, isAdmin);
  const [selectedJackId, setSelectedJackId] = useState(null);
  const [rackSidebarTab, setRackSidebarTab] = useState("rack");

  const value = {
    ...rack,
    selectedJackId,
    setSelectedJackId,
    rackSidebarTab,
    setRackSidebarTab,
  };

  return <RackContext.Provider value={value}>{children}</RackContext.Provider>;
}
