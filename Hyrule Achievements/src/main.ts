import * as actors from "longshot/actors";
import { animated, damaged, lifted, list } from "longshot/actors";
import { cuccoRoute, type CuccoRoute } from "./cucco-glide.ts";
import { BEAMOS_BOMB, BEAMOS_FILES, lethalBeamosHit, lethalHit, playerBomb } from "./combat-damage.ts";
import { state as player } from "longshot/player";
import { has, UnknownNameError, NotAvailableError, type Actor, type Subscription } from "longshot";
import { flags, mapLoaded, mapLoading, songPlayed, state, update } from "longshot/game";
import { granted, held } from "longshot/items";
import log from "longshot/log";
import { global, save } from "longshot/storage";
import { applies, bottleSlots, BOTTLE_HANDOVERS, BOTTLE_STOCK, BOTTLE_VALIDITY, collectionReady, confirms, CONTAINER_STATE, containerOutcome, crosses, HALL_RESULTS, HALL_TRIALS, HEART_PIECE_STOCK, inputs, MAX_LIFE, RULES, SCRUB_PRICE, scoped, TOKEN_FLAG, timedResultArmed, type Rule } from "./definitions.ts";
import { FAIRY_COVER, FAIRY_COVER_FILE, FAIRY_ENTRY, FAIRY_MAPS, fairyVisit, lethalPlayerBomb, sameReveal } from "./grotto.ts";
import { containerReader } from "./heart-container.ts";
import { HEART_PIECE_AWARDS, HeartPieceObservation, heartPieceAwards, heartPieceLedger } from "./heart-pieces.ts";
import { queueUnlock, readUnlock } from "./progress.ts";
import { applyAchievementReset } from "./achievement-reset.ts";
import { installLegacy } from "./legacy-ui.ts";
import { rotatingBatches } from "./sampling.ts";
import { OCTOROK_REFLECT, OCTOROK_FILE, OCTOROK_BULLET, OctorokReflection, reflectionMode, type ReflectionGuard } from "./octorok-reflection.ts";
import { DEKU_REFLECT, MAD_SCRUB, DEKU_NUT, MadScrubReflection } from "./mad-scrub-reflection.ts";
import { REDEAD_FILE, REDEAD_SONG, RedeadSongWindow } from "./redead-song.ts";
import { STONES_CLEAN, STONES_BOSS, STONES_MAPS, STONES_FLAGS, STONES_RESULT_FLAGS, StonesTrialHistory, SagesTrialHistory, SAGES_CLEAN, SAGES_NO_RECOVERY, SAGES_MAPS, SAGES_RESULT_FLAGS, TimeTrialHistory, TIME_CLEAN, TIME_NO_SHOPPING, TIME_MAPS, TIME_RESULT_FLAGS, TIME_WALLET, type TrialSample } from "./trial-history.ts";
import { ENCOUNTER_RULES, EncounterHistory, matchesActorStart } from "./encounter-history.ts";
import { GALLERY_PERFECT, GALLERY_EXPERT, GALLERY_FLAGS, GalleryHistory, BOWLING_FIRST_TRY, BOWLING_MAP, BOWLING_FLAGS, BowlingHistory } from "./rental-history.ts";
import { LAB_DIVE, LAB_MAPS, LAB_FLAGS, LabDiveHistory, MILK_COW_SONG, COW_MILK_RECEIPT, HandoverHistory, BottleHandoverHistory } from "./npc-outcome.ts";
import { CUCCO_REVENGE, CUCCO_ANGRY, CUCCO_FLOCK, FlagReactionHistory } from "./reaction-history.ts";
import { CASTLE_WINDOW, CASTLE_MAP, CASTLE_GUARD, CASTLE_BOMB, CastleThrowHistory, BUTTERFLY_FAIRY, BUTTERFLY, FAIRY, STICKS, ButterflyHistory, SUN_AT_GRAVE, TOMB_MAPS, TOMB_FLAGS, inTomb, TombSongHistory } from "./environment-outcome.ts";
import { THOUGHT_READ, THOUGHT_SONG, THOUGHT_FLAGS, RANCH_READ, RANCH_MAP, RANCH_POINT, RANCH_MARKERS, SPIRIT_FILE, nearRanchNote, ThoughtReadHistory, ThoughtSongHistory } from "./fairy-thought.ts";
import { FISHING_STREAK, LOACH, REGULAR_LOACH, FISHING_AWARDS, FISHING_SINKING_LURE, FISHING_MAPS, FISH_FILES, FISHING_FLAGS, FishingHistory } from "./fishing-history.ts";
import { WALLMASTER_ESCAPE, WALLMASTER, WallmasterEscape } from "./wallmaster-escape.ts";
import { FLOORMASTER_FAMILY, FLOORMASTER, FLOORMASTER_LITTLE, FloormasterFamily } from "./floormaster-family.ts";
import { GOHMA_EGGS, GOHMA_MAP, GOHMA_BOSS, GOHMA_EGG, GohmaEggGroup } from "./gohma-eggs.ts";
import { DESERT_CROSSING, DESERT_FLAGS, WASTELAND_MAP, DesertHistory } from "./desert-history.ts";
import { TALON_CLEAN, TALON_MAP, TALON_FLAGS, TalonHistory } from "./talon-history.ts";
import { STORY_COMPLETE, ENDING_MAP, ENDING_RECEIPT, ENDING_STAGE, EndingHistory } from "./ending-history.ts";
import { LIKE_LIKE_RECOVER, LIKE_LIKE, LIKE_SHIELD, LIKE_STOCK, LikeLikeHistory } from "./like-like-history.ts";
import { BEAN_RIDE, BEAN_FILE, BEAN_INTERVAL, BeanHistory } from "./bean-history.ts";
import { DAMPE_CLEAN, DAMPE_MAP, DAMPE_FLAGS, DampeHistory } from "./dampe-history.ts";
import { DistinctLedger } from "./progress.ts";
import { CUCCO_WELL, DAMPE, DAMPE_READY, DAMPE_TOUR, dampeSpeaks, DAYBREAK_WEB, DINS_FIRE, FireReaction, GOSSIP_STRETCH, INTERACTIONS, MASK_GRAVEKEEPER, MASK_TRUTH, MIND_READER, RAIN_SPROUT, ROOM, RUTO, RUTO_CARRY, RutoCarry, SIGN_BROKEN, SIGN_REPAIR, SignRepair, SKULLTULA, SPROUT, SproutRain, TEKTITE_FLIP, TEKTITE_OVER, TEKTITES, THOUGHT, WebSong, WellThrow } from "./interactions.ts";
import { ARCHERY_ALL, ARCHERY_AWARDS, ARCHERY_CLEAN, ARCHERY_MAP, ARCHERY_POT, ARCHERY_PROGRESS, ARCHERY_SCORE, ArcheryRound, ARROWS, TARGETS } from "./horseback-archery.ts";
import { GOSSIP_ALL, GOSSIP_LEDGER, GOSSIP_STONES, GROTTO_LEDGER, GROTTOS, GROTTOS_ALL, GrottoVisit, IN_GROTTO, stoneAt } from "./hidden-places.ts";
import { JOURNEY_AWARDS, MICROPHONE_LEDGER, NAYRU_SHELTER, SONG_MICROPHONE, SONGS, SONGS_MICROPHONE, WARP_LEDGER, WARP_SONGS, WarpJourney, WARPS_ALL } from "./song-journeys.ts";
import { FEATS, Feats } from "./feats.ts";
import { MASTERY, masteryReady, SAVED_SETS, SavedSets } from "./saved-sets.ts";
import { COURSE_CLEAN, COURSE_BEST, COURSE_MAP, COURSE_FLAGS, CourseHistory } from "./course-history.ts";

// Banc/DreamWorld arenas and interval room use temporary campaign state.
const DREAM_ARENAS = new Set([
  "BarinadeStage", "BigOctoStage", "BongoBongoStage", "BossRushIntervalRoom", "DarkLinkStage",
  "DeadHandStage", "DinolfosStage", "DodongoStage", "FlareDancerStage",
  "GanondorfStage", "GerudoThiefStage", "GohmaStage", "IronKnuckleBlackStage",
  "IronKnuckleWhiteStage", "LizalfosStage", "MegStage", "MorphaStage", "NaboruStage",
  "PhantomGanonStage", "StalfosStage", "StalfosWeakStage", "TwinrovaStage",
  "VolvagiaStage", "WolfosStage", "WolfosWhiteStage",
]);
const HALL_ALL_TRIALS = "hall_all_trials";
const KNIFE_BREAK = "giants_knife_break";
const ANUBIS_FIRE = "anubis_fire";
const ANUBIS_FILE = "Enemy_Anubis";
const ANUBIS_FIRE_WALL = "Obj_FireWall_AnubisGimmick";
const FLARE_DANCER = "fire_dancer_core";
const FREEZARD_THAW = "freezard_thaw";
const FREEZARD_FILES = ["Enemy_Freezard", "Enemy_Freezard_Fixed"] as const;

const GOSSIP_STONE = "Obj_GossipStone_A_01";
const GOSSIP_FLATTEN = "gossip_flatten";
const GOSSIP_ROCKET = "gossip_rocket";
const TIME_BLOCK_MOVE = "time_block_move";
const TIME_BLOCK = "Obj_SongOfTimeBlock_A_01";
const POND_HAT_RETURN = "pond_hat_return";
const CUCCO_GLIDE = "cucco_glide";
const CUCCO_MAP = "GerudoValley_Child";
const CUCCO_FILE = "Animal_Cucco_GerudoValley";
const ADULT_POND_OWNER = "Npc_Hylia_Fishman_001_Adult";
const MEADOW_MAPS = ["SacredForestMeadow_Child", "SacredForestMeadow_Adult"];

const FEATURES = [
  "game.state", "game.update", "game.flags.get", "game.mapLoading", "game.mapLoaded",
  "storage.save.loaded", "storage.global.get", "storage.global.set",
] as const;

type Batch = {
  byFlag: Map<string, Rule[]>;
  rules: readonly Rule[];
  previous: Map<string, number>;
  pending: Map<Rule, Map<string, number>>;
  timedArmed: Set<Rule>;
};

function batchOf(rules: readonly Rule[]): Batch {
  const byFlag = new Map<string, Rule[]>();
  for (const rule of rules) {
    for (const flag of inputs(rule)) {
      const users = byFlag.get(flag);
      if (users) users.push(rule);
      else byFlag.set(flag, [rule]);
    }
  }
  return { byFlag, rules, previous: new Map(), pending: new Map(), timedArmed: new Set() };
}

function observeFlags(locked: Set<string>, refreshLegacy: (id: string) => void, implemented: ReadonlySet<string>): void {
  const placementAvailable = has("game.flags.placement");
  const active = RULES.filter((rule) => locked.has(rule.id)
    && (rule.kind !== "collection" || !rule.placements || placementAvailable)
    && (rule.id !== "grotto_discovery" || (placementAvailable && has("actors.damaged")))
    && (rule.id !== "grotto_fairies" || (placementAvailable && has("player.state") && has("player.state.position"))));
  const equipmentAvailable = has("game.flags.text");
  let armorReadWarned = false;
  const encounters = ENCOUNTER_RULES.filter(({ id, restriction, actorStart }) => locked.has(id)
    && (restriction !== "tunic" || equipmentAvailable)
    && (restriction !== "sword" || has("actors.damaged"))
    && (!actorStart || (has("actors.spawned") && has("actors.info")
      && (!actorStart.behaviour || actorStart.point || actorStart.points?.length || has("actors.info.behaviour")))))
    .map((rule) => ({ rule, history: new EncounterHistory(rule.restriction), actorStarted: false }));
  const stones = new StonesTrialHistory();
  const sages = [{id: SAGES_CLEAN, history: new SagesTrialHistory("damage")}, {id: SAGES_NO_RECOVERY, history: new SagesTrialHistory("recovery")}];
  const timeTrials = [{id: TIME_CLEAN, history: new TimeTrialHistory("damage")}, {id: TIME_NO_SHOPPING, history: new TimeTrialHistory("shopping")}];
  const resetSages = () => { for (const {history} of sages) history.reset(); };
  const resetTime = () => { for (const {history} of timeTrials) history.reset(); };
  const stonesWatches: Subscription[] = [];
  const lab = new LabDiveHistory();
  const milk = new HandoverHistory();
  const bottleHandover = new BottleHandoverHistory();
  const cuccoRevenge = new FlagReactionHistory();
  const flockAvailable = has("actors.list");
  const castle = new CastleThrowHistory();
  const butterfly = new ButterflyHistory();
  const tomb = new TombSongHistory();
  const thoughtRead = new ThoughtReadHistory();
  const thoughtSong = new ThoughtSongHistory();
  let thoughtWatch: Subscription | undefined;
  const butterflyAvailable = flockAvailable && has("player.state") && has("player.state.position");
  let castleWatch: Subscription | undefined;
  let tombWatch: Subscription | undefined;
  const labAvailable = has("items.held");
  const fishing = new FishingHistory();
  const fishingWatches: Subscription[] = [];
  const fishingLocked = () => FISHING_AWARDS.some(id => locked.has(id));
  const fishingEnabled = fishingLocked();
  const fishingBehaviour = has("actors.list") && has("actors.info.behaviour");
  const fishingValues = () => FISHING_FLAGS.map(flag => flags.get(flag));
  const fishingScope = (map: string | null) => FISHING_MAPS.some(m => m === map);
  const talon = new TalonHistory();
  const ending = new EndingHistory();
  const desert = new DesertHistory();
  const bean = new BeanHistory();
  const beanAvailable = has("actors.list") && has("player.state") && has("player.state.position");
  const dampe = new DampeHistory();
  const course = new CourseHistory();
  const gallery = new GalleryHistory();
  const bowling = new BowlingHistory();
  const tokens = batchOf(active.filter((rule) => inputs(rule)[0] === TOKEN_FLAG));
  const readContainer = locked.has("collect_first_heart_container") ? containerReader() : undefined;
  if (locked.has("collect_first_heart_container") && !readContainer) {
    log.warn("HA Heart Container suspended; placement API unavailable");
  }
  const hall = batchOf(HALL_RESULTS);
  const local = batchOf(active.filter((rule) => scoped(rule) && !HALL_RESULTS.some(({ id }) => id === rule.id)
    && (rule.kind !== "container" || readContainer)));
  const rotating = rotatingBatches(active).map(batchOf);
  const unavailable = new Map<string, string>();
  let cursor = 0;
  let previous: { frame: number; map: string; continuous: boolean } | undefined;
  let skipSaveFrame = false;
  let dreamGanon = false;
  let stopped = false;
  let suspension: string | undefined;
  // One event adapter for every authored actor-start route. A phase change or
  // a duplicate appearance cannot re-arm a damaged attempt. Lifecycle resets
  // below invalidate both the latch and the existing history together.
  if (encounters.some(({rule}) => rule.actorStart)) {
    try { actors.spawned.on(event => {
      if (stopped || skipSaveFrame) return;
      const game = state();
      // game.update (acquire #2) precedes spawned (acquire #6).
      // The current frame has already established a continuous baseline.
      if (game.loading || previous?.map !== game.map || !previous.continuous || previous.frame !== event.frame) return;
      for (const entry of encounters) {
        const {rule} = entry;
        if (entry.actorStarted || !locked.has(rule.id) || rule.map !== game.map || !rule.actorStart
            || event.file !== rule.actorStart.file) continue;
        try {
          if (flags.get(rule.victory) === 0 && matchesActorStart(rule.actorStart, event.file, game.mode, event.actor.info()))
            entry.actorStarted = true;
        } catch (error) {
          if (!(error instanceof UnknownNameError) && !(error instanceof NotAvailableError)) throw error;
          entry.history.reset();
        }
      }
    }); } catch (error) { log.warn("HA miniboss actor start unavailable", String(error)); }
  }
  const pieceLedger = HEART_PIECE_AWARDS.some(id => locked.has(id)) ? heartPieceLedger(global) : undefined;
  const pieceObservation = new HeartPieceObservation();
  let pieceGrant = false;
  let pieceWatch: Subscription | undefined;
  if (pieceLedger && has("items.granted")) {
    try { pieceWatch = granted.on(({item,count}) => {
      const game = state();
      if (!stopped && !skipSaveFrame && item === "Obj_Heart_Piece" && count > 0 && game.map && !game.loading
          && previous?.map === game.map && (game.mode === "play" || game.mode === "movie")) pieceGrant = true;
    }); } catch (error) { log.warn("HA Heart Piece handover observation unavailable", String(error)); }
  }
  function observePieces(frame: number, map: string, mode: string): void {
    if (!pieceLedger || !HEART_PIECE_AWARDS.some(id => locked.has(id))) return;
    const acquired = pieceObservation.sample(map, mode, receipt => {
      if (pieceLedger.has(receipt.id)) return undefined;
      try {
        if (!receipt.placement) return flags.get(receipt.flag);
        if (!placementAvailable) return undefined;
        const value = flags.placement(receipt.flag);
        return value === null ? undefined : Number(value);
      } catch (error) {
        if (error instanceof UnknownNameError || error instanceof NotAvailableError) return undefined;
        throw error;
      }
    }, pieceGrant);
    pieceGrant = false;
    for (const id of acquired) if (pieceLedger.record(id)) log.info("HA Heart Piece collected",id,pieceLedger.size,"/36");
    for (const id of heartPieceAwards(pieceLedger)) if (!stopped && locked.has(id)) unlock(id,frame);
    if (!HEART_PIECE_AWARDS.some(id => locked.has(id))) pieceWatch?.off();
  }

  const savedSets = new SavedSets(locked);
  // The trials and rematches lend Link another state, so nothing is read there.
  function observeSavedSets(frame: number, map: string): void {
    if (dreamGanon || DREAM_ARENAS.has(map)) return;
    const earned = savedSets.step(flag => {
      try {
        const value = flags.get(flag);
        return Number.isInteger(value) && value >= 0 ? value : undefined;
      } catch (error) {
        if (error instanceof UnknownNameError || error instanceof NotAvailableError) return undefined;
        throw error;
      }
    });
    for (const id of earned) if (!stopped && locked.has(id)) unlock(id, frame);
    for (const id of MASTERY) if (!stopped && locked.has(id) && masteryReady(id, implemented, locked)) unlock(id, frame);
  }

  // Songs through the microphone, journeys by warp song, and hits that Nayru's Love takes.
  const journey = new WarpJourney();
  let warps: DistinctLedger | undefined;
  const songContext = () => !stopped && !skipSaveFrame && !dreamGanon && !DREAM_ARENAS.has(state().map ?? "");
  if ([SONG_MICROPHONE, SONGS_MICROPHONE, WARPS_ALL].some(id => locked.has(id)) && has("game.songPlayed")) {
    try {
      const sung = new DistinctLedger(global, MICROPHONE_LEDGER, SONGS);
      warps = new DistinctLedger(global, WARP_LEDGER, WARP_SONGS);
      songPlayed.on(({ song, source, frame }) => {
        if (!songContext()) return;
        if (locked.has(WARPS_ALL)) journey.play(song, frame);
        if (source !== "microphone") return;
        if (locked.has(SONG_MICROPHONE)) unlock(SONG_MICROPHONE, frame);
        if (stopped || !locked.has(SONGS_MICROPHONE)) return;
        if (sung.record(song)) log.info("HA song through the microphone", song, sung.size, "/", SONGS.length);
        if (sung.size === SONGS.length) unlock(SONGS_MICROPHONE, frame);
      });
    } catch (error) { warps = undefined; log.warn("HA song journeys unavailable", String(error)); }
  }
  function observeJourney(frame: number, map: string, mode: string): void {
    if (!journey.active || !warps || !locked.has(WARPS_ALL)) return;
    const song = journey.sample(frame, map, mode, player()?.position ?? undefined);
    if (!song) return;
    if (warps.record(song)) log.info("HA journey by warp song", song, warps.size, "/", WARP_SONGS.length);
    if (warps.size === WARP_SONGS.length) unlock(WARPS_ALL, frame);
  }
  if (locked.has(NAYRU_SHELTER) && has("actors.guarded")) {
    try {
      const shelter = actors.guarded.on(({ nayrusLove, type, frame }) => {
        if (!nayrusLove || type !== "Player" || !locked.has(NAYRU_SHELTER) || !songContext()) return;
        unlock(NAYRU_SHELTER, frame);
        shelter.off();
      });
    } catch (error) { log.warn("HA Nayru's Love unavailable", String(error)); }
  }

  // Small secrets: a repaired sign, a stone in Din's Fire, a Cucco in the well.
  const sign = new SignRepair();
  const fire = new FireReaction();
  const well = new WellThrow<Actor>();
  const sprout = new SproutRain();
  const grotto = new GrottoVisit();
  const archery = new ArcheryRound();
  const web = new WebSong();
  const ruto = new RutoCarry();
  const resetInteractions = () => { sign.reset(); fire.reset(); well.reset(); sprout.reset(); grotto.reset(); archery.reset(); web.reset(); ruto.reset(); };
  const newSave = () => { resetInteractions(); feats.newSave(); };
  const award = (id: string, frame: number) => { if (!stopped && locked.has(id)) unlock(id, frame); };
  try {
    if (locked.has(SIGN_REPAIR) && has("game.songPlayed")) songPlayed.on(({ song, frame }) => sign.play(song, frame));
    if (locked.has(GOSSIP_STRETCH) && has("actors.spawned") && has("actors.animated")) {
      actors.spawned.on(({ frame }) => fire.burn(frame), { file: DINS_FIRE });
      animated.on(({ name, frame }) => { if (name === "Spin" && songContext() && fire.spin(frame)) award(GOSSIP_STRETCH, frame); }, { file: GOSSIP_STONE });
    }
    if (locked.has(CUCCO_WELL) && has("actors.thrown") && has("actors.info")) {
      actors.thrown.on(({ actor, file, frame }) => { if (locked.has(CUCCO_WELL) && songContext()) well.thrown(actor, file, state().map ?? "", frame); });
    }
    if (locked.has(RUTO_CARRY) && (["actors.lifted", "actors.thrown", "actors.dropped"] as const).every(feature => has(feature))) {
      actors.lifted.on(() => { if (locked.has(RUTO_CARRY) && songContext()) ruto.lift(); }, { file: RUTO });
      actors.thrown.on(() => ruto.reset(), { file: RUTO });
      actors.dropped.on(() => ruto.reset(), { file: RUTO });
    }
  } catch (error) { log.warn("HA interactions unavailable", String(error)); }
  const known = (name: string): number | undefined => {
    try { return flags.get(name); } catch (error) {
      if (error instanceof UnknownNameError || error instanceof NotAvailableError) return undefined;
      throw error;
    }
  };
  // Masks, thoughts, grottos and the sprout. What was found in earlier sessions counts on.
  let mask = "";
  let thoughts: { off(): void } | undefined;
  let stonesRead: DistinctLedger | undefined;
  let grottosSeen: DistinctLedger | undefined;
  try {
    if (locked.has(GROTTOS_ALL) && has("player.state.position")) grottosSeen = new DistinctLedger(global, GROTTO_LEDGER, GROTTOS);
    if (has("actors.animated")) {
      if (locked.has(RAIN_SPROUT) && has("game.songPlayed")) {
        songPlayed.on(({ song, frame }) => sprout.play(song, frame));
        animated.on(({ name, frame }) => { if (songContext() && sprout.dance(name, frame)) award(RAIN_SPROUT, frame); }, { file: SPROUT });
      }
      if (locked.has(DAYBREAK_WEB) && has("game.songPlayed") && has("actors.info") && has("player.state.position")) {
        songPlayed.on(({ song, frame }) => web.play(song, frame));
        animated.on(({ actor, name, frame }) => {
          if (name !== "Appear_Night" || !locked.has(DAYBREAK_WEB) || !songContext()) return;
          const at = actors.info(actor)?.position, link = player()?.position;
          if (at && link && web.appears(name, frame, Math.hypot(at.x - link.x, at.y - link.y, at.z - link.z))) award(DAYBREAK_WEB, frame);
        }, { file: SKULLTULA });
      }
      if (has("game.flags.text")) {
        if (locked.has(MASK_GRAVEKEEPER)) animated.on(({ name, slot, frame }) => {
          if (mask && slot === 0 && locked.has(MASK_GRAVEKEEPER) && songContext() && state().mode === "movie"
              && dampeSpeaks(name, mask, known(DAMPE_READY), known(DAMPE_TOUR))) award(MASK_GRAVEKEEPER, frame);
        }, { file: DAMPE });
        if (locked.has(GOSSIP_ALL) && has("actors.info")) {
          stonesRead = new DistinctLedger(global, GOSSIP_LEDGER, GOSSIP_STONES);
          animated.on(({ actor, name, frame }) => {
            if (name !== THOUGHT || mask !== MASK_TRUTH || !locked.has(GOSSIP_ALL) || !songContext()) return;
            const at = actors.info(actor)?.position;
            const stone = at && stoneAt(state().map ?? "", at);
            if (!stone || !stonesRead) return;
            if (stonesRead.record(stone)) log.info("HA Gossip Stone read", stone, stonesRead.size, "/", GOSSIP_STONES.length);
            if (stonesRead.size === GOSSIP_STONES.length) award(GOSSIP_ALL, frame);
          }, { file: GOSSIP_STONE });
        }
      }
    }
  } catch (error) { log.warn("HA hidden places unavailable", String(error)); }
  const archeryAvailable = (["actors.spawned", "actors.died", "actors.list"] as const).every(feature => has(feature));
  const archeryOpen = () => ARCHERY_AWARDS.some(id => locked.has(id));
  if (archeryOpen() && archeryAvailable) {
    try {
      for (const file of ARROWS) actors.spawned.on(() => archery.shot(), { file });
      actors.died.on(({ key }) => archery.pot(key), { file: ARCHERY_POT });
    } catch (error) { log.warn("HA horseback archery unavailable", String(error)); }
  }
  function observeArchery(frame: number, map: string): void {
    if (!archeryAvailable || !archeryOpen()) return;
    if (map !== ARCHERY_MAP) { archery.reset(); return; }
    const arrows = () => ARROWS.flatMap(file => list({ file })).flatMap(({ key, position }) => position ? [{ key, position }] : []);
    const round = archery.sample(frame, known(ARCHERY_PROGRESS), known(ARCHERY_SCORE), archery.active ? arrows() : [],
      () => log.info("HA archery hit without a place", frame, JSON.stringify(arrows())));
    if (!round) return;
    log.info("HA archery round", "shots", round.shots, "hits", round.hits, "pots", round.pots, "boards", round.boards, "of", TARGETS);
    if (round.clean) award(ARCHERY_CLEAN, frame);
    if (round.all) award(ARCHERY_ALL, frame);
  }
  const maskAwards = [MIND_READER, MASK_GRAVEKEEPER, GOSSIP_ALL];
  function observeHidden(frame: number, map: string): void {
    if (grottosSeen && locked.has(GROTTOS_ALL)) {
      const inside = known(IN_GROTTO);
      const hole = grotto.sample(inside, map, inside === 1 ? player()?.position ?? undefined : undefined);
      if (hole) {
        if (grottosSeen.record(hole)) log.info("HA grotto visited", hole, grottosSeen.size, "/", GROTTOS.length);
        if (grottosSeen.size === GROTTOS.length) award(GROTTOS_ALL, frame);
      }
    }
    if (frame % 10 || !has("game.flags.text") || (!maskAwards.some(id => locked.has(id)) && !feats.needsMask)) return;
    mask = known("PlayerStatus.IsActiveHeadArmor") === 1 ? flags.text("PlayerStatus.EquipHeadArmor") ?? "" : "";
    // Anyone may think aloud, so every animation is heard, but only while the Mask of Truth is worn.
    const listen = mask === MASK_TRUTH && locked.has(MIND_READER) && has("actors.animated");
    if (listen && !thoughts) thoughts = animated.on(({ file, name, frame: now }) => {
      if (name === THOUGHT && file.startsWith("Npc_") && mask === MASK_TRUTH && songContext()) award(MIND_READER, now);
    });
    if (!listen && thoughts) { thoughts.off(); thoughts = undefined; }
  }
  let featsFault = false;
  const feats = new Feats(locked, global, { award, known, live: songContext, mask: () => mask === MASK_TRUTH });
  function observeInteractions(frame: number, map: string): void {
    if (feats.open && !featsFault) try { feats.sample(frame, map); } catch (error) { featsFault = true; log.error("HA feats suspended", String(error)); }
    observeHidden(frame, map);
    observeArchery(frame, map);
    if (locked.has(SIGN_REPAIR) && map.startsWith("KakarikoVillage")) {
      let value: number | undefined;
      try { value = flags.get(SIGN_BROKEN); } catch (error) {
        if (!(error instanceof UnknownNameError) && !(error instanceof NotAvailableError)) throw error;
      }
      if (sign.sample(frame, value)) award(SIGN_REPAIR, frame);
    }
    if (ruto.active && ruto.sample(map, known(ROOM))) { ruto.reset(); award(RUTO_CARRY, frame); }
    if (well.active && well.sample(frame, actor => actors.info(actor)?.position)) award(CUCCO_WELL, frame);
  }

  let coverHit: number | undefined;
  let stopCoverWatch: (() => void) | undefined;
  let knifeGrant: { frame: number; map: string } | undefined;
  let stopKnifeWatch: (() => void) | undefined;
  let beamosHit: { frame: number; map: string } | undefined;
  let stopBeamosWatch: (() => void) | undefined;
  let loggedNonlethalBeamosHit = false;
  let beamosRejections = 0;
  let anubisHit: { frame: number; map: string } | undefined;
  let anubisWatch: Subscription | undefined;
  let freezardDeath: { frame: number; map: string } | undefined;
  const freezardWatch: Subscription[] = [];
  const environmentalReactions = new Map<string, { frame: number; map: string }>();
  const appliedAnimationWatches = new Map<string, Subscription>();
  const enemyDefeatWatches = new Map<string, Subscription[]>();
  let gossipWatch: Subscription | undefined;
  let redeadWindow: RedeadSongWindow | undefined;
  const redeadWatches: Subscription[] = [];
  let redeadCandidate: string | undefined;
  function freshEnvironmentEvent(frame: number, maps: readonly string[]): boolean {
    const game = state();
    return !stopped && !skipSaveFrame && !game.loading && game.mode === "movie"
      && !!game.map && maps.includes(game.map) && game.frame === frame
      && !!previous && previous.continuous && previous.map === game.map
      && (previous.frame === frame || previous.frame + 1 === frame);
  }
  if (locked.has(CASTLE_WINDOW) && flockAvailable && has("actors.animated")) {
    try {
      castleWatch = animated.on(({ name, result, frame }) => {
        if (name !== "ThrowBomb" || result !== "played") return;
        if (locked.has(CASTLE_WINDOW) && freshEnvironmentEvent(frame, [CASTLE_MAP])) castle.begin();
        else castle.reset();
      }, { file: CASTLE_GUARD });
    } catch (error) { log.warn("HA castle throw suspended", String(error)); }
  }
  if (locked.has(SUN_AT_GRAVE) && has("game.songPlayed") && has("player.state") && has("player.state.position")) {
    try {
      tombWatch = songPlayed.on(({ song, frame }) => {
        tomb.reset();
        if (song !== "sunsSong" || !locked.has(SUN_AT_GRAVE) || !freshEnvironmentEvent(frame, TOMB_MAPS)) return;
        try { tomb.begin(TOMB_FLAGS.map(flag => flags.get(flag)), inTomb(player()?.position)); }
        catch (error) { if (!(error instanceof UnknownNameError)) throw error; tomb.reset(); }
      });
    } catch (error) { log.warn("HA tomb song suspended", String(error)); }
  }
  // Read the common post-dialogue receipts independently of Navi attention.
  function thoughtFlag(flag: string): number | undefined {
    try { return flags.get(flag); }
    catch (error) { if (!(error instanceof UnknownNameError)) throw error; return undefined; }
  }
  const ranchActors = (file: string): string[] => list({ file, near: { position: RANCH_POINT, within: 16 } })
    .filter(a => a.file === file).map(a => a.key);
  if (locked.has(THOUGHT_SONG) && butterflyAvailable && has("game.songPlayed")) {
    try {
      thoughtWatch = songPlayed.on(({ song, frame }) => {
        thoughtSong.reset();
        if (song !== "sunsSong" || !locked.has(THOUGHT_SONG) || !freshEnvironmentEvent(frame, [RANCH_MAP])) return;
        try {
          thoughtSong.begin(TOMB_FLAGS.map(flag => flags.get(flag)), flags.get(RANCH_READ),
            nearRanchNote(player()?.position) && RANCH_MARKERS.some(file => ranchActors(file).length > 0),
            ranchActors(SPIRIT_FILE));
        } catch (error) { if (!(error instanceof UnknownNameError)) throw error; thoughtSong.reset(); }
      });
    } catch (error) { log.warn("HA Fairy Thought song suspended", String(error)); }
  }
  function resetRedead(): void {
    redeadWindow?.reset();
    redeadCandidate = undefined;
    environmentalReactions.delete(REDEAD_SONG);
  }
  if (locked.has(REDEAD_SONG) && has("game.songPlayed") && has("actors.list")
      && has("actors.info.behaviour") && has("actors.damaged")) {
    try {
      const window = new RedeadSongWindow((event, detail) => log.info("HA ReDead trace", event, JSON.stringify(detail)));
      redeadWatches.push(songPlayed.on(({ song, frame }) => {
        if (stopped || !locked.has(REDEAD_SONG)) return;
        resetRedead();
        const game = state();
        if (song === "sunsSong") log.info("HA ReDead trace song", JSON.stringify({ eventFrame: frame, gameFrame: game.frame, mode: game.mode, map: game.map, loading: game.loading, previous: previous ?? null, dreamGanon }));
        if (song !== "sunsSong" || game.frame !== frame || game.loading || game.mode !== "movie"
            || !previous || !previous.continuous || previous.map !== game.map
            || (previous.frame !== frame && previous.frame + 1 !== frame)
            || dreamGanon || !game.map || DREAM_ARENAS.has(game.map)) return;
        const actors = list({ file: REDEAD_FILE });
        log.info("HA ReDead trace begin count", actors.length);
        for (const a of actors) log.info("HA ReDead trace baseline", JSON.stringify({ key: a.key, file: a.file, type: a.type, frame: a.frame, behaviour: a.behaviour, life: a.life, visible: a.visible, speed: a.speed }));
        window.begin(game, actors);
      }));
      redeadWatches.push(damaged.on(({ key }) => {
        window.damage(key);
        if (redeadCandidate === key) resetRedead();
      }, { file: REDEAD_FILE }));
      redeadWindow = window;
      log.info("HA ReDead song watching");
    } catch (error) {
      for (const listener of redeadWatches) listener.off();
      log.warn("HA ReDead song suspended", String(error));
    }
  }
  const reflection = new OctorokReflection(message => log.info("HA Octorok reflection", message));
  const reflectionWatches: Subscription[] = [];
  function resetReflection(): void { reflection.reset(); }
  function reflectionContext(): boolean {
    const game = state();
    return !stopped && locked.has(OCTOROK_REFLECT) && !skipSaveFrame && !dreamGanon
      && reflectionMode(game.mode) && !game.loading && !!game.map && !DREAM_ARENAS.has(game.map);
  }
  if (locked.has(OCTOROK_REFLECT) && (["actors.guarded", "actors.damaged", "actors.died", "actors.removed", "actors.list"] as const).every(feature => has(feature))) {
    try {
      reflectionWatches.push(actors.guarded.on(raw => {
        const event: ReflectionGuard = raw;
        if (event.ownerType !== OCTOROK_FILE || !event.sourceKey || !event.ownerKey) return;
        if (!reflectionContext()) {
          log.info("HA Octorok reflection guard context rejected", "frame", event.frame, "mode", state().mode);
          resetReflection(); return;
        }
        const bullet = list({ key: event.sourceKey, file: OCTOROK_BULLET, limit: 1 })[0] ?? null;
        reflection.begin(event, bullet);
      }, { type: "Player" }));
      reflectionWatches.push(damaged.on(event => {
        if (!reflection.active) return;
        if (reflectionContext()) reflection.damage(event); else resetReflection();
      }, { file: OCTOROK_FILE }));
      reflectionWatches.push(actors.died.on(event => {
        if (!reflection.active) return;
        if (reflectionContext()) reflection.died(event); else resetReflection();
      }, { file: OCTOROK_FILE }));
      reflectionWatches.push(actors.removed.on(event => {
        if (!reflection.active) return;
        if (reflectionContext()) reflection.removed(event); else resetReflection();
      }, { file: OCTOROK_BULLET }));
      log.info("HA Octorok reflection watching (attributed guard required)");
    } catch (error) {
      for (const listener of reflectionWatches) listener.off();
      reflectionWatches.length = 0;
      resetReflection(); log.warn("HA Octorok reflection suspended", String(error));
    }
  }
  const scrubReflection = new MadScrubReflection(message => log.info("HA Mad Scrub reflection", message));
  const scrubWatches: Subscription[] = [];
  function scrubContext(): boolean {
    const game = state();
    return !stopped && locked.has(DEKU_REFLECT) && !skipSaveFrame && !dreamGanon
      && reflectionMode(game.mode) && !game.loading && !!game.map && !DREAM_ARENAS.has(game.map);
  }
  if (locked.has(DEKU_REFLECT) && (["actors.guarded", "actors.animated", "actors.damaged", "actors.died", "actors.removed", "actors.list"] as const).every(feature => has(feature))) {
    try {
      scrubWatches.push(actors.guarded.on(raw => {
        const event: ReflectionGuard = raw;
        if (event.ownerType !== MAD_SCRUB || !event.sourceKey || !event.ownerKey || !scrubContext()) return;
        const nut = list({ key: event.sourceKey, file: DEKU_NUT, limit: 1 })[0] ?? null;
        scrubReflection.begin(event, nut);
      }, { type: "Player" }));
      scrubWatches.push(animated.on(event => {
        if (scrubReflection.active && scrubContext()) scrubReflection.animated(event);
      }, { file: MAD_SCRUB }));
      scrubWatches.push(damaged.on(event => {
        if (scrubReflection.active && scrubContext()) scrubReflection.damaged(event);
      }, { file: MAD_SCRUB }));
      scrubWatches.push(actors.died.on(event => {
        if (scrubReflection.active && scrubContext()) scrubReflection.died(event);
      }, { file: MAD_SCRUB }));
      for (const file of [DEKU_NUT, MAD_SCRUB]) scrubWatches.push(actors.removed.on(event => {
        if (scrubReflection.active && scrubContext()) scrubReflection.removed(event);
      }, { file }));
      log.info("HA Mad Scrub reflection watching");
    } catch (error) {
      for (const listener of scrubWatches) listener.off();
      scrubWatches.length = 0;
      scrubReflection.reset(); log.warn("HA Mad Scrub reflection suspended", String(error));
    }
  }
  const likeLike = new LikeLikeHistory();
  const likeWatches: Subscription[] = [];
  function likeContext(): boolean {
    const game = state();
    return !stopped && !skipSaveFrame && locked.has(LIKE_LIKE_RECOVER) && !game.loading && !!game.map
      && !dreamGanon && !DREAM_ARENAS.has(game.map) && game.map !== "EnemyMuseum"
      && ["play", "movie", "paused"].includes(game.mode);
  }
  if (locked.has(LIKE_LIKE_RECOVER) && (["actors.animated", "actors.died", "actors.spawned", "actors.removed", "actors.info", "actors.list", "items.granted", "player.state", "player.state.position"] as const).every(feature => has(feature))) {
    try {
      likeWatches.push(animated.on(event => {
        if (!likeContext() || event.slot !== 0 || event.result !== "played" || !["EatSuccess", "Eat_End", "EatFail"].includes(event.name)) return;
        try { likeLike.eat(event.key, event.frame, event.name, flags.get(LIKE_STOCK)); }
        catch (error) { if (!(error instanceof UnknownNameError) && !(error instanceof NotAvailableError)) throw error; likeLike.reset(); }
      }, {file: LIKE_LIKE}));
      likeWatches.push(actors.died.on(event => {
        if (likeContext() && likeLike.tracking) likeLike.died(event.key,event.frame,event.actor.info()?.position);
      }, {file: LIKE_LIKE}));
      likeWatches.push(actors.spawned.on(event => {
        if (likeContext() && likeLike.tracking) likeLike.spawned(event.key,event.frame,event.actor.info()?.position);
      }, {file: LIKE_SHIELD}));
      for (const file of [LIKE_LIKE, LIKE_SHIELD]) likeWatches.push(actors.removed.on(event => {
        if (likeContext()) likeLike.removed(event.file,event.key,event.frame);
      }, {file}));
      likeWatches.push(granted.on(({item,count,reason,mod}) => {
        if (likeContext() && likeLike.tracking) likeLike.grant(state().frame,item,count,reason,mod,player()?.position);
      }));
    } catch (error) {
      for (const watch of likeWatches) watch.off();
      likeWatches.length = 0; likeLike.reset();
      log.warn("HA Like Like recovery suspended", String(error));
    }
  }
  const gohmaEggs = new GohmaEggGroup();
  const gohmaEggWatches: Subscription[] = [];
  function gohmaEggContext(): boolean {
    const game = state();
    return !stopped && locked.has(GOHMA_EGGS) && !skipSaveFrame && !dreamGanon
      && game.map === GOHMA_MAP && !game.loading && reflectionMode(game.mode);
  }
  if (locked.has(GOHMA_EGGS) && (["actors.animated", "actors.spawned", "actors.damaged", "actors.died", "actors.removed"] as const).every(feature => has(feature))) {
    try {
      gohmaEggWatches.push(animated.on(event => {
        if (gohmaEggContext()) gohmaEggs.animated(event); else gohmaEggs.reset();
      }, { file: GOHMA_BOSS }));
      gohmaEggWatches.push(actors.spawned.on(event => {
        if (gohmaEggContext()) gohmaEggs.spawned(event); else gohmaEggs.reset();
      }, { file: GOHMA_EGG }));
      gohmaEggWatches.push(damaged.on(event => {
        if (gohmaEggContext()) gohmaEggs.damaged(event); else gohmaEggs.reset();
      }, { file: GOHMA_EGG }));
      gohmaEggWatches.push(actors.died.on(event => {
        if (gohmaEggContext()) gohmaEggs.died(event); else gohmaEggs.reset();
      }, { file: GOHMA_EGG }));
      for (const file of [GOHMA_EGG, GOHMA_BOSS]) gohmaEggWatches.push(actors.removed.on(event => {
        if (gohmaEggContext()) gohmaEggs.removed(event); else gohmaEggs.reset();
      }, { file }));
      log.info("HA Gohma egg group watching");
    } catch (error) {
      for (const listener of gohmaEggWatches) listener.off();
      gohmaEggWatches.length = 0;
      gohmaEggs.reset(); log.warn("HA Gohma egg group suspended", String(error));
    }
  }
  const floorFamily = new FloormasterFamily();
  const floorWatches: Subscription[] = [];
  function floorContext(): boolean {
    const game = state();
    return !stopped && locked.has(FLOORMASTER_FAMILY) && !skipSaveFrame && !dreamGanon
      && !!game.map && !DREAM_ARENAS.has(game.map) && !game.loading && reflectionMode(game.mode);
  }
  if (locked.has(FLOORMASTER_FAMILY) && (["actors.animated", "actors.spawned", "actors.damaged", "actors.died", "actors.removed", "actors.list"] as const).every(feature => has(feature))) {
    try {
      for (const file of [FLOORMASTER, FLOORMASTER_LITTLE]) {
        floorWatches.push(animated.on(event => {
          if (floorContext()) floorFamily.animated(event); else floorFamily.reset();
        }, { file }));
        floorWatches.push(actors.spawned.on(event => {
          if (floorContext()) floorFamily.spawned(event); else floorFamily.reset();
        }, { file }));
        floorWatches.push(damaged.on(event => {
          if (floorContext()) floorFamily.damaged(event); else floorFamily.reset();
        }, { file }));
        floorWatches.push(actors.died.on(event => {
          if (!floorContext()) { floorFamily.reset(); return; }
          // Existing living offspring would make the new split ambiguous.
          floorFamily.died(event, file === FLOORMASTER && list({ file: FLOORMASTER_LITTLE }).some(a => a.life !== 0));
        }, { file }));
        floorWatches.push(actors.removed.on(event => {
          if (floorContext()) floorFamily.removed(event); else floorFamily.reset();
        }, { file }));
      }
      log.info("HA Floormaster family watching");
    } catch (error) {
      for (const listener of floorWatches) listener.off();
      floorWatches.length = 0;
      floorFamily.reset(); log.warn("HA Floormaster family suspended", String(error));
    }
  }
  const wallEscape = new WallmasterEscape();
  const wallWatches: Subscription[] = [];
  function wallContext(): boolean {
    const game = state();
    return !stopped && locked.has(WALLMASTER_ESCAPE) && !skipSaveFrame && !dreamGanon
      && !!game.map && !DREAM_ARENAS.has(game.map) && !game.loading && reflectionMode(game.mode);
  }
  if (locked.has(WALLMASTER_ESCAPE) && (["actors.animated", "actors.damaged", "actors.died", "actors.removed"] as const).every(feature => has(feature))) {
    try {
      wallWatches.push(animated.on(event => {
        if (wallContext()) wallEscape.animated(event); else wallEscape.reset();
      }, { file: WALLMASTER }));
      wallWatches.push(damaged.on(event => {
        if (wallContext()) wallEscape.damaged(event); else wallEscape.reset();
      }, { file: WALLMASTER }));
      wallWatches.push(actors.died.on(event => {
        if (wallContext()) wallEscape.died(event); else wallEscape.reset();
      }, { file: WALLMASTER }));
      wallWatches.push(actors.removed.on(event => {
        if (wallContext()) wallEscape.removed(event); else wallEscape.reset();
      }, { file: WALLMASTER }));
      log.info("HA Wallmaster escape watching");
    } catch (error) {
      for (const listener of wallWatches) listener.off();
      wallWatches.length = 0;
      wallEscape.reset(); log.warn("HA Wallmaster escape suspended", String(error));
    }
  }
  let carry: { cucco: Actor; link: Actor; route: CuccoRoute } | undefined;
  let cuccoLanding: number | undefined;
  const cuccoWatch = locked.has(CUCCO_GLIDE) && has("actors.lifted")
    && has("actors.lifted.lifter")
    ? lifted.on((event) => {
      const game = state();
      const link = event.lifter;
      if (!stopped && locked.has(CUCCO_GLIDE) && game.mode === "play" && !game.loading
          && game.map === CUCCO_MAP && previous?.map === CUCCO_MAP
          && link?.info()?.file === "Player_Child") {
        carry = { cucco: event.actor, link, route: "waiting" };
      }
    }, { file: CUCCO_FILE }) : undefined;

  let talonWatch: Subscription | undefined;
  if (locked.has(TALON_CLEAN) && has("actors.lifted") && has("actors.lifted.lifter") && has("actors.info")) {
    try {
      talonWatch = lifted.on(event => {
        if (stopped || !locked.has(TALON_CLEAN)) return;
        const game = state();
        if (skipSaveFrame || game.loading || game.map !== TALON_MAP || !["play", "movie", "paused"].includes(game.mode)) { talon.reset(); return; }
        talon.lift(event.frame, event.file, event.type, event.key, event.lifter?.info()?.file);
      });
    } catch (error) { talon.reset(); log.warn("HA Talon history suspended", String(error)); }
  }

  function gameSwitch(name: string): boolean {
    try {
      return flags.get(name) === 1;
    } catch (error) {
      if (!(error instanceof UnknownNameError)) throw error;
      return false;
    }
  }

  function currentDamageMap(hitFrame: number): string | undefined {
    const game = state();
    const map = game.map;
    if (map && !game.loading && game.mode === "play" && game.frame === hitFrame
        && previous?.frame === hitFrame && previous.map === map) return map;
  }

  if (locked.has(BEAMOS_BOMB)) {
    if (!has("actors.damaged")) {
      log.warn("HA Beamos bomb suspended; damage events unavailable");
    } else {
      const listeners: { off(): void }[] = [];
      try {
        for (const file of BEAMOS_FILES) {
          listeners.push(damaged.on((hit) => {
            if (stopped || !locked.has(BEAMOS_BOMB)) return;
            if (!lethalBeamosHit(hit)) {
              if (!loggedNonlethalBeamosHit) {
                loggedNonlethalBeamosHit = true;
                log.info("HA Beamos nonqualifying hit", hit.key, "frame", hit.frame,
                  "amount", hit.amount, "life", hit.life, "source", hit.sourceType, "owner", hit.ownerType);
              }
              return;
            }
            const map = currentDamageMap(hit.frame);
            if (!map || !playerBomb(hit)) {
              if (beamosRejections++ < 4) {
                const game = state();
                log.info("HA Beamos hit rejected", hit.key, "frame", hit.frame,
                  "reason", map ? "source or owner" : "context",
                  "source", hit.sourceType, "owner", hit.ownerType, "update", previous?.frame ?? null,
                  "game frame", game.frame, "mode", game.mode, "loading", game.loading, "map", game.map);
              }
              return;
            }
            if (beamosHit?.frame === hit.frame) return;
            beamosHit = { frame: hit.frame, map };
            log.info("HA candidate queued", BEAMOS_BOMB, "frame", hit.frame, "actor", hit.key);
          }, { file }));
        }
        stopBeamosWatch = () => { for (const listener of listeners) listener.off(); };
        log.info("HA Beamos bomb watching");
      } catch (error) {
        for (const listener of listeners) listener.off();
        log.warn("HA Beamos bomb suspended; damage events unavailable", String(error));
      }
    }
  }

  if (locked.has(ANUBIS_FIRE) && has("actors.damaged")) {
    try {
      anubisWatch = damaged.on((hit) => {
        if (stopped || anubisHit || !locked.has(ANUBIS_FIRE)
            || hit.sourceType !== ANUBIS_FIRE_WALL || !lethalHit(hit)) return;
        const map = currentDamageMap(hit.frame);
        if (!map) return;
        anubisHit = { frame: hit.frame, map };
        log.info("HA candidate queued", ANUBIS_FIRE, "frame", hit.frame, "actor", hit.key);
      }, { file: ANUBIS_FILE });
    } catch (error) {
      log.warn("HA Anubis fire suspended; damage events unavailable", String(error));
    }
  }

  if (locked.has(FREEZARD_THAW)) {
    if (has("actors.animated")) {
      try {
        for (const file of FREEZARD_FILES) {
          freezardWatch.push(animated.on(({ name, frame, key }) => {
            if (name !== "FireDie" || stopped || freezardDeath || !locked.has(FREEZARD_THAW)) return;
            const game = state();
            if (!game.map || game.loading || game.mode !== "play"
                || previous?.frame !== frame || previous.map !== game.map) return;
            freezardDeath = { frame, map: game.map };
            log.info("HA candidate queued", FREEZARD_THAW, "frame", frame, "actor", key);
          }, { file }));
        }
        log.info("HA Freezard fire watching");
      } catch (error) {
        for (const listener of freezardWatch) listener.off();
        log.warn("HA Freezard fire suspended; animation events unavailable", String(error));
      }
    } else {
      log.warn("HA Freezard fire suspended; animation events unavailable");
    }
  }

  if ((locked.has(GOSSIP_FLATTEN) || locked.has(GOSSIP_ROCKET)) && has("actors.animated")) {
    try {
      gossipWatch = animated.on(({ name, frame, key }) => {
        const id = name === "CrushStart" ? GOSSIP_FLATTEN : name === "Launch" ? GOSSIP_ROCKET : undefined;
        if (!id || stopped || !locked.has(id) || environmentalReactions.has(id)) return;
        const map = currentDamageMap(frame);
        if (!map) return;
        environmentalReactions.set(id, { frame, map });
        log.info("HA candidate queued", id, "frame", frame, "actor", key);
      }, { file: GOSSIP_STONE });
      log.info("HA Gossip Stone reactions watching");
    } catch (error) {
      log.warn("HA Gossip Stone reactions suspended", String(error));
    }
  }

  function watchAppliedAnimation(
    id: string, file: string, request: string, maps: readonly string[], label: string, clearFlag?: string,
  ): void {
    if (!locked.has(id) || !has("actors.animated")) return;
    try {
      const listener = animated.on(({ name, frame, key }) => {
        if (name !== request || stopped || !locked.has(id) || environmentalReactions.has(id)) return;
        const game = state();
        if (!game.map || !maps.includes(game.map) || game.loading
            || (game.mode !== "play" && game.mode !== "movie")
            || previous?.frame !== frame || previous.map !== game.map) return;
        if (clearFlag) {
          try {
            if (flags.get(clearFlag) !== 0) return;
          } catch (error) {
            if (!(error instanceof UnknownNameError)) throw error;
            return;
          }
        }
        environmentalReactions.set(id, { frame, map: game.map });
        log.info("HA candidate queued", id, "frame", frame, "actor", key);
      }, { file });
      appliedAnimationWatches.set(id, listener);
      log.info("HA " + label + " watching");
    } catch (error) {
      log.warn("HA " + label + " suspended", String(error));
    }
  }

  // Plain defeat awards need only the official life-to-zero event, not the combat route.
  function watchEnemyDefeat(id: string, file: string, maps: readonly string[]): void {
    if (!locked.has(id) || !has("actors.died")) return;
    try {
      const listener = actors.died.on(event => {
        if (event.file !== file || stopped || !locked.has(id) || skipSaveFrame
            || environmentalReactions.has(id)) return;
        const game = state();
        if (!game.map || !maps.includes(game.map) || game.loading
            || (game.mode !== "play" && game.mode !== "movie" && game.mode !== "paused")
            || previous?.map !== game.map) return;
        environmentalReactions.set(id, { frame: event.frame, map: game.map });
        log.info("HA candidate queued", id, "frame", event.frame, "actor", event.key);
      }, { file });
      const watches = enemyDefeatWatches.get(id) ?? [];
      watches.push(listener);
      enemyDefeatWatches.set(id, watches);
    } catch (error) {
      log.warn("HA enemy defeat suspended", id, String(error));
    }
  }

  function readStones(map: string): TrialSample | undefined {
    try {
      const [rush, trial, count, life, max] = STONES_FLAGS.map(name => flags.get(name));
      const result = map === "EnemyMuseum" || map === "BarinadeStage" ? STONES_RESULT_FLAGS.map(name => flags.get(name)) : undefined;
      return { rush, trial, count, life, max, result };
    } catch (error) {
      if (!(error instanceof UnknownNameError)) throw error;
      stones.reset(); return undefined;
    }
  }
  function readSages(map: string): TrialSample | undefined {
    try {
      const [rush, trial, count, life, max] = STONES_FLAGS.map(name => flags.get(name));
      const result = map === "EnemyMuseum" || map === "TwinrovaStage" ? SAGES_RESULT_FLAGS.map(name => flags.get(name)) : undefined;
      return { rush, trial, count, life, max, result };
    } catch (error) {
      if (!(error instanceof UnknownNameError)) throw error;
      resetSages(); return undefined;
    }
  }
  function readTime(map: string, age: "child" | "adult" | null): TrialSample | undefined {
    try {
      const [rush, trial, count, life, max] = STONES_FLAGS.map(name => flags.get(name));
      const result = map === "EnemyMuseum" || map === "GanonStage" ? TIME_RESULT_FLAGS.map(name => flags.get(name)) : undefined;
      let wallet: number | undefined;
      if (map === "BossRushIntervalRoom" && rush === 1 && trial === 0 && locked.has(TIME_NO_SHOPPING)) {
        try { wallet = flags.get(TIME_WALLET); }
        catch (error) { if (!(error instanceof UnknownNameError)) throw error; }
      }
      return { rush, trial, count, life, max, result, age, wallet };
    } catch (error) {
      if (!(error instanceof UnknownNameError)) throw error;
      resetTime(); return undefined;
    }
  }
  if (locked.has(STONES_CLEAN) && has("actors.died")) {
    try {
      stonesWatches.push(actors.died.on(event => {
        const g = state();
        if (stopped || skipSaveFrame || !locked.has(STONES_CLEAN) || g.loading || g.map !== "BarinadeStage"
            || !["play", "movie", "paused"].includes(g.mode)) return;
        const value = readStones(g.map);
        if (value) stones.death(g.map, event.file, event.frame, value);
      }, { file: STONES_BOSS }));
      enemyDefeatWatches.set(STONES_CLEAN, stonesWatches);
    } catch (error) { log.warn("HA Stones history death subscription suspended", String(error)); }
  }

  watchEnemyDefeat(FLARE_DANCER, "Enemy_MiddleBoss_FlareDancer", ["FireTemple"]);

  for (const { file, maps } of TEKTITES) watchAppliedAnimation(TEKTITE_FLIP, file, TEKTITE_OVER, maps, "Tektite flip");
  watchAppliedAnimation(TIME_BLOCK_MOVE, TIME_BLOCK, "Off", MEADOW_MAPS, "optional Time Block");
  // The paid sinking dialogue can later reach the same hat animation.
  watchAppliedAnimation(POND_HAT_RETURN, ADULT_POND_OWNER, "Act_Hat", ["HyruleField_Adult"],
    "pond hat return", "Npc_Hylia_Fishman_SinkHat");

  if (fishingEnabled && has("actors.animated")) {
    const validFishingEvent = (movie: boolean, frame?: number): boolean => {
      const g = state();
      return !stopped && !skipSaveFrame && !g.loading && fishingScope(g.map) && previous?.map === g.map
        && (previous.frame === g.frame || previous.frame + 1 === g.frame)
        && (frame === undefined || frame === g.frame) && g.mode === (movie ? "movie" : "play");
    };
    try {
      for (const file of ["Player_Adult", "Player_Child"]) fishingWatches.push(animated.on(({ name, result, frame, slot }) => {
        if (result !== "played" || slot !== 0 || !["FishingShoot", "EvtFishingCatch", "EvtFishingKeep", "EvtFishingRelease"].includes(name)) return;
        if (!validFishingEvent(name !== "FishingShoot", frame)) { fishing.reset(); return; }
        try {
          if (fishing.animation(name, fishingValues()) && fishingBehaviour && locked.has(FISHING_STREAK)) unlock(FISHING_STREAK, frame);
        } catch (error) { if (!(error instanceof UnknownNameError)) throw error; fishing.reset(); }
      }, { file }));
      if (locked.has(LOACH) && has("items.granted")) fishingWatches.push(granted.on(({ item, count, reason, mod }) => {
        if (!locked.has(LOACH) || mod !== null || item !== "Obj_Rupee_Purple" || count <= 0
            || !["event", "sequence"].includes(reason) || !validFishingEvent(true)) return;
        try { fishing.purpleReward(fishingValues()); }
        catch (error) { if (!(error instanceof UnknownNameError)) throw error; fishing.reset(); }
      }));
    } catch (error) {
      for (const watch of fishingWatches) watch.off();
      fishingWatches.length = 0;
      log.warn("HA fishing suspended", String(error));
    }
  }

  if (locked.has(KNIFE_BREAK) && has("items.granted")) {
    try {
      const listener = granted.on(({ item, count, reason, mod }) => {
        if (stopped || item !== "Weapon_Sword_BrokenGiant" || count !== 1 || reason !== "broke" || mod !== null) return;
        const game = state();
        if (!game.map || game.loading || (game.mode !== "play" && game.mode !== "movie")
            || previous?.map !== game.map) return;
        // The grant can arrive on either side of this frame's update callback.
        if (previous.frame + 1 !== game.frame && (previous.frame !== game.frame || !previous.continuous)) return;
        knifeGrant = { frame: game.frame, map: game.map };
        log.info("HA candidate queued", KNIFE_BREAK, "frame", game.frame);
      });
      stopKnifeWatch = () => listener.off();
    } catch (error) {
      log.warn("HA Giant's Knife break suspended; item grants unavailable", String(error));
    }
  }

  if (active.some(({ id }) => id === "grotto_discovery")) {
    try {
      const listener = damaged.on((hit) => {
        if (stopped) return;
        const game = state();
        if (FAIRY_MAPS.some((map) => map === game.map) && !game.loading
            && game.mode !== "title" && game.mode !== "loading" && lethalPlayerBomb(hit)) coverHit = hit.frame;
      }, { file: FAIRY_COVER_FILE });
      stopCoverWatch = () => listener.off();
    } catch (error) {
      log.warn("HA grotto reveal suspended; actor damage unavailable", String(error));
    }
  }

  log.info("HA sampling", tokens.byFlag.size + rotating.reduce((sum, batch) => sum + batch.byFlag.size, 0),
    "unique flags; rotating batches", rotating.map((batch) => batch.byFlag.size).join(","),
    "story-scoped inputs", local.byFlag.size);

  function invalidate(reason: string, preserveReflection = false): void {
    for (const batch of [tokens, local, hall, ...rotating]) {
      for (const rule of batch.pending.keys()) {
        if (locked.has(rule.id)) log.info("HA candidate rejected", rule.id, reason);
      }
      batch.previous.clear();
      batch.pending.clear();
      batch.timedArmed.clear();
    }
    if (reason !== suspension) log.info("HA baseline invalidated", reason);
    previous = undefined;
    pieceObservation.reset();
    pieceGrant = false;
    for (const entry of encounters) { entry.history.reset(); entry.actorStarted = false; }
    lab.reset();
    milk.reset();
    bottleHandover.reset();
    cuccoRevenge.reset();
    talon.reset();
    castle.reset();
    butterfly.reset();
    tomb.reset();
    thoughtRead.reset();
    thoughtSong.reset();
    fishing.reset();
    bean.reset();
    likeLike.reset();
    dampe.reset();
    course.reset();
    gallery.reset();
    bowling.reset();
    coverHit = undefined;
    knifeGrant = undefined;
    if (beamosHit) log.info("HA Beamos candidate discarded", reason);
    beamosHit = undefined;
    if (anubisHit) log.info("HA candidate rejected", ANUBIS_FIRE, reason);
    anubisHit = undefined;
    if (freezardDeath) log.info("HA candidate rejected", FREEZARD_THAW, reason);
    freezardDeath = undefined;
    environmentalReactions.clear();
    resetRedead();
    gohmaEggs.reset();
    floorFamily.reset();
    wallEscape.reset();
    if (!preserveReflection) { resetReflection(); scrubReflection.reset(); }
    carry = undefined;
    cuccoLanding = undefined;
    suspension = reason;
  }

  function unlock(id: string, frame: number): void {
    try {
      queueUnlock(global, id);
    } catch (error) {
      stopped = true;
      log.error("HA storage write failed; unlock not announced", id, String(error));
      return;
    }
    locked.delete(id);
    if (id === LIKE_LIKE_RECOVER) { for (const watch of likeWatches) watch.off(); likeLike.reset(); }
    if (id === TALON_CLEAN) { talonWatch?.off(); talon.reset(); }
    if (id === "grotto_discovery") stopCoverWatch?.();
    if (id === CASTLE_WINDOW) castleWatch?.off();
    if (id === SUN_AT_GRAVE) tombWatch?.off();
    if (id === THOUGHT_SONG) thoughtWatch?.off();
    if (FISHING_AWARDS.some(award => award === id) && !fishingLocked()) {
      for (const watch of fishingWatches) watch.off();
      fishing.reset();
    }
    if (id === KNIFE_BREAK) stopKnifeWatch?.();
    if (id === BEAMOS_BOMB) stopBeamosWatch?.();
    if (id === ANUBIS_FIRE) anubisWatch?.off();
    if (id === FREEZARD_THAW) for (const listener of freezardWatch) listener.off();
    if (id === CUCCO_GLIDE) {
      carry = undefined;
      cuccoWatch?.off();
    }
    if (id === REDEAD_SONG) {
      resetRedead();
      for (const listener of redeadWatches) listener.off();
      redeadWindow = undefined;
    }
    if (id === OCTOROK_REFLECT) {
      resetReflection();
      for (const listener of reflectionWatches) listener.off();
    }
    if (id === WALLMASTER_ESCAPE) {
      wallEscape.reset();
      for (const listener of wallWatches) listener.off();
    }
    if (id === FLOORMASTER_FAMILY) {
      floorFamily.reset();
      for (const listener of floorWatches) listener.off();
    }
    if (id === GOHMA_EGGS) {
      gohmaEggs.reset();
      for (const listener of gohmaEggWatches) listener.off();
    }
    if (id === DEKU_REFLECT) {
      scrubReflection.reset();
      for (const listener of scrubWatches) listener.off();
    }
    appliedAnimationWatches.get(id)?.off();
    for (const listener of enemyDefeatWatches.get(id) ?? []) listener.off();
    enemyDefeatWatches.delete(id);
    if ((id === GOSSIP_FLATTEN || id === GOSSIP_ROCKET)
        && !locked.has(GOSSIP_FLATTEN) && !locked.has(GOSSIP_ROCKET)) gossipWatch?.off();
    log.info("HA unlock accepted", id, "storage=queued disk=unverified frame", frame);
    refreshLegacy(id);
  }

  function finishAllTrials(frame: number): void {
    // Durable individual awards also cover a restart after the final trial write.
    if (!stopped && locked.has(HALL_ALL_TRIALS) && HALL_TRIALS.every(({ id }) => !locked.has(id))) {
      unlock(HALL_ALL_TRIALS, frame);
    }
  }

  function sample(batch: Batch, frame: number, map: string): void {
    const values = new Map<string, number>();
    const baselines: string[] = [];
    const suspended: string[] = [];
    let cover: boolean | null | undefined;
    const readCover = (): boolean | null => cover === undefined ? cover = flags.placement(FAIRY_COVER) : cover;
    for (const [flag, users] of batch.byFlag) {
      if (!users.some((rule) => locked.has(rule.id) && applies(rule, map))) continue;
      let value: number | undefined;
      let reason = "flag unavailable";
      try {
        if (flag === CONTAINER_STATE) value = readContainer?.(map);
        else if (flag === FAIRY_COVER) {
          const saved = readCover();
          value = saved === null ? undefined : Number(saved);
        } else if (flag === FAIRY_ENTRY) {
          if (readCover() === true) value = fairyVisit(true, player()?.position, batch.previous.get(flag));
        }
        else if (users.some((rule) => rule.kind === "collection"
          && (rule.placements === true || rule.placements?.includes(flag)))) {
          const receipt = flags.placement(flag);
          value = receipt === null ? undefined : Number(receipt);
        } else value = flags.get(flag);
        if (value !== undefined) reason = "invalid flag value";
      } catch (error) {
        if (!(error instanceof UnknownNameError)) throw error;
      }

      const max = flag === TOKEN_FLAG ? 100 : flag === HEART_PIECE_STOCK ? 3
        : flag === MAX_LIFE || flag === SCRUB_PRICE || users.some((rule) => rule.kind === "boss" || rule.kind === "threshold" || rule.kind === "aggregate" || rule.kind === "increment" || rule.kind === "timed-result") ? 0x7fffffff : 1;
      const min = flag === MAX_LIFE ? 4 : 0;
      const quest = users.find((rule): rule is Extract<Rule, { kind: "quest" }> =>
        rule.kind === "quest" && rule.flag === flag);
      const valid = value !== undefined && (quest ? quest.stages.includes(value)
        : Number.isInteger(value) && value >= min && value <= max);
      if (!valid || value === undefined) {
        if (unavailable.get(flag) !== reason) suspended.push(flag + " (" + reason + ")");
        unavailable.set(flag, reason);
        continue;
      }
      unavailable.delete(flag);
      values.set(flag, value);
      // Clock fields change each update; keep them out of ordinary edge logs.
      if (users.every((rule) => rule.kind === "timed-result" && rule.clock.includes(flag))) continue;

      const owner = users.find((rule) =>
        (rule.kind === "edge" || rule.kind === "boss" || rule.kind === "quest" || rule.kind === "increment" || rule.kind === "timed-result") && rule.flag === flag);
      const label = flag === TOKEN_FLAG ? "tokens"
        : owner?.id === "shooting_gallery" || owner?.id === "business_scrub" ? flag : owner?.id ?? flag;
      const last = batch.previous.get(flag);
      if (last === undefined && flag === TOKEN_FLAG) log.info("HA baseline", label, value, "frame", frame);
      else if (last === undefined) baselines.push(label + "=" + value);
      else if (last !== value) log.info("HA flag", label, last, "->", value, "frame", frame);
    }
    if (suspended.length) log.info("HA fields suspended", suspended.join(", "));
    if (baselines.length) log.info("HA baselines", baselines.join(" "), "frame", frame);

    // Map notices from the candidate update and any subsequent save notices
    // have run before this batch can be sampled again.
    const pending = new Map<Rule, Map<string, number>>();
    for (const [rule, baseline] of batch.pending) {
      if (!locked.has(rule.id)) continue;
      if (rule.kind === "container" && containerOutcome(baseline, values) === "wait") {
        pending.set(rule, baseline);
        continue;
      }
      if (!confirms(rule, baseline, values)) {
        log.info("HA candidate rejected", rule.id, "flag changed or unavailable before confirmation");
        continue;
      }
      unlock(rule.id, frame);
      if (stopped) return;
    }

    // Current ownership and durable individual awards are both required.
    // Run after all confirmed individual edges, independent of rule ordering.
    for (const rule of batch.rules) {
      if (locked.has(rule.id) && applies(rule, map) && collectionReady(rule, values, locked)) {
        unlock(rule.id, frame);
        if (stopped) return;
      }
    }

    for (const rule of batch.rules) {
      if (rule.kind === "timed-result") {
        if (!applies(rule, map) || !timedResultArmed(rule, batch.timedArmed.has(rule), values)) {
          batch.timedArmed.delete(rule);
          continue;
        }
        batch.timedArmed.add(rule);
      }
      if (pending.has(rule) || !locked.has(rule.id) || !applies(rule, map)
          || (rule.id === "grotto_discovery" && !sameReveal(frame, coverHit))
          || !crosses(rule, batch.previous, values)) continue;
      pending.set(rule, rule.kind === "container" ? batch.previous : values);
      log.info("HA candidate queued", rule.id, "frame", frame);
    }
    batch.pending = pending;
    batch.previous = values;
  }

  save.loaded.on(({ slot }) => {
    if (stopped) return;
    log.info("HA save loaded", slot);
    savedSets.reset();
    journey.reset();
    newSave();
    ending.reset();
    desert.reset();
    stones.reset(); resetSages(); resetTime();
    invalidate("save loaded");
    dreamGanon = false;
    skipSaveFrame = true;
  });
  mapLoading.on(({ from, frame }) => {
    if (!stopped) {
      journey.loading();
      resetInteractions();
      feats.leave();
      ending.reset();
      if (locked.has(DESERT_CROSSING)) desert.loading(from);
      stones.loading(from);
      for (const {id,history} of [...sages, ...timeTrials]) if (locked.has(id)) history.loading(from);
      invalidate("map loading from " + (from ?? "none") + " frame " + frame);
    }
  });
  mapLoaded.on(({ map, from, frame }) => {
    if (!stopped) {
      ending.reset();
      if (locked.has(DESERT_CROSSING)) desert.loaded(map, from);
      stones.loaded(map, from);
      for (const {id,history} of [...sages, ...timeTrials]) if (locked.has(id)) history.loaded(map, from);
      invalidate("map loaded " + map + " frame " + frame);
    }
  });
  update.on(({ frame }) => {
    if (stopped) return;
    if (skipSaveFrame) {
      skipSaveFrame = false;
      return;
    }
    try {
      const game = state();
      // The authored clear-to-title receipt can be written during the final
      // fade. Read only the dedicated credits bank before the ordinary gate.
      if (locked.has(STORY_COMPLETE)) {
        if (game.map !== ENDING_MAP || game.mode === "title") ending.reset();
        else {
          try {
            if (ending.sample(game.map, frame, game.mode, flags.get(ENDING_RECEIPT), flags.get(ENDING_STAGE)))
              unlock(STORY_COMPLETE, frame);
          } catch (error) { if (!(error instanceof UnknownNameError) && !(error instanceof NotAvailableError)) throw error; ending.reset(); }
        }
        if (stopped) return;
      }
      if (game.mode === "title" || game.mode === "loading" || game.loading || !game.map) {
        if (game.mode === "title") { savedSets.reset(); journey.reset(); newSave(); }
        if (game.mode === "title") { desert.reset(); dreamGanon = false; stones.reset(); resetSages(); resetTime(); }
        else if (!game.loading && game.mode !== "loading" && !game.map) { desert.reset(); stones.reset(); resetSages(); resetTime(); }
        invalidate("title, loading or missing map");
        return;
      }
      if (previous && (previous.frame + 1 !== frame || previous.map !== game.map)) {
        desert.reset();
        stones.reset(); resetSages(); resetTime();
        invalidate("frame or map discontinuity", previous.map === game.map && previous.frame < frame);
      }
      const map = game.map;
      previous = { frame, map, continuous: previous !== undefined };
      suspension = undefined;
      if (game.mode === "play" || game.mode === "movie" || game.mode === "paused") observePieces(frame,map,game.mode);
      if (stopped) return;
      // Nothing is earned while the game is paused, and the menu needs that time.
      if (game.mode === "play" || game.mode === "movie") observeSavedSets(frame, map);
      if (!stopped) observeInteractions(frame, map);
      if (!stopped) observeJourney(frame, map, game.mode);
      if (stopped) return;

      if (likeWatches.length && likeContext() && likeLike.tracking) {
        try {
          const stock = flags.get(LIKE_STOCK);
          const position = likeLike.awaitingLoss && stock === 0 ? player()?.position : undefined;
          const nearby = position ? list({file: LIKE_LIKE, near: {position, within:4}, limit:16}).map(a => a.key) : [];
          if (likeLike.sample(frame, stock, nearby)) unlock(LIKE_LIKE_RECOVER, frame);
        }
        catch (error) { if (!(error instanceof UnknownNameError) && !(error instanceof NotAvailableError)) throw error; likeLike.reset(); }
        if (stopped) return;
      } else likeLike.reset();

      if (locked.has(TALON_CLEAN) && talonWatch) {
        if (map !== TALON_MAP) talon.reset();
        else {
          try {
            if (talon.sample(frame, game.mode, TALON_FLAGS.map(flag => flags.get(flag)))) unlock(TALON_CLEAN, frame);
          } catch (error) { if (!(error instanceof UnknownNameError) && !(error instanceof NotAvailableError)) throw error; talon.reset(); }
        }
        if (stopped) return;
      }

      if (locked.has(DESERT_CROSSING)) {
        try {
          const value = desert.tracking && map === WASTELAND_MAP ? DESERT_FLAGS.map(flag => flags.get(flag)) : undefined;
          if (desert.sample(map, frame, game.mode, value)) unlock(DESERT_CROSSING, frame);
        } catch (error) { if (!(error instanceof UnknownNameError)) throw error; desert.reset(); }
        if (stopped) return;
      }

      if (locked.has(WALLMASTER_ESCAPE) && wallWatches.length) {
        if (!wallContext()) wallEscape.reset();
        else if (wallEscape.advance(frame)) unlock(WALLMASTER_ESCAPE, frame);
        if (stopped) return;
      }

      if (locked.has(FLOORMASTER_FAMILY) && floorWatches.length) {
        if (!floorContext()) floorFamily.reset();
        else if (floorFamily.advance(frame)) unlock(FLOORMASTER_FAMILY, frame);
        if (stopped) return;
      }

      if (locked.has(GOHMA_EGGS) && gohmaEggWatches.length) {
        if (!gohmaEggContext()) gohmaEggs.reset();
        else if (gohmaEggs.advance(frame)) unlock(GOHMA_EGGS, frame);
        if (stopped) return;
      }

      if (locked.has(STONES_CLEAN) && stonesWatches.length) {
        if (!STONES_MAPS.has(map)) stones.reset();
        else if (stones.sample(map, frame, game.mode, readStones(map))) unlock(STONES_CLEAN, frame);
        if (stopped) return;
      }

      if (sages.some(({id}) => locked.has(id))) {
        if (!SAGES_MAPS.has(map)) resetSages();
        else {
          const value = readSages(map);
          for (const {id,history} of sages) {
            if (locked.has(id) && history.sample(map, frame, game.mode, value)) unlock(id, frame);
            if (stopped) return;
          }
        }
      }

      if (timeTrials.some(({id}) => locked.has(id))) {
        if (!TIME_MAPS.has(map)) resetTime();
        else {
          const value = readTime(map, game.age);
          for (const {id,history} of timeTrials) {
            if (locked.has(id) && history.sample(map, frame, game.mode, value)) unlock(id, frame);
            if (stopped) return;
          }
        }
      }

      if (cuccoLanding !== undefined) {
        if (cuccoLanding + 1 === frame && map === CUCCO_MAP) unlock(CUCCO_GLIDE, frame);
        cuccoLanding = undefined;
        if (stopped) return;
      }
      if (carry) {
        const bird = carry.cucco.info();
        const link = carry.link.info();
        if (game.mode !== "play" || !link || (bird?.lift !== "carried" && bird?.lift !== "lifting")) {
          carry = undefined;
        } else if (bird.lift === "carried") {
          carry.route = cuccoRoute(carry.route, link);
          if (carry.route === "landed") {
            cuccoLanding = frame;
            log.info("HA candidate queued", CUCCO_GLIDE, "frame", frame, "actor", bird.key);
          }
        } else {
          carry.route = "waiting";
        }
      }

      // Final Ganon shares a map with Hall fights. Latch Dream context before
      // evaluating any encounter rule, including the final-battle history.
      if (map !== "GanonStage") dreamGanon = false;
      else dreamGanon ||= gameSwitch("DreamWorld_BossRush") || gameSwitch("LinkBed_DeepSleep");
      for (const entry of encounters) {
        const {rule, history} = entry;
        if (!locked.has(rule.id) || map !== rule.map || dreamGanon) {
          history.reset();
          entry.actorStarted = false;
          continue;
        }
        try {
          const start = rule.actorStart ? Number(entry.actorStarted) : flags.get(rule.start!);
          // Read on paused updates as well: the equipped selector changes inside the menu.
          let armor: string | undefined;
          if (rule.restriction === "tunic") {
            try { armor = flags.text("PlayerStatus.EquipArmor") ?? undefined; }
            catch (error) {
              if (!armorReadWarned) {
                log.warn("HA equipped armor unavailable; tunic history invalidated", String(error));
                armorReadWarned = true;
              }
              history.reset();
              continue;
            }
          }
          if (history.sample({ start: rule.falling ? 1 - start : start, victory: flags.get(rule.victory),
            life: flags.get("PlayerStatus.Life"), armor,
            foul: rule.restriction === "lens" ? flags.get("PlayerStatus.IsActiveGlassTruth")
              : rule.restriction === "sword" ? feats.takeSwordHit() : undefined,
            finishing: rule.finishing ? flags.get(rule.finishing) : undefined })) unlock(rule.id, frame);
        } catch (error) {
          if (!(error instanceof UnknownNameError)) throw error;
          history.reset();
        }
        if (stopped) return;
      }

      if (flockAvailable && locked.has(CUCCO_REVENGE) && !dreamGanon && !DREAM_ARENAS.has(map)
          && (game.mode === "play" || game.mode === "movie")) {
        try {
          if (cuccoRevenge.sample(flags.get(CUCCO_ANGRY),
            () => list({ file: CUCCO_FLOCK, limit: 1 }).some(actor => actor.file === CUCCO_FLOCK))) {
            unlock(CUCCO_REVENGE, frame);
          }
          if (stopped) return;
        } catch (error) {
          if (!(error instanceof UnknownNameError)) throw error;
          cuccoRevenge.reset();
        }
      }

      if (castleWatch && locked.has(CASTLE_WINDOW) && map === CASTLE_MAP
          && (game.mode === "play" || game.mode === "movie")) {
        try {
          if (castle.sample(list({ file: CASTLE_BOMB }), game.mode === "movie")) unlock(CASTLE_WINDOW, frame);
          if (stopped) return;
        } catch (error) { if (!(error instanceof UnknownNameError)) throw error; castle.reset(); }
      } else castle.reset();

      if (butterflyAvailable && locked.has(BUTTERFLY_FAIRY) && !dreamGanon && !DREAM_ARENAS.has(map)
          && (game.mode === "play" || game.mode === "movie")) {
        const position = player()?.position;
        if (position) {
          try {
            const near = { position, within: 12 };
            const keys = (file: string, nearby: boolean) => list(nearby ? { file, near } : { file })
              .filter(a => a.file === file).map(a => a.key);
            const butterflies = keys(BUTTERFLY, true).length > 0;
            const stick = STICKS.some(file => keys(file, true).length > 0);
            if (butterfly.sample(keys(FAIRY, false), keys(FAIRY, true), butterflies, stick)) unlock(BUTTERFLY_FAIRY, frame);
            if (stopped) return;
          } catch (error) { if (!(error instanceof UnknownNameError)) throw error; butterfly.reset(); }
        } else butterfly.reset();
      } else if (game.mode !== "paused") butterfly.reset();

      if (tombWatch && locked.has(SUN_AT_GRAVE) && TOMB_MAPS.some(m => m === map)
          && (game.mode === "play" || game.mode === "movie")) {
        try {
          if (tomb.sample(TOMB_FLAGS.map(flag => flags.get(flag)), game.mode === "movie")) unlock(SUN_AT_GRAVE, frame);
          if (stopped) return;
        } catch (error) { if (!(error instanceof UnknownNameError)) throw error; tomb.reset(); }
      } else if (game.mode !== "paused") tomb.reset();

      if (fishingWatches.length && fishingLocked() && fishingScope(map)
          && (game.mode === "play" || game.mode === "movie")) {
        try {
          const fish = fishingBehaviour && fishing.activeCast && game.mode === "play"
            ? FISH_FILES.flatMap(file => list({ file }).map(a => ({ key: a.key, file: a.file, behaviour: a.behaviour ?? null }))) : [];
          let sinkingLure: number | undefined;
          if (locked.has(REGULAR_LOACH) && fishing.awaitingRegular && game.mode === "play") {
            try { sinkingLure = flags.get(FISHING_SINKING_LURE); }
            catch (error) { if (!(error instanceof UnknownNameError || error instanceof NotAvailableError)) throw error; }
          }
          const acknowledged = fishing.sample(fishingValues(), game.mode === "movie", fish, sinkingLure);
          if (fishing.regularLanding && locked.has(REGULAR_LOACH)) unlock(REGULAR_LOACH, frame);
          if (!stopped && acknowledged && locked.has(LOACH)) unlock(LOACH, frame);
          if (stopped) return;
        } catch (error) { if (!(error instanceof UnknownNameError)) throw error; fishing.reset(); }
      } else if (game.mode !== "paused") fishing.reset();

      if (locked.has(THOUGHT_READ) && !dreamGanon && !DREAM_ARENAS.has(map) && map !== "EnemyMuseum"
          && (game.mode === "play" || game.mode === "movie")) {
        if (thoughtRead.sample(THOUGHT_FLAGS.map(thoughtFlag))) unlock(THOUGHT_READ, frame);
        if (stopped) return;
      } else thoughtRead.reset();

      if (thoughtWatch && locked.has(THOUGHT_SONG) && map === RANCH_MAP && thoughtSong.active
          && (game.mode === "play" || game.mode === "movie")) {
        try {
          if (thoughtSong.sample(TOMB_FLAGS.map(flag => flags.get(flag)), game.mode === "movie", ranchActors(SPIRIT_FILE)))
            unlock(THOUGHT_SONG, frame);
          if (stopped) return;
        } catch (error) { if (!(error instanceof UnknownNameError)) throw error; thoughtSong.reset(); }
      } else if (game.mode !== "paused") thoughtSong.reset();

      if (labAvailable && locked.has(LAB_DIVE) && LAB_MAPS.some(m => m === map)
          && (game.mode === "play" || game.mode === "movie")) {
        try {
          if (lab.sample(LAB_FLAGS.map(flag => flags.get(flag)), held("Item_Scale_Gold"),
            game.mode === "movie", map === "HyruleField_Adult")) unlock(LAB_DIVE, frame);
          if (stopped) return;
        } catch (error) {
          if (!(error instanceof UnknownNameError)) throw error;
          lab.reset();
        }
      } else lab.reset();

      if (locked.has(MILK_COW_SONG) && !dreamGanon && !DREAM_ARENAS.has(map)
          && (game.mode === "play" || game.mode === "movie")) {
        try {
          if (milk.sample(flags.get(COW_MILK_RECEIPT), game.mode === "movie")) unlock(MILK_COW_SONG, frame);
          if (stopped) return;
        } catch (error) {
          if (!(error instanceof UnknownNameError)) throw error;
          milk.reset();
        }
      } else milk.reset();

      if (beanAvailable && locked.has(BEAN_RIDE) && map.endsWith("_Adult")
          && !dreamGanon && !DREAM_ARENAS.has(map) && game.mode === "play") {
        if (frame % BEAN_INTERVAL === 0) {
          try {
            const position = player()?.position;
            const link = list({ file: "Player_Adult", limit: 1 }).at(0);
            if (position && link?.file === "Player_Adult" && bean.sample(frame, position, link.onGround,
                list({ file: BEAN_FILE, near: { position, within: 3 }, limit: 8 }))) unlock(BEAN_RIDE, frame);
            else if (!position || link?.file !== "Player_Adult") bean.reset();
          } catch (error) {
            if (!(error instanceof UnknownNameError) && !(error instanceof NotAvailableError)) throw error;
            bean.reset();
          }
          if (stopped) return;
        }
      } else bean.reset();

      if (map === DAMPE_MAP && locked.has(DAMPE_CLEAN)) {
        try {
          if (dampe.sample(game.mode, DAMPE_FLAGS.map(flag => flags.get(flag)))) unlock(DAMPE_CLEAN, frame);
        } catch (error) {
          if (!(error instanceof UnknownNameError) && !(error instanceof NotAvailableError)) throw error;
          dampe.reset();
        }
        if (stopped) return;
      } else dampe.reset();

      if (map === COURSE_MAP && (locked.has(COURSE_CLEAN) || locked.has(COURSE_BEST))) {
        try {
          for (const id of course.sample(COURSE_FLAGS.map((flag) => flags.get(flag)))) {
            if (locked.has(id)) unlock(id, frame);
            if (stopped) return;
          }
        } catch (error) {
          if (!(error instanceof UnknownNameError)) throw error;
          course.reset();
        }
      } else course.reset();

      if (locked.has(GALLERY_PERFECT) || locked.has(GALLERY_EXPERT)) {
        try {
          for (const id of gallery.sample(GALLERY_FLAGS.map(flag => flags.get(flag)))) {
            if (locked.has(id)) unlock(id, frame);
            if (stopped) return;
          }
        } catch (error) {
          if (!(error instanceof UnknownNameError)) throw error;
          gallery.reset();
        }
      } else gallery.reset();

      if (map === BOWLING_MAP && locked.has(BOWLING_FIRST_TRY)) {
        try {
          if (bowling.sample(BOWLING_FLAGS.map(flag => flags.get(flag)))) unlock(BOWLING_FIRST_TRY, frame);
          if (stopped) return;
        } catch (error) {
          if (!(error instanceof UnknownNameError)) throw error;
          bowling.reset();
        }
      } else bowling.reset();

      // Hall exchanges and restores equipment before leaving these banks.
      // Only dedicated Hall Trial result receipts qualify here.
      if (dreamGanon || DREAM_ARENAS.has(map)) {
        resetRedead();
        resetReflection();
        scrubReflection.reset();
        if (hall.rules.some((rule) => locked.has(rule.id) && applies(rule, map))) sample(hall, frame, map);
        finishAllTrials(frame);
        return;
      }
      const bottleSource = BOTTLE_HANDOVERS.find(source => source.map === map && locked.has(source.id));
      if (bottleSource) {
        try {
          const slots = bottleSlots(new Map([...BOTTLE_VALIDITY, ...BOTTLE_STOCK].map(flag => [flag, flags.get(flag)])));
          if (bottleHandover.sample(flags.get(bottleSource.flag), slots, game.mode, bottleSource.prior, bottleSource.target))
            unlock(bottleSource.id, frame);
        } catch (error) {
          if (!(error instanceof UnknownNameError) && !(error instanceof NotAvailableError)) throw error;
          bottleHandover.reset();
        }
      } else bottleHandover.reset();
      if (stopped) return;
      // Give save/map notices on the grant frame a chance to invalidate it.
      if (knifeGrant && knifeGrant.frame < frame) {
        const { frame: grantedAt, map: grantMap } = knifeGrant;
        knifeGrant = undefined;
        if (grantedAt + 1 === frame && grantMap === map && locked.has(KNIFE_BREAK)) unlock(KNIFE_BREAK, frame);
      }
      if (stopped) return;
      // Map notices are delivered after damage. The next valid update closes that window.
      if (beamosHit && beamosHit.frame < frame) {
        const hit = beamosHit;
        beamosHit = undefined;
        if (hit.map === map && locked.has(BEAMOS_BOMB)) unlock(BEAMOS_BOMB, frame);
      }
      if (stopped) return;
      if (anubisHit && anubisHit.frame < frame) {
        const hit = anubisHit;
        anubisHit = undefined;
        if (hit.map === map && locked.has(ANUBIS_FIRE)) unlock(ANUBIS_FIRE, frame);
      }
      if (stopped) return;
      // Map notices can follow the animation publication in the same acquire frame.
      if (freezardDeath && freezardDeath.frame < frame) {
        const death = freezardDeath;
        freezardDeath = undefined;
        if (death.map === map && locked.has(FREEZARD_THAW)) unlock(FREEZARD_THAW, frame);
      }
      if (stopped) return;

      for (const [id, reaction] of environmentalReactions) {
        if (reaction.frame >= frame) continue;
        environmentalReactions.delete(id);
        if (reaction.map === map && locked.has(id)
            && (id !== REDEAD_SONG || (reaction.frame + 1 === frame && game.mode === "play"))) unlock(id, frame);
        if (id === REDEAD_SONG) redeadCandidate = undefined;
        if (stopped) return;
      }

      if (redeadWindow && locked.has(REDEAD_SONG)) {
        const actor = redeadWindow.sample(game, () => list({ file: REDEAD_FILE }));
        if (actor) {
          redeadCandidate = actor;
          environmentalReactions.set(REDEAD_SONG, { frame, map });
          log.info("HA candidate queued", REDEAD_SONG, "frame", frame, "actor", actor);
        }
      }
      if (locked.has(OCTOROK_REFLECT) && reflectionWatches.length) {
        if (!reflectionMode(game.mode)) resetReflection();
        else if (reflection.advance(frame)) unlock(OCTOROK_REFLECT, frame);
      }
      if (locked.has(DEKU_REFLECT) && scrubWatches.length) {
        if (scrubReflection.advance(frame)) unlock(DEKU_REFLECT, frame);
      }
      if (stopped) return;
      if (tokens.rules.some((rule) => locked.has(rule.id))) sample(tokens, frame, map);
      if (!stopped && local.rules.some((rule) => locked.has(rule.id) && applies(rule, map))) {
        sample(local, frame, map);
      }
      if (stopped) return;
      for (let i = 0; i < rotating.length; ++i) {
        const batch = rotating[cursor];
        cursor = (cursor + 1) % rotating.length;
        if (!batch.rules.some((rule) => locked.has(rule.id))) continue;
        sample(batch, frame, map);
        break;
      }
      finishAllTrials(frame);
      if (locked.size === 0) stopped = true;
    } catch (error) {
      stopped = true;
      invalidate("API call failed");
      log.error("HA observation suspended; check API support and permissions", String(error));
    }
  });
}

