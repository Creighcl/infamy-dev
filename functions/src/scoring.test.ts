import { describe, expect, it } from 'vitest';
import {
  buildRankedScores,
  computePruneUpdates,
  escapeXmlAttr,
  extractParam,
  parseScore,
  serializeScoresToXml,
  validateBoardId,
  validatePlayerName,
} from './scoring.js';

describe('validateBoardId', () => {
  it('accepts valid alphanumeric, dash, and underscore ids', () => {
    expect(validateBoardId('bjorn-to-dance')).toBe('bjorn-to-dance');
    expect(validateBoardId('  my_board_123  ')).toBe('my_board_123');
    expect(validateBoardId('550e8400-e29b-41d4-a716-446655440000')).toBe(
      '550e8400-e29b-41d4-a716-446655440000',
    );
  });

  it('rejects empty, overly long, or path-traversal ids', () => {
    expect(validateBoardId(undefined)).toBeNull();
    expect(validateBoardId('')).toBeNull();
    expect(validateBoardId('   ')).toBeNull();
    expect(validateBoardId('../other')).toBeNull();
    expect(validateBoardId('foo/bar')).toBeNull();
    expect(validateBoardId('foo.bar')).toBeNull();
    expect(validateBoardId('a'.repeat(129))).toBeNull();
  });
});

describe('validatePlayerName', () => {
  it('accepts normal player names including spaces and punctuation', () => {
    expect(validatePlayerName('Mario')).toBe('Mario');
    expect(validatePlayerName('  Player One! ')).toBe('Player One!');
  });

  it('rejects RTDB forbidden characters and empty values', () => {
    expect(validatePlayerName(undefined)).toBeNull();
    expect(validatePlayerName('   ')).toBeNull();
    expect(validatePlayerName('bad.name')).toBeNull();
    expect(validatePlayerName('bad/name')).toBeNull();
    expect(validatePlayerName('bad$name')).toBeNull();
    expect(validatePlayerName('bad#name')).toBeNull();
    expect(validatePlayerName('bad[name]')).toBeNull();
    expect(validatePlayerName('a'.repeat(65))).toBeNull();
  });
});

describe('parseScore', () => {
  it('parses integers, decimals, zero, and negative numbers', () => {
    expect(parseScore('100')).toBe(100);
    expect(parseScore('0')).toBe(0);
    expect(parseScore('-42.5')).toBe(-42.5);
    expect(parseScore(' 3.14 ')).toBe(3.14);
  });

  it('rejects missing, NaN, and infinite values', () => {
    expect(parseScore(undefined)).toBeNull();
    expect(parseScore('')).toBeNull();
    expect(parseScore('   ')).toBeNull();
    expect(parseScore('abc')).toBeNull();
    expect(parseScore('Infinity')).toBeNull();
    expect(parseScore('NaN')).toBeNull();
  });
});

describe('extractParam', () => {
  it('prefers query string and falls back to body', () => {
    expect(extractParam({ id: 'from-query' }, { id: 'from-body' }, 'id')).toBe('from-query');
    expect(extractParam({}, { score: 42 }, 'score')).toBe('42');
    expect(extractParam(undefined, undefined, 'id')).toBeUndefined();
  });
});

describe('buildRankedScores', () => {
  it('returns empty array for null or empty input', () => {
    expect(buildRankedScores(null)).toEqual([]);
    expect(buildRankedScores({})).toEqual([]);
  });

  it('sorts descending with dense ranking (1, 2, 2, 3) and deterministic tie-breaking', () => {
    const result = buildRankedScores({
      Luigi: 200,
      Mario: 300,
      Bowser: 200,
      Toad: 0,
      Wario: -10,
    });

    expect(result).toEqual([
      { name: 'Mario', score: 300, rank: 1 },
      { name: 'Bowser', score: 200, rank: 2 },
      { name: 'Luigi', score: 200, rank: 2 },
      { name: 'Toad', score: 0, rank: 3 },
      { name: 'Wario', score: -10, rank: 4 },
    ]);
  });
});

describe('serializeScoresToXml', () => {
  it('serializes empty boards cleanly', () => {
    expect(serializeScoresToXml([])).toBe(
      '<?xml version="1.0" encoding="utf-8"?><highscores></highscores>',
    );
  });

  it('escapes XML special characters in player names', () => {
    expect(escapeXmlAttr('A&B <"C"> \'D\'')).toBe('A&amp;B &lt;&quot;C&quot;&gt; &apos;D&apos;');
    const xml = serializeScoresToXml([
      { name: 'Tom & "Jerry" <1>', score: 500, rank: 1 },
    ]);
    expect(xml).toBe(
      '<?xml version="1.0" encoding="utf-8"?><highscores><player name="Tom &amp; &quot;Jerry&quot; &lt;1&gt;" score="500" rank="1"/></highscores>',
    );
  });
});

describe('computePruneUpdates', () => {
  it('returns null when player count is within the limit', () => {
    expect(computePruneUpdates({ a: 10, b: 20 }, 2)).toBeNull();
    expect(computePruneUpdates(null, 2)).toBeNull();
  });

  it('drops players strictly below the cutoff score while keeping ties at cutoff', () => {
    const updates = computePruneUpdates(
      {
        p1: 100,
        p2: 80,
        p3: 80,
        p4: 50,
        p5: 10,
      },
      2,
    );

    expect(updates).toEqual({
      p4: null,
      p5: null,
    });
  });

  it('returns null if all players tie at or above cutoff', () => {
    expect(computePruneUpdates({ a: 10, b: 10, c: 10 }, 2)).toBeNull();
  });
});
