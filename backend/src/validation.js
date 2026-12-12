import { MAX_LEVEL, MAX_SCORE, MIN_LEVEL } from './constants.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

export function validatePlayer(body) {
  const details = [];
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 50) {
    details.push('name is required and must be 1-50 characters');
  }
  if (body?.photo_url !== undefined && body?.photo_url !== null && typeof body.photo_url !== 'string') {
    details.push('photo_url must be a string');
  }
  return { valid: details.length === 0, details, name };
}

export function validateResult(body) {
  const details = [];
  if (!isUuid(body?.player_id)) {
    details.push('player_id must be a valid UUID');
  }
  const playerName =
    typeof body?.player_name === 'string' ? body.player_name.trim() : '';
  if (!playerName || playerName.length > 50) {
    details.push('player_name is required and must be 1-50 characters');
  }
  if (
    !Number.isInteger(body?.level_reached) ||
    body.level_reached < MIN_LEVEL ||
    body.level_reached > MAX_LEVEL
  ) {
    details.push('level_reached must be an integer between 1 and 5');
  }
  if (
    !Number.isInteger(body?.score) ||
    body.score < 0 ||
    body.score > MAX_SCORE
  ) {
    details.push('score must be an integer between 0 and 10000');
  }
  if (
    !Number.isInteger(body?.villains_defeated) ||
    body.villains_defeated < 0 ||
    body.villains_defeated > MAX_LEVEL
  ) {
    details.push('villains_defeated must be an integer between 0 and 5');
  }
  if (body?.outcome !== 'won' && body?.outcome !== 'lost') {
    details.push('outcome must be "won" or "lost"');
  }
  return { valid: details.length === 0, details, playerName };
}

export function validateChallenge(body) {
  const details = [];
  const playerName =
    typeof body?.player_name === 'string' ? body.player_name.trim() : '';
  if (!playerName || playerName.length > 50) {
    details.push('player_name is required and must be 1-50 characters');
  }
  if (
    !Number.isInteger(body?.score) ||
    body.score < 0 ||
    body.score > MAX_SCORE
  ) {
    details.push('score must be an integer between 0 and 10000');
  }
  if (body?.result_id !== undefined && body?.result_id !== null && !isUuid(body.result_id)) {
    details.push('result_id must be a valid UUID');
  }
  return { valid: details.length === 0, details, playerName };
}

export function validateWaitlist(body) {
  const details = [];
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email =
    typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!name || name.length > 100) {
    details.push('name is required and must be 1-100 characters');
  }
  if (!email || email.length > 255 || !EMAIL_REGEX.test(email)) {
    details.push('email must be a valid email address');
  }
  return { valid: details.length === 0, details, name, email };
}
