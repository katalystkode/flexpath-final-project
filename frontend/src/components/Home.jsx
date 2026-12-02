import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import logo from "../assets/images/logo/matrix-io-logo.png";
import Button from "./ui/Button";
import AuthForm from "./AuthForm";
import { useAuth } from "../context/AuthContext";

export default function Home() {
  const navigate = useNavigate();
  const { login, signup, loading, isAuthenticated } = useAuth();
  const [view, setView] = useState("home");
  const [authError, setAuthError] = useState("");
  const isHome = view === "home";

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/rack-manager", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSwitchView = (nextView) => {
    setAuthError("");
    setView(nextView);
  };

  const handleAuthSubmit = async (payload) => {
    setAuthError("");
    const isSignup = view === "signup";
    try {
      await (isSignup ? signup(payload) : login(payload));
      navigate("/rack-manager", { replace: true });
    } catch (err) {
      console.error(isSignup ? "Signup failed:" : "Login failed:", err);
      setAuthError(
        err.message ||
          (isSignup ? "Failed to create account." : "Failed to log in.")
      );
    }
  };

  return (
    <div className="absolute inset-0 z-10 grid place-items-center p-6">
      <div
        className={`matrix-glass-card relative z-10 flex flex-col items-center justify-center w-full max-w-[clamp(340px,48vw,860px)] ${
          isHome
            ? "h-[clamp(360px,30.5vw,550px)]"
            : "min-h-[clamp(440px,34vw,620px)] h-auto py-[clamp(1.5rem,2.5vw,3rem)]"
        } p-[clamp(1.5rem,2.9vw,3.25rem)] rounded-2xl text-center`}
      >
        <div
          className={`w-full flex transition-all duration-500 ease-in-out ${
            isHome
              ? "flex-col items-center"
              : "flex-row justify-between items-center max-w-[clamp(260px,23.2vw,420px)] mb-[clamp(1rem,1.75vw,2rem)]"
          }`}
        >
          <img
            src={logo}
            alt="MATRIX IO"
            className={`w-auto object-contain transition-all duration-500 ease-in-out ${
              isHome
                ? "max-h-[clamp(130px,14vw,250px)] -mt-[clamp(18px,2.3vw,42px)] mb-0"
                : "max-h-[clamp(36px,3.5vw,64px)]"
            }`}
          />

          {!isHome && (
            <h2 className="font-mono text-[#00ffc4] text-[clamp(0.8rem,1vw,1.1rem)] tracking-widest uppercase animate-in fade-in duration-500">
              {view === "login" ? "System Login" : "New Operator"}
            </h2>
          )}
        </div>

        {isHome && (
          <h1 className="font-mono text-[clamp(0.75rem,1.1vw,1.25rem)] font-semibold text-[#00ffcc] tracking-[0.15em] uppercase mt-0 mb-[clamp(1.5rem,2.47vw,2.8rem)] animate-in fade-in duration-500">
            Modular Synthesizer Patch Storage System
          </h1>
        )}

        <div className="flex flex-col items-center justify-center w-full">
          {isHome ? (
            <div className="grid grid-cols-1 gap-[clamp(0.5rem,1.2vw,1.5rem)] w-full max-w-[clamp(260px,23.2vw,420px)]">
              <Button
                variant="default"
                className="w-full py-[clamp(0.6rem,0.87vw,1rem)] text-[clamp(0.8rem,1vw,1.1rem)]"
                onClick={() => handleSwitchView("login")}
              >
                LOGIN
              </Button>
              <Button
                variant="default"
                className="w-full py-[clamp(0.6rem,0.87vw,1rem)] text-[clamp(0.8rem,1vw,1.1rem)]"
                onClick={() => handleSwitchView("signup")}
              >
                SIGNUP
              </Button>
            </div>
          ) : (
            <AuthForm
              key={view}
              mode={view}
              onSubmit={handleAuthSubmit}
              onBack={() => handleSwitchView("home")}
              error={authError}
              loading={loading}
            />
          )}
        </div>
      </div>
    </div>
  );
}
