import { FINAL_CAMO, camos, starterCamoIds, type CamoId, type ChallengeCamoId } from "./camos";

/**
 * The visitor's unlocked camos, kept in localStorage. Read it with useSyncExternalStore:
 * the server and the first client render use `starterUnlocks`, then the stored set takes over.
 */

const storageKey = "camo-unlocks";
const camoIds = new Set<string>(camos.map((camo) => camo.id));
const isCamoId = (value: unknown): value is CamoId => typeof value === "string" && camoIds.has(value);

export const starterUnlocks: ReadonlySet<CamoId> = new Set(starterCamoIds);

let unlocked: ReadonlySet<CamoId> | null = null;
const listeners = new Set<() => void>();

function load(): ReadonlySet<CamoId> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    if (Array.isArray(stored)) return new Set([...starterCamoIds, ...stored.filter(isCamoId)]);
  } catch {
    // Storage blocked or the value is corrupt: start from the starters.
  }
  return starterUnlocks;
}

export function getUnlocks(): ReadonlySet<CamoId> {
  return (unlocked ??= load());
}

export function subscribeUnlocks(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Unlocks `id`, then the final camo if that completed the set. Returns what it newly unlocked, in order. */
export function unlockCamo(id: ChallengeCamoId): CamoId[] {
  const current = getUnlocks();
  if (current.has(id)) return [];

  const next = new Set(current).add(id);
  const fresh: CamoId[] = [id];
  if (camos.every((camo) => camo.id === FINAL_CAMO || next.has(camo.id))) {
    next.add(FINAL_CAMO);
    fresh.push(FINAL_CAMO);
  }

  unlocked = next;
  try {
    localStorage.setItem(storageKey, JSON.stringify([...next]));
  } catch {
    // Still unlocked for this visit.
  }
  for (const listener of listeners) listener();
  return fresh;
}

let visitCamo: CamoId | undefined;

/** A random unlocked camo, picked once per page load. */
export function getVisitCamo(): CamoId {
  if (!visitCamo) {
    const options = [...getUnlocks()];
    visitCamo = options[Math.floor(Math.random() * options.length)] ?? starterCamoIds[0];
  }
  return visitCamo;
}
