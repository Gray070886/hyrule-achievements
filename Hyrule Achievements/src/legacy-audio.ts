import { has, type Sound, type Voice } from "longshot";
import { load, play } from "longshot/audio";
import log from "longshot/log";

type Cue = "unlock" | "move" | "confirm" | "back";
const volumes: Record<Cue, number> = { unlock: 0.8, move: 0.34, confirm: 0.42, back: 0.38 };

// Optional audio adapter. Missing capabilities, permission or assets must
// never stop observation, storage writes, menu navigation or notifications.
export function makeLegacyAudio(): (cue: Cue) => void {
  const sounds = new Map<Cue, Sound>();
  let menuVoice: Voice | undefined;
  if (has("audio.load") && has("audio.play")) {
    for (const cue of ["unlock", "move", "confirm", "back"] as const) {
      try { sounds.set(cue, load(`assets/legacy/audio/${cue}.wav`)); }
      catch (error) { log.warn("HA audio load unavailable", cue, String(error)); }
    }
  }
  return cue => {
    const sound = sounds.get(cue);
    if (!sound) return;
    try {
      if (sound.state() === "failed") {
        log.warn("HA audio asset unavailable", cue, sound.failure());
        sounds.delete(cue);
        return;
      }
      // A new menu action replaces the previous short menu sound. Unlock
      // chimes have their own voice and never get cut short by navigation.
      if (cue !== "unlock" && menuVoice?.playing()) menuVoice.stop();
      const voice = play(sound, { volume: volumes[cue] });
      if (cue !== "unlock") menuVoice = voice;
    } catch (error) {
      sounds.delete(cue);
      log.warn("HA audio playback unavailable", cue, String(error));
    }
  };
}
