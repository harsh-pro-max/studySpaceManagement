import { createContext, useContext, useState, useEffect } from "react";

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "light");
  const [layout, setLayout] = useState(localStorage.getItem("layout") || "modern");

  useEffect(() => {
    const root = window.document.documentElement;
    root.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
    localStorage.setItem("layout", layout);
  }, [theme, layout]);

  const changeTheme = (themeName) => setTheme(themeName);
  const changeLayout = (layoutName) => setLayout(layoutName);

  return (
    <ThemeContext.Provider value={{ theme, changeTheme, layout, changeLayout }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
