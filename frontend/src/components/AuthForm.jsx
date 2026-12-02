import { useState } from "react";
import Button from "./ui/Button";

export default function AuthForm({ mode = "login", onSubmit, onBack, error, loading }) {
  const isSignup = mode === "signup";
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(isSignup ? { email, username, password } : { username, password });
  };

  return (
    <form onSubmit={handleSubmit} className="form-container">
      {error && (
        <div className="w-full text-[#ff3366] text-xs font-mono font-medium text-center bg-red-950/40 border border-red-500/40 p-2 rounded mb-1 flex items-center justify-center gap-1.5 animate-in fade-in">
          <i className="bi bi-exclamation-triangle-fill shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isSignup && (
        <div className="form-field">
          <label htmlFor="email">Email:</label>
          <input
            id="email"
            type="email"
            autoComplete="off"
            spellCheck="false"
            placeholder="ENTER EMAIL"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
      )}

      <div className="form-field">
        <label htmlFor="username">Username:</label>
        <input
          id="username"
          type="text"
          autoComplete={isSignup ? "off" : "username"}
          spellCheck="false"
          placeholder="ENTER USERNAME"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
      </div>

      <div className="form-field">
        <label htmlFor="password">Password:</label>
        <div className="relative flex items-center">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete={isSignup ? "new-password" : "current-password"}
            placeholder={isSignup ? "••••••••••••" : "••••••••"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="!pr-11"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            title={showPassword ? "Hide password" : "Show password"}
            className="absolute right-2.5 p-1 text-[#00ffcc] hover:text-white transition-all duration-200 cursor-pointer flex items-center justify-center rounded drop-shadow-[0_0_6px_rgba(0,255,204,0.45)] hover:drop-shadow-[0_0_12px_rgba(0,255,204,0.9)] hover:scale-110"
          >
            <i
              className={`text-base bi ${
                showPassword ? "bi-eye-slash-fill" : "bi-eye-fill"
              }`}
            />
          </button>
        </div>
      </div>

      <div className="form-actions">
        <button type="button" onClick={onBack} className="form-back-btn">
          Back
        </button>
        <Button type="submit" disabled={loading} className="form-submit-btn">
          {isSignup
            ? loading
              ? "CREATING..."
              : "SIGN UP"
            : loading
            ? "LOGGING IN..."
            : "LOGIN"}
        </Button>
      </div>
    </form>
  );
}
