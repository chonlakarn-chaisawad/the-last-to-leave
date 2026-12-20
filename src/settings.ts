import type { Language } from "./i18n";

export type Graphics = "low" | "medium" | "high";

export interface Settings {
  language: Language;
  sensitivity: number; // ตัวคูณความไวเมาส์ 0.5 - 2
  graphics: Graphics;
}

/** สัดส่วนความละเอียดของภาพ ยิ่งต่ำยิ่งหยาบแบบ PSX */
export const RENDER_SCALES: Record<Graphics, number> = {
  low: 0.25,
  medium: 0.4,
  high: 0.6,
};

const STORAGE_KEY: string = "the-last-to-leave-settings";

function defaultSettings(): Settings {
  return {
    language: navigator.language.startsWith("th") ? "th" : "en",
    sensitivity: 1,
    graphics: "medium",
  };
}

export function loadSettings(): Settings {
  const defaults: Settings = defaultSettings();
  try {
    const raw: string | null = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return defaults;

    const saved: Partial<Settings> = JSON.parse(raw);
    return {
      language: saved.language === "th" || saved.language === "en" ? saved.language : defaults.language,
      sensitivity:
        typeof saved.sensitivity === "number"
          ? Math.max(0.5, Math.min(2, saved.sensitivity))
          : defaults.sensitivity,
      graphics:
        saved.graphics === "low" || saved.graphics === "medium" || saved.graphics === "high"
          ? saved.graphics
          : defaults.graphics,
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // บันทึกไม่ได้ก็ไม่เป็นไร
  }
}