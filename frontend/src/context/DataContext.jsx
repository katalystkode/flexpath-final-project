import { createContext } from "react";
import useFetch from "../hooks/useFetch";
import { usePatchStorage } from "../hooks/usePatchLibrary";
import { useAuth } from "./AuthContext";

// URL prefix for the Spring Boot backend API (empty string uses Vite's same-origin /api & /auth proxy)
export const API_URL = import.meta.env.VITE_API_URL || "";

// DATA CONTEXT
// Stores server-loaded module catalog, user's saved patches, and the global public Patch Vault
export const DataContext = createContext();

export function DataProvider({ children }) {
  const { currentUser } = useAuth();
  const [allModules, loading, error] = useFetch(
    currentUser ? `${API_URL}/api/modules` : null
  );
  const patchStorage = usePatchStorage(currentUser?.username);

  const value = {
    allModules: allModules || [],
    loading,
    error,
    ...patchStorage,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
