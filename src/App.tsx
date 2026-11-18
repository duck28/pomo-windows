import { useState, useEffect } from "react";
import { usePomo } from "./pomoStore";
import { OnboardingView } from "./components/OnboardingView";
import { DashboardView } from "./components/DashboardView";
import { CompanionPopoverView } from "./components/CompanionPopoverView";
import { getCurrentWindow } from "@tauri-apps/api/window";

export function App() {
  const pomo = usePomo();
  const [isPopoverWindow, setIsPopoverWindow] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("view") === "popover") {
      setIsPopoverWindow(true);
    }
  }, []);

  const handleOpenMain = async () => {
    try {
      const win = getCurrentWindow();
      await win.show();
      await win.setFocus();
    } catch (_) {
      setIsPopoverWindow(false);
    }
  };

  const handleQuit = async () => {
    try {
      const win = getCurrentWindow();
      await win.close();
    } catch (_) {
      window.close();
    }
  };

  if (!pomo.loaded) {
    return (
      <div className="w-screen h-screen flex items-center justify-center bg-[#F6F5F2] text-neutral-400 text-sm">
        Loading Pomo...
      </div>
    );
  }

  if (isPopoverWindow) {
    return (
      <div className="w-full h-full flex items-center justify-center p-2 bg-transparent">
        <CompanionPopoverView
          pomo={pomo}
          onOpenMainWindow={handleOpenMain}
          onQuit={handleQuit}
        />
      </div>
    );
  }

  return (
    <main className="w-screen h-screen bg-[#F6F5F2] overflow-hidden flex flex-col items-center justify-center">
      {pomo.state.companion == null ? (
        <OnboardingView onAdopt={pomo.adopt} />
      ) : (
        <DashboardView pomo={pomo} />
      )}
    </main>
  );
}

export default App;
