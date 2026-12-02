import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { DataProvider } from "./context/DataContext.jsx";
import { RackProvider } from "./context/RackContext.jsx";
import { PatchProvider } from "./context/PatchContext.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";
import { ModalProvider } from "./context/ModalContext.jsx";
import "./index.css";

function AppProviders({ children }) {
  const { currentUser } = useAuth();
  const userKey = currentUser?.username ? currentUser.username.toLowerCase() : "guest";

  return (
    <DataProvider key={`data-${userKey}`}>
      <RackProvider key={`rack-${userKey}`}>
        <PatchProvider key={`patch-${userKey}`}>
          <ModalProvider>
            {children}
          </ModalProvider>
        </PatchProvider>
      </RackProvider>
    </DataProvider>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <ThemeProvider>
          <AuthProvider>
            <AppProviders>
              <App />
            </AppProviders>
          </AuthProvider>
        </ThemeProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>
);
