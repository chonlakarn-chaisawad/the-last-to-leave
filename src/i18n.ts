import type { PickupId } from "./world";

export type Language = "th" | "en";

export interface Strings {
  intro: string;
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
  opening: string;
  objective: (hasKey: boolean, found: number, total: number) => string;
  promptPickup: string;
  promptHide: string;
  promptUnhide: string;
  promptExit: string;
  cantHide: string;
  doorLocked: string;
  loseTitle: string;
  loseText: string;
  winTitle: string;
  winText: string;
  partialTitle: string;
  partialText: (found: number, total: number) => string;
  clues: Record<PickupId, string>;
}

export const strings: Record<Language, Strings> = {
  th: {
    intro:
      "คุณคือคนสุดท้ายที่ต้องปิดโรงเรียน แต่ช่วงนี้มีคนหายตัวไป และคืนนี้คุณไม่ได้อยู่คนเดียว\nหากุญแจ แล้วหนีออกทางประตูหน้า\n\nW A S D เดิน • Shift วิ่ง (เสียงดัง) • F ไฟฉาย • E เก็บของ/ซ่อนตัว • Esc พักเกม",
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
    opening: "ต้องปิดโรงเรียนแล้วรีบกลับบ้าน... ได้ยินว่ามีเด็กหายไปอีกคน",
    objective: (hasKey: boolean, found: number, total: number): string => {
      const goal: string = hasKey ? "ออกไปทางประตูหน้า (ปลายทางเดิน)" : "หากุญแจประตูหน้า";
      return `เป้าหมาย: ${goal}\nเบาะแส: ${found}/${total}`;
    },
    promptPickup: "[E] เก็บ",
    promptHide: "[E] ซ่อนตัว",
    promptUnhide: "[E] ออกจากที่ซ่อน",
    promptExit: "[E] เปิดประตูทางออก",
    cantHide: "มันเห็นเราอยู่! ซ่อนตอนนี้ไม่ได้",
    doorLocked: "ประตูล็อกอยู่... ต้องหากุญแจก่อน",
    loseTitle: "จบเกม",
    loseText: "คุณถูกจับได้... ไม่มีใครรู้ว่าคุณเป็นคนสุดท้ายที่ออกจากโรงเรียนคืนนั้น",
    winTitle: "หนีรอด",
    winText: "คุณวิ่งออกจากโรงเรียนได้ทัน เบาะแสที่เก็บมาได้ชี้ไปที่ฆาตกรชัดเจน ถึงเวลาเอาไปให้ตำรวจ",
    partialTitle: "หนีรอด... แต่ยังไม่จบ",
    partialText: (found: number, total: number): string =>
      `คุณหนีออกมาได้ แต่เก็บเบาะแสได้แค่ ${found}/${total} ยังไม่รู้ว่าใครอยู่เบื้องหลัง และเด็กที่หายไปก็ยังไม่กลับมา`,
    clues: {
      clue1: "สมุดของเด็กที่หายไป หน้าสุดท้ายเขียนว่า \"มีคนเดินตามฉันตั้งแต่เลิกเรียน\"",
      clue2: "โทรศัพท์จอแตกในห้องน้ำ มีข้อความที่พิมพ์ค้างไว้ว่า \"อย่าเชื่อคนที่มีกุญแจทุกห้อง\"",
      clue3: "บัตรเข้าออกโรงเรียนที่ถูกขีดฆ่าหน้า มีชื่อติดอยู่แค่ครึ่งเดียว",
      key: "เจอกุญแจประตูหน้าแล้ว! รีบออกไปจากที่นี่",
    },
  },
  en: {
    intro:
      "You're the last one who has to lock up the school. People have been going missing lately, and tonight you're not alone.\nFind the key and escape through the front door.\n\nW A S D move • Shift run (loud) • F flashlight • E pick up / hide • Esc pause",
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
    opening: "I have to lock up and get home... they say another student went missing.",
    objective: (hasKey: boolean, found: number, total: number): string => {
      const goal: string = hasKey
        ? "Leave through the front door (end of the hallway)"
        : "Find the front door key";
      return `Objective: ${goal}\nClues: ${found}/${total}`;
    },
    promptPickup: "[E] Pick up",
    promptHide: "[E] Hide",
    promptUnhide: "[E] Leave hiding spot",
    promptExit: "[E] Open the exit door",
    cantHide: "It can see you! You can't hide now",
    doorLocked: "The door is locked... find the key first",
    loseTitle: "Game Over",
    loseText: "You were caught... No one knows you were the last to leave the school that night.",
    winTitle: "Escaped",
    winText:
      "You ran out just in time. The clues you found point straight at the killer. Take them to the police.",
    partialTitle: "Escaped... but it's not over",
    partialText: (found: number, total: number): string =>
      `You made it out, but found only ${found}/${total} clues. You still don't know who is behind this, and the missing student hasn't come back.`,
    clues: {
      clue1: "A missing student's notebook. The last page reads: \"Someone has been following me since school ended.\"",
      clue2: "A cracked phone in the bathroom with an unsent text: \"Don't trust whoever has the keys to every room.\"",
      clue3: "A school ID card with the face scratched out. Only half of the name is left.",
      key: "Found the front door key! Get out of here.",
    },
  },
};