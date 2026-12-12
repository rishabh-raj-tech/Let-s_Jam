export const FOUNDERS_BY_LEVEL = {
  1: 'Mark Zuckerberg',
  2: 'Jeff Bezos',
  3: 'Mukesh Ambani',
  4: 'Jensen Huang',
  5: 'Elon Musk'
};

export const MAX_SCORE = 10000;
export const MIN_LEVEL = 1;
export const MAX_LEVEL = 5;

export function getCardRarity(levelReached, outcome) {
  if (outcome === 'won' && levelReached === 5) {
    return 'Legendary Gold';
  }
  const lostRarities = {
    1: 'None',
    2: 'Common',
    3: 'Normal',
    4: 'Unique',
    5: 'Rare'
  };
  return lostRarities[levelReached] ?? 'None';
}
