import "@testing-library/jest-dom/vitest";
import { beforeEach, vi } from "vitest";

class MockResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (typeof window !== "undefined") {
  window.ResizeObserver = window.ResizeObserver || MockResizeObserver;
  window.scrollTo = window.scrollTo || vi.fn();

  if (typeof HTMLCanvasElement !== "undefined") {
    HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
      fillStyle: "",
      font: "",
      fillRect: vi.fn(),
      fillText: vi.fn(),
      clearRect: vi.fn(),
    }));
  }
}

const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();

  vi.spyOn(console, "error").mockImplementation((...args) => {
    const msg = String(args[0] || "");
    if (msg.includes("not wrapped in act")) return;
    originalConsoleError(...args);
  });

  vi.spyOn(console, "warn").mockImplementation((...args) => {
    const msg = String(args[0] || "");
    if (msg.includes("React Router Future Flag Warning")) return;
    originalConsoleWarn(...args);
  });

  globalThis.fetch = vi.fn(() =>
    Promise.resolve({
      ok: true,
      status: 200,
      json: () => Promise.resolve([]),
      text: () => Promise.resolve(""),
    })
  );
});
