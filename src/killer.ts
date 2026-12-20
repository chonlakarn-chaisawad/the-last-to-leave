import * as THREE from "three";
import { hasLineOfSight, resolveCollision } from "./world";
import type { Box } from "./world";
import type { Player } from "./player";

export type KillerState = "patrol" | "investigate" | "chase";

const PATROL_SPEED: number = 1.6;
const INVESTIGATE_SPEED: number = 2.4;
const CHASE_SPEED: number = 3.6;
const RADIUS: number = 0.35;
const CATCH_DISTANCE: number = 0.9;
const SIGHT_RANGE_LIGHT: number = 14; // ไฟฉายเปิด เห็นไกลกว่า
const SIGHT_RANGE_DARK: number = 7;
const CLOSE_SIGHT: number = 1.5;
const LOOK_AROUND_TIME: number = 2;
const INVESTIGATE_TIMEOUT: number = 7;
const PATROL_WAIT_TIME: number = 1;

export class Killer {
  readonly mesh: THREE.Group = new THREE.Group();
  state: KillerState = "patrol";

  private readonly route: THREE.Vector3[];
  private routeIndex: number = 0;
  private readonly target: THREE.Vector3 = new THREE.Vector3();
  private readonly facing: THREE.Vector3 = new THREE.Vector3(0, 0, 1);
  private waitTimer: number = 0;
  private investigateTimer: number = 0;

  constructor(route: THREE.Vector3[]) {
    this.route = route;
    this.mesh.position.copy(route[0]);

    const darkMaterial: THREE.MeshLambertMaterial = new THREE.MeshLambertMaterial({ color: 0x0d0d0d });

    const legs: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.3), darkMaterial);
    legs.position.y = 0.25;
    const body: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.1, 0.35), darkMaterial);
    body.position.y = 1.05;
    const head: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.3, 0.28),
      new THREE.MeshBasicMaterial({ color: 0xcfc8b8 }),
    );
    head.position.y = 1.8;

    this.mesh.add(legs, body, head);
  }

  /** อัปเดตทุกเฟรม คืนค่า true ถ้าจับผู้เล่นได้ */
  update(dt: number, player: Player, walls: Box[]): boolean {
    if (this.canSee(player, walls)) {
      this.state = "chase";
      this.target.copy(player.position);
    } else if (this.state === "chase") {
      // เสียการมองเห็น: วิ่งไปจุดที่เห็นล่าสุด
      this.startInvestigate();
    } else if (this.canHear(player, walls)) {
      this.startInvestigate();
      this.target.copy(player.position);
    }

    switch (this.state) {
      case "chase":
        this.moveTowards(this.target, CHASE_SPEED, dt, walls);
        break;

      case "investigate": {
        this.investigateTimer += dt;
        const arrived: boolean = this.moveTowards(this.target, INVESTIGATE_SPEED, dt, walls);
        if (arrived) this.waitTimer += dt;
        if (this.waitTimer > LOOK_AROUND_TIME || this.investigateTimer > INVESTIGATE_TIMEOUT) {
          this.returnToPatrol(walls);
        }
        break;
      }

      case "patrol": {
        const arrived: boolean = this.moveTowards(this.route[this.routeIndex], PATROL_SPEED, dt, walls);
        if (arrived) {
          this.waitTimer += dt;
          if (this.waitTimer > PATROL_WAIT_TIME) {
            this.waitTimer = 0;
            this.routeIndex = (this.routeIndex + 1) % this.route.length;
          }
        }
        break;
      }
    }

    return !player.hidden && this.flatDistanceTo(player.position) < CATCH_DISTANCE;
  }

  private flatDistanceTo(point: THREE.Vector3): number {
    return Math.hypot(point.x - this.mesh.position.x, point.z - this.mesh.position.z);
  }

  private canSee(player: Player, walls: Box[]): boolean {
    if (player.hidden) return false;

    const dist: number = this.flatDistanceTo(player.position);
    const range: number = player.flashlightOn ? SIGHT_RANGE_LIGHT : SIGHT_RANGE_DARK;
    if (dist > range) return false;
    if (!hasLineOfSight(this.mesh.position, player.position, walls)) return false;
    if (dist < CLOSE_SIGHT) return true;

    // ต้องอยู่ด้านหน้าของฆาตกร
    const dirX: number = (player.position.x - this.mesh.position.x) / dist;
    const dirZ: number = (player.position.z - this.mesh.position.z) / dist;
    return dirX * this.facing.x + dirZ * this.facing.z > 0;
  }

  private canHear(player: Player, walls: Box[]): boolean {
    if (player.hidden || player.noiseRadius <= 0) return false;

    const clear: boolean = hasLineOfSight(this.mesh.position, player.position, walls);
    const radius: number = clear ? player.noiseRadius : player.noiseRadius * 0.5; // กำแพงลดเสียง
    return this.flatDistanceTo(player.position) < radius;
  }

  private startInvestigate(): void {
    this.state = "investigate";
    this.waitTimer = 0;
    this.investigateTimer = 0;
  }

  private returnToPatrol(walls: Box[]): void {
    this.state = "patrol";
    this.waitTimer = 0;

    // กลับไปจุดลาดตระเวนที่ใกล้ที่สุดและไม่มีกำแพงบัง
    let bestIndex: number = this.routeIndex;
    let bestDist: number = Infinity;
    this.route.forEach((point: THREE.Vector3, i: number): void => {
      const dist: number = this.flatDistanceTo(point);
      if (dist < bestDist && hasLineOfSight(this.mesh.position, point, walls)) {
        bestDist = dist;
        bestIndex = i;
      }
    });
    this.routeIndex = bestIndex;
  }

  /** เดินไปหาเป้าหมาย คืนค่า true เมื่อถึงแล้ว */
  private moveTowards(target: THREE.Vector3, speed: number, dt: number, walls: Box[]): boolean {
    const position: THREE.Vector3 = this.mesh.position;
    const dx: number = target.x - position.x;
    const dz: number = target.z - position.z;
    const dist: number = Math.hypot(dx, dz);
    if (dist < 0.25) return true;

    const step: number = Math.min(speed * dt, dist);
    position.x += (dx / dist) * step;
    position.z += (dz / dist) * step;
    this.facing.set(dx / dist, 0, dz / dist);
    this.mesh.rotation.y = Math.atan2(dx, dz);
    resolveCollision(position, RADIUS, walls);
    return false;
  }
}