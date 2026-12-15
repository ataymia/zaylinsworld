import {surfaceValid,clampSurface,townAt,FAST_TRAVEL_NODES} from './config/WorldSurfacePlan.js';
// ───────────────────────────────────────────────────────────────────────────
// state.js — versioned, checksummed, backward-compatible local save system.
// ───────────────────────────────────────────────────────────────────────────
import { defaultCustom } from './avatar.js';
import { ensurePlayerCustom } from './config/playerAvatarCatalog.js';
import { SPAWN } from './config/mapConfig.js';
import { repairLegacyParkArrival, repairSchoolRoadPlacement } from './config/saveMigrations.js';
import { ensureStarterTownLifeState } from './runtime/StarterTownLife.js';
import { worldRegistry } from './runtime/WorldRegistry.js';
import {normalizeBoatState,normalizeBoatFleet} from './runtime/HarborBoatLife.js';
import {normalizeHarborJobsState} from './runtime/HarborMarketJob.js';
import {normalizeMarineAcademyState} from './runtime/MarineAcademyLife.js';
import {normalizeHarborRaceRecord} from './runtime/HarborBuoyRace.js';

export { repairLegacyParkArrival, repairSchoolRoadPlacement } from './config/saveMigrations.js';

const SAVE_KEY = 'zaylinsworld.save.v2';
const BACKUP_KEY = 'zaylinsworld.save.backup';
const CORRUPT_KEY = 'zaylinsworld.save.corrupt';
export const SAVE_SCHEMA_VERSION = 8;
let lastSerialized = '';
let lastSavedAt = 0;

