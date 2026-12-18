import { createContext, useContext, useState, useEffect } from "react";

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  // Sync initial state with localStorage if available, defaulting to 'matrix'
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("matrix_mode_enabled");
    return saved === "false" ? "dark" : "matrix";
  });

  const [isRainPaused, setIsRainPausedState] = useState(() => {
    return localStorage.getItem("matrix_rain_paused") === "true";
  });

  const changeTheme = (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem("matrix_mode_enabled", newTheme === "matrix");
  };

  const setIsRainPaused = (paused) => {
    const next = Boolean(paused);
    setIsRainPausedState(next);
    localStorage.setItem("matrix_rain_paused", String(next));
  };

  // Sync active theme to html tag dataset for CSS hooks if needed
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const value = {
    theme,
    setTheme: changeTheme,
    isRainPaused,
    setIsRainPaused,
  };

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

export function useTheme() {
  return useContext(ThemeContext);
}
