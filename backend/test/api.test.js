import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

let server;
let baseUrl;

before(async () => {
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

async function request(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const body = await res.json();
  return { status: res.status, body };
}

describe("Let's Jam Backend API", () => {
  let playerId;
  let resultId;
  let challengeId;

  it('GET /api/health returns ok', async () => {
    const { status, body } = await request('/api/health');
    assert.equal(status, 200);
    assert.equal(body.status, 'ok');
    assert.equal(body.storage, 'local-fallback');
  });

  it('POST /api/players creates a guest player', async () => {
    const { status, body } = await request('/api/players', {
      method: 'POST',
      body: JSON.stringify({ name: 'Aditya', photo_url: 'https://example.com/a.jpg' })
    });
    assert.equal(status, 201);
    assert.ok(body.id);
    assert.ok(body.session_id);
    assert.equal(body.name, 'Aditya');
    playerId = body.id;
  });

  it('POST /api/results validates score range', async () => {
    const { status } = await request('/api/results', {
      method: 'POST',
      body: JSON.stringify({
        player_id: playerId,
        player_name: 'Aditya',
        level_reached: 5,
        score: 15000,
        villains_defeated: 5,
        outcome: 'won'
      })
    });
    assert.equal(status, 400);
  });

  it('POST /api/results saves winning level 5 as Legendary Gold', async () => {
    const { status, body } = await request('/api/results', {
      method: 'POST',
      body: JSON.stringify({
        player_id: playerId,
        player_name: 'Aditya',
        level_reached: 5,
        score: 9200,
        villains_defeated: 5,
        outcome: 'won'
      })
    });
    assert.equal(status, 201);
    assert.equal(body.card_rarity, 'Legendary Gold');
    assert.equal(body.founder_reached, 'Elon Musk');
    resultId = body.id;
  });

  it('GET /api/results/:id retrieves power card data', async () => {
    const { status, body } = await request(`/api/results/${resultId}`);
    assert.equal(status, 200);
    assert.equal(body.id, resultId);
    assert.equal(body.card_rarity, 'Legendary Gold');
  });

  it('POST /api/challenges and GET /api/challenges/:id work', async () => {
    const created = await request('/api/challenges', {
      method: 'POST',
      body: JSON.stringify({ player_name: 'Aditya', score: 9200, result_id: resultId })
    });
    assert.equal(created.status, 201);
    assert.ok(created.body.id.startsWith('jam-'));
    challengeId = created.body.id;

    const fetched = await request(`/api/challenges/${challengeId}`);
    assert.equal(fetched.status, 200);
    assert.equal(fetched.body.score, 9200);
  });

  it('POST /api/waitlist registers and blocks duplicate emails', async () => {
    const first = await request('/api/waitlist', {
      method: 'POST',
      body: JSON.stringify({ name: 'Aditya', email: 'Aditya@Example.com' })
    });
    assert.equal(first.status, 201);
    assert.equal(first.body.email, 'aditya@example.com');

    const dup = await request('/api/waitlist', {
      method: 'POST',
      body: JSON.stringify({ name: 'Aditya', email: 'aditya@example.com' })
    });
    assert.equal(dup.status, 409);
  });

  it('GET /api/leaderboard returns top scores', async () => {
    const { status, body } = await request('/api/leaderboard?limit=5');
    assert.equal(status, 200);
    assert.ok(Array.isArray(body.entries));
    assert.equal(body.entries[0].score, 9200);
  });
});
