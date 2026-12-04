import { DEFAULT_PUNISHMENTS } from '../data/defaultPunishments';
import { Punishment, SpinLogEntry } from '../types';

const CUSTOM_PUNISHMENTS_KEY = 'ol-arkaden:custom-punishments:v1';
const DISABLED_DEFAULTS_KEY = 'ol-arkaden:disabled-defaults:v1';
const HISTORY_KEY = 'ol-arkaden:spin-history:v1';
const MAX_HISTORY_ENTRIES = 30;

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadAllPunishments(): Punishment[] {
  if (typeof window === 'undefined') return DEFAULT_PUNISHMENTS;

  const customRaw = safeParseJson<unknown>(
    window.localStorage.getItem(CUSTOM_PUNISHMENTS_KEY),
    []
  );
  const customList: Punishment[] = Array.isArray(customRaw)
    ? customRaw.filter(
        (item): item is Punishment =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as Punishment).id === 'string' &&
          typeof (item as Punishment).title === 'string' &&
          !(item as Punishment).isDefault
      )
    : [];

  const disabledRaw = safeParseJson<unknown>(
    window.localStorage.getItem(DISABLED_DEFAULTS_KEY),
    []
  );
  const disabledSet = new Set<string>(
    Array.isArray(disabledRaw)
      ? disabledRaw.filter((id): id is string => typeof id === 'string')
      : []
  );

  const defaultsWithState = DEFAULT_PUNISHMENTS.map((p) => ({
    ...p,
    active: !disabledSet.has(p.id),
  }));

  return [...customList, ...defaultsWithState];
}

export function persistPunishmentState(allPunishments: Punishment[]): void {
  if (typeof window === 'undefined') return;

  const customOnly = allPunishments.filter((p) => !p.isDefault);
  const disabledDefaultIds = allPunishments
    .filter((p) => p.isDefault && !p.active)
    .map((p) => p.id);

  window.localStorage.setItem(CUSTOM_PUNISHMENTS_KEY, JSON.stringify(customOnly));
  window.localStorage.setItem(DISABLED_DEFAULTS_KEY, JSON.stringify(disabledDefaultIds));
}

export function loadSpinHistory(): SpinLogEntry[] {
  if (typeof window === 'undefined') return [];

  const raw = safeParseJson<unknown>(window.localStorage.getItem(HISTORY_KEY), []);
  if (!Array.isArray(raw)) return [];

  return raw
    .filter(
      (entry): entry is SpinLogEntry =>
        Boolean(entry) &&
        typeof entry === 'object' &&
        typeof (entry as SpinLogEntry).id === 'string' &&
        typeof (entry as SpinLogEntry).punishmentTitle === 'string'
    )
    .slice(0, MAX_HISTORY_ENTRIES);
}

export function persistSpinHistory(history: SpinLogEntry[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(
    HISTORY_KEY,
    JSON.stringify(history.slice(0, MAX_HISTORY_ENTRIES))
  );
}
