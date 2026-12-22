// Barvy krajin. c = [tmavá, světlá] barva vrstvy: hlína, porost, skála, krusta.
export const BIOMES = {
  jantar: { name: 'Jantarové pláně', zem: ['hlina', 'sterk', 'spalene', 'skala', 'sut'], mer: [13, 5.5, 6, 7, 5], soil: ['#33271f', '#8c6d50'], moss: ['#23291a', '#7f7c42'], rock: ['#352c2c', '#9a8374'], crust: ['#5a4a36', '#b99c6c'], mossK: 1.0, crustK: 0.25,
    water: { deep: '#0b2024', shallow: '#2d6a62', glow: 0, gloss: 1 }, flora: ['slunecnice', 'rakos', 'kapradi'], fog: '#0a0c12', blade: ['#46551f', '#b9a94f'], petal: ['#7a8cff', '#f1ecff'] },
  sul: { name: 'Solné zrcadlo', zem: ['prach', 'sul', 'regolit', 'utes', 'sut'], mer: [9, 8, 7, 8, 5], soil: ['#45414a', '#a39892'], moss: ['#2f3d40', '#7f9f96'], rock: ['#3a3844', '#9c95a0'], crust: ['#8a848c', '#d9d0c8'], mossK: 0.55, crustK: 1.0,
    water: { deep: '#1a4a56', shallow: '#9fd8cf', glow: 0, gloss: 1.6 }, flora: ['kristalka', 'rakos', 'slunecnice'], fog: '#0b0d14', blade: ['#5f7f7c', '#d6e6d2'], petal: ['#ff7fae', '#ffd3df'] },
  kost: { name: 'Žebra', zem: ['koral', 'bahno', 'sterk', 'ruda', 'sut'], mer: [8, 6, 5.5, 8, 5], soil: ['#2c2129', '#7a5f5c'], moss: ['#34202c', '#8d5a6c'], rock: ['#2d2530', '#94808a'], crust: ['#5c4d4a', '#bda98f'], mossK: 0.85, crustK: 0.4,
    water: { deep: '#1c0d1e', shallow: '#5a2a56', glow: 0.15, gloss: 1 }, flora: ['kapradi', 'slunecnice', 'rakos'], fog: '#0c0810', blade: ['#6a2f52', '#d97fa2'], petal: ['#7fe3ff', '#d6f6ff'] },
  popel: { name: 'Kotel', zem: ['cedic', 'spalene', 'sterk', 'lava', 'sut'], mer: [7, 6, 5, 8, 5], soil: ['#211f22', '#625a57'], moss: ['#2e1c18', '#7a4433'], rock: ['#1f1d21', '#756a6a'], crust: ['#2e2a28', '#8f8074'], mossK: 0.6, crustK: 0.7,
    water: { deep: '#7a1c04', shallow: '#ff8a22', glow: 1, gloss: 0.4 }, flora: ['rakos', 'kapradi', 'slunecnice'], fog: '#0c0808', blade: ['#54211a', '#c8562e'], petal: ['#ffe27a', '#fff5cf'] },
};