function start(): void {
  const missing = FEATURES.filter((feature) => !has(feature));
  log.info("HA init API=0.1", missing.length === 0 ? "required features available" : "features missing");
  if (missing.length !== 0) {
    log.warn("HA suspended missing capabilities", missing.join(", "));
    return;
  }

  const locked = new Set<string>();
  const implemented = new Set([...RULES.map((rule) => rule.id), ...BOTTLE_HANDOVERS.map(source => source.id), ...HEART_PIECE_AWARDS, ...ENCOUNTER_RULES.map(({ id }) => id), LAB_DIVE, MILK_COW_SONG, CUCCO_REVENGE, CASTLE_WINDOW, BUTTERFLY_FAIRY, SUN_AT_GRAVE, THOUGHT_READ, THOUGHT_SONG, ...FISHING_AWARDS, DESERT_CROSSING, STORY_COMPLETE, TALON_CLEAN, DAMPE_CLEAN, BEAN_RIDE, LIKE_LIKE_RECOVER, COURSE_CLEAN, COURSE_BEST, GALLERY_PERFECT, GALLERY_EXPERT, BOWLING_FIRST_TRY, HALL_ALL_TRIALS, STONES_CLEAN, SAGES_CLEAN, SAGES_NO_RECOVERY, TIME_CLEAN, TIME_NO_SHOPPING, KNIFE_BREAK, BEAMOS_BOMB, ANUBIS_FIRE, FREEZARD_THAW, GOSSIP_FLATTEN, GOSSIP_ROCKET, TIME_BLOCK_MOVE, POND_HAT_RETURN, CUCCO_GLIDE, REDEAD_SONG, OCTOROK_REFLECT, DEKU_REFLECT, GOHMA_EGGS, FLOORMASTER_FAMILY, WALLMASTER_ESCAPE, FLARE_DANCER, ...SAVED_SETS.map(({ id }) => id), ...JOURNEY_AWARDS, ...INTERACTIONS, GROTTOS_ALL, GOSSIP_ALL, ...ARCHERY_AWARDS, ...FEATS, ...MASTERY]);
  try {
    if (applyAchievementReset(global)) log.info("HA achievement reset applied before detector initialization");
    for (const id of implemented) {
      if (readUnlock(global, id)) log.info("HA restored", id);
      else locked.add(id);
    }
    log.info("HA storage locked achievements", locked.size);
  } catch (error) {
    log.error("HA storage read failed; awards suspended", String(error));
    return;
  }

  const refreshLegacy = installLegacy(implemented, locked);
  if (locked.size === 0) return;
  try {
    observeFlags(locked, refreshLegacy, implemented);
  } catch (error) {
    log.error("HA subscription refused; check API support and permissions", String(error));
  }
}

start();
