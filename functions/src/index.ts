import { initializeApp } from 'firebase-admin/app';
import { getDatabase } from 'firebase-admin/database';
import { setGlobalOptions } from 'firebase-functions/v2';
import { onValueCreated } from 'firebase-functions/v2/database';
import { onRequest } from 'firebase-functions/v2/https';
import * as logger from 'firebase-functions/logger';
import {
  MAXIMUM_PLAYERS_ON_HIGHSCORE_BOARD,
  ScoresMap,
  buildRankedScores,
  computePruneUpdates,
  extractParam,
  parseScore,
  serializeScoresToXml,
  validateBoardId,
  validatePlayerName,
} from './scoring.js';

initializeApp();
setGlobalOptions({
  region: 'us-central1',
  serviceAccount: 'infamy-fn-v2-runtime@',
});

const UUID_LENGTH = 36;

export const getScoreboard = onRequest({ cors: true }, async (req, res) => {
  const rawId = extractParam(req.query as Record<string, unknown>, req.body, 'id');
  if (!rawId) {
    res.status(404).send('No Board Specified');
    return;
  }

  const id = validateBoardId(rawId);
  if (!id) {
    res.status(400).send('Invalid Board ID');
    return;
  }

  try {
    const boardRef = getDatabase().ref(`/boards/${id}`);
    const snapshot = await boardRef.once('value');
    const currentBoard = snapshot.val();

    if (currentBoard !== null) {
      res.status(200).json(currentBoard);
      return;
    }

    if (id.length !== UUID_LENGTH) {
      res.status(404).send('Board Not Found');
      return;
    }

    const newBoard = { created: Date.now() };
    await boardRef.set(newBoard);
    res.status(200).json(newBoard);
  } catch (err) {
    logger.error('Failed to fetch scoreboard', { id, err });
    res.status(500).send('Internal Server Error');
  }
});

export const addHighScore = onRequest({ cors: true }, async (req, res) => {
  const query = req.query as Record<string, unknown>;
  const body = req.body as Record<string, unknown> | undefined;

  const id = validateBoardId(extractParam(query, body, 'id'));
  if (!id) {
    res.status(400).send('Invalid or Missing Board ID');
    return;
  }

  const name = validatePlayerName(extractParam(query, body, 'name'));
  if (!name) {
    res.status(400).send('Invalid or Missing Player Name');
    return;
  }

  const score = parseScore(extractParam(query, body, 'score'));
  if (score === null) {
    res.status(400).send('Invalid or Missing Score');
    return;
  }

  try {
    const scoreRef = getDatabase().ref(`/boards/${id}/scores/${name}`);
    await scoreRef.transaction((current: number | null) => {
      if (current === null || score > current) {
        return score;
      }
      return undefined;
    });
    res.status(200).send('OK');
  } catch (err) {
    logger.error('Failed to add high score', { id, name, err });
    res.status(500).send('Unspecified Error');
  }
});

export const removeHighScore = onRequest({ cors: true }, async (req, res) => {
  const query = req.query as Record<string, unknown>;
  const body = req.body as Record<string, unknown> | undefined;

  const id = validateBoardId(extractParam(query, body, 'id'));
  if (!id) {
    res.status(400).send('Invalid or Missing Board ID');
    return;
  }

  const name = validatePlayerName(extractParam(query, body, 'name'));
  if (!name) {
    res.status(400).send('Invalid or Missing Player Name');
    return;
  }

  try {
    await getDatabase().ref(`/boards/${id}/scores/${name}`).remove();
    res.status(200).send('OK');
  } catch (err) {
    logger.error('Failed to remove high score', { id, name, err });
    res.status(500).send('Unspecified Error');
  }
});

export const resetHighScore = onRequest({ cors: true }, async (req, res) => {
  const query = req.query as Record<string, unknown>;
  const body = req.body as Record<string, unknown> | undefined;

  const id = validateBoardId(extractParam(query, body, 'id'));
  if (!id) {
    res.status(400).send('Invalid or Missing Board ID');
    return;
  }

  try {
    await getDatabase().ref(`/boards/${id}/scores`).remove();
    res.status(200).send('OK');
  } catch (err) {
    logger.error('Failed to reset high score board', { id, err });
    res.status(500).send('Unspecified Error');
  }
});

export const exportJson = onRequest({ cors: true }, async (req, res) => {
  const rawId = extractParam(req.query as Record<string, unknown>, req.body, 'id');
  if (!rawId) {
    res.status(404).send('No Board Specified');
    return;
  }

  const id = validateBoardId(rawId);
  if (!id) {
    res.status(400).send('Invalid Board ID');
    return;
  }

  try {
    const snapshot = await getDatabase().ref(`/boards/${id}/scores`).once('value');
    const ranked = buildRankedScores(snapshot.val() as ScoresMap | null);
    res.status(200).json(ranked);
  } catch (err) {
    logger.error('Failed to export JSON scoreboard', { id, err });
    res.status(500).send('Internal Server Error');
  }
});

export const exportXml = onRequest({ cors: true }, async (req, res) => {
  const rawId = extractParam(req.query as Record<string, unknown>, req.body, 'id');
  if (!rawId) {
    res.status(404).send('No Board Specified');
    return;
  }

  const id = validateBoardId(rawId);
  if (!id) {
    res.status(400).send('Invalid Board ID');
    return;
  }

  try {
    const snapshot = await getDatabase().ref(`/boards/${id}/scores`).once('value');
    const ranked = buildRankedScores(snapshot.val() as ScoresMap | null);
    const xml = serializeScoresToXml(ranked);
    res.set('Content-Type', 'text/xml; charset=utf-8').status(200).send(xml);
  } catch (err) {
    logger.error('Failed to export XML scoreboard', { id, err });
    res.status(500).send('Internal Server Error');
  }
});

export const pruneScoreboardOnCreate = onValueCreated(
  '/boards/{boardid}/scores/{newplayer}',
  async (event) => {
    const { boardid } = event.params;
    const scoresRef = getDatabase().ref(`/boards/${boardid}/scores`);
    const snapshot = await scoresRef.once('value');
    const updates = computePruneUpdates(
      snapshot.val() as ScoresMap | null,
      MAXIMUM_PLAYERS_ON_HIGHSCORE_BOARD,
    );

    if (!updates) {
      return;
    }

    await scoresRef.update(updates);
  },
);
