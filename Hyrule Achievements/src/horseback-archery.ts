// One round of horseback archery, shot by shot: what flew, what scored and which targets were struck.
import type { Vec3 } from "longshot";

export const ARCHERY_CLEAN = "archery_no_miss";
export const ARCHERY_ALL = "archery_all_targets";
export const ARCHERY_AWARDS = [ARCHERY_CLEAN, ARCHERY_ALL] as const;
export const ARCHERY_MAP = "GerudoFortress_Adult";
export const ARCHERY_PROGRESS = "MiniGame_HorsebackArchery_Progress";
export const ARCHERY_SCORE = "MiniGame_Score";
export const ARCHERY_POT = "Obj_Gerudo_HorsebackArcheryPot_A_01";
// A new arrow is laid on the string after each shot, so each of these after the start stands for one shot.
export const ARROWS = ["NormalArrow", "FireArrow", "IceArrow", "LightArrow"] as const;
export const POTS = 7;
// The middle of each board, some eleven metres above its foot.
const BOARDS: readonly (readonly [number, number, number])[] = [
  [179.67, 126.6, -88.43], [150.56, 126.4, -4.28], [136.92, 126.4, 9.36], [123.17, 126.4, 23.11], [35.34, 126.6, 55.9],
];
export const TARGETS = POTS + BOARDS.length;
export const FEWEST = 10, QUIVER = 20;
const REACH = 7, FRESH = 30;

function passes(from: Vec3, to: Vec3, board: readonly [number, number, number]): boolean {
  const x = to.x - from.x, z = to.z - from.z, long = x * x + z * z;
  const part = long === 0 ? 0 : Math.max(0, Math.min(1, ((board[0] - from.x) * x + (board[2] - from.z) * z) / long));
  return Math.hypot(from.x + x * part - board[0], from.z + z * part - board[2]) <= REACH
    && Math.abs(from.y + (to.y - from.y) * part - board[1]) <= 7;
}
export type Arrow = { key: string; position: Vec3 };
export type Round = { shots: number; hits: number; pots: number; boards: number; clean: boolean; all: boolean };
export class ArcheryRound {
  private running = false;
  private known = false;
  private shots = 0;
  private hits = 0;
  private score = 0;
  private potted = 0;
  private readonly pots = new Set<string>();
  private readonly boards = new Set<number>();
  private readonly near = new Map<number, number>();
  private arrows = new Map<string, { at: Vec3; struck: ReadonlySet<number> }>();
  get active(): boolean { return this.running; }
  reset(): void { this.running = false; this.known = false; }
  private begin(score: number): void {
    this.running = true; this.shots = 0; this.hits = 0; this.potted = 0; this.score = score;
    this.pots.clear(); this.boards.clear(); this.near.clear(); this.arrows.clear();
  }
  shot(): void { if (this.running) this.shots++; }
  pot(key: string): void { if (this.running && !this.pots.has(key)) { this.pots.add(key); this.potted++; } }
  // Gives the round once it is over. A round that was already under way when first seen counts for nothing.
  sample(frame: number, progress: number | undefined, score: number | undefined, arrows: readonly Arrow[],
    unplaced?: () => void): Round | undefined {
    if (progress === undefined || score === undefined) { this.reset(); return undefined; }
    if (progress !== 1) {
      const over = this.running;
      this.running = false; this.known = true;
      if (!over) return undefined;
      const clean = this.shots >= FEWEST && (this.shots >= QUIVER - 1 ? this.hits >= QUIVER : this.hits >= this.shots);
      return { shots: this.shots, hits: this.hits, pots: this.pots.size, boards: this.boards.size, clean,
        all: this.pots.size >= POTS && this.boards.size >= BOARDS.length };
    }
    if (!this.running) { if (!this.known) return undefined; this.begin(score); }
    const flying = new Map<string, { at: Vec3; struck: ReadonlySet<number> }>();
    for (const { key, position } of arrows) {
      const before = this.arrows.get(key), struck = new Set(before?.struck);
      // An arrow that stays in its board does not strike it again.
      BOARDS.forEach((board, i) => { if (!struck.has(i) && passes(before?.at ?? position, position, board)) { struck.add(i); this.near.set(i, frame); } });
      flying.set(key, { at: { x: position.x, y: position.y, z: position.z }, struck });
    }
    this.arrows = flying;
    if (score > this.score) {
      let struck = Math.ceil((score - this.score) / 100);
      this.hits += struck;
      // A broken pot scores a few frames later. What is left was a board.
      const pots = Math.min(struck, this.potted);
      this.potted -= pots; struck -= pots;
      if (struck > 0) {
        const fresh = [...this.near].filter(([, seen]) => frame - seen <= FRESH).sort((a, b) => b[1] - a[1]).slice(0, struck);
        for (const [board] of fresh) this.boards.add(board);
        if (!fresh.length) unplaced?.();
      }
    }
    this.score = score;
    return undefined;
  }
}
