import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import { FOUNDERS_BY_LEVEL, getCardRarity } from './constants.js';
import { db, storageMode } from './db.js';
import {
  isUuid,
  validateChallenge,
  validatePlayer,
  validateResult,
  validateWaitlist
} from './validation.js';

export function createApp() {
  const app = express();

  const allowedOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        // Allow requests without Origin (mobile in-app browsers, curl, server-to-server)
        if (!origin) return callback(null, true);
        if (allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
      },
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization']
    })
  );

  // Support mobile photo data URLs up to 2MB while keeping payloads lightweight
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      storage: storageMode,
      timestamp: new Date().toISOString()
    });
  });

  app.post('/api/players', async (req, res, next) => {
    try {
      const { valid, details, name } = validatePlayer(req.body);
      if (!valid) {
        return res.status(400).json({ error: 'Validation error', details });
      }
      const sessionId =
        typeof req.body?.session_id === 'string' && req.body.session_id.trim()
          ? req.body.session_id.trim()
          : crypto.randomUUID();

      const player = await db.createPlayer({
        name,
        session_id: sessionId,
        photo_url: req.body?.photo_url || null
      });
      return res.status(201).json(player);
    } catch (err) {
      return next(err);
    }
  });

  app.post('/api/results', async (req, res, next) => {
    try {
      const { valid, details, playerName } = validateResult(req.body);
      if (!valid) {
        return res.status(400).json({ error: 'Validation error', details });
      }

      const { player_id, level_reached, score, villains_defeated, outcome } =
        req.body;
      const founderReached =
        typeof req.body?.founder_reached === 'string' &&
        req.body.founder_reached.trim()
          ? req.body.founder_reached.trim()
          : FOUNDERS_BY_LEVEL[level_reached];

      const cardRarity = getCardRarity(level_reached, outcome);

      const result = await db.createResult({
        player_id,
        player_name: playerName,
        level_reached,
        founder_reached: founderReached,
        score,
        villains_defeated,
        outcome,
        card_rarity: cardRarity
      });
      return res.status(201).json(result);
    } catch (err) {
      return next(err);
    }
  });

  app.get('/api/results/:id', async (req, res, next) => {
    try {
      if (!isUuid(req.params.id)) {
        return res.status(404).json({ error: 'Result not found' });
      }
      const result = await db.getResultById(req.params.id);
      if (!result) {
        return res.status(404).json({ error: 'Result not found' });
      }
      return res.json(result);
    } catch (err) {
      return next(err);
    }
  });

  app.post('/api/challenges', async (req, res, next) => {
    try {
      const { valid, details, playerName } = validateChallenge(req.body);
      if (!valid) {
        return res.status(400).json({ error: 'Validation error', details });
      }

      const shortCode = crypto.randomBytes(4).toString('hex');
      const challenge = await db.createChallenge({
        id: `jam-${shortCode}`,
        player_name: playerName,
        score: req.body.score,
        result_id: req.body.result_id || null
      });
      return res.status(201).json(challenge);
    } catch (err) {
      return next(err);
    }
  });

  app.get('/api/challenges/:id', async (req, res, next) => {
    try {
      const challenge = await db.getChallengeById(req.params.id);
      if (!challenge) {
        return res.status(404).json({ error: 'Challenge not found' });
      }
      return res.json(challenge);
    } catch (err) {
      return next(err);
    }
  });

  app.post('/api/waitlist', async (req, res, next) => {
    try {
      const { valid, details, name, email } = validateWaitlist(req.body);
      if (!valid) {
        return res.status(400).json({ error: 'Validation error', details });
      }

      const entry = await db.createWaitlistEntry({ name, email });
      return res.status(201).json(entry);
    } catch (err) {
      return next(err);
    }
  });

  app.get('/api/leaderboard', async (req, res, next) => {
    try {
      const rawLimit = Number.parseInt(req.query.limit, 10);
      const limit = Number.isInteger(rawLimit)
        ? Math.min(Math.max(rawLimit, 1), 50)
        : 10;
      const entries = await db.getLeaderboard(limit);
      return res.json({ entries });
    } catch (err) {
      return next(err);
    }
  });

  // Error handler
  app.use((err, req, res, next) => {
    if (err.message === 'Origin not allowed by CORS') {
      return res.status(403).json({ error: err.message });
    }
    const status = err.statusCode || 500;
    if (status >= 500) {
      console.error('[server error]', err);
    }
    return res.status(status).json({
      error: status >= 500 ? 'Internal server error' : err.message
    });
  });

  return app;
}
