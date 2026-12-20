import * as THREE from "three";

export interface Box {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export type PickupId = "clue1" | "clue2" | "clue3" | "key";

export interface Pickup {
  id: PickupId;
  mesh: THREE.Mesh;
  collected: boolean;
}

const WALL_HEIGHT: number = 3;
const WALL_THICKNESS: number = 0.2;

// ปรับความสว่างได้ตรงนี้ (three.js ใช้หน่วยแสงแบบฟิสิกส์ ค่าจึงต้องสูงกว่าที่คิด)
const AMBIENT_INTENSITY: number = 0.6;
const LAMP_INTENSITY: number = 14;

/** ดันวงกลม (ผู้เล่น/ฆาตกร) ออกจากกล่องกำแพง */
export function resolveCollision(position: THREE.Vector3, radius: number, boxes: Box[]): void {
  for (const box of boxes) {
    const closestX: number = Math.max(box.minX, Math.min(position.x, box.maxX));
    const closestZ: number = Math.max(box.minZ, Math.min(position.z, box.maxZ));
    const dx: number = position.x - closestX;
    const dz: number = position.z - closestZ;
    const distSq: number = dx * dx + dz * dz;
    if (distSq >= radius * radius) continue;

    if (distSq > 0) {
      const dist: number = Math.sqrt(distSq);
      const push: number = radius - dist;
      position.x += (dx / dist) * push;
      position.z += (dz / dist) * push;
    } else {
      // จุดศูนย์กลางอยู่ในกล่อง ให้ดันออกด้านที่ใกล้สุด
      const toMinX: number = position.x - box.minX;
      const toMaxX: number = box.maxX - position.x;
      const toMinZ: number = position.z - box.minZ;
      const toMaxZ: number = box.maxZ - position.z;
      const smallest: number = Math.min(toMinX, toMaxX, toMinZ, toMaxZ);
      if (smallest === toMinX) position.x = box.minX - radius;
      else if (smallest === toMaxX) position.x = box.maxX + radius;
      else if (smallest === toMinZ) position.z = box.minZ - radius;
      else position.z = box.maxZ + radius;
    }
  }
}

function segmentHitsBox(ax: number, az: number, bx: number, bz: number, box: Box): boolean {
  const dx: number = bx - ax;
  const dz: number = bz - az;
  const p: number[] = [-dx, dx, -dz, dz];
  const q: number[] = [ax - box.minX, box.maxX - ax, az - box.minZ, box.maxZ - az];
  let t0: number = 0;
  let t1: number = 1;

  for (let i: number = 0; i < 4; i++) {
    const pi: number = p[i];
    const qi: number = q[i];
    if (pi === 0) {
      if (qi < 0) return false;
    } else {
      const t: number = qi / pi;
      if (pi < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return true;
}

/** true ถ้าไม่มีกำแพงบังระหว่างสองจุด (เช็กบนระนาบ XZ) */
export function hasLineOfSight(from: THREE.Vector3, to: THREE.Vector3, boxes: Box[]): boolean {
  for (const box of boxes) {
    if (segmentHitsBox(from.x, from.z, to.x, to.z, box)) return false;
  }
  return true;
}

export class World {
  readonly scene: THREE.Scene = new THREE.Scene();
  readonly walls: Box[] = [];
  readonly hidingSpots: THREE.Vector3[] = [];
  readonly pickups: Pickup[] = [];
  readonly exitPosition: THREE.Vector3 = new THREE.Vector3(0, 0, 19.8);
  readonly killerRoute: THREE.Vector3[] = [
    new THREE.Vector3(0, 0, 16),
    new THREE.Vector3(0, 0, 7),
    new THREE.Vector3(-8, 0, 7),
    new THREE.Vector3(0, 0, 7),
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(5, 0, -1),
    new THREE.Vector3(5, 0, -4),
    new THREE.Vector3(5, 0, -1),
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(0, 0, -9),
    new THREE.Vector3(-8, 0, -9),
    new THREE.Vector3(-8, 0, -12),
    new THREE.Vector3(-8, 0, -9),
    new THREE.Vector3(0, 0, -9),
    new THREE.Vector3(0, 0, -16),
  ];

  private readonly lamps: THREE.PointLight[] = [];
  private readonly wallMaterial: THREE.MeshLambertMaterial = new THREE.MeshLambertMaterial({
    color: 0x6b6b72,
  });

  constructor() {
    this.scene.background = new THREE.Color(0x000000);
    this.scene.fog = new THREE.FogExp2(0x000000, 0.08);
    this.scene.add(new THREE.AmbientLight(0x334455, AMBIENT_INTENSITY));

    this.buildFloorAndCeiling();
    this.buildWalls();
    this.buildLockers();
    this.buildLamps();
    this.buildExitDoor();
    this.buildPickups();
  }

  /** เรียกทุกเฟรม: ไฟกะพริบ + ของเก็บหมุน */
  update(time: number): void {
    this.lamps.forEach((lamp: THREE.PointLight, i: number): void => {
      const flicker: number = Math.sin(time * 17 + i * 5) > 0.96 ? 0.15 : 1;
      lamp.intensity = LAMP_INTENSITY * (0.85 + 0.15 * Math.sin(time * 3 + i)) * flicker;
    });

    for (const pickup of this.pickups) {
      pickup.mesh.rotation.y = time * 1.5;
      pickup.mesh.position.y = 0.9 + Math.sin(time * 2) * 0.05;
    }
  }

  private buildFloorAndCeiling(): void {
    const geometry: THREE.PlaneGeometry = new THREE.PlaneGeometry(30, 44);

    const floor: THREE.Mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshLambertMaterial({ color: 0x2c2c30 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(-2, 0, 0);
    this.scene.add(floor);

    const ceiling: THREE.Mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshLambertMaterial({ color: 0x1c1c20 }),
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(-2, WALL_HEIGHT, 0);
    this.scene.add(ceiling);
  }

  private addWall(x1: number, z1: number, x2: number, z2: number): void {
    const half: number = WALL_THICKNESS / 2;
    const box: Box = {
      minX: Math.min(x1, x2) - half,
      maxX: Math.max(x1, x2) + half,
      minZ: Math.min(z1, z2) - half,
      maxZ: Math.max(z1, z2) + half,
    };
    this.walls.push(box);

    const mesh: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(box.maxX - box.minX, WALL_HEIGHT, box.maxZ - box.minZ),
      this.wallMaterial,
    );
    mesh.position.set((box.minX + box.maxX) / 2, WALL_HEIGHT / 2, (box.minZ + box.maxZ) / 2);
    this.scene.add(mesh);
  }

  private buildWalls(): void {
    // ทางเดินหลัก: x -2..2, z -20..20 (เว้นช่องประตูห้อง)
    this.addWall(-2, -20, -2, -10);
    this.addWall(-2, -8, -2, 6);
    this.addWall(-2, 8, -2, 20);
    this.addWall(2, -20, 2, -2);
    this.addWall(2, 0, 2, 20);
    this.addWall(-2, -20, 2, -20);
    this.addWall(-2, 20, 2, 20);

    // ห้องเรียน A: x -12..-2, z -14..-4
    this.addWall(-12, -14, -12, -4);
    this.addWall(-12, -14, -2, -14);
    this.addWall(-12, -4, -2, -4);

    // ห้องเรียน B: x -12..-2, z 2..12
    this.addWall(-12, 2, -12, 12);
    this.addWall(-12, 2, -2, 2);
    this.addWall(-12, 12, -2, 12);

    // ห้องน้ำ: x 2..8, z -6..4
    this.addWall(8, -6, 8, 4);
    this.addWall(2, -6, 8, -6);
    this.addWall(2, 4, 8, 4);
  }

  private addLocker(x: number, z: number): void {
    const size: number = 0.8;
    const half: number = size / 2;
    this.walls.push({ minX: x - half, maxX: x + half, minZ: z - half, maxZ: z + half });

    const mesh: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(size, 2, size),
      new THREE.MeshLambertMaterial({ color: 0x3a4a55 }),
    );
    mesh.position.set(x, 1, z);
    this.scene.add(mesh);

    this.hidingSpots.push(new THREE.Vector3(x, 0, z));
  }

  private buildLockers(): void {
    this.addLocker(-1.4, -14);
    this.addLocker(1.4, 12);
    this.addLocker(-11, -12);
    this.addLocker(7, 2.5);
  }

  private buildLamps(): void {
    for (const z of [-12, 0, 12]) {
      const lamp: THREE.PointLight = new THREE.PointLight(0xffe2a8, LAMP_INTENSITY, 14, 2);
      lamp.position.set(0, 2.7, z);
      this.scene.add(lamp);
      this.lamps.push(lamp);
    }
  }

  private buildExitDoor(): void {
    const door: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 2.2, 0.1),
      new THREE.MeshLambertMaterial({ color: 0x4a2f1a }),
    );
    door.position.set(0, 1.1, 19.85);
    this.scene.add(door);

    const sign: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.2, 0.05),
      new THREE.MeshBasicMaterial({ color: 0x33ff88 }),
    );
    sign.position.set(0, 2.6, 19.85);
    this.scene.add(sign);

    const glow: THREE.PointLight = new THREE.PointLight(0x33ff88, 8, 8, 2);
    glow.position.set(0, 2.4, 19.2);
    this.scene.add(glow);
  }

  private addPickup(id: PickupId, x: number, z: number, color: number): void {
    const mesh: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.25, 0.25),
      new THREE.MeshBasicMaterial({ color }),
    );
    mesh.position.set(x, 0.9, z);
    this.scene.add(mesh);
    this.pickups.push({ id, mesh, collected: false });
  }

  private buildPickups(): void {
    this.addPickup("clue1", -11, -10, 0xffee88);
    this.addPickup("clue2", 7, -4, 0xffee88);
    this.addPickup("clue3", -10, 10, 0xffee88);
    this.addPickup("key", -3.5, 3.5, 0x66ffcc);
  }
}