import { createContext, useContext, useState, useEffect } from "react";

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  // Sync initial state with localStorage if available, defaulting to 'matrix'
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("matrix_mode_enabled");
    return saved === "false" ? "dark" : "matrix";
  });

  const changeTheme = (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem("matrix_mode_enabled", newTheme === "matrix");
  };

  // Sync active theme to html tag dataset for CSS hooks if needed
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const value = {
    theme,
    setTheme: changeTheme,
  };

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

export function useTheme() {
  return useContext(ThemeContext);
}
