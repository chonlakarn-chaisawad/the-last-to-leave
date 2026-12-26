import * as THREE from "three";

/** ข้อความในกล่องไดอาล็อก (ดึงจาก i18n ทุกเฟรม เปลี่ยนภาษากลางฉากได้) */
export interface IntroText {
  speaker: string;
  line: string;
  next: string;
}

type Phase = "dialogue" | "blink" | "sit" | "stand" | "done";

const DIALOGUE_DELAY: number = 0.8; // จอมืดก่อนแม่เรียก
const CHARS_PER_SECOND: number = 22;
const DIALOGUE_HOLD: number = 3; // พิมพ์จบแล้วค้างไว้กี่วินาที (กดข้ามได้)
const SIT_TIME: number = 1.4;
const STAND_TIME: number = 1.6;

/** [เวลา(วินาที), การลืมตา 0 = หลับ, 1 = ลืมเต็มที่] กระพริบ 2 ครั้งแล้วลืมตา */
const BLINK_KEYS: [number, number][] = [
  [0, 0],
  [0.45, 0.5],
  [0.65, 0], // ปริบ ครั้งที่ 1
  [0.85, 0],
  [1.3, 0.75],
  [1.5, 0], // ปริบ ครั้งที่ 2
  [1.75, 0],
  [2.7, 1],
];

interface Pose {
  position: THREE.Vector3;
  yaw: number;
  pitch: number;
}

const LYING: Pose = { position: new THREE.Vector3(-1.8, 0.8, -2.15), yaw: Math.PI, pitch: 1.3 };
const SITTING: Pose = { position: new THREE.Vector3(-1.75, 1.2, -1.75), yaw: Math.PI, pitch: -0.2 };
/** ท่ายืนข้างเตียง = จุดที่ผู้เล่นเริ่มบังคับได้ */
export const STANDING: Pose = {
  position: new THREE.Vector3(-0.6, 1.6, -1.2),
  yaw: 3.78,
  pitch: -0.15,
};

const segmenter: Intl.Segmenter = new Intl.Segmenter("th", { granularity: "grapheme" });

function ease(t: number): number {
  return t * t * (3 - 2 * t);
}

function openness(time: number): number {
  for (let i: number = 1; i < BLINK_KEYS.length; i++) {
    const [t1, v1] = BLINK_KEYS[i];
    if (time > t1) continue;
    const [t0, v0] = BLINK_KEYS[i - 1];
    return v0 + (v1 - v0) * ease((time - t0) / (t1 - t0));
  }
  return 1;
}

export class Intro {
  private phase: Phase = "dialogue";
  private time: number = 0;

  private readonly camera: THREE.Camera;
  private readonly canvas: HTMLElement;
  private readonly lids: HTMLElement;
  private readonly dialogue: HTMLElement;
  private readonly speakerEl: HTMLElement;
  private readonly lineEl: HTMLElement;
  private readonly nextEl: HTMLElement;

  constructor(
    camera: THREE.Camera,
    canvas: HTMLElement,
    lids: HTMLElement,
    dialogue: HTMLElement,
  ) {
    this.camera = camera;
    this.canvas = canvas;
    this.lids = lids;
    this.dialogue = dialogue;
    this.speakerEl = dialogue.querySelector<HTMLElement>(".speaker")!;
    this.lineEl = dialogue.querySelector<HTMLElement>(".line")!;
    this.nextEl = dialogue.querySelector<HTMLElement>(".next")!;
  }

  start(): void {
    this.setPhase("dialogue");
    this.lids.style.display = "block";
    this.setOpenness(0);
    this.applyPose(LYING);
  }

  /** อัปเดตทุกเฟรม คืนค่า true เมื่อฉากเปิดจบแล้ว */
  update(dt: number, text: IntroText, skipPressed: boolean): boolean {
    this.time += dt;
    switch (this.phase) {
      case "dialogue":
        this.updateDialogue(text, skipPressed);
        break;

      case "blink": {
        const open: number = openness(this.time);
        this.setOpenness(open);
        const duration: number = BLINK_KEYS[BLINK_KEYS.length - 1][0];
        // ตาพร่าตอนเพิ่งตื่น แล้วค่อย ๆ ชัดขึ้น
        const blur: number = Math.max(0, 1 - this.time / duration) * 6;
        this.canvas.style.filter = `blur(${blur.toFixed(1)}px)`;
        if (this.time >= duration) {
          this.canvas.style.filter = "none";
          this.lids.style.display = "none";
          this.setPhase("sit");
        }
        break;
      }

      case "sit":
        this.blendPose(LYING, SITTING, this.time / SIT_TIME);
        if (this.time >= SIT_TIME + 0.4) this.setPhase("stand");
        break;

      case "stand":
        this.blendPose(SITTING, STANDING, this.time / STAND_TIME);
        if (this.time >= STAND_TIME) this.setPhase("done");
        break;

      case "done":
        break;
    }
    return this.phase === "done";
  }

  private updateDialogue(text: IntroText, skipPressed: boolean): void {
    const chars: string[] = Array.from(segmenter.segment(text.line), (s) => s.segment);
    const elapsed: number = this.time - DIALOGUE_DELAY;
    if (elapsed < 0) return;

    const shown: number = Math.min(chars.length, Math.floor(elapsed * CHARS_PER_SECOND));
    const finished: boolean = shown === chars.length;

    this.dialogue.style.display = "block";
    this.speakerEl.textContent = text.speaker;
    this.lineEl.textContent = chars.slice(0, shown).join("");
    this.nextEl.textContent = text.next;
    this.nextEl.style.visibility = finished ? "visible" : "hidden";

    // กดครั้งแรก = แสดงข้อความเต็ม, กดอีกครั้ง = ไปต่อ
    if (skipPressed && !finished) {
      this.time = DIALOGUE_DELAY + chars.length / CHARS_PER_SECOND;
      return;
    }
    const held: number = elapsed - chars.length / CHARS_PER_SECOND;
    if (finished && (skipPressed || held > DIALOGUE_HOLD)) {
      this.dialogue.style.display = "none";
      this.setPhase("blink");
    }
  }

  private setPhase(phase: Phase): void {
    this.phase = phase;
    this.time = 0;
  }

  private setOpenness(value: number): void {
    this.lids.style.setProperty("--open", String(value));
  }

  private applyPose(pose: Pose): void {
    this.camera.position.copy(pose.position);
    this.camera.rotation.set(pose.pitch, pose.yaw, 0);
  }

  private blendPose(from: Pose, to: Pose, progress: number): void {
    const k: number = ease(Math.min(1, progress));
    this.camera.position.lerpVectors(from.position, to.position, k);
    this.camera.rotation.set(
      from.pitch + (to.pitch - from.pitch) * k,
      from.yaw + (to.yaw - from.yaw) * k,
      0,
    );
  }
}
