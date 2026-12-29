// Exact resource and reaction observed in the isolated nightly 1227 KnifeUse run.
export const REDEAD_SONG = "redead_song";
export const REDEAD_FILE = "Enemy_ReDead";

type Observation = {
  key: string; file: string; type: string; frame: number;
  life: number | null; visible: boolean | null; behaviour: string | null; speed: number | null;
};
type Context = { frame: number; map: string | null; mode: string; loading: boolean };
const NORMAL = new Set(["Walk", "Wait", "Turn", "Run"]);
const ENTRY_FRAMES = 12;
const SETTLE_FRAMES = 12;

// Only track actors present when the recognized song's movie is running.
// InterruptDown is a shared stun state: never treat it as proof on its own.
export class RedeadSongWindow {
  private targets = new Map<string, { life: number; downFrame?: number }>();
  private songFrame = -1;
  private lastFrame = -1;
  private map: string | null = null;
  private firstPlay: number | undefined;

  constructor(private readonly trace: (event: string, detail: unknown) => void = () => {}) {}

  reset(reason = "external reset"): void {
    if (this.targets.size) this.trace("reset", { reason, lastFrame: this.lastFrame, firstPlay: this.firstPlay, targets: this.targets.size });
    this.targets.clear();
    this.map = null;
    this.firstPlay = undefined;
  }

  begin(game: Context, actors: readonly Observation[]): void {
    this.reset();
    if (!game.map || game.loading || game.mode !== "movie") return;
    this.map = game.map;
    this.songFrame = this.lastFrame = game.frame;
    for (const actor of actors) {
      if (actor.frame === game.frame && actor.file === REDEAD_FILE && actor.type === REDEAD_FILE
          && actor.life !== null && Number.isFinite(actor.life) && actor.life > 0
          && actor.visible === true && actor.behaviour !== null && NORMAL.has(actor.behaviour)) {
        this.targets.set(actor.key, { life: actor.life });
      }
    }
    this.trace("armed", { frame: game.frame, count: this.targets.size });
  }

  damage(key: string): void {
    if (this.targets.delete(key)) this.trace("damage rejected target", { key, lastFrame: this.lastFrame });
  }

  sample(game: Context, read: () => readonly Observation[]): string | undefined {
    if (!this.targets.size) return;
    // A song publication may precede its frame's update. Do not sample it twice.
    if (game.frame === this.lastFrame && game.map === this.map && !game.loading && game.mode === "movie") return;
    if (game.map !== this.map || game.loading || game.frame !== this.lastFrame + 1
        || game.frame - this.songFrame > 1200
        || (game.mode !== "movie" && game.mode !== "play")) {
      this.trace("context rejected", { game, expectedFrame: this.lastFrame + 1, expectedMap: this.map, songFrame: this.songFrame });
      this.reset("context rejected"); return;
    }
    this.lastFrame = game.frame;
    if (game.mode === "movie") {
      if (this.firstPlay !== undefined) this.reset("returned to movie");
      return;
    }
    if (this.firstPlay === undefined) this.trace("first play", { frame: game.frame });
    this.firstPlay ??= game.frame;
    // Require entry within the original window; an observed down reaction may settle separately.
    if (game.frame - this.firstPlay > ENTRY_FRAMES + SETTLE_FRAMES) { this.reset("post-movie timeout"); return; }
    const current = new Map(read().map(actor => [actor.key, actor]));
    for (const [key, target] of this.targets) {
      const { life } = target;
      if (target.downFrame === undefined ? game.frame - this.firstPlay > ENTRY_FRAMES
          : game.frame - target.downFrame > SETTLE_FRAMES) {
        this.targets.delete(key); continue;
      }
      const actor = current.get(key);
      if (!actor || actor.frame !== game.frame || actor.file !== REDEAD_FILE || actor.type !== REDEAD_FILE
          || actor.life !== life || actor.visible !== true || actor.behaviour === null) {
        this.trace("actor rejected", { key, frame: game.frame, expectedLife: life, actor: actor ? { frame: actor.frame, file: actor.file, type: actor.type, life: actor.life, visible: actor.visible, behaviour: actor.behaviour, speed: actor.speed } : null });
        this.targets.delete(key); continue;
      }
      if (actor.behaviour === "InterruptDown") {
        if (actor.speed === null || !Number.isFinite(actor.speed) || actor.speed < 0) {
          this.targets.delete(key); continue;
        }
        if (target.downFrame === undefined) {
          target.downFrame = game.frame;
          this.trace("reaction entered", { key, frame: game.frame, speed: actor.speed });
        }
        // The live engine publishes InterruptDown before its velocity settles.
        if (actor.speed <= 0.01) {
          this.reset("qualifying transition"); return key;
        }
      } else if (target.downFrame !== undefined || !NORMAL.has(actor.behaviour)) {
        this.trace("reaction rejected", { key, frame: game.frame, behaviour: actor.behaviour, speed: actor.speed });
        this.targets.delete(key);
      }
    }
  }
}