function checksum(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function finite(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function safePosition(position, fallback, townId = 'starter-town') {
  const next = {
    x: finite(position?.x, fallback.x),
    z: finite(position?.z, fallback.z),
  };
  const town = worldRegistry.town(townId);
  const bounds = town?.worldBounds;
  // The highway is a legitimate route between saved town bounds. Preserve
  // mid-drive progress instead of resetting a traveler to Dreamdrop.
  if(Math.abs(next.x)<=450 && next.z<=-980 && next.z>=-1500)return next;
  if (bounds && (next.x < bounds.minX - 400 || next.x > bounds.maxX + 400
    || next.z < bounds.minZ - 400 || next.z > bounds.maxZ + 400)) {
    const recovery = worldRegistry.spawn('safe-recovery');
    return { x: recovery?.position.x ?? fallback.x, z: recovery?.position.z ?? fallback.z };
  }
  return next;
}

export function defaultState() {
  return {
    version: SAVE_SCHEMA_VERSION,
    custom: ensurePlayerCustom(defaultCustom()),
    money: 500,
    bank: {balance:0,history:[]},
    stats: {
      health: 100,
      energy: 100,
      hunger: 80,
      fitness: 20,
      smarts: 15,
      hygiene: 90,
      fun: 50,
      trafficViolations: 0,
    },
    job: 'Unemployed',
    wanted: 0,
    heat: 0,
    monsterMode: false,
    timeMin: 8 * 60,
    day: 1,
    server: 'sunside',
    pos: { x: SPAWN.x, z: SPAWN.z },
    facing: SPAWN.faceY,
    carDamage: 0,
    fuel: 100,
    createdCharacter: false,
    useRealSkin: true,
    ownedCars: [],
    ownedJewelry: [],
    ownedGear: [],
    ownedWeapons: ['fists'],
    equippedWeapon: 'fists',
    ammo: {},
    ammoReserve: {},
    ownedUpgrades: {},
    equippedUpgrades: {},
    weaponsV2: false,
    missionIndex: 0,
    missionProgress: [],
    chicken: 0,
    gems: 0,
    freshCut: false,
    npcMemory: {},
    inventory: [],
    savedOutfits: [],
    ownedWardrobe: { freeStarterPack: true },
    world: {
      townId: 'starter-town',
      districtId: 'dreamdrop-district',
      spawnId: 'dreamdrop-core',
      discoveredTowns: ['starter-town'],
      largeWorldEnabled: false,
      relocatedLocations: [],
    },
    properties: { primaryResidenceId: null, owned: [], homeDeedIssued: false, mailboxLastDay: null },
    gemCooldowns: {},
    education: { schoolId: null, certificates: [], subjects: {}, attendance: 0 },
    careers: { activeId: null, records: {} },
    crimeRecord: { official: [], hidden: [], settlements: [], convictionsByTown: {} },
    policeCareer: { status: 'not-applied', rank: null, discipline: 0 },
    vehicleState: { activeVehicleId: null, stored: {}, impounded: [] },
    fishing: {rod:'starter-rod',bait:8,xp:0,totalCaught:0,catches:[]},
    boating: normalizeBoatState(),
    boatFleet: {},
    harborJobs: normalizeHarborJobsState(),
    marineAcademy: normalizeMarineAcademyState(),
    harborRace: normalizeHarborRaceRecord(),
    settings: {},
  };
}

function migrateAndNormalize(data = {}) {
  data = data && typeof data === 'object' ? data : {};
  const base = defaultState();
  const custom = ensurePlayerCustom({
    ...base.custom,
    ...(data.custom || {}),
    faceMorphs: { ...base.custom.faceMorphs, ...(data.custom?.faceMorphs || {}) },
  });
  const surfaceSave=data.world?.surfaceVersion===1;
  const townId = worldRegistry.town(data.world?.townId)?.id || 'starter-town';
  let inputPosition=data.pos;
  // Compat: players saved in the old harbor or empty 3km highway keep their
  // progress when the harbor moves nearer to Starter Town.
  const savedZ=Number(data.pos?.z),savedX=Number(data.pos?.x);
  if(!surfaceSave&&Number.isFinite(savedZ) && Math.abs(savedX||0)<1350){
    if(townId==='fishing-harbor' && savedZ<-3900){
      inputPosition={...data.pos,z:savedZ+2600};
    }else if(townId==='starter-town' && Math.abs(savedX||0)<75
      && savedZ<-1600 && savedZ>=-4100){
      inputPosition={...data.pos,z:-1200-(Math.min(2900,-1200-savedZ)/2900)*300};
    }
  }
  const preliminaryPosition = surfaceSave&&Number.isFinite(inputPosition?.x)&&Number.isFinite(inputPosition?.z)?(surfaceValid(inputPosition)?{x:inputPosition.x,z:inputPosition.z}:clampSurface(inputPosition,base.pos)):safePosition(inputPosition, base.pos, townId);
  // Legacy Starter Town relocation rules must not rewrite the new harbor's coordinates.
  const parkRepairedPosition = surfaceSave||townId!=='starter-town' ? preliminaryPosition : repairLegacyParkArrival(preliminaryPosition, data);
  const position = surfaceSave||townId!=='starter-town' ? parkRepairedPosition : repairSchoolRoadPlacement(parkRepairedPosition, data);
  const district = worldRegistry.districtAt(position, 'starter-town');
  const world = {
    ...base.world,
    ...(data.world || {}),
    townId: (surfaceSave?townAt(position)?.id:null)||townId,
    fastTravelUnlocked:[...new Set(Array.isArray(data.world?.fastTravelUnlocked)?data.world.fastTravelUnlocked:[])].filter(id=>FAST_TRAVEL_NODES.some(n=>n.id===id)),
    districtId: worldRegistry.district(data.world?.districtId)?.id || district?.id || base.world.districtId,
    spawnId: worldRegistry.spawn(data.world?.spawnId)?.id || base.world.spawnId,
    discoveredTowns: Array.from(new Set(['starter-town', ...(data.world?.discoveredTowns || [])]))
      .filter((id) => worldRegistry.town(id)),
    largeWorldEnabled: !!data.world?.largeWorldEnabled,
    relocatedLocations: Array.from(new Set(data.world?.relocatedLocations || [])),
  };
  return ensureStarterTownLifeState({
    ...base,
    ...data,
    version: SAVE_SCHEMA_VERSION,
    useRealSkin: true,
    custom,
    stats: { ...base.stats, ...(data.stats || {}) },
    pos: position,
    facing: finite(data.facing, base.facing),
    money: Math.max(0, finite(data.money, base.money)),
    bank: {balance:Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,Math.floor(finite(data.bank?.balance,0)))),history:Array.isArray(data.bank?.history)?data.bank.history.slice(-30):[]},
    wanted: Math.max(0, Math.min(5, finite(data.wanted, 0))),
    heat: Math.max(0, Math.min(100, finite(data.heat, 0))),
    npcMemory: { ...(data.npcMemory || {}) },
    ownedCars: Array.isArray(data.ownedCars) ? data.ownedCars : [],
    ownedJewelry: Array.isArray(data.ownedJewelry) ? data.ownedJewelry : [],
    ownedGear: Array.isArray(data.ownedGear) ? data.ownedGear : [],
    ownedWeapons: data.ownedWeapons?.length ? data.ownedWeapons : ['fists'],
    ammo: { ...(data.ammo || {}) },
    ammoReserve: { ...(data.ammoReserve || {}) },
    ownedUpgrades: { ...(data.ownedUpgrades || {}) },
    equippedUpgrades: { ...(data.equippedUpgrades || {}) },
    missionProgress: Array.isArray(data.missionProgress) ? data.missionProgress : [],
    savedOutfits: Array.isArray(data.savedOutfits) ? data.savedOutfits : [],
    ownedWardrobe: { freeStarterPack: true, ...(data.ownedWardrobe || {}) },
    inventory: Array.isArray(data.inventory) ? data.inventory : [],
    world,
    properties: { ...base.properties, ...(data.properties || {}), owned: data.properties?.owned || [] },
    education: { ...base.education, ...(data.education || {}), subjects: { ...(data.education?.subjects || {}) } },
    careers: { ...base.careers, ...(data.careers || {}), records: { ...(data.careers?.records || {}) } },
    crimeRecord: {
      ...base.crimeRecord,
      ...(data.crimeRecord || {}),
      official: data.crimeRecord?.official || [],
      hidden: data.crimeRecord?.hidden || [],
      settlements: data.crimeRecord?.settlements || [],
      convictionsByTown: { ...(data.crimeRecord?.convictionsByTown || {}) },
    },
    policeCareer: { ...base.policeCareer, ...(data.policeCareer || {}) },
    vehicleState: {
      ...base.vehicleState,
      ...(data.vehicleState || {}),
      stored: { ...(data.vehicleState?.stored || {}) },
      impounded: data.vehicleState?.impounded || [],
    },
    fishing: {
      ...base.fishing,...(data.fishing || {}),
      catches: Array.isArray(data.fishing?.catches) ? data.fishing.catches.slice(0,120) : [],
    },
    boating: normalizeBoatState(data.boating),
    boatFleet: normalizeBoatFleet(data.boatFleet),
    harborJobs: normalizeHarborJobsState(data.harborJobs),
    marineAcademy: normalizeMarineAcademyState(data.marineAcademy),
    harborRace: normalizeHarborRaceRecord(data.harborRace),
    settings: { ...(data.settings || {}) },
  });
}

