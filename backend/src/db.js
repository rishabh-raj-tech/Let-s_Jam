import { createClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const isProduction = process.env.NODE_ENV === 'production';

const hasSupabaseConfig =
  Boolean(supabaseUrl) &&
  Boolean(supabaseKey) &&
  !supabaseUrl.includes('your-project-ref');

if (isProduction && !hasSupabaseConfig) {
  throw new Error(
    'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required in production.'
  );
}

export const storageMode = hasSupabaseConfig ? 'supabase' : 'local-fallback';

const supabase = hasSupabaseConfig
  ? createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false }
    })
  : null;

if (!hasSupabaseConfig) {
  console.warn(
    '[db] Supabase credentials not configured. Using in-memory local-fallback (development only).'
  );
}

// In-memory store used ONLY in local development when Supabase is not configured
const memoryStore = {
  players: new Map(),
  results: new Map(),
  challenges: new Map(),
  waitlist: new Map() // keyed by lowercase email
};

export const db = {
  async createPlayer({ name, session_id, photo_url }) {
    if (supabase) {
      const { data, error } = await supabase
        .from('players')
        .insert({ name, session_id, photo_url: photo_url || null })
        .select('id, name, session_id, photo_url, created_at')
        .single();
      if (error) throw error;
      return data;
    }

    const player = {
      id: crypto.randomUUID(),
      name,
      session_id,
      photo_url: photo_url || null,
      created_at: new Date().toISOString()
    };
    memoryStore.players.set(player.id, player);
    return player;
  },

  async createResult(record) {
    if (supabase) {
      const { data, error } = await supabase
        .from('game_results')
        .insert(record)
        .select(
          'id, player_id, player_name, level_reached, founder_reached, score, villains_defeated, outcome, card_rarity, created_at'
        )
        .single();
      if (error) throw error;
      return data;
    }

    const result = {
      id: crypto.randomUUID(),
      ...record,
      created_at: new Date().toISOString()
    };
    memoryStore.results.set(result.id, result);
    return result;
  },

  async getResultById(id) {
    if (supabase) {
      const { data, error } = await supabase
        .from('game_results')
        .select(
          'id, player_id, player_name, level_reached, founder_reached, score, villains_defeated, outcome, card_rarity, created_at'
        )
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return data;
    }

    return memoryStore.results.get(id) || null;
  },

  async createChallenge({ id, player_name, score, result_id }) {
    if (supabase) {
      const { data, error } = await supabase
        .from('challenges')
        .insert({ id, player_name, score, result_id: result_id || null })
        .select('id, player_name, score, result_id, created_at')
        .single();
      if (error) throw error;
      return data;
    }

    const challenge = {
      id,
      player_name,
      score,
      result_id: result_id || null,
      created_at: new Date().toISOString()
    };
    memoryStore.challenges.set(challenge.id, challenge);
    return challenge;
  },

  async getChallengeById(id) {
    if (supabase) {
      const { data, error } = await supabase
        .from('challenges')
        .select('id, player_name, score, result_id, created_at')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return data;
    }

    return memoryStore.challenges.get(id) || null;
  },

  async createWaitlistEntry({ name, email }) {
    if (supabase) {
      const { data, error } = await supabase
        .from('waitlist')
        .insert({ name, email })
        .select('id, name, email, created_at')
        .single();
      if (error) {
        if (error.code === '23505') {
          const conflict = new Error('Email already registered on waitlist');
          conflict.statusCode = 409;
          throw conflict;
        }
        throw error;
      }
      return data;
    }

    if (memoryStore.waitlist.has(email)) {
      const conflict = new Error('Email already registered on waitlist');
      conflict.statusCode = 409;
      throw conflict;
    }

    const entry = {
      id: crypto.randomUUID(),
      name,
      email,
      created_at: new Date().toISOString()
    };
    memoryStore.waitlist.set(email, entry);
    return entry;
  },

  async getLeaderboard(limit = 10) {
    if (supabase) {
      const { data, error } = await supabase
        .from('game_results')
        .select(
          'id, player_name, score, level_reached, founder_reached, card_rarity, created_at'
        )
        .order('score', { ascending: false })
        .order('created_at', { ascending: true })
        .limit(limit);
      if (error) throw error;
      return data;
    }

    return Array.from(memoryStore.results.values())
      .sort((a, b) => b.score - a.score || a.created_at.localeCompare(b.created_at))
      .slice(0, limit)
      .map(({ id, player_name, score, level_reached, founder_reached, card_rarity, created_at }) => ({
        id,
        player_name,
        score,
        level_reached,
        founder_reached,
        card_rarity,
        created_at
      }));
  }
};
