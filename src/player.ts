import * as THREE from "three";
import { resolveCollision } from "./collision";
import type { Box } from "./collision";

const WALK_SPEED: number = 2.2;
const RADIUS: number = 0.35;
const MOUSE_SENSITIVITY: number = 0.002;

export class Player {
  /** ตัวคูณความไวเมาส์ (ตั้งค่าจากเมนู Settings) */
  sensitivity: number = 1;

  private readonly position: THREE.Vector3 = new THREE.Vector3();
  private yaw: number = 0;
  private pitch: number = 0;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly keys: Set<string> = new Set<string>();
  private readonly pressed: Set<string> = new Set<string>();

  constructor(camera: THREE.PerspectiveCamera, canvas: HTMLElement) {
    this.camera = camera;
    this.camera.rotation.order = "YXZ";

    document.addEventListener("keydown", (e: KeyboardEvent): void => {
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    document.addEventListener("keyup", (e: KeyboardEvent): void => {
      this.keys.delete(e.code);
    });
    document.addEventListener("mousedown", (e: MouseEvent): void => {
      if (document.pointerLockElement === canvas) this.pressed.add(`Mouse${e.button}`);
    });
    document.addEventListener("mousemove", (e: MouseEvent): void => {
      if (document.pointerLockElement !== canvas) return;
      this.yaw -= e.movementX * MOUSE_SENSITIVITY * this.sensitivity;
      this.pitch -= e.movementY * MOUSE_SENSITIVITY * this.sensitivity;
      this.pitch = Math.max(-1.2, Math.min(1.2, this.pitch));
    });
  }

  /** true ถ้าปุ่มนี้ถูกกดใหม่ตั้งแต่ครั้งก่อนที่เรียก (ใช้ครั้งเดียวต่อการกด) */
  consumePress(code: string): boolean {
    return this.pressed.delete(code);
  }

  /** ล้างปุ่มที่กดค้างไว้ตอนอยู่ในเมนู */
  clearPresses(): void {
    this.pressed.clear();
  }

  /** ย้ายผู้เล่นไปยืนที่จุดใหม่ พร้อมหันหน้าตามที่กำหนด */
  teleport(position: THREE.Vector3, yaw: number, pitch: number): void {
    this.position.copy(position);
    this.yaw = yaw;
    this.pitch = pitch;
  }

  update(dt: number, walls: Box[]): void {
    this.camera.rotation.set(this.pitch, this.yaw, 0);

    const forwardInput: number = (this.isDown("KeyW") ? 1 : 0) - (this.isDown("KeyS") ? 1 : 0);
    const rightInput: number = (this.isDown("KeyD") ? 1 : 0) - (this.isDown("KeyA") ? 1 : 0);

    if (forwardInput !== 0 || rightInput !== 0) {
      const dirX: number = -Math.sin(this.yaw) * forwardInput + Math.cos(this.yaw) * rightInput;
      const dirZ: number = -Math.cos(this.yaw) * forwardInput - Math.sin(this.yaw) * rightInput;
      const length: number = Math.hypot(dirX, dirZ);
      this.position.x += (dirX / length) * WALK_SPEED * dt;
      this.position.z += (dirZ / length) * WALK_SPEED * dt;
      resolveCollision(this.position, RADIUS, walls);
    }

    this.camera.position.copy(this.position);
  }

  private isDown(code: string): boolean {
    return this.keys.has(code);
  }
}
