export const STORY_COMPLETE = "story_complete";
export const ENDING_MAP = "Demo_ShootingLocation_Tapestry_ED";
export const ENDING_RECEIPT = "Sequence_ToTitleFromGameClear";
export const ENDING_STAGE = "Step_Defeat_Ganon";
const COMPLETE = 1275749364;

// Defeat_Ganon EndingProcess Event12 commits the ending after staff roll.
// A next-update confirmation can miss the receipt when the title resets it.
export class EndingHistory {
  private priorFrame: number | undefined;
  reset(): void { this.priorFrame = undefined; }
  sample(map: string | null, frame: number, mode: string, receipt?: number, stage?: number): boolean {
    const prior = this.priorFrame;
    this.reset();
    if (map !== ENDING_MAP || !["play", "movie", "paused", "loading"].includes(mode)
        || stage !== COMPLETE || (receipt !== 0 && receipt !== 1)) return false;
    if (receipt === 0) this.priorFrame = frame;
    return receipt === 1 && prior !== undefined && prior + 1 === frame;
  }
}
