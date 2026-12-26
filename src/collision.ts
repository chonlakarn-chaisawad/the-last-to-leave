import type * as THREE from "three";

export interface Box {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** ดันวงกลม (ผู้เล่น) ออกจากกล่องกำแพง/เฟอร์นิเจอร์ */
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
