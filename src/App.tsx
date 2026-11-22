import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { usePomo } from "./pomoStore";
import { OnboardingView } from "./components/OnboardingView";
import { DashboardView } from "./components/DashboardView";
import { CompanionPopoverView } from "./components/CompanionPopoverView";
import { PomoButton } from "./components/PomoButton";

export function App() {
  const [isPopoverWindow, setIsPopoverWindow] = useState(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("view") === "popover";
  });

  const pomo = usePomo({ isPopover: isPopoverWindow });

  const handleOpenMain = async () => {
    try {
      await invoke("show_main_window");
    } catch {
      setIsPopoverWindow(false);
    }
  };

  const handleQuit = async () => {
    try {
      await invoke("quit_app");
    } catch {
      window.close();
    }
  };

  // Global keyboard shortcuts: Ctrl+Shift+P toggles timer (matches Cmd+Shift+P on macOS)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "p") {
        if (pomo.state.companion) {
          e.preventDefault();
          pomo.toggle();
        }
        return;
      }

      if (e.code === "Space" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "BUTTON" ||
          tag === "SELECT" ||
          document.querySelector('[role="dialog"]')
        ) {
          return;
        }
        if (pomo.state.companion) {
          e.preventDefault();
          pomo.toggle();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pomo]);

  if (!pomo.loaded) {
    return (
      <div className="w-screen h-screen flex items-center justify-center bg-[var(--pomo-bg)] text-[var(--pomo-ink-3)] text-sm font-rounded">
        Loading Pomo...
      </div>
    );
  }

  if (pomo.storageError) {
    return (
      <div className="w-screen h-screen flex items-center justify-center p-6 bg-[var(--pomo-bg)] font-rounded">
        <div
          role="dialog"
          aria-modal="true"
          className="w-full max-w-sm rounded-2xl p-6 border bg-[var(--pomo-surface)] space-y-4 animate-pomo-modal"
          style={{
            borderColor: "var(--pomo-border)",
            boxShadow: "var(--pomo-shadow-lg)",
          }}
        >
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--pomo-ink)]">Progress needs attention</h2>
            <p className="text-xs text-[var(--pomo-ink-2)] leading-relaxed">{pomo.storageError}</p>
          </div>
          <div className="flex justify-end">
            <PomoButton accent={pomo.accentColor} emphasis="primary" onClick={handleQuit}>
              Quit and keep saved file
            </PomoButton>
          </div>
        </div>
      </div>
    );
  }

  if (isPopoverWindow) {
    return (
      <CompanionPopoverView
        pomo={pomo}
        onOpenMainWindow={handleOpenMain}
        onQuit={handleQuit}
      />
    );
  }

  return (
    <main className="w-screen h-screen bg-[var(--pomo-bg)] overflow-hidden flex flex-col">
      {pomo.state.companion == null ? (
        <OnboardingView key="onboarding" onAdopt={pomo.adopt} />
      ) : (
        <DashboardView key="dashboard" pomo={pomo} />
      )}
    </main>
  );
}

export default App;
