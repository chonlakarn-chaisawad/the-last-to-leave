import * as THREE from "three";
import { resolveCollision } from "./world";
import type { Box } from "./world";

const EYE_HEIGHT: number = 1.6;
const WALK_SPEED: number = 2.2;
const RUN_SPEED: number = 4.2;
const RADIUS: number = 0.35;
const MOUSE_SENSITIVITY: number = 0.002;
const WALK_NOISE: number = 5;
const RUN_NOISE: number = 12;
const FLASHLIGHT_INTENSITY: number = 220;

export class Player {
  readonly position: THREE.Vector3 = new THREE.Vector3(0, EYE_HEIGHT, -18);
  hidden: boolean = false;
  flashlightOn: boolean = true;
  /** ระยะที่ฆาตกรได้ยินเสียงเรา (0 = เงียบ) */
  noiseRadius: number = 0;
  /** ตัวคูณความไวเมาส์ (ตั้งค่าจากเมนู Settings) */
  sensitivity: number = 1;

  private yaw: number = Math.PI; // หันไปทางประตูทางออก (+z)
  private pitch: number = 0;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly canvas: HTMLElement;
  private readonly flashlight: THREE.SpotLight;
  private readonly keys: Set<string> = new Set<string>();
  private readonly pressed: Set<string> = new Set<string>();
  private readonly savedPosition: THREE.Vector3 = new THREE.Vector3();

  constructor(camera: THREE.PerspectiveCamera, canvas: HTMLElement) {
    this.camera = camera;
    this.canvas = canvas;
    this.camera.rotation.order = "YXZ";

    this.flashlight = new THREE.SpotLight(0xfff2cc, FLASHLIGHT_INTENSITY, 22, Math.PI / 6, 0.6, 2);
    this.flashlight.target.position.set(0, 0, -1);
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlight.target);

    document.addEventListener("keydown", (e: KeyboardEvent): void => {
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    document.addEventListener("keyup", (e: KeyboardEvent): void => {
      this.keys.delete(e.code);
    });
    document.addEventListener("mousemove", (e: MouseEvent): void => {
      if (document.pointerLockElement !== this.canvas) return;
      this.yaw -= e.movementX * MOUSE_SENSITIVITY * this.sensitivity;
      this.pitch -= e.movementY * MOUSE_SENSITIVITY * this.sensitivity;
      this.pitch = Math.max(-1.2, Math.min(1.2, this.pitch));
    });
  }

  /** true ถ้าปุ่มนี้ถูกกดใหม่ตั้งแต่ครั้งก่อนที่เรียก (ใช้ครั้งเดียวต่อการกด) */
  consumePress(code: string): boolean {
    return this.pressed.delete(code);
  }

  /** ล้างปุ่มที่กดค้างไว้ตอนอยู่ในเมนู (กันไฟฉาย/โต้ตอบทำงานเองตอนเริ่มเล่น) */
  clearPresses(): void {
    this.pressed.clear();
  }

  hide(spot: THREE.Vector3): void {
    this.savedPosition.copy(this.position);
    this.position.set(spot.x, EYE_HEIGHT, spot.z);
    this.hidden = true;
  }

  unhide(): void {
    this.position.copy(this.savedPosition);
    this.hidden = false;
  }

  update(dt: number, walls: Box[]): void {
    if (this.consumePress("KeyF")) {
      this.flashlightOn = !this.flashlightOn;
      this.flashlight.visible = this.flashlightOn;
    }

    this.camera.rotation.set(this.pitch, this.yaw, 0);

    if (this.hidden) {
      this.noiseRadius = 0;
      this.camera.position.copy(this.position);
      return;
    }

    const forwardInput: number = (this.isDown("KeyW") ? 1 : 0) - (this.isDown("KeyS") ? 1 : 0);
    const rightInput: number = (this.isDown("KeyD") ? 1 : 0) - (this.isDown("KeyA") ? 1 : 0);
    const moving: boolean = forwardInput !== 0 || rightInput !== 0;
    const running: boolean = moving && (this.keys.has("ShiftLeft") || this.keys.has("ShiftRight"));

    if (moving) {
      const speed: number = running ? RUN_SPEED : WALK_SPEED;
      const dirX: number = -Math.sin(this.yaw) * forwardInput + Math.cos(this.yaw) * rightInput;
      const dirZ: number = -Math.cos(this.yaw) * forwardInput - Math.sin(this.yaw) * rightInput;
      const length: number = Math.hypot(dirX, dirZ);
      this.position.x += (dirX / length) * speed * dt;
      this.position.z += (dirZ / length) * speed * dt;
      resolveCollision(this.position, RADIUS, walls);
    }

    this.noiseRadius = !moving ? 0 : running ? RUN_NOISE : WALK_NOISE;
    this.camera.position.copy(this.position);
  }

  private isDown(code: string): boolean {
    return this.keys.has(code);
  }
}