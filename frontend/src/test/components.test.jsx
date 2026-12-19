import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "../App";
import { ThemeProvider } from "../context/ThemeContext";
import { AuthProvider } from "../context/AuthContext";
import { DataProvider } from "../context/DataContext";
import { RackProvider } from "../context/RackContext";
import { PatchProvider } from "../context/PatchContext";
import { ModalProvider, ModalContext } from "../context/ModalContext";
import ErrorBoundary from "../components/ErrorBoundary";
import NotFound from "../components/NotFound";
import SortDropdown from "../components/ui/SortDropdown";
import ModalContainer from "../components/modal/ModalContainer";
import { useContext } from "react";

function renderWithProviders(ui, { route = "/" } = {}) {
  return render(
    <ErrorBoundary>
      <MemoryRouter initialEntries={[route]}>
        <ThemeProvider>
          <AuthProvider>
            <DataProvider>
              <RackProvider>
                <PatchProvider>
                  <ModalProvider>{ui}</ModalProvider>
                </PatchProvider>
              </RackProvider>
            </DataProvider>
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>
    </ErrorBoundary>
  );
}

function ModalTrigger({ type, modalProps = {} }) {
  const { openModal } = useContext(ModalContext);
  return (
    <button type="button" onClick={() => openModal(type, modalProps)}>
      OPEN_{type}
    </button>
  );
}

describe("Components & Workspaces Integration Suite", () => {
  it("renders Home login/signup screen and switches between Login and Signup views", () => {
    renderWithProviders(<App />, { route: "/" });
    expect(
      screen.getByRole("heading", { name: /Modular Synthesizer Patch Storage System/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText("LOGIN"));
    expect(screen.getByText(/System Login/i)).toBeInTheDocument();
    fireEvent.click(screen.getByTitle(/Show password/i));
    expect(screen.getByTitle(/Hide password/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText(/BACK/i));
    fireEvent.click(screen.getByText("SIGNUP"));
    expect(screen.getByText(/New Operator/i)).toBeInTheDocument();
  });

  it("renders 404 NotFound screen on unknown routes and ErrorBoundary on runtime error", () => {
    renderWithProviders(<NotFound />, { route: "/unknown-route" });
    expect(screen.getByText("404")).toBeInTheDocument();
    expect(screen.getByText("/unknown-route")).toBeInTheDocument();

    const Boom = () => {
      throw new Error("Test Voltage Spike");
    };
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>
    );
    expect(screen.getByText(/System Circuit Interrupted/i)).toBeInTheDocument();
    expect(screen.getByText(/Test Voltage Spike/i)).toBeInTheDocument();
    spy.mockRestore();
  });

  it("renders Rack Manager, Patch Studio, Saved Patches, and Patch Vault workspaces", () => {
    localStorage.setItem(
      "eurorack_current_user",
      JSON.stringify({ username: "kaotic", email: "kaotic@matrix.io", role: "ADMIN" })
    );
    localStorage.setItem(
      "eurorack_kaotic_active_rack",
      JSON.stringify([
        {
          instanceId: "plaits-1",
          id: 1,
          name: "Plaits",
          brand: "Mutable Instruments",
          hp: 12,
          u: 3,
          calibration: {
            isLocked: false,
            jacks: [
              { id: "j1", name: "Out", type: "output", x: 50, y: 80 },
              { id: "j2", name: "In", type: "input", x: 20, y: 80 },
              { id: "k1", name: "Freq", type: "knob", x: 50, y: 30 },
            ],
            customControls: [
          { id: "c1", name: "Model", type: "custom", controlSubtype: "text", x: 50, y: 15, width: 72, height: 32 },
          {
            id: "btn1",
            name: "Resonator",
            type: "custom",
            controlSubtype: "dropdown",
            options: ["Modal (Green)", "Sympathetic (Yellow)", "Inharmonic (Red)"],
            x: 35,
            y: 65,
            size: 28,
          },
        ],
          },
        },
      ])
    );

    const { unmount: u1 } = renderWithProviders(<App />, { route: "/rack-manager" });
    expect(screen.getAllByText("RACK MANAGER").length).toBeGreaterThan(0);
    u1();

    const { unmount: u2 } = renderWithProviders(<App />, { route: "/patch-studio" });
    expect(screen.getAllByText("PATCH STUDIO").length).toBeGreaterThan(0);
    u2();

    const { unmount: u3 } = renderWithProviders(<App />, { route: "/saved-patches" });
    expect(screen.getAllByText("SAVED PATCHES").length).toBeGreaterThan(0);
    u3();

    const { unmount: u4 } = renderWithProviders(<App />, { route: "/patch-vault" });
    expect(screen.getAllByText("PATCH VAULT").length).toBeGreaterThan(0);
    u4();
  });

  it("opens and interacts with Settings, Admin Console, Save Patch, New Patch, Patch Note, and Delete modals", () => {
    localStorage.setItem(
      "eurorack_current_user",
      JSON.stringify({ username: "kaotic", email: "kaotic@matrix.io", role: "ADMIN" })
    );

    const modalTypes = [
      "settings",
      "adminConsole",
      "savePatch",
      "newPatch",
      "patchNote",
      "deleteModule",
      "deleteSavedPatch",
      "deleteAccount",
    ];

    renderWithProviders(
      <>
        {modalTypes.map((t) => (
          <ModalTrigger key={t} type={t} />
        ))}
        <ModalContainer />
      </>,
      { route: "/patch-studio" }
    );

    fireEvent.click(screen.getByText("OPEN_settings"));
    expect(screen.getByText("SETTINGS")).toBeInTheDocument();

    fireEvent.click(screen.getByText("OPEN_adminConsole"));
    expect(screen.getByText("ADMIN CONSOLE")).toBeInTheDocument();

    fireEvent.click(screen.getByText("OPEN_savePatch"));
    expect(screen.getByText("SAVE PATCH")).toBeInTheDocument();

    fireEvent.click(screen.getByText("OPEN_newPatch"));
    expect(screen.getAllByText(/START NEW PATCH/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByText("OPEN_patchNote"));
    expect(screen.getAllByText(/PATCH NOTE/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByText("OPEN_deleteModule"));
    expect(screen.getByText("DELETE MODULE")).toBeInTheDocument();

    fireEvent.click(screen.getByText("OPEN_deleteSavedPatch"));
    expect(screen.getByText("DELETE PATCH")).toBeInTheDocument();

    fireEvent.click(screen.getByText("OPEN_deleteAccount"));
    expect(screen.getByText("DELETE ACCOUNT")).toBeInTheDocument();
  });

  it("renders populated Rack Manager calibration tab, Patch Studio with modules/cables, Saved Patches list, and AddConnection/AddControl modals", () => {
    const sampleMod1 = {
      instanceId: "plaits-1",
      id: 1,
      name: "Plaits",
      brand: "Mutable Instruments",
      hp: 12,
      u: 3,
      row: 0,
      hpPosition: 0,
      calibration: {
        isLocked: false,
        jacks: [
          { id: "j1", name: "Out", type: "output", signalType: "audio", x: 50, y: 80 },
          { id: "j2", name: "In", type: "input", signalType: "cv", x: 20, y: 80 },
          { id: "k1", name: "Freq", type: "knob", x: 50, y: 30 },
          { id: "f1", name: "Crossfader", type: "fader", x: 50, y: 55, size: 112, rotation: 45 },
          {
            id: "sw1",
            name: "Mode",
            type: "switch",
            switchStyle: "lever",
            orientation: "vertical",
            positions: ["VO", "SS", "PM"],
            x: 75,
            y: 40,
            size: 40,
          },
          {
            id: "sw2",
            name: "Bypass",
            type: "switch",
            switchStyle: "slider",
            orientation: "horizontal",
            positions: ["Off", "On"],
            x: 25,
            y: 40,
            size: 40,
          },
        ],
        customControls: [
          { id: "c1", name: "Model", type: "custom", controlSubtype: "text", x: 50, y: 15, width: 72, height: 32 },
          {
            id: "btn1",
            name: "Resonator",
            type: "custom",
            controlSubtype: "dropdown",
            options: ["Modal (Green)", "Sympathetic (Yellow)", "Inharmonic (Red)"],
            x: 35,
            y: 65,
            size: 28,
          },
        ],
      },
    };
    const sampleMod2 = {
      ...sampleMod1,
      instanceId: "beads-1",
      id: 2,
      name: "Beads",
      hp: 14,
      hpPosition: 12,
    };
    const sampleConn = {
      id: "conn-1",
      color: "#00ffc4",
      fromModuleInstanceId: "plaits-1",
      fromModuleName: "Plaits",
      fromJackId: "j1",
      fromJackName: "Out",
      toModuleInstanceId: "beads-1",
      toModuleName: "Beads",
      toJackId: "j2",
      toJackName: "In",
    };

    localStorage.setItem(
      "eurorack_current_user",
      JSON.stringify({ username: "kaotic", email: "kaotic@matrix.io", role: "ADMIN" })
    );
    localStorage.setItem(
      "eurorack_kaotic_active_rack",
      JSON.stringify([sampleMod1, sampleMod2])
    );
    localStorage.setItem(
      "eurorack_kaotic_patch_rack",
      JSON.stringify([sampleMod1, sampleMod2])
    );
    const sampleConn2 = {
      ...sampleConn,
      id: "conn-2",
      color: "#ff007f",
    };
    localStorage.setItem(
      "eurorack_kaotic_patch_connections",
      JSON.stringify([sampleConn, sampleConn2])
    );
    localStorage.setItem(
      "eurorack_kaotic_saved_patches",
      JSON.stringify([
        {
          id: "patch-1",
          name: "Ambient Clouds",
          author: "kaotic",
          bpm: 110,
          caseHp: 48,
          isPublic: true,
          favorite: true,
          createdAt: new Date().toISOString(),
          patchRack: [sampleMod1, sampleMod2],
          connections: [sampleConn],
        },
      ])
    );

    // 1. Rack Manager: switch to Module Calibration sidebar tab & open AddControlModal
    const { unmount: u1 } = renderWithProviders(
      <>
        <ModalTrigger
          type="addControl"
          modalProps={{ coords: { x: 40, y: 60 }, isEdit: false }}
        />
        <App />
      </>,
      { route: "/rack-manager" }
    );
    const calTabBtn = screen.getByText(/MODULE CALIBRATION/i);
    fireEvent.click(calTabBtn);
    fireEvent.click(screen.getByTitle("Minimize Shortcuts"));
    expect(sessionStorage.getItem("eurorack_rack_helper_collapsed")).toBe("true");
    fireEvent.click(screen.getByTitle("Show Control Shortcuts"));
    expect(sessionStorage.getItem("eurorack_rack_helper_collapsed")).toBe("false");
    fireEvent.click(screen.getByText("+ FADER"));
    expect(screen.getByText(/Configure Fader Control/i)).toBeInTheDocument();
    expect(screen.getByText("VERTICAL")).toBeInTheDocument();
    expect(screen.getByText("HORIZONTAL")).toBeInTheDocument();
    fireEvent.click(screen.getByText("DIAGONAL"));
    fireEvent.click(screen.getByText("Cancel"));
    fireEvent.click(screen.getByText("+ SWITCH"));
    expect(screen.getByText(/Add Switch Control/i)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Lever Switch"));
    fireEvent.click(screen.getByText("Continue"));
    expect(screen.getByText(/Configure Lever Switch/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Up position:/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Center position:/i)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Remove Center Position"));
    expect(screen.queryByLabelText(/^Center position:/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("OPEN_addControl"));
    expect(screen.getAllByText(/Configure INPUT Jack/i).length).toBeGreaterThan(0);
    u1();

    // 2. Patch Studio: test OLED display inline edit, switch to Connections tab & open AddConnectionModal
    const { unmount: u2 } = renderWithProviders(
      <>
        <ModalTrigger type="addConnection" />
        <App />
      </>,
      { route: "/patch-studio" }
    );
    const oledBox = document.querySelector(".oled-display-control");
    expect(oledBox).toBeTruthy();
    const sidebarOledInput = document.querySelector(
      '[data-oled-input-key="plaits-1-c1"]'
    );
    expect(sidebarOledInput).toBeTruthy();
    fireEvent.mouseOver(oledBox);
    expect(sidebarOledInput).toHaveClass("oled-input-hover-glow");
    fireEvent.click(oledBox);
    expect(sidebarOledInput).toHaveClass("oled-input-active-glow");
    fireEvent.mouseOut(oledBox);
    expect(sidebarOledInput).not.toHaveClass("oled-input-hover-glow");
    expect(sidebarOledInput).toHaveClass("oled-input-active-glow");
    const oledInput = screen.getByLabelText("Model");
    fireEvent.change(oledInput, { target: { value: "Hall Reverb" } });
    expect(sidebarOledInput).toHaveClass("oled-input-active-glow");
    fireEvent.keyDown(oledInput, { key: "Enter" });
    expect(sidebarOledInput).not.toHaveClass("oled-input-active-glow");
    expect(screen.getAllByText("Hall Reverb").length).toBeGreaterThan(0);

    // Test Button HUD: click 1 opens HUD, click 2 cycles option, clicking option selects & closes
    const modeBtn = document.querySelector(".button-control");
    expect(modeBtn).toBeTruthy();
    fireEvent.mouseOver(modeBtn);
    fireEvent.mouseOut(modeBtn);
    fireEvent.click(modeBtn);
    expect(document.querySelector(".button-mode-hud")).toBeTruthy();
    fireEvent.click(modeBtn);
    const hudCloseBtn = screen.getByLabelText("Close Resonator options");
    fireEvent.click(hudCloseBtn);
    expect(document.querySelector(".button-mode-hud")).toBeFalsy();
    fireEvent.click(modeBtn);
    const hudItems = document.querySelectorAll(".button-mode-hud-item");
    fireEvent.click(hudItems[2]);
    expect(document.querySelector(".button-mode-hud")).toBeFalsy();
    const connTabs = screen.getAllByText(/CONNECTIONS/i);
    fireEvent.click(connTabs[0]);
    const connCards = document.querySelectorAll("[data-connection-id]");
    expect(connCards.length).toBe(2);
    fireEvent.mouseDown(connCards[0], { button: 0, clientY: 0 });
    expect(document.body).toHaveClass("is-reordering-connections");
    fireEvent.mouseMove(window, { clientY: 20 });
    fireEvent.mouseUp(window, { clientY: 20 });
    expect(document.body).not.toHaveClass("is-reordering-connections");
    expect(
      document.querySelectorAll("[data-connection-id]")[0].getAttribute(
        "data-connection-id"
      )
    ).toBe("conn-2");
    fireEvent.click(screen.getByText("OPEN_addConnection"));
    expect(screen.getAllByText(/PATCH CONNECTION/i).length).toBeGreaterThan(0);
    u2();

    // 3. Saved Patches: view saved patch card and switch details tabs
    const { unmount: u3 } = renderWithProviders(<App />, {
      route: "/saved-patches",
    });
    expect(screen.getAllByText(/Ambient Clouds/i).length).toBeGreaterThan(0);
    u3();
  });

  it("renders SortDropdown options and filter choices when open", () => {
    const handleSelectSort = vi.fn();
    const handleSelectOrder = vi.fn();
    const onSelectFilter = vi.fn();
    render(
      <SortDropdown
        sortBy="name"
        sortOrder="asc"
        isSortOpen={true}
        setIsSortOpen={vi.fn()}
        sortRef={{ current: null }}
        handleSelectSort={handleSelectSort}
        handleSelectOrder={handleSelectOrder}
        fields={[
          { value: "name", label: "Name (A-Z)", pillLabel: "Name" },
          { value: "date", label: "Date", pillLabel: "Date" },
        ]}
        filterOptions={[{ value: "all", label: "All Patches" }]}
        filterValue="all"
        onSelectFilter={onSelectFilter}
      />
    );

    fireEvent.click(screen.getByText("Date"));
    expect(handleSelectSort).toHaveBeenCalledWith("date");

    fireEvent.click(screen.getByText("Descending (Z-A)"));
    expect(handleSelectOrder).toHaveBeenCalledWith("desc");

    fireEvent.click(screen.getByText("All Patches"));
    expect(onSelectFilter).toHaveBeenCalledWith("all");
  });

  it("enforces role-based UI access (hides Admin Console for USER, shows for ADMIN) and clears auth state on session expiration", () => {
    // 1. Standard USER cannot see Administrator Access or OPEN CONSOLE in SettingsModal
    localStorage.setItem(
      "eurorack_current_user",
      JSON.stringify({
        username: "regular_synth_user",
        email: "user@matrix.io",
        role: "USER",
      })
    );
    const { unmount: unmountUser } = renderWithProviders(
      <>
        <ModalTrigger type="settings" />
        <ModalContainer />
      </>,
      { route: "/rack-manager" }
    );

    fireEvent.click(screen.getByText("OPEN_settings"));
    expect(screen.getByText("SETTINGS")).toBeInTheDocument();
    expect(screen.queryByText(/Administrator Access/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/OPEN CONSOLE/i)).not.toBeInTheDocument();
    unmountUser();

    // 2. ADMIN user sees ADMIN badge, Administrator Access section, and OPEN CONSOLE button
    localStorage.setItem(
      "eurorack_current_user",
      JSON.stringify({
        username: "kaotic",
        email: "kaotic@matrix.io",
        role: "ADMIN",
      })
    );
    renderWithProviders(
      <>
        <ModalTrigger type="settings" />
        <ModalContainer />
      </>,
      { route: "/rack-manager" }
    );

    fireEvent.click(screen.getByText("OPEN_settings"));
    expect(screen.getByText(/Administrator Access/i)).toBeInTheDocument();
    expect(screen.getByText(/OPEN CONSOLE/i)).toBeInTheDocument();

    // 3. Dispatching matrix-session-expired (triggered on 401 Unauthorized) logs out active user in AuthContext
    act(() => {
      window.dispatchEvent(new Event("matrix-session-expired"));
    });
    expect(screen.getByText(/Guest Operator/i)).toBeInTheDocument();
    expect(screen.queryByText(/OPEN CONSOLE/i)).not.toBeInTheDocument();
  });
});
