import { createContext } from "react";
import { usePatchStudio } from "../hooks/usePatchStudio";
import { useAuth } from "./AuthContext";

// PATCH CONTEXT
// Holds active patch workspace state: modules placed on the patch canvas, connections, and rack lock
export const PatchContext = createContext();

export function PatchProvider({ children }) {
  const { currentUser } = useAuth();
  const patch = usePatchStudio(currentUser?.username);

  return (
    <PatchContext.Provider value={patch}>
      {children}
    </PatchContext.Provider>
  );
}
