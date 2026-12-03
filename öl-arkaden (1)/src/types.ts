export type PunishmentCategory = 'ol' | 'spel';

export interface Punishment {
  id: string;
  title: string;
  description: string;
  category: PunishmentCategory;
  intensity: string;
  author: string;
  isDefault: boolean;
  isDeathPenalty?: boolean;
  active: boolean;
  createdAt: string;
}

export interface SpinLogEntry {
  id: string;
  playerName: string;
  punishmentId: string;
  punishmentTitle: string;
  category: PunishmentCategory;
  intensity: string;
  isDeathPenalty?: boolean;
  timestamp: string;
}
