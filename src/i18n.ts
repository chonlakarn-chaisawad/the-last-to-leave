export type Language = "th" | "en";

export interface Strings {
  play: string;
  resume: string;
  settings: string;
  quit: string;
  quitToMenu: string;
  quitHint: string;
  back: string;
  mainMenu: string;
  pausedTitle: string;
  settingsTitle: string;
  languageLabel: string;
  sensitivityLabel: string;
  graphicsLabel: string;
  graphicsLow: string;
  graphicsMedium: string;
  graphicsHigh: string;
  momName: string;
  momWakeUp: string;
  dialogueNext: string;
}

export const strings: Record<Language, Strings> = {
  th: {
    play: "เล่น",
    resume: "เล่นต่อ",
    settings: "ตั้งค่า",
    quit: "ออก",
    quitToMenu: "กลับเมนูหลัก",
    quitHint: "ปิดแท็บเบราว์เซอร์นี้ได้เลย",
    back: "กลับ",
    mainMenu: "เมนูหลัก",
    pausedTitle: "พักเกม",
    settingsTitle: "ตั้งค่า",
    languageLabel: "ภาษา",
    sensitivityLabel: "ความไวเมาส์",
    graphicsLabel: "ความละเอียดภาพ",
    graphicsLow: "ต่ำ",
    graphicsMedium: "กลาง",
    graphicsHigh: "สูง",
    momName: "แม่",
    momWakeUp: "โต้ง โต้งงงงง ตื่นได้แล้วลูก จะสายแล้วนะ!!",
    dialogueNext: "คลิก / Space ▶",
  },
  en: {
    play: "Play",
    resume: "Resume",
    settings: "Settings",
    quit: "Quit",
    quitToMenu: "Quit to menu",
    quitHint: "You can close this browser tab now.",
    back: "Back",
    mainMenu: "Main menu",
    pausedTitle: "Paused",
    settingsTitle: "Settings",
    languageLabel: "Language",
    sensitivityLabel: "Mouse sensitivity",
    graphicsLabel: "Graphics",
    graphicsLow: "Low",
    graphicsMedium: "Medium",
    graphicsHigh: "High",
    momName: "Mom",
    momWakeUp: "Tong! Tooooong! Wake up, sweetie, you're going to be late!!",
    dialogueNext: "Click / Space ▶",
  },
};