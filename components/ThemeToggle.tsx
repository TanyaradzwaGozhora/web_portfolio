"use client";

import { useSyncExternalStore } from "react";

type Theme = "light" | "dark";

// The theme lives on <html data-theme>, set before the page is drawn (see app/layout.tsx).
// These three functions let React read it and hear when it changes.
const CHANGED = "themechange";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}
function current(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}
function choose(next: Theme) {
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem("theme", next);
  } catch {
    // Private windows can refuse storage; the choice then lasts for this visit only.
  }
  window.dispatchEvent(new Event(CHANGED));
}

// Two small buttons. The page follows the device until one is pressed, then remembers the choice.
export default function ThemeToggle() {
  const theme = useSyncExternalStore<Theme | null>(subscribe, current, () => null);

  return (
    <div role="group" aria-label="Colours" className="flex gap-3 text-[0.9375rem] text-quiet">
      {(["light", "dark"] as const).map((name) => (
        <button
          key={name}
          type="button"
          data-sets={name}
          aria-pressed={theme === name}
          onClick={() => choose(name)}
          className="cursor-pointer py-2 hover:text-ink lg:py-1"
        >
          {name === "light" ? "Light" : "Dark"}
        </button>
      ))}
    </div>
  );
}