function envelopeFor(state) {
  const payload = migrateAndNormalize(state);
  const payloadText = JSON.stringify(payload);
  return {
    format: 'zta-save',
    schemaVersion: SAVE_SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
    checksum: checksum(payloadText),
    payload,
  };
}

function rememberCorrupt(raw, reason) {
  try {
    localStorage.setItem(CORRUPT_KEY, JSON.stringify({ capturedAt: new Date().toISOString(), reason, raw }));
  } catch { /* no storage available */ }
}

export function loadState() {
  let raw = null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const decoded = decodeStoredState(raw);
    if (decoded.checksumValid) return decoded.state;
    rememberCorrupt(raw, 'checksum mismatch');
    const backup = loadBackupState();
    if (backup) {
      console.warn('[save] checksum mismatch; restored the last valid backup');
      return backup;
    }
    console.warn('[save] checksum mismatch; no valid backup, recovering normalized payload fields');
    return decoded.state;
  } catch (error) {
    if (raw) rememberCorrupt(raw, error?.message || String(error));
    const backup = loadBackupState();
    if (backup) {
      console.warn('[save] primary save unreadable; restored the last valid backup');
      return backup;
    }
    console.warn('Failed to load save:', error);
    return null;
  }
}

function decodeStoredState(raw) {
  const parsed = JSON.parse(raw);
  if (parsed?.format === 'zta-save' && parsed.payload) {
    const payloadText = JSON.stringify(parsed.payload);
    return {
      state: migrateAndNormalize(parsed.payload),
      checksumValid: parsed.checksum === checksum(payloadText),
    };
  }
  // Legacy v1-v7 saves were plain state objects. They migrate in memory and are
  // converted to a current envelope on the next save without deleting unknown fields.
  return { state: migrateAndNormalize(parsed), checksumValid: true };
}

function loadBackupState() {
  try {
    const raw = localStorage.getItem(BACKUP_KEY);
    if (!raw) return null;
    const decoded = decodeStoredState(raw);
    return decoded.checksumValid ? decoded.state : null;
  } catch {
    return null;
  }
}

export function saveState(state) {
  try {
    const envelope = envelopeFor(state);
    const serialized = JSON.stringify(envelope);
    if (serialized === lastSerialized) return true;
    const existing = localStorage.getItem(SAVE_KEY);
    if (existing && !localStorage.getItem(BACKUP_KEY)) localStorage.setItem(BACKUP_KEY, existing);
    localStorage.setItem(SAVE_KEY, serialized);
    lastSerialized = serialized;
    lastSavedAt = Date.now();
    return true;
  } catch (error) {
    console.warn('Failed to save:', error);
    return false;
  }
}

export function clearSave() {
  localStorage.removeItem(SAVE_KEY);
  localStorage.removeItem(BACKUP_KEY);
  localStorage.removeItem(CORRUPT_KEY);
  lastSerialized = '';
}
export function hasSave() { return !!localStorage.getItem(SAVE_KEY); }
export function saveDiagnostics() {
  return Object.freeze({
    schemaVersion: SAVE_SCHEMA_VERSION,
    hasSave: hasSave(),
    hasBackup: !!localStorage.getItem(BACKUP_KEY),
    hasCorruptCapture: !!localStorage.getItem(CORRUPT_KEY),
    lastSavedAt,
    saveKey: SAVE_KEY,
  });
}
