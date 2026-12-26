import * as THREE from "three";
import "./style.css";
import { Player } from "./player";
import { Bedroom } from "./bedroom";
import { Intro, STANDING } from "./intro";
import { strings } from "./i18n";
import type { Strings } from "./i18n";
import { RENDER_SCALES, loadSettings, saveSettings } from "./settings";
import type { Settings } from "./settings";

type GameState = "menu" | "playing";
/** ช่วงของเกม: ฉากเปิด -> ยืนในห้องนอน */
type Stage = "intro" | "bedroom";

interface MenuButton {
  label: string;
  onClick: () => void;
}

interface OverlayContent {
  title: string;
  text: string;
  buttons: MenuButton[];
  showSettings: boolean;
}

const GAME_TITLE: string = "THE LAST TO LEAVE";
function getElement<T extends HTMLElement>(id: string): T {
  const element: HTMLElement | null = document.getElementById(id);
  if (element === null) throw new Error(`Missing element #${id}`);
  return element as T;
}

const canvas: HTMLCanvasElement = getElement<HTMLCanvasElement>("game");
const cover: HTMLElement = getElement<HTMLElement>("cover"); // [ภาพปก] จุดที่ 1
const overlay: HTMLElement = getElement<HTMLElement>("overlay");
const overlayTitle: HTMLElement = getElement<HTMLElement>("overlay-title");
const overlayText: HTMLElement = getElement<HTMLElement>("overlay-text");
const menuButtons: HTMLElement = getElement<HTMLElement>("menu-buttons");
const settingsPanel: HTMLElement = getElement<HTMLElement>("settings");
const labelLanguage: HTMLElement = getElement<HTMLElement>("label-language");
const labelSensitivity: HTMLElement = getElement<HTMLElement>("label-sensitivity");
const labelGraphics: HTMLElement = getElement<HTMLElement>("label-graphics");
const sensitivitySlider: HTMLInputElement = getElement<HTMLInputElement>("sensitivity");
const sensitivityValue: HTMLElement = getElement<HTMLElement>("sensitivity-value");
const languageChoices: NodeListOf<HTMLButtonElement> =
  document.querySelectorAll<HTMLButtonElement>("[data-lang]");
const graphicsChoices: NodeListOf<HTMLButtonElement> =
  document.querySelectorAll<HTMLButtonElement>("[data-graphics]");

const renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer({ canvas, antialias: false });
const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(70, 1, 0.1, 60);
const bedroom: Bedroom = new Bedroom();
bedroom.scene.add(camera);
const player: Player = new Player(camera, canvas);
const intro: Intro = new Intro(camera, canvas, getElement("eyelids"), getElement("dialogue"));

let settings: Settings = loadSettings();
let state: GameState = "menu";
let stage: Stage = "intro";
let started: boolean = false;
let overlayBuilder: () => OverlayContent = mainMenuContent;

/** ข้อความของภาษาที่เลือกอยู่ตอนนี้ */
function t(): Strings {
  return strings[settings.language];
}

