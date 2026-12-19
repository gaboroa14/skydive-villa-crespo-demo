"use client";

import { useEffect, useId, useState } from "react";

import { THEME_STORAGE_KEY, type ThemePreference } from "~/lib/storage";

const OPTIONS: { value: ThemePreference; label: string; icon: string }[] = [
  { value: "light", label: "Claro", icon: "☀" },
  { value: "dark", label: "Noche", icon: "☾" },
  { value: "system", label: "Sistema", icon: "◐" },
];

function readPreference(): ThemePreference {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

function applyTheme(preference: ThemePreference) {
  const dark =
    preference === "dark" ||
    (preference === "system" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
}

/** Selector de tema accesible (grupo de radios nativos). La elección se guarda solo en este navegador. */
export function ThemeControl() {
  const name = useId();
  const [preference, setPreference] = useState<ThemePreference>("system");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPreference(readPreference());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    applyTheme(preference);
    try {
      if (preference === "system") {
        window.localStorage.removeItem(THEME_STORAGE_KEY);
      } else {
        window.localStorage.setItem(THEME_STORAGE_KEY, preference);
      }
    } catch {
      // Sin almacenamiento: el tema se aplica solo durante esta visita.
    }
    if (preference !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [preference, ready]);

  return (
    <fieldset className="inline-flex items-center gap-2">
      <legend className="sr-only">Tema de colores</legend>
      <span
        className="text-on-hero/75 hidden text-xs font-semibold sm:inline"
        aria-hidden="true"
      >
        Tema
      </span>
      <div className="bg-on-hero/10 ring-on-hero/25 inline-flex rounded-full p-1 ring-1">
        {OPTIONS.map((option) => {
          const checked = preference === option.value;
          return (
            <label
              key={option.value}
              className={`has-[:focus-visible]:outline-atlanta relative inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 motion-reduce:transition-none ${
                checked
                  ? "bg-atlanta text-on-atlanta"
                  : "text-on-hero hover:bg-on-hero/10"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => setPreference(option.value)}
                className="sr-only"
              />
              <span aria-hidden="true">{option.icon}</span>
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
