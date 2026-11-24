const { randomInt } = require('node:crypto');

const cards = [
  [1, 'Lionel Messi', 'FWD', 94, 'Argentina', 'messi.png'],
  [2, 'Cristiano Ronaldo', 'FWD', 92, 'Portugal', 'bicho.png'],
  [3, 'Erling Haaland', 'FWD', 91, 'Norway', 'haaland.png'],
  [4, 'Antoine Griezmann', 'FWD', 88, 'France', 'griezz.png'],
  [5, 'Shinji Okazaki', 'FWD', 78, 'Japan', 'okazaki.png'],
  [6, 'Keisuke Honda', 'MID', 84, 'Japan', 'honda.png'],
  [7, 'Shinji Kagawa', 'MID', 83, 'Japan', 'kagawa.png'],
  [8, 'Takashi Inui', 'MID', 79, 'Japan', 'inui.png'],
  [9, 'Genki Haraguchi', 'MID', 77, 'Japan', 'haraguchi.png'],
  [10, 'Makoto Hasebe', 'MID', 81, 'Japan', 'hasebe.png'],
  [11, 'Maya Yoshida', 'DEF', 80, 'Japan', 'yoshida.png'],
  [12, 'Gen Shoji', 'DEF', 76, 'Japan', 'shoji.png'],
  [13, 'Hiroki Sakai', 'DEF', 79, 'Japan', 'sakai.png'],
  [14, 'Yuto Nagatomo', 'DEF', 81, 'Japan', 'nagatomo.png'],
  [15, 'Nao Higa', 'DEF', 73, 'Japan', 'higa.png'],
  [16, 'Akira Mori (demo)', 'GK', 80, 'Japan', null],
  [17, 'Luca Rossi (demo)', 'GK', 84, 'Italy', null],
].map(([id, name, position, rating, nation, image]) => ({ id, name, position, rating, nation, image }));

const byId = new Map(cards.map(card => [card.id, card]));
const formations = ['4-4-2', '4-3-3', '4-5-1', '3-4-3', '3-5-2', '5-3-2'].map(id => {
  const [defenders, midfielders, forwards] = id.split('-').map(Number);
  return {
    id,
    slots: ['GK', ...Array(defenders).fill('DEF'), ...Array(midfielders).fill('MID'), ...Array(forwards).fill('FWD')],
  };
});

function validateSquad({ formationId, playerIds, captainId }) {
  const formation = formations.find(item => item.id === formationId);
  if (!formation || !Array.isArray(playerIds) || playerIds.length !== formation.slots.length ||
      new Set(playerIds).size !== playerIds.length || !playerIds.includes(captainId)) {
    return null;
  }

  const lineup = playerIds.map(id => byId.get(id));
  if (!lineup.every((card, index) => card?.position === formation.slots[index])) return null;

  return { formationId, playerIds, captainId };
}

function squadStats(squad) {
  const captain = byId.get(squad.captainId);
  const lineup = squad.playerIds.map(id => byId.get(id));
  const rating = Math.round(lineup.reduce((total, card) => total + card.rating, 0) / lineup.length);
  const links = lineup.filter(card => card.id !== captain.id && card.nation === captain.nation).length;
  return { rating, chemistry: links * 10 };
}

const opponents = [
  { name: 'Harbor Athletic', rating: 78 },
  { name: 'Northbridge FC', rating: 82 },
  { name: 'Summit United', rating: 86 },
];

function simulateMatch(squad) {
  const opponent = opponents[randomInt(opponents.length)];
  const { rating, chemistry } = squadStats(squad);
  const advantage = (rating + chemistry / 20 - opponent.rating) / 100;
  const goals = probability => {
    let total = 0;
    const threshold = Math.max(0.08, Math.min(0.72, probability)) * 1000;
    for (let shot = 0; shot < 6; shot += 1) {
      if (randomInt(1000) < threshold) total += 1;
    }
    return total;
  };
  const homeGoals = goals(0.28 + advantage);
  const awayGoals = goals(0.28 - advantage);
  return {
    opponent: opponent.name,
    formationId: squad.formationId,
    homeGoals,
    awayGoals,
    points: homeGoals > awayGoals ? 3 : homeGoals === awayGoals ? 1 : 0,
  };
}

module.exports = { cards, formations, validateSquad, squadStats, simulateMatch };