function resize(): void {
  const width: number = window.innerWidth;
  const height: number = window.innerHeight;
  const scale: number = RENDER_SCALES[settings.graphics];
  renderer.setSize(Math.floor(width * scale), Math.floor(height * scale), false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

/* ---------- เมนู ---------- */

function renderOverlay(): void {
  // [ภาพปก] จุดที่ 2: โชว์ภาพปกเฉพาะก่อนเริ่มเล่นครั้งแรก
  const showCover: boolean = !started;
  cover.style.display = showCover ? "block" : "none";
  overlay.classList.toggle("over-cover", showCover);

  const content: OverlayContent = overlayBuilder();
  overlayTitle.textContent = content.title;
  overlayText.textContent = content.text;
  overlayText.style.display = content.text === "" ? "none" : "block";
  settingsPanel.style.display = content.showSettings ? "flex" : "none";

  menuButtons.replaceChildren();
  for (const item of content.buttons) {
    const button: HTMLButtonElement = document.createElement("button");
    button.type = "button";
    button.className = "menu-button";
    button.textContent = item.label;
    button.addEventListener("click", item.onClick);
    menuButtons.appendChild(button);
  }
}

function showOverlay(builder: () => OverlayContent): void {
  overlayBuilder = builder;
  renderOverlay();
  overlay.style.display = "flex";
}

function startPlaying(): void {
  canvas.requestPointerLock();
}

function openSettings(back: () => OverlayContent): void {
  showOverlay((): OverlayContent => settingsContent(back));
}

function quitGame(): void {
  window.close();
  // เบราว์เซอร์มักไม่ยอมให้ปิดแท็บที่ไม่ได้เปิดด้วยสคริปต์ จึงแสดงข้อความแทน
  showOverlay((): OverlayContent => ({
    title: GAME_TITLE,
    text: t().quitHint,
    showSettings: false,
    buttons: [{ label: t().back, onClick: (): void => showOverlay(mainMenuContent) }],
  }));
}

function mainMenuContent(): OverlayContent {
  return {
    title: GAME_TITLE,
    text: "",
    showSettings: false,
    buttons: [
      { label: t().play, onClick: startPlaying },
      { label: t().settings, onClick: (): void => openSettings(mainMenuContent) },
      { label: t().quit, onClick: quitGame },
    ],
  };
}

function pauseMenuContent(): OverlayContent {
  return {
    title: t().pausedTitle,
    text: "",
    showSettings: false,
    buttons: [
      { label: t().resume, onClick: startPlaying },
      { label: t().settings, onClick: (): void => openSettings(pauseMenuContent) },
      { label: t().quitToMenu, onClick: (): void => location.reload() },
    ],
  };
}

function settingsContent(back: () => OverlayContent): OverlayContent {
  return {
    title: t().settingsTitle,
    text: "",
    showSettings: true,
    buttons: [{ label: t().back, onClick: (): void => showOverlay(back) }],
  };
}

/* ---------- ตั้งค่า ---------- */

function applySettings(): void {
  document.documentElement.lang = settings.language;
  player.sensitivity = settings.sensitivity;
  sensitivitySlider.value = String(settings.sensitivity);
  sensitivityValue.textContent = `${settings.sensitivity.toFixed(1)}x`;

  labelLanguage.textContent = t().languageLabel;
  labelSensitivity.textContent = t().sensitivityLabel;
  labelGraphics.textContent = t().graphicsLabel;

  languageChoices.forEach((button: HTMLButtonElement): void => {
    button.classList.toggle("active", button.dataset["lang"] === settings.language);
  });
  graphicsChoices.forEach((button: HTMLButtonElement): void => {
    const level: string | undefined = button.dataset["graphics"];
    button.classList.toggle("active", level === settings.graphics);
    button.textContent =
      level === "low" ? t().graphicsLow : level === "medium" ? t().graphicsMedium : t().graphicsHigh;
  });

  resize();
  renderOverlay();
}

function updateSettings(change: Partial<Settings>): void {
  settings = { ...settings, ...change };
  saveSettings(settings);
  applySettings();
}

/* ---------- เกม ---------- */

function update(dt: number): void {
  if (stage === "bedroom") {
    player.update(dt, bedroom.walls);
    return;
  }

  const space: boolean = player.consumePress("Space");
  const enter: boolean = player.consumePress("Enter");
  const click: boolean = player.consumePress("Mouse0");
  const text = { speaker: t().momName, line: t().momWakeUp, next: t().dialogueNext };

  if (intro.update(dt, text, space || enter || click)) {
    stage = "bedroom";
    player.teleport(STANDING.position, STANDING.yaw, STANDING.pitch);
    player.clearPresses();
  }
}

/* ---------- เริ่มทำงาน ---------- */

languageChoices.forEach((button: HTMLButtonElement): void => {
  button.addEventListener("click", (): void => {
    const value: string | undefined = button.dataset["lang"];
    if (value === "th" || value === "en") updateSettings({ language: value });
  });
});

graphicsChoices.forEach((button: HTMLButtonElement): void => {
  button.addEventListener("click", (): void => {
    const value: string | undefined = button.dataset["graphics"];
    if (value === "low" || value === "medium" || value === "high") updateSettings({ graphics: value });
  });
});

sensitivitySlider.addEventListener("input", (): void => {
  updateSettings({ sensitivity: Number(sensitivitySlider.value) });
});

document.addEventListener("pointerlockchange", (): void => {
  if (document.pointerLockElement === canvas) {
    if (!started) {
      started = true;
      intro.start();
    }
    if (state === "menu") state = "playing";
    player.clearPresses();
    overlay.style.display = "none";
    cover.style.display = "none"; // [ภาพปก] จุดที่ 3: เข้าเกมแล้วปิดภาพปก
  } else if (state === "playing") {
    state = "menu";
    showOverlay(pauseMenuContent);
  }
});

window.addEventListener("resize", resize);
applySettings();
showOverlay(mainMenuContent);

const clock: THREE.Clock = new THREE.Clock();

function loop(): void {
  requestAnimationFrame(loop);
  const dt: number = Math.min(clock.getDelta(), 0.05);
  if (state === "playing") update(dt);
  renderer.render(bedroom.scene, camera);
}

loop();