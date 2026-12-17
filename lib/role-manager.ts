import type {
  RoleAssignmentMap,
  RoleConfig,
  RoleDefinition,
  RoleType,
  Player,
} from '@/types/game';
import { shuffleArray } from './randomizer';

export const ROLE_ORDER: RoleType[] = [
  'King',
  'Queen',
  'Minister',
  'Soldier',
  'Police',
  'Thief',
];

export const ROLES: Record<RoleType, RoleDefinition> = {
  King: {
    type: 'King',
    label: 'King',
    points: 2000,
    required: false,
    allowMultiple: false,
    maxDefault: 1,
    tagline: 'Sovereign of the Realm',
    description:
      'Commands the highest standing in the court. Earns 2,000 points every round.',
  },
  Queen: {
    type: 'Queen',
    label: 'Queen',
    points: 1000,
    required: false,
    allowMultiple: false,
    maxDefault: 1,
    tagline: 'Crown Consort',
    description:
      'Holds royal prestige second only to the King. Earns 1,000 points every round.',
  },
  Minister: {
    type: 'Minister',
    label: 'Minister',
    points: 750,
    required: false,
    allowMultiple: false,
    maxDefault: 1,
    tagline: 'Grand Vizier',
    description:
      'Keeper of royal counsel and statecraft. Earns 750 points every round.',
  },
  Soldier: {
    type: 'Soldier',
    label: 'Soldier',
    points: 500,
    required: false,
    allowMultiple: true,
    maxDefault: 1,
    tagline: 'Royal Guard',
    description:
      'Protects the palace gates. Earns 500 points every round. Multiple Soldiers unlock for 7+ players.',
  },
  Police: {
    type: 'Police',
    label: 'Police',
    points: 100,
    required: true,
    allowMultiple: false,
    maxDefault: 1,
    tagline: 'Chief Investigator',
    description:
      'Must identify the Thief after roles are revealed. Earns 100 points if right, 0 if wrong.',
  },
  Thief: {
    type: 'Thief',
    label: 'Thief',
    points: 0,
    required: true,
    allowMultiple: false,
    maxDefault: 1,
    tagline: 'Shadow Intruder',
    description:
      'Hides among the court. Earns 0 points if caught, or steals the Police’s 100 points if undetected.',
  },
};

export function createDefaultRoleConfig(playerCount: number): RoleConfig {
  // Always keep Police (1), Thief (1), and by default 1 Soldier.
  // Enable King/Queen/Minister progressively up to playerCount.
  if (playerCount <= 3) {
    return {
      King: false,
      Queen: false,
      Minister: false,
      Soldier: true,
      soldierCount: 1,
      Police: true,
      Thief: true,
    };
  }
  if (playerCount === 4) {
    return {
      King: true,
      Queen: false,
      Minister: false,
      Soldier: true,
      soldierCount: 1,
      Police: true,
      Thief: true,
    };
  }
  if (playerCount === 5) {
    return {
      King: true,
      Queen: true,
      Minister: false,
      Soldier: true,
      soldierCount: 1,
      Police: true,
      Thief: true,
    };
  }
  return {
    King: true,
    Queen: true,
    Minister: true,
    Soldier: true,
    soldierCount: 1,
    Police: true,
    Thief: true,
  };
}

export function canAllowMultipleSoldiers(playerCount: number): boolean {
  // 6 unique roles exist (King, Queen, Minister, Soldier, Police, Thief).
  // For 7+ players, duplicate Soldiers are required so role count can equal playerCount.
  return playerCount >= 7;
}

export function getMaxSoldiers(playerCount: number): number {
  if (!canAllowMultipleSoldiers(playerCount)) {
    return 1;
  }
  return Math.max(1, playerCount - 2);
}

export function getSelectedRoleCount(config: RoleConfig): number {
  let count = 2; // Police + Thief are permanently enabled
  if (config.King) count += 1;
  if (config.Queen) count += 1;
  if (config.Minister) count += 1;
  if (config.Soldier) count += Math.max(1, config.soldierCount);
  return count;
}

export interface RoleValidationResult {
  valid: boolean;
  totalPlayers: number;
  selectedRoles: number;
  remainingSlots: number;
  errors: string[];
}

export function validateRoleConfig(
  config: RoleConfig,
  playerCount: number
): RoleValidationResult {
  const errors: string[] = [];

  if (playerCount < 3) {
    errors.push('At least 3 players are required.');
  }

  if (!config.Police || !config.Thief) {
    errors.push('Police and Thief must always be enabled.');
  }

  if (config.Soldier) {
    if (config.soldierCount < 1) {
      errors.push('Soldier quantity must be at least 1 when enabled.');
    }
    const maxSoldiers = getMaxSoldiers(playerCount);
    if (config.soldierCount > maxSoldiers) {
      errors.push(
        canAllowMultipleSoldiers(playerCount)
          ? `Maximum ${maxSoldiers} Soldiers allowed for ${playerCount} players.`
          : 'Duplicate Soldiers are only allowed when playing with 7 or more players.'
      );
    }
  }

  const selectedRoles = getSelectedRoleCount(config);
  const remainingSlots = playerCount - selectedRoles;

  if (remainingSlots > 0) {
    errors.push(
      `Select ${remainingSlots} more role${remainingSlots === 1 ? '' : 's'} to match ${playerCount} players.`
    );
  } else if (remainingSlots < 0) {
    const excess = Math.abs(remainingSlots);
    errors.push(
      `Remove ${excess} role${excess === 1 ? '' : 's'} to match ${playerCount} players.`
    );
  }

  return {
    valid: errors.length === 0,
    totalPlayers: playerCount,
    selectedRoles,
    remainingSlots,
    errors,
  };
}

export function buildRoleDeck(config: RoleConfig): RoleType[] {
  const deck: RoleType[] = ['Police', 'Thief'];
  if (config.King) deck.push('King');
  if (config.Queen) deck.push('Queen');
  if (config.Minister) deck.push('Minister');
  if (config.Soldier) {
    const count = Math.max(1, config.soldierCount);
    for (let i = 0; i < count; i += 1) {
      deck.push('Soldier');
    }
  }
  return deck;
}

export function assignRolesRandomly(
  players: readonly Player[],
  config: RoleConfig
): RoleAssignmentMap {
  const validation = validateRoleConfig(config, players.length);
  if (!validation.valid) {
    throw new Error(validation.errors[0] ?? 'Invalid role configuration.');
  }

  const deck = shuffleArray(buildRoleDeck(config));
  // Also shuffle player order before pairing for double entropy
  const shuffledPlayers = shuffleArray(players);
  const assignments: RoleAssignmentMap = {};

  shuffledPlayers.forEach((player, idx) => {
    assignments[player.id] = deck[idx];
  });

  return assignments;
}
