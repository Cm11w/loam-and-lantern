// Loam & Lantern — every tuning number, crop, season, upgrade and colour in
// one place. The playfield is a fixed 1280x720 logical area; the renderer
// scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;

export const GRID = { cols: 6, rows: 4, x: 38, y: 124, plotW: 124, plotH: 94, gapX: 8, gapY: 20 };
export const PANEL = { x: 848, y: 82, w: 408, h: 520 };
export const TOPBAR = { h: 72 };
export const TOOLBAR = { y: 620, h: 84 };

export const YEAR_DAYS = 28;
export const SEASON_DAYS = 7;
export const DAY_SECONDS = 110;
export const START_COINS = 60;
export const BASE_ENERGY = 100;

export const SEASONS = [
  { id: 'spring', name: 'Spring', sky: '#bfe8c8', grass: '#7ec850', accent: '#ff9ec6', dark: '#2f6b3a' },
  { id: 'summer', name: 'Summer', sky: '#ffe9a8', grass: '#5fb83e', accent: '#ffb03a', dark: '#27632f' },
  { id: 'autumn', name: 'Autumn', sky: '#ffd9a0', grass: '#a8a04a', accent: '#e8763a', dark: '#7a4a22' },
  { id: 'winter', name: 'Winter', sky: '#d8ecff', grass: '#cfe4da', accent: '#6ab0e8', dark: '#33566e' },
];

export const WEATHERS = {
  sunny: { id: 'sunny', name: 'Sunny', icon: 'sun', blurb: 'Steady growth, soil dries slowly.' },
  rain: { id: 'rain', name: 'Rain', icon: 'rain', blurb: 'Every bed drinks deep today.' },
  heat: { id: 'heat', name: 'Heatwave', icon: 'heat', blurb: 'Soil dries fast; summer crops thrive.' },
  frost: { id: 'frost', name: 'Frost', icon: 'frost', blurb: 'Only frost-hardy crops grow.' },
  windy: { id: 'windy', name: 'Windy', icon: 'wind', blurb: 'Pests ride the wind in.' },
};

// growthDays: days of good watering to mature. season: index into SEASONS
// where the crop is at its best (faster growth, 1.6x market price).
export const CROPS = [
  { id: 'sunbean', name: 'Sunbean', growthDays: 2, seed: 4, sell: 6, season: 0, yield: 2, regrow: 0, leaf: '#3f9e4d', fruit: '#f2c94c', blurb: 'Fast beans. Pays rent early.' },
  { id: 'carrot', name: 'Carrot', growthDays: 3, seed: 5, sell: 8, season: 0, yield: 2, regrow: 0, leaf: '#57b24a', fruit: '#f07f2e', blurb: 'Steady roots, spring favourite.' },
  { id: 'tomato', name: 'Tomato', growthDays: 4, seed: 8, sell: 11, season: 1, yield: 2, regrow: 2, leaf: '#2e8b3e', fruit: '#e53b2e', blurb: 'Regrows twice in summer.' },
  { id: 'pepper', name: 'Ember Pepper', growthDays: 4, seed: 9, sell: 13, season: 1, yield: 2, regrow: 1, leaf: '#277a38', fruit: '#d92b1f', blurb: 'Hot, pricey, loves a heatwave.' },
  { id: 'melon', name: 'Moonmelon', growthDays: 5, seed: 14, sell: 38, season: 1, yield: 1, regrow: 0, leaf: '#3aa88a', fruit: '#9fe8d8', blurb: 'One pale melon, worth a fortune.' },
  { id: 'wheat', name: 'Golden Wheat', growthDays: 5, seed: 6, sell: 9, season: 2, yield: 3, regrow: 0, leaf: '#c9a83a', fruit: '#f2d060', blurb: 'Autumn gold, three sheaves a plot.' },
  { id: 'pumpkin', name: 'Pumpkin', growthDays: 6, seed: 12, sell: 20, season: 2, yield: 2, regrow: 0, leaf: '#4a9e3f', fruit: '#f07f1e', blurb: 'Slow, huge, harvest-festival money.' },
  { id: 'frostberry', name: 'Frostberry', growthDays: 4, seed: 11, sell: 16, season: 3, yield: 2, regrow: 1, leaf: '#3d7a5f', fruit: '#5ab0ff', blurb: 'Berries that ripen in the frost.' },
];

export const TOOLS = [
  { id: 'seed', name: 'Seed Pouch', key: '1', energy: 6, hint: 'Plant the selected seed' },
  { id: 'water', name: 'Watering Can', key: '2', energy: 4, hint: 'Water a bed (soil stays damp)' },
  { id: 'harvest', name: 'Harvest Basket', key: '3', energy: 5, hint: 'Pick a ripe crop' },
  { id: 'spray', name: 'Pest Spray', key: '4', energy: 6, hint: 'Clear aphids (2 coins)' },
  { id: 'hoe', name: 'Hoe', key: '5', energy: 5, hint: 'Till soil, clear a wilted crop' },
];

export const UPGRADES = [
  { id: 'bigcan', name: 'Big Watering Can', cost: 120, blurb: 'Water a whole 3x3 patch at once.' },
  { id: 'barrel', name: 'Rain Barrel', cost: 90, blurb: 'Beds start each day damp (+25 moisture).' },
  { id: 'compost', name: 'Compost Bin', cost: 100, blurb: 'Soil fertility +40% growth everywhere.' },
  { id: 'scarecrow', name: 'Scarecrow', cost: 110, blurb: 'Pests arrive 70% less often.' },
  { id: 'greenhouse', name: 'Glass Greenhouse', cost: 220, blurb: 'Crops grow through frost and winter.' },
  { id: 'stall', name: 'Market Stall', cost: 150, blurb: 'All harvest sells for +20%.' },
  { id: 'lantern', name: 'Garden Lantern', cost: 80, blurb: '+30 energy every day, work later.' },
  { id: 'satchel', name: 'Seed Satchel', cost: 90, blurb: 'Seeds cost 25% less.' },
];

export const PALETTE = {
  ink: '#1d2b1a',
  paper: '#fff8e8',
  panel: '#2e4a2a',
  panelLight: '#3d6038',
  wood: '#8a5a33',
  woodDark: '#6e4525',
  soilDry: '#b08954',
  soilWet: '#6e4a2a',
  coin: '#f2c94c',
  water: '#4ab0e8',
  danger: '#e5534b',
  muted: '#cfe0c4',
  text: '#fff8e8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'loam-lantern.best';
export const SAVE_KEY = 'loam-lantern.save';

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || CROPS[0];
}
export function seasonOfDay(day) {
  return Math.floor(((day - 1) % YEAR_DAYS) / SEASON_DAYS);
}
export function plotRect(col, row) {
  return {
    x: GRID.x + col * (GRID.plotW + GRID.gapX),
    y: GRID.y + row * (GRID.plotH + GRID.gapY),
    w: GRID.plotW,
    h: GRID.plotH,
  };
}
