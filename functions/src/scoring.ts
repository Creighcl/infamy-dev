export const MAXIMUM_PLAYERS_ON_HIGHSCORE_BOARD = 100;
export const MAX_BOARD_ID_LENGTH = 128;
export const MAX_PLAYER_NAME_LENGTH = 64;

const BOARD_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
// Firebase Realtime Database forbids ., $, #, [, ], /, and ASCII control chars in keys.
const INVALID_RTDB_KEY_CHARS = /[.#$[\]/]/;

function hasAsciiControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
}

export interface RankedScore {
  name: string;
  score: number;
  rank: number;
}

export type ScoresMap = Record<string, number>;

export function extractParam(
  query: Record<string, unknown> | undefined,
  body: Record<string, unknown> | undefined,
  key: string,
): string | undefined {
  const queryVal = query?.[key];
  if (typeof queryVal === 'string') {
    return queryVal;
  }
  const bodyVal = body?.[key];
  if (typeof bodyVal === 'string' || typeof bodyVal === 'number') {
    return String(bodyVal);
  }
  return undefined;
}

export function validateBoardId(rawId: string | undefined): string | null {
  if (!rawId) {
    return null;
  }
  const trimmed = rawId.trim();
  if (
    trimmed.length === 0 ||
    trimmed.length > MAX_BOARD_ID_LENGTH ||
    !BOARD_ID_PATTERN.test(trimmed)
  ) {
    return null;
  }
  return trimmed;
}

export function validatePlayerName(rawName: string | undefined): string | null {
  if (!rawName) {
    return null;
  }
  const trimmed = rawName.trim();
  if (
    trimmed.length === 0 ||
    trimmed.length > MAX_PLAYER_NAME_LENGTH ||
    INVALID_RTDB_KEY_CHARS.test(trimmed) ||
    hasAsciiControlChar(trimmed)
  ) {
    return null;
  }
  return trimmed;
}

export function parseScore(rawScore: string | undefined): number | null {
  if (rawScore === undefined) {
    return null;
  }
  const trimmed = rawScore.trim();
  if (trimmed.length === 0) {
    return null;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  return parsed;
}

/**
 * Ranks scores descending using dense ranking (1, 2, 2, 3), with deterministic
 * alphabetical tie-breaking by player name.
 */
export function buildRankedScores(scoresMap: ScoresMap | null | undefined): RankedScore[] {
  if (!scoresMap) {
    return [];
  }

  const entries = Object.entries(scoresMap)
    .filter(([, score]) => typeof score === 'number' && Number.isFinite(score))
    .map(([name, score]) => ({ name, score }));

  entries.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return a.name.localeCompare(b.name);
  });

  let currentRank = 0;
  let previousScore: number | undefined;

  return entries.map((entry) => {
    if (previousScore === undefined || entry.score !== previousScore) {
      currentRank += 1;
      previousScore = entry.score;
    }
    return {
      name: entry.name,
      score: entry.score,
      rank: currentRank,
    };
  });
}

export function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function serializeScoresToXml(scores: RankedScore[]): string {
  const header = '<?xml version="1.0" encoding="utf-8"?>';
  if (scores.length === 0) {
    return `${header}<highscores></highscores>`;
  }

  const players = scores
    .map(
      ({ name, score, rank }) =>
        `<player name="${escapeXmlAttr(name)}" score="${score}" rank="${rank}"/>`,
    )
    .join('');

  return `${header}<highscores>${players}</highscores>`;
}

/**
 * Computes the RTDB multi-path update object (setting pruned player keys to null)
 * to keep the top `maxPlayers` players (preserving ties at the cutoff score).
 */
export function computePruneUpdates(
  scoresMap: ScoresMap | null | undefined,
  maxPlayers: number = MAXIMUM_PLAYERS_ON_HIGHSCORE_BOARD,
): Record<string, null> | null {
  if (!scoresMap) {
    return null;
  }

  const entries = Object.entries(scoresMap)
    .filter(([, score]) => typeof score === 'number' && Number.isFinite(score))
    .map(([name, score]) => ({ name, score }));

  if (entries.length <= maxPlayers) {
    return null;
  }

  entries.sort((a, b) => b.score - a.score);
  const cutoffScore = entries[maxPlayers - 1].score;
  const toDrop = entries.filter((entry) => entry.score < cutoffScore);

  if (toDrop.length === 0) {
    return null;
  }

  const updates: Record<string, null> = {};
  for (const { name } of toDrop) {
    updates[name] = null;
  }
  return updates;
}
