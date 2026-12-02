import { Routes, Route } from "react-router-dom";
import { useTheme } from "./context/ThemeContext";
import DigitalRain from "./components/DigitalRain";
import Home from "./components/Home";
import Layout from "./components/Layout";
import NotFound from "./components/NotFound";
import RackManagerWorkspace from "./components/workspace/RackManagerWorkspace";
import PatchStudioWorkspace from "./components/workspace/PatchStudioWorkspace";
import SavedPatchesWorkspace from "./components/workspace/SavedPatchesWorkspace";

function GlobalBackground({ children }) {
  const { theme } = useTheme();
  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[radial-gradient(circle_at_50%_20%,#1a2333_0%,#0d1117_50%,#050709_100%)] text-[#e1e6ed]">
      {theme === "matrix" && <DigitalRain />}
      {children}
    </div>
  );
}

export default function App() {
  return (
    <GlobalBackground>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route element={<Layout />}>
          <Route path="/rack-manager" element={<RackManagerWorkspace />} />
          <Route path="/patch-studio" element={<PatchStudioWorkspace />} />
          <Route path="/saved-patches" element={<SavedPatchesWorkspace />} />
          <Route path="/patch-vault" element={<SavedPatchesWorkspace />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </GlobalBackground>
  );
}
