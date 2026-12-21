export interface RankedScore {
  name: string;
  score: number;
  rank: number;
}

const MAX_BOARD_ID_LENGTH = 128;

export function sanitizeBoardId(raw: string | null | undefined): string {
  if (!raw) {
    return '';
  }
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, MAX_BOARD_ID_LENGTH);
}

export function generateBoardId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `board-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const scoreFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 4,
});

export function formatScore(score: number): string {
  return scoreFormatter.format(score);
}

export function getDisplayOrigin(): string {
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin;
  }
  return 'https://infamy.dev';
}
