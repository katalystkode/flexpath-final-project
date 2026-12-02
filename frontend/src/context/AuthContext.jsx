import { createContext, useState, useContext, useEffect } from "react";
import * as authService from "../services/authService";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() =>
    authService.getCurrentUser()
  );
  const [loading, setLoading] = useState(false);

  // Automatically clear React auth state if backend rejects a stale/expired JWT with 401
  useEffect(() => {
    const handleExpired = () => setCurrentUser(null);
    window.addEventListener("matrix-session-expired", handleExpired);
    return () =>
      window.removeEventListener("matrix-session-expired", handleExpired);
  }, []);

  const runAuthAction = async (actionFn) => {
    setLoading(true);
    try {
      const user = await actionFn();
      setCurrentUser(user);
      return user;
    } finally {
      setLoading(false);
    }
  };

  const login = (credentials) =>
    runAuthAction(() => authService.loginUser(credentials));

  const signup = (signupData) =>
    runAuthAction(() => authService.registerUser(signupData));

  const logout = () => {
    authService.logoutUser();
    setCurrentUser(null);
  };

  const value = {
    currentUser,
    isAuthenticated: Boolean(currentUser),
    isAdmin: authService.isUserAdmin(currentUser),
    setCurrentUser,
    login,
    signup,
    logout,
    loading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
