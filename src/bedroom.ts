import * as THREE from "three";
import type { Box } from "./collision";

const HALF: number = 2.5; // ห้องขนาด 5 x 5 เมตร
const HEIGHT: number = 2.8;

/** ห้องนอนของโต้ง (ฉากเปิดเกม ตอนเช้า) */
export class Bedroom {
  readonly scene: THREE.Scene = new THREE.Scene();
  readonly walls: Box[] = [];

  constructor() {
    this.scene.background = new THREE.Color(0x000000);
    this.buildRoom();
    this.buildFurniture();
    this.buildLights();
  }

  private addBox(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    color: number,
    glow: boolean = false,
  ): void {
    const material: THREE.Material = glow
      ? new THREE.MeshBasicMaterial({ color })
      : new THREE.MeshLambertMaterial({ color });
    const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
  }

  /** กันไม่ให้เดินทะลุ */
  private addSolid(minX: number, maxX: number, minZ: number, maxZ: number): void {
    this.walls.push({ minX, maxX, minZ, maxZ });
  }

  private buildRoom(): void {
    const size: number = HALF * 2;
    this.addBox(size, 0.1, size, 0, -0.05, 0, 0x7a5234); // พื้นไม้
    this.addBox(size, 0.1, size, 0, HEIGHT + 0.05, 0, 0xd9d2c3); // เพดาน
    this.addBox(0.2, HEIGHT, size, -HALF - 0.1, HEIGHT / 2, 0, 0x9fb4b0);
    this.addBox(0.2, HEIGHT, size, HALF + 0.1, HEIGHT / 2, 0, 0x9fb4b0);
    this.addBox(size, HEIGHT, 0.2, 0, HEIGHT / 2, -HALF - 0.1, 0xaabfba);
    this.addBox(size, HEIGHT, 0.2, 0, HEIGHT / 2, HALF + 0.1, 0xaabfba);

    this.addSolid(-HALF - 1, -HALF, -HALF, HALF);
    this.addSolid(HALF, HALF + 1, -HALF, HALF);
    this.addSolid(-HALF, HALF, -HALF - 1, -HALF);
    this.addSolid(-HALF, HALF, HALF, HALF + 1);
  }

  private buildFurniture(): void {
    // เตียง (หัวเตียงชิดผนังด้าน -z)
    this.addBox(1.3, 0.35, 2.1, -1.8, 0.18, -1.45, 0x5a3a22);
    this.addBox(1.22, 0.18, 2.02, -1.8, 0.44, -1.45, 0xe8e4da);
    this.addBox(1.26, 0.12, 1.35, -1.8, 0.55, -1.08, 0x35527a); // ผ้าห่ม
    this.addBox(0.75, 0.13, 0.38, -1.8, 0.58, -2.22, 0xf5f2ea); // หมอน
    this.addBox(1.3, 0.9, 0.08, -1.8, 0.45, -2.46, 0x4a2f1a);
    this.addSolid(-2.5, -1.15, -2.5, -0.4);

    // โต๊ะอ่านหนังสือ + เก้าอี้ + กองหนังสือ
    this.addBox(0.7, 0.06, 1.4, 2.12, 0.75, -0.6, 0x8a623e);
    for (const z of [-1.25, 0.05]) this.addBox(0.6, 0.72, 0.06, 2.12, 0.36, z, 0x6b4a2e);
    this.addBox(0.3, 0.14, 0.22, 2.15, 0.85, -1.0, 0xa33b3b);
    this.addBox(0.45, 0.06, 0.45, 1.45, 0.45, -0.6, 0x6b4a2e);
    this.addBox(0.06, 0.5, 0.45, 1.25, 0.72, -0.6, 0x6b4a2e);
    this.addSolid(1.2, 2.5, -1.3, 0.1);

    // ตู้เสื้อผ้า
    this.addBox(1.2, 2.1, 0.6, -1.7, 1.05, 2.18, 0x6b4a2e);
    this.addBox(0.02, 1.9, 0.02, -1.7, 1.05, 1.87, 0x2e1d10);
    this.addSolid(-2.3, -1.1, 1.88, 2.5);

    // ประตูห้อง
    this.addBox(1.0, 2.15, 0.06, 0.9, 1.08, 2.47, 0x8a5a34);
    this.addBox(0.07, 0.07, 0.07, 0.55, 1.05, 2.41, 0xd8b25a);

    // หน้าต่างรับแดดเช้า + ผ้าม่าน
    this.addBox(0.04, 1.1, 1.4, 2.48, 1.6, -0.6, 0xffedc2, true);
    this.addBox(0.06, 1.1, 0.05, 2.45, 1.6, -0.6, 0x5a3a22);
    this.addBox(0.06, 0.05, 1.4, 2.45, 1.6, -0.6, 0x5a3a22);
    for (const z of [-1.45, 0.25]) this.addBox(0.08, 1.35, 0.28, 2.42, 1.62, z, 0xb5553f);

    // นาฬิกาติดผนัง, โปสเตอร์, พรม, กระเป๋านักเรียน
    this.addBox(0.42, 0.42, 0.04, 0.2, 1.95, -2.47, 0xf4f1e8, true);
    this.addBox(0.02, 0.15, 0.02, 0.2, 2.02, -2.44, 0x111111, true);
    this.addBox(0.11, 0.02, 0.02, 0.25, 1.95, -2.44, 0x111111, true);
    this.addBox(0.04, 0.8, 0.6, -2.47, 1.6, 0.6, 0x2f6f62);
    this.addBox(1.6, 0.02, 1.2, 0, 0.01, 0, 0x9c4a3c);
    this.addBox(0.35, 0.42, 0.22, 1.3, 0.21, 0.35, 0x23344f);
  }

  private buildLights(): void {
    this.scene.add(new THREE.AmbientLight(0xfff1de, 1.1));
    const sun: THREE.PointLight = new THREE.PointLight(0xffd9a0, 9, 10, 2);
    sun.position.set(1.7, 2.0, -0.6);
    this.scene.add(sun);
    const fill: THREE.PointLight = new THREE.PointLight(0xfff4e0, 3, 8, 2);
    fill.position.set(-0.5, 2.5, 0.8);
    this.scene.add(fill);
  }
}
