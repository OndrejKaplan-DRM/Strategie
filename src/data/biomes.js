// Krajiny. zem = vrstvy povrchu z assets/zem (základ, druhá, krusta, skála, suť), mer = kolik polí zabere jedno opakování.
// soil a rock jsou jen pro minimapu, skala je barva balvanů, prach barva zvířeného prachu (obojí lineárně).
export const BIOMES = {
  plane: {
    name: 'Rudné pláně', zem: ['suma', 'sterk', 'bahno', 'skala', 'sut'], mer: [10, 5.5, 7, 7, 5], mossK: 1, crustK: 0.25,
    soil: ['#352b24', '#86715f'], rock: ['#221d19', '#5d5047'], trava: ['#2a2517', '#8a7446'], chrasti: ['#1d1611', '#5a4631'],
    skala: [0.105, 0.084, 0.066], prach: [0.31, 0.24, 0.165],
    water: { deep: '#0b2024', shallow: '#2d6a62', glow: 0, gloss: 1 },
  },
  sul: {
    name: 'Solné zrcadlo', zem: ['sul', 'utes', 'prach', 'utes', 'sut'], mer: [9, 7, 9, 8, 5], mossK: 0.55, crustK: 1,
    soil: ['#484745', '#a7a49f'], rock: ['#2e2d2b', '#6d6b66'], trava: ['#2c2c26', '#8d8a72'], chrasti: ['#201c1a', '#5d5548'],
    skala: [0.165, 0.16, 0.15], prach: [0.52, 0.5, 0.46],
    water: { deep: '#1a4a56', shallow: '#6fa39c', glow: 0, gloss: 1.6 },
  },
  kost: {
    name: 'Žebra', zem: ['koral', 'bahno', 'sterk', 'ruda', 'sut'], mer: [8, 6, 5.5, 8, 5], mossK: 0.85, crustK: 0.4,
    soil: ['#33221c', '#87604f'], rock: ['#22140f', '#573a2f'], trava: ['#2c1c1a', '#8a5e48'], chrasti: ['#20130f', '#5e3a2a'],
    skala: [0.125, 0.078, 0.06], prach: [0.33, 0.21, 0.155],
    water: { deep: '#1c0d1e', shallow: '#4a2446', glow: 0.15, gloss: 1 },
  },
  popel: {
    name: 'Kotel', zem: ['cedic', 'spalene', 'sterk', 'lava', 'sut'], mer: [7, 6, 5, 8, 5], mossK: 0.6, crustK: 0.7,
    soil: ['#1f1d1c', '#57504a'], rock: ['#131110', '#3a3532'], trava: ['#17130f', '#5a4630'], chrasti: ['#120e0c', '#41301f'],
    skala: [0.05, 0.043, 0.038], prach: [0.13, 0.115, 0.105],
    water: { deep: '#7a1c04', shallow: '#e8741c', glow: 1, gloss: 0.4 },
  },
};
