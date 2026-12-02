import { Component } from "react";
import logo from "../assets/images/logo/matrix-io-logo.png";
import Button from "./ui/Button";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Matrix I/O ErrorBoundary caught an error:", error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleReturnHome = () => {
    window.location.href = "/";
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="relative w-screen h-screen overflow-hidden bg-[radial-gradient(circle_at_50%_20%,#1a2333_0%,#0d1117_50%,#050709_100%)] text-[#e1e6ed] grid place-items-center p-6 select-none">
          <div className="matrix-glass-card relative z-10 flex flex-col items-center justify-center w-full max-w-[clamp(340px,46vw,780px)] p-[clamp(1.75rem,3vw,3.25rem)] rounded-2xl text-center">
            {/* LOGO */}
            <img
              src={logo}
              alt="MATRIX IO"
              className="w-auto object-contain max-h-[clamp(75px,8vw,130px)] mb-2 drop-shadow-[0_0_12px_rgba(0,255,204,0.45)]"
            />

            {/* SYSTEM FAULT BADGE */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ff3366]/15 border border-[#ff3366]/45 text-[#ff3366] font-mono text-xs font-bold uppercase tracking-widest my-2 shadow-[0_0_14px_rgba(255,51,102,0.25)]">
              <span>Signal Overload</span>
              <i className="bi bi-exclamation-octagon-fill"></i>
              <span>Runtime Exception</span>
            </div>

            <h1 className="font-mono font-bold text-[clamp(1.2rem,2vw,1.75rem)] tracking-[0.12em] uppercase text-white mt-1 mb-2 [text-shadow:0_0_16px_rgba(0,255,196,0.35)]">
              System Circuit Interrupted
            </h1>

            <p className="font-sans text-sm text-[#94a3b8] max-w-md mb-4 leading-relaxed">
              An unexpected voltage spike occurred in the modular workspace.
              Your saved patches and rack calibrations are safely preserved.
            </p>

            {this.state.error?.message && (
              <div className="w-full max-w-lg px-3.5 py-2 rounded-lg bg-[#080c12]/85 border border-[#ff3366]/35 font-mono text-xs text-[#ff6b8b] mb-6 text-left overflow-x-auto">
                <span className="text-[#8a94a6] uppercase mr-1.5">ERROR:</span>
                {this.state.error.message}
              </div>
            )}

            {/* ACTION BUTTONS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-[clamp(260px,28vw,420px)]">
              <Button
                variant="default"
                className="w-full py-2.5 text-sm"
                onClick={this.handleReload}
              >
                RELOAD WORKSPACE
              </Button>
              <Button
                variant="secondary"
                className="w-full py-2.5 text-sm"
                onClick={this.handleReturnHome}
              >
                RETURN TO HOME
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
