import * as THREE from "three";
import "./style.css";
import { World } from "./world";
import type { Pickup } from "./world";
import { Player } from "./player";
import { Killer } from "./killer";
import { strings } from "./i18n";
import type { Strings } from "./i18n";
import { RENDER_SCALES, loadSettings, saveSettings } from "./settings";
import type { Settings } from "./settings";

type GameState = "menu" | "playing" | "won" | "lost";

interface MenuButton {
  label: string;
  onClick: () => void;
}

interface OverlayContent {
  title: string;
  buttons: MenuButton[];
  showSettings: boolean;
}

const GAME_TITLE: string = "THE LAST TO LEAVE";
const INTERACT_DISTANCE: number = 1.8;
const EXIT_DISTANCE: number = 2.5;
const TOTAL_CLUES: number = 3;

function getElement<T extends HTMLElement>(id: string): T {
  const element: HTMLElement | null = document.getElementById(id);
  if (element === null) throw new Error(`Missing element #${id}`);
  return element as T;
}

function flatDistance(a: THREE.Vector3, b: THREE.Vector3): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

const canvas: HTMLCanvasElement = getElement<HTMLCanvasElement>("game");
const cover: HTMLElement = getElement<HTMLElement>("cover"); // [ภาพปก] จุดที่ 1
const hud: HTMLElement = getElement<HTMLElement>("hud");
hud.style.display = "none";
const vignette: HTMLElement = getElement<HTMLElement>("vignette");
const objectiveEl: HTMLElement = getElement<HTMLElement>("objective");
const messageEl: HTMLElement = getElement<HTMLElement>("message");
const promptEl: HTMLElement = getElement<HTMLElement>("prompt");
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
const world: World = new World();
world.scene.add(camera);
const player: Player = new Player(camera, canvas);
const killer: Killer = new Killer(world.killerRoute);
world.scene.add(killer.mesh);

let settings: Settings = loadSettings();
let state: GameState = "menu";
let started: boolean = false;
let cluesFound: number = 0;
let hasKey: boolean = false;
let messageTimer: number = 0;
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

function endContent(title: string, text: string): OverlayContent {
  return {
    title,
    text,
    showSettings: false,
    buttons: [{ label: t().mainMenu, onClick: (): void => location.reload() }],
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
  updateObjective();
}

function updateSettings(change: Partial<Settings>): void {
  settings = { ...settings, ...change };
  saveSettings(settings);
  applySettings();
}

/* ---------- เกม ---------- */

function showMessage(text: string, seconds: number): void {
  messageEl.textContent = text;
  messageTimer = seconds;
}

function updateObjective(): void {
  objectiveEl.textContent = t().objective(hasKey, cluesFound, TOTAL_CLUES);
}

function findNearbyPickup(): Pickup | null {
  for (const pickup of world.pickups) {
    if (!pickup.collected && flatDistance(player.position, pickup.mesh.position) < INTERACT_DISTANCE) {
      return pickup;
    }
  }
  return null;
}

function findNearbySpot(): THREE.Vector3 | null {
  for (const spot of world.hidingSpots) {
    if (flatDistance(player.position, spot) < INTERACT_DISTANCE) return spot;
  }
  return null;
}

function collect(pickup: Pickup): void {
  pickup.collected = true;
  pickup.mesh.visible = false;
  if (pickup.id === "key") hasKey = true;
  else cluesFound++;
  showMessage(t().clues[pickup.id], 6);
  updateObjective();
}

function tryHide(spot: THREE.Vector3): void {
  if (killer.state === "chase") {
    showMessage(t().cantHide, 2);
    return;
  }
  player.hide(spot);
}

function endGame(won: boolean): void {
  state = won ? "won" : "lost";
  document.exitPointerLock();
  promptEl.textContent = "";

  if (!won) {
    showOverlay((): OverlayContent => endContent(t().loseTitle, t().loseText));
  } else if (cluesFound === TOTAL_CLUES) {
    showOverlay((): OverlayContent => endContent(t().winTitle, t().winText));
  } else {
    showOverlay(
      (): OverlayContent => endContent(t().partialTitle, t().partialText(cluesFound, TOTAL_CLUES)),
    );
  }
}

function handleInteraction(): void {
  const pressed: boolean = player.consumePress("KeyE");

  if (player.hidden) {
    promptEl.textContent = t().promptUnhide;
    if (pressed) player.unhide();
    return;
  }

  const pickup: Pickup | null = findNearbyPickup();
  if (pickup !== null) {
    promptEl.textContent = t().promptPickup;
    if (pressed) collect(pickup);
    return;
  }

  const spot: THREE.Vector3 | null = findNearbySpot();
  if (spot !== null) {
    promptEl.textContent = t().promptHide;
    if (pressed) tryHide(spot);
    return;
  }

  if (flatDistance(player.position, world.exitPosition) < EXIT_DISTANCE) {
    promptEl.textContent = t().promptExit;
    if (pressed) {
      if (hasKey) endGame(true);
      else showMessage(t().doorLocked, 3);
    }
    return;
  }

  promptEl.textContent = "";
}

function updateHud(dt: number): void {
  if (messageTimer > 0) {
    messageTimer -= dt;
    if (messageTimer <= 0) messageEl.textContent = "";
  }

  const dist: number = flatDistance(killer.mesh.position, player.position);
  let fear: number = Math.max(0, Math.min(1, (12 - dist) / 12));
  if (killer.state === "chase") fear = Math.max(fear, 0.6);
  vignette.style.opacity = String(fear);

  canvas.style.filter = player.hidden ? "brightness(0.35) contrast(1.2)" : "none";
}

function update(dt: number, time: number): void {
  player.update(dt, world.walls);
  handleInteraction();
  const caught: boolean = killer.update(dt, player, world.walls);
  world.update(time);
  updateHud(dt);
  if (caught) endGame(false);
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
      hud.style.display = "block"; // เริ่มเล่นแล้วค่อยโชว์ HUD
      showMessage(t().opening, 6);
    }
    if (state === "menu") state = "playing";
    player.clearPresses();
    overlay.style.display = "none";
    cover.style.display = "none"; // [ภาพปก] จุดที่ 3: เข้าเกมแล้วปิดภาพปก
    if (!started) {
      started = true;
      showMessage(t().opening, 6);
    }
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
  if (state === "playing") update(dt, clock.elapsedTime);
  renderer.render(world.scene, camera);
}

loop();