const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function roundRect(x, y, w, h, r) {
    const radius = typeof r === "number" ? r : 0;
    this.beginPath();
    this.moveTo(x + radius, y);
    this.lineTo(x + w - radius, y);
    this.quadraticCurveTo(x + w, y, x + w, y + radius);
    this.lineTo(x + w, y + h - radius);
    this.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    this.lineTo(x + radius, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - radius);
    this.lineTo(x, y + radius);
    this.quadraticCurveTo(x, y, x + radius, y);
    this.closePath();
    return this;
  };
}

const carrotDisplay = document.getElementById("carrotCount");
const waveDisplay = document.getElementById("waveDisplay");
const worldDisplay = document.getElementById("worldDisplay");
const levelDisplay = document.getElementById("levelDisplay");
const spawnButtonIds = [
  "spawnPrimary",
  "spawnSecondary",
  "spawnUtility",
  "spawnSupport",
  "spawnUltimate",
];
const spawnButtons = spawnButtonIds.map((id) => document.getElementById(id));
const upgradeIncomeButton = document.getElementById("upgradeIncome");
const openLobbyButton = document.getElementById("openLobby");

const lobbyOverlay = document.getElementById("lobbyOverlay");
const closeLobbyButton = document.getElementById("closeLobby");
const worldSelect = document.getElementById("worldSelect");
const worldGrid = document.getElementById("worldGrid");
const levelSelect = document.getElementById("levelSelect");
const levelGrid = document.getElementById("levelGrid");
const worldDescription = document.getElementById("worldDescription");
const lobbyCarrotsDisplay = document.getElementById("lobbyCarrots");
const gachaResult = document.getElementById("gachaResult");
const openPodButton = document.getElementById("openPod");
const openFivePodButton = document.getElementById("openFivePod");
const stableList = document.getElementById("stableList");
const deckSlots = document.getElementById("deckSlots");
const startExpeditionButton = document.getElementById("startExpedition");
const lobbyMessage = document.getElementById("lobbyMessage");
const tabButtons = Array.from(document.querySelectorAll(".tab-button"));
const tabPanels = Array.from(document.querySelectorAll(".tab-panel"));
const battleNowButton = document.getElementById("battleNow");
const stableSortSelect = document.getElementById("stableSort");
const stableSearchInput = document.getElementById("stableSearch");
const stableFilterChips = Array.from(document.querySelectorAll(".stable-toolbar .chip"));

const GROUND_Y = canvas.height - 60;
const PLAYER_SIDE = "player";
const ENEMY_SIDE = "enemy";
const BASE_VISUAL_HEIGHT = 150;

function withAlpha(hex, alpha) {
  const normalized = hex.replace("#", "");
  const int = parseInt(normalized, 16);
  const r = (int >> 16) & 255;
  const g = (int >> 8) & 255;
  const b = int & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const RARITY_ORDER = ["common", "uncommon", "rare", "epic", "mythic"];
const RARITY_PROBABILITIES = {
  common: 0.46,
  uncommon: 0.28,
  rare: 0.16,
  epic: 0.08,
  mythic: 0.02,
};

const RARITY_COLORS = {
  common: "#ced2d5",
  uncommon: "#7fe3ab",
  rare: "#7aa3ff",
  epic: "#d094ff",
  mythic: "#ffd27f",
};

const ARCHETYPES = [
  {
    key: "vanguard",
    label: "Vanguard",
    base: { cost: 70, maxHealth: 135, speed: 56, damage: 20, attackSpeed: 1.0, attackRange: 32 },
    projectile: null,
  },
  {
    key: "bulwark",
    label: "Bulwark",
    base: { cost: 120, maxHealth: 230, speed: 38, damage: 26, attackSpeed: 0.75, attackRange: 30 },
    projectile: null,
  },
  {
    key: "charger",
    label: "Charger",
    base: { cost: 105, maxHealth: 160, speed: 68, damage: 24, attackSpeed: 1.1, attackRange: 30 },
    projectile: null,
  },
  {
    key: "marksman",
    label: "Marksman",
    base: { cost: 140, maxHealth: 120, speed: 50, damage: 18, attackSpeed: 1.35, attackRange: 150 },
    projectile: { speed: 240 },
  },
  {
    key: "mystic",
    label: "Mystic",
    base: { cost: 170, maxHealth: 140, speed: 46, damage: 26, attackSpeed: 1.6, attackRange: 165 },
    projectile: { speed: 270 },
  },
  {
    key: "support",
    label: "Support",
    base: { cost: 95, maxHealth: 110, speed: 58, damage: 16, attackSpeed: 1.25, attackRange: 130 },
    projectile: { speed: 210 },
  },
];

const RARITY_SCALE = {
  common: { cost: 0.9, health: 1.0, damage: 1.0, attackSpeed: 1.0, speed: 1.0 },
  uncommon: { cost: 1.0, health: 1.12, damage: 1.08, attackSpeed: 1.05, speed: 1.05 },
  rare: { cost: 1.15, health: 1.24, damage: 1.2, attackSpeed: 1.12, speed: 1.08 },
  epic: { cost: 1.35, health: 1.42, damage: 1.36, attackSpeed: 1.19, speed: 1.1 },
  mythic: { cost: 1.55, health: 1.6, damage: 1.5, attackSpeed: 1.25, speed: 1.14 },
};

const DONKEY_NAME_BANK = {
  common: [
    "Plains Rambler",
    "Haystack Scout",
    "Dusty Hoof",
    "Carrot Cadet",
    "Prairie Hopper",
    "Dapple Runner",
    "Windmill Watch",
    "Garden Trotter",
    "Clover Courier",
    "Sunrise Strider",
  ],
  uncommon: [
    "Brookside Charger",
    "Meadow Slinger",
    "Silver Spur",
    "Lantern Lancer",
    "Amber Burro",
    "Thicket Skirmisher",
    "Bramble Bruiser",
    "Gale Tumbler",
    "Foamfoot Rider",
    "Picket Sentinel",
  ],
  rare: [
    "Aurora Galloper",
    "Moonlace Mystic",
    "Thunder Bray",
    "Sapphire Scout",
    "Ember Vanguard",
    "Frostmane Arbalest",
    "Verdant Bulwark",
    "Quicksilver Shade",
    "Stormcall Courier",
    "Boulderback",
  ],
  epic: [
    "Starfall Oracle",
    "Sunforge Jugger",
    "Skylance Whisper",
    "Crimson Rampart",
    "Tempest Howler",
    "Gilded Harrier",
    "Wildsong Arcanist",
    "Stonehewn Bastion",
    "Azure Tempest",
    "Nightveil Emissary",
  ],
  mythic: [
    "Celestial Bard",
    "Eclipse Vanguard",
    "Solstice Herald",
    "Aether Charger",
    "Mykos Sovereign",
    "Pyrestorm Colossus",
    "Nocturne Oracle",
    "Zephyr Monarch",
    "Tidal Revenant",
    "Genesis Paragon",
  ],
};

const DONKEY_PALETTE_BANK = {
  common: ["#8ad66c", "#7cb06d", "#7fce9b", "#9bd083", "#8cc78a"],
  uncommon: ["#64d6ac", "#7ed1ff", "#7ac998", "#6ab9f9", "#8fe0c7"],
  rare: ["#8bb4ff", "#9ac0ff", "#8bd6ff", "#8fb0ff", "#9fc7ff"],
  epic: ["#c68fff", "#d39bff", "#c6a1ff", "#dbaeff", "#cdb2ff"],
  mythic: ["#ffd98d", "#ffe6a8", "#ffd0a3", "#ffefb3", "#ffd9c3"],
};

const WORLD_DATA = [
  {
    id: "sunrise",
    name: "Sunrise Plains",
    description: "Gentle farmland where rowdy livestock stage dawn raids.",
    palette: {
      skyTop: "#fbc78d",
      skyBottom: "#7cc9ff",
      horizon: "#f9dfaa",
      groundPrimary: "#54b86c",
      groundSecondary: "#3e8947",
      hill1: "#9fcb6f",
      hill2: "#7bb55c",
      cloud: "rgba(255,255,255,0.85)",
    },
    enemyFamilies: [
      {
        label: "Rowdy Goat",
        style: { body: "#f16f5f", mane: "#ffd9a0", accent: "#fbd8c8" },
        base: { maxHealth: 110, speed: 58, damage: 16, attackSpeed: 1.05, attackRange: 32 },
      },
      {
        label: "War Boar",
        style: { body: "#e4484d", mane: "#f0a58c", accent: "#783236" },
        base: { maxHealth: 200, speed: 40, damage: 28, attackSpeed: 0.95, attackRange: 34 },
      },
      {
        label: "Siege Yak",
        style: { body: "#ff8c99", mane: "#ffe2c4", accent: "#915964" },
        base: { maxHealth: 300, speed: 26, damage: 42, attackSpeed: 0.6, attackRange: 52 },
      },
    ],
    boss: {
      label: "Baron Bison",
      style: { body: "#734b27", mane: "#f2c879", accent: "#a67c52" },
      base: { maxHealth: 950, speed: 34, damage: 75, attackSpeed: 0.8, attackRange: 60 },
    },
    reward: { base: 240, perLevel: 45, bossBonus: 220 },
  },
  {
    id: "dune",
    name: "Dune Frontier",
    description: "Scorching dunes conceal armored beasts and desert warbands.",
    palette: {
      skyTop: "#ffb86c",
      skyBottom: "#ffdf9a",
      horizon: "#ffd9a0",
      groundPrimary: "#c58a3f",
      groundSecondary: "#9f6a2a",
      hill1: "#e0a75a",
      hill2: "#c6863b",
      cloud: "rgba(255,245,225,0.65)",
    },
    enemyFamilies: [
      {
        label: "Cactus Ram",
        style: { body: "#4aa57a", mane: "#b4ffb2", accent: "#2f6d50" },
        base: { maxHealth: 140, speed: 64, damage: 24, attackSpeed: 1.1, attackRange: 32 },
      },
      {
        label: "Scarab Charger",
        style: { body: "#ffb347", mane: "#ffe29a", accent: "#a65b15" },
        base: { maxHealth: 230, speed: 48, damage: 32, attackSpeed: 1.05, attackRange: 38 },
      },
      {
        label: "Sultan Rhino",
        style: { body: "#d85d3e", mane: "#ffb18a", accent: "#7a2d1c" },
        base: { maxHealth: 360, speed: 30, damage: 54, attackSpeed: 0.72, attackRange: 54 },
      },
    ],
    boss: {
      label: "Sandstorm Colossus",
      style: { body: "#c96d28", mane: "#ffe699", accent: "#8a4013" },
      base: { maxHealth: 1120, speed: 36, damage: 88, attackSpeed: 0.9, attackRange: 66 },
    },
    reward: { base: 320, perLevel: 65, bossBonus: 320 },
  },
  {
    id: "ember",
    name: "Obsidian Peaks",
    description: "Ashen highlands aflame with volcanic titans and molten packs.",
    palette: {
      skyTop: "#562342",
      skyBottom: "#201125",
      horizon: "#ff744c",
      groundPrimary: "#3c2b3f",
      groundSecondary: "#241520",
      hill1: "#803c3a",
      hill2: "#5a2730",
      cloud: "rgba(255,120,100,0.55)",
    },
    enemyFamilies: [
      {
        label: "Ash Wolf",
        style: { body: "#ff625d", mane: "#ffc7c0", accent: "#7e2e31" },
        base: { maxHealth: 180, speed: 72, damage: 30, attackSpeed: 1.2, attackRange: 34 },
      },
      {
        label: "Lava Brute",
        style: { body: "#f55d1f", mane: "#ffae82", accent: "#862516" },
        base: { maxHealth: 310, speed: 38, damage: 48, attackSpeed: 0.85, attackRange: 42 },
      },
      {
        label: "Obsidian Mammoth",
        style: { body: "#1d2630", mane: "#585c6a", accent: "#a4adb8" },
        base: { maxHealth: 460, speed: 24, damage: 68, attackSpeed: 0.65, attackRange: 58 },
      },
    ],
    boss: {
      label: "Volcanic Titan",
      style: { body: "#ff3a3a", mane: "#ffd15a", accent: "#87220c" },
      base: { maxHealth: 1450, speed: 32, damage: 105, attackSpeed: 0.78, attackRange: 72 },
    },
    reward: { base: 420, perLevel: 85, bossBonus: 460 },
  },
];

function pseudoRandom(seed) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function buildDonkeyPool() {
  const pool = [];
  let idCounter = 1;
  RARITY_ORDER.forEach((rarity) => {
    const names = DONKEY_NAME_BANK[rarity];
    names.forEach((name, index) => {
      const archetype = ARCHETYPES[index % ARCHETYPES.length];
      const scale = RARITY_SCALE[rarity];
      const seed = (idCounter + 17) * 1.371;
      const variance = (pseudoRandom(seed) - 0.5) * 0.14 + 1;
      const paletteChoices = DONKEY_PALETTE_BANK[rarity];
      const color = paletteChoices[index % paletteChoices.length];
      const accent = paletteChoices[(index + 2) % paletteChoices.length];

      const stats = {
        id: `donkey-${idCounter}`,
        name,
        rarity,
        role: archetype.label,
        cost: Math.round(archetype.base.cost * scale.cost * variance),
        maxHealth: Math.round(archetype.base.maxHealth * scale.health * variance),
        speed: archetype.base.speed * scale.speed * (0.92 + pseudoRandom(seed + 3) * 0.16),
        damage: Math.round(archetype.base.damage * scale.damage * (0.9 + pseudoRandom(seed + 7) * 0.2)),
        attackSpeed: archetype.base.attackSpeed * scale.attackSpeed * (0.94 + pseudoRandom(seed + 11) * 0.15),
        attackRange: Math.round(archetype.base.attackRange * (0.94 + pseudoRandom(seed + 5) * 0.2)),
        projectileSpeed: archetype.projectile ? archetype.projectile.speed * (0.9 + pseudoRandom(seed + 13) * 0.2) : 0,
        critChance: 0.05 + RARITY_ORDER.indexOf(rarity) * 0.025 + pseudoRandom(seed + 19) * 0.01,
        critMultiplier: 1.4 + RARITY_ORDER.indexOf(rarity) * 0.18,
        style: {
          body: color,
          mane: accent,
          saddle: RARITY_COLORS[rarity],
          eye: RARITY_ORDER.indexOf(rarity) >= 3 ? "#ffffff" : "#f3f3f3",
        },
      };

      pool.push(stats);
      idCounter += 1;
    });
  });
  return pool;
}

const DONKEY_POOL = buildDonkeyPool();
const DONKEY_MAP = new Map(DONKEY_POOL.map((d) => [d.id, d]));

const MAX_UPGRADE_LEVEL = 5;
const UPGRADE_BASE_COST = 260;
const UPGRADE_SCALE = 1.55;

const meta = {
  lobbyCarrots: 780,
  inventory: new Set(),
  deck: [],
  progress: WORLD_DATA.map((_, index) => ({
    worldUnlocked: index === 0,
    highestLevelCleared: -1,
  })),
  upgrades: {},
  selectedWorld: 0,
  selectedLevel: 0,
  inBattle: false,
  activeTab: "expedition",
  stableSort: "rarity",
  stableFilter: "owned",
  stableSearch: "",
};

const state = {
  carrots: 0,
  carrotFloat: 0,
  incomePerSecond: 28,
  incomeLevel: 1,
  incomeCost: 150,
  baseIncome: 28,
  waveIncomeBonus: 0,
  units: [],
  projectiles: [],
  wave: 1,
  waveTimer: 0,
  enemySpawnQueue: [],
  playerBase: { x: 80, width: 44, health: 1200, maxHealth: 1200 },
  enemyBase: { x: canvas.width - 124, width: 44, health: 1200, maxHealth: 1200 },
  lastTimestamp: performance.now(),
  gameOver: false,
  message: "",
  squad: [],
  palette: WORLD_DATA[0].palette,
  levelContext: null,
  effects: [],
};

function unlockInitialDonkeys() {
  const starters = DONKEY_POOL.slice(0, 5).map((d) => d.id);
  starters.forEach((id) => meta.inventory.add(id));
  meta.deck = starters.slice(0, 5);
}

function getUpgradeLevel(id) {
  return meta.upgrades[id] ?? 0;
}

function getUpgradeCost(id) {
  const level = getUpgradeLevel(id);
  if (level >= MAX_UPGRADE_LEVEL) return null;
  return Math.round(UPGRADE_BASE_COST * Math.pow(UPGRADE_SCALE, level));
}

function cloneTemplate(base) {
  return {
    ...base,
    style: { ...base.style },
  };
}

function applyUpgradeScaling(template, level) {
  if (level <= 0) return template;
  const healthMult = 1 + level * 0.12;
  const damageMult = 1 + level * 0.1;
  const attackSpeedMult = 1 + level * 0.06;
  const speedMult = 1 + level * 0.03;
  const critBonus = level * 0.015;
  template.maxHealth = Math.round(template.maxHealth * healthMult);
  template.damage = Math.round(template.damage * damageMult);
  template.attackSpeed *= attackSpeedMult;
  template.speed *= speedMult;
  template.projectileSpeed *= 1 + level * 0.04;
  template.critChance += critBonus;
  template.level = level;
  return template;
}

function getTemplateWithUpgrades(id) {
  const base = DONKEY_MAP.get(id);
  if (!base) return null;
  const template = cloneTemplate(base);
  const level = getUpgradeLevel(id);
  template.cost = base.cost; // cost remains lobby cost
  applyUpgradeScaling(template, level);
  return template;
}

function getWorldLevelIndices() {
  if (state.levelContext) {
    return {
      world: state.levelContext.worldIndex,
      level: state.levelContext.levelIndex,
    };
  }
  return {
    world: meta.selectedWorld,
    level: meta.selectedLevel,
  };
}

function computeBaseIncomeForWave(wave) {
  const { world, level } = getWorldLevelIndices();
  return Math.round(26 + world * 6 + level * 4 + (wave - 1) * 5);
}

function computeInitialIncomeCost(wave) {
  const { world, level } = getWorldLevelIndices();
  return Math.round(140 + world * 25 + level * 18 + (wave - 1) * 12);
}

function recomputeIncomeRate() {
  state.incomePerSecond = state.baseIncome + state.waveIncomeBonus;
}

function resetWaveEconomy(wave) {
  state.baseIncome = computeBaseIncomeForWave(wave);
  state.waveIncomeBonus = 0;
  state.incomeLevel = 1;
  state.incomeCost = computeInitialIncomeCost(wave);
  recomputeIncomeRate();
  if (meta.inBattle && wave > 1) {
    const stipend = Math.round(12 + wave * 4);
    state.carrotFloat += stipend;
    state.carrots = Math.floor(state.carrotFloat);
  }
}

function computeStartingCarrots(worldIndex, levelIndex) {
  return Math.round(280 + worldIndex * 60 + levelIndex * 28);
}

function spawnEffect(effect) {
  const duration = effect.duration ?? 0.25;
  state.effects.push({
    type: effect.type,
    x: effect.x,
    y: effect.y,
    color: effect.color ?? "#ffffff",
    direction: effect.direction ?? 1,
    life: duration,
    duration,
    size: effect.size ?? 1,
  });
}

function updateEffects(delta) {
  state.effects.forEach((effect) => {
    effect.life -= delta;
  });
  state.effects = state.effects.filter((effect) => effect.life > 0);
}

function isWorldUnlocked(worldIndex) {
  return !!meta.progress[worldIndex]?.worldUnlocked;
}

function highestUnlockedLevel(worldIndex) {
  const progress = meta.progress[worldIndex];
  if (!progress || !progress.worldUnlocked) return -1;
  return Math.min(9, progress.highestLevelCleared + 1);
}

function isLevelUnlocked(worldIndex, levelIndex) {
  if (!isWorldUnlocked(worldIndex)) return false;
  return levelIndex <= highestUnlockedLevel(worldIndex);
}

function syncLobbyCarrots() {
  const carrots = meta.inBattle ? Math.floor(state.carrots) : Math.floor(meta.lobbyCarrots);
  lobbyCarrotsDisplay.textContent = carrots;
}

function setActiveTab(tabKey) {
  const valid = tabPanels.some((panel) => panel.dataset.tabPanel === tabKey);
  const target = valid ? tabKey : "expedition";
  tabPanels.forEach((panel) => {
    panel.classList.toggle("active", panel.dataset.tabPanel === target);
  });
  tabButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === target);
  });
  meta.activeTab = target;
}

function populateWorldOptions() {
  worldSelect.innerHTML = "";
  WORLD_DATA.forEach((world, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = `${index + 1}. ${world.name}`;
    option.disabled = !isWorldUnlocked(index);
    if (!isWorldUnlocked(index)) option.textContent = `🔒 ${world.name}`;
    worldSelect.append(option);
  });
  renderWorldGrid();
  setSelectedWorld(meta.selectedWorld);
}

function renderWorldGrid() {
  worldGrid.innerHTML = "";
  WORLD_DATA.forEach((world, index) => {
    const unlocked = isWorldUnlocked(index);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "world-pill";
    if (!unlocked) button.classList.add("locked");
    if (index === meta.selectedWorld) button.classList.add("current");
    button.dataset.world = String(index);
    button.innerHTML = `
      <span class="pill-title">${world.name}</span>
      <span class="pill-sub">World ${index + 1}</span>
    `;
    worldGrid.append(button);
  });
}

function renderLevelGrid(worldIndex) {
  levelGrid.innerHTML = "";
  for (let i = 0; i < 10; i += 1) {
    const unlocked = isLevelUnlocked(worldIndex, i);
    const progress = meta.progress[worldIndex];
    const completed = progress && progress.highestLevelCleared >= i;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "level-pill";
    if (!unlocked) button.classList.add("locked");
    if (i === meta.selectedLevel && worldIndex === meta.selectedWorld) button.classList.add("current");
    if (completed) button.classList.add("completed");
    button.dataset.level = String(i);
    button.innerHTML = `
      <span class="pill-title">Level ${i + 1}${i === 9 ? "" : ""}</span>
      <span class="pill-sub">${i === 9 ? "Boss" : "Stage"}</span>
    `;
    levelGrid.append(button);
  }
}

function updateLevelOptions(worldIndex) {
  levelSelect.innerHTML = "";
  for (let i = 0; i < 10; i += 1) {
    const option = document.createElement("option");
    option.value = String(i);
    option.textContent = `Level ${i + 1}${i === 9 ? " - Boss" : ""}`;
    option.disabled = !isLevelUnlocked(worldIndex, i);
    if (!isLevelUnlocked(worldIndex, i)) option.textContent = `🔒 Level ${i + 1}`;
    levelSelect.append(option);
  }
  levelSelect.value = String(meta.selectedLevel);
  worldDescription.textContent = WORLD_DATA[worldIndex].description;
  renderLevelGrid(worldIndex);
}

function setSelectedWorld(worldIndex) {
  const safeIndex = isWorldUnlocked(worldIndex) ? worldIndex : meta.selectedWorld;
  meta.selectedWorld = safeIndex;
  worldSelect.value = String(safeIndex);
  renderWorldGrid();
  ensureLevelSelectionWithinProgress();
  updateLevelOptions(safeIndex);
}

function ensureLevelSelectionWithinProgress() {
  const highest = highestUnlockedLevel(meta.selectedWorld);
  if (meta.selectedLevel > highest) {
    meta.selectedLevel = Math.max(0, highest);
  }
}

function setSelectedLevel(levelIndex) {
  if (!isLevelUnlocked(meta.selectedWorld, levelIndex)) {
    lobbyMessage.textContent = "Clear earlier levels to unlock this stage.";
    return;
  }
  meta.selectedLevel = levelIndex;
  levelSelect.value = String(levelIndex);
  renderLevelGrid(meta.selectedWorld);
  lobbyMessage.textContent = "";
}

function rarityRank(rarity) {
  return RARITY_ORDER.indexOf(rarity);
}

function stableSortCompare(a, b) {
  const sortKey = meta.stableSort;
  if (sortKey === "name") {
    const nameCompare = a.donkey.name.localeCompare(b.donkey.name);
    if (nameCompare !== 0) return nameCompare;
  } else if (sortKey === "role") {
    const roleCompare = a.donkey.role.localeCompare(b.donkey.role);
    if (roleCompare !== 0) return roleCompare;
  } else if (sortKey === "cost") {
    const costCompare = a.template.cost - b.template.cost;
    if (costCompare !== 0) return costCompare;
  } else if (sortKey === "level") {
    const levelCompare = b.level - a.level;
    if (levelCompare !== 0) return levelCompare;
  } else {
    const rarityCompare = rarityRank(b.donkey.rarity) - rarityRank(a.donkey.rarity);
    if (rarityCompare !== 0) return rarityCompare;
  }

  const levelCompare = b.level - a.level;
  if (levelCompare !== 0) return levelCompare;
  if (a.owned !== b.owned) return a.owned ? -1 : 1;
  return a.donkey.name.localeCompare(b.donkey.name);
}

function matchesStableFilter(entry) {
  const { stableFilter } = meta;
  if (stableFilter === "owned") return entry.owned;
  if (stableFilter === "locked") return !entry.owned;
  return true;
}

function matchesStableSearch(entry) {
  const query = meta.stableSearch.trim().toLowerCase();
  if (!query) return true;
  return (
    entry.donkey.name.toLowerCase().includes(query) ||
    entry.donkey.role.toLowerCase().includes(query) ||
    entry.donkey.rarity.toLowerCase().includes(query)
  );
}

function buildStableCard(entry) {
  const { donkey, owned, template, level, upgradeCost, inDeck } = entry;
  const rarityBadge = `<span class="rarity-badge rarity ${donkey.rarity}">${donkey.rarity}</span>`;
  const statsBlock = `
    <div class="stats">
      <span>💰 ${template.cost}</span>
      <span>⚔️ ${template.damage}</span>
      <span>❤️ ${template.maxHealth}</span>
    </div>
  `;
  const roleTag = `<span class="role-tag">${donkey.role}</span>`;
  const badgeItems = [];
  if (inDeck) {
    badgeItems.push('<span class="lineup-badge">Lineup</span>');
  }
  badgeItems.push(roleTag);
  const badgeStack = `<div class="badge-stack">${badgeItems.join("")}</div>`;
  const body = `
    <div class="header-line">
      <span class="name">${donkey.name}</span>
      ${badgeStack}
    </div>
    ${rarityBadge}
    ${statsBlock}
  `;

  let footer = "";
  if (owned) {
    const canUpgrade = level < MAX_UPGRADE_LEVEL && upgradeCost !== null;
    const affordable = canUpgrade && meta.lobbyCarrots >= upgradeCost;
    const disableAttr = (!canUpgrade || !affordable) ? " disabled" : "";
    const upgradeLabel = level >= MAX_UPGRADE_LEVEL ? "Maxed" : `Upgrade (${upgradeCost})`;
    const equipLabel = inDeck ? "Unequip" : "Equip";
    const equipHint = !inDeck && meta.deck.length >= 5 ? ' title="Lineup full - remove someone first"' : "";
    const equipClass = inDeck ? "equip active" : "equip";
    footer = `
      <div class="actions">
        <span class="level-tag">Lv ${level + 1}</span>
        <div class="action-buttons">
          <button class="${equipClass}" data-equip="${donkey.id}"${equipHint}>
            ${equipLabel}
          </button>
          <button class="upgrade" data-upgrade="${donkey.id}"${disableAttr}>
            ${upgradeLabel}
          </button>
        </div>
      </div>
    `;
  } else {
    footer = '<div class="lock-note">Unlock via Forage Pods</div>';
  }

  return `${body}${footer}`;
}

function renderStable() {
  const entries = DONKEY_POOL.map((donkey) => {
    const owned = meta.inventory.has(donkey.id);
    const template = getTemplateWithUpgrades(donkey.id);
    const level = getUpgradeLevel(donkey.id);
    const upgradeCost = getUpgradeCost(donkey.id);
    const inDeck = meta.deck.includes(donkey.id);
    return { donkey, owned, template, level, upgradeCost, inDeck };
  })
    .filter(matchesStableFilter)
    .filter(matchesStableSearch)
    .sort(stableSortCompare);

  if (entries.length === 0) {
    stableList.innerHTML = '<p class="empty-state">No donkeys match your filters.</p>';
    return;
  }

  stableList.innerHTML = entries
    .map((entry) => {
      const classes = ["stable-card"];
      if (!entry.owned) classes.push("locked");
      if (entry.inDeck) classes.push("selected");
      return `<article class="${classes.join(" ")}" data-id="${entry.donkey.id}">${buildStableCard(entry)}</article>`;
    })
    .join("");
}

function syncStableControls() {
  if (stableSortSelect) stableSortSelect.value = meta.stableSort;
  if (stableSearchInput) stableSearchInput.value = meta.stableSearch;
  stableFilterChips.forEach((chip) => {
    const isActive = chip.dataset.filter === meta.stableFilter;
    chip.classList.toggle("active", isActive);
    chip.setAttribute("aria-pressed", String(isActive));
  });
}

function renderDeck() {
  deckSlots.innerHTML = "";
  const deckLength = meta.deck.length;
  for (let i = 0; i < 5; i += 1) {
    const container = document.createElement("div");
    container.className = "deck-slot";
    const donkeyId = meta.deck[i];
    if (donkeyId) {
      const template = getTemplateWithUpgrades(donkeyId);
      container.classList.add("filled");
      container.innerHTML = `
        <button class="remove" data-remove="${donkeyId}">×</button>
        <span class="name">${template.name}</span>
        <span class="role">${template.role} · Lv ${getUpgradeLevel(donkeyId) + 1}</span>
        <span>Cost: ${template.cost}</span>
      `;
    } else {
      container.innerHTML = `<span>Select donkey</span>`;
    }
    deckSlots.append(container);
  }
  startExpeditionButton.disabled = deckLength !== 5;
}

function updateSpawnButtonLabels() {
  spawnButtons.forEach((button, index) => {
    const donkeyId = meta.deck[index];
    const template = donkeyId ? getTemplateWithUpgrades(donkeyId) : null;
    if (!template) {
      button.textContent = "Select donkey";
      button.disabled = true;
    } else {
      button.textContent = `Deploy ${template.name} (${template.cost})`;
      button.disabled = !meta.inBattle;
    }
  });
}

function selectDonkeyForDeck(donkeyId) {
  if (!meta.inventory.has(donkeyId)) {
    lobbyMessage.textContent = "Open more pods to recruit this donkey.";
    return;
  }
  const existingIndex = meta.deck.indexOf(donkeyId);
  if (existingIndex >= 0) {
    meta.deck.splice(existingIndex, 1);
  } else {
    if (meta.deck.length >= 5) {
      lobbyMessage.textContent = "Remove a donkey before adding another.";
      return;
    }
    meta.deck.push(donkeyId);
  }
  lobbyMessage.textContent = meta.deck.length === 5 ? "Lineup ready. Press Enter Battlefield." : "";
  renderStable();
  renderDeck();
  updateSpawnButtonLabels();
}

function removeDonkeyFromDeck(donkeyId) {
  const index = meta.deck.indexOf(donkeyId);
  if (index >= 0) {
    meta.deck.splice(index, 1);
    renderStable();
    renderDeck();
    updateSpawnButtonLabels();
  }
}

function rollRarity() {
  const roll = Math.random();
  let cumulative = 0;
  for (const rarity of RARITY_ORDER) {
    cumulative += RARITY_PROBABILITIES[rarity];
    if (roll <= cumulative) return rarity;
  }
  return RARITY_ORDER[RARITY_ORDER.length - 1];
}

function handleGachaRoll(count) {
  const costSingle = 100;
  const totalCost = count === 5 ? 450 : costSingle * count;
  const bank = meta.inBattle ? state.carrots : meta.lobbyCarrots;
  if (bank < totalCost) {
    lobbyMessage.textContent = "Not enough carrots for that many pods.";
    return;
  }

  if (meta.inBattle) {
    state.carrots -= totalCost;
    state.carrotFloat = state.carrots;
  } else {
    meta.lobbyCarrots -= totalCost;
  }
  syncLobbyCarrots();
  updateSpawnButtonLabels();

  const rewards = [];
  for (let i = 0; i < count; i += 1) {
    const rarity = rollRarity();
    const candidates = DONKEY_POOL.filter((d) => d.rarity === rarity);
    const reward = candidates[Math.floor(Math.random() * candidates.length)];
    meta.inventory.add(reward.id);
    rewards.push(reward);
  }

  setActiveTab("pods");
  playPodOpeningAnimation(rewards);
  renderStable();
  renderDeck();
  lobbyMessage.textContent = "Fresh donkeys saddled!";
}

function promptBattleLineup() {
  setActiveTab("lineup");
  if (meta.deck.length !== 5) {
    lobbyMessage.textContent = "Pick five donkeys from your stable before charging into battle.";
  } else {
    lobbyMessage.textContent = "Lineup locked. Press Enter Battlefield when you're ready.";
  }
}

function playPodOpeningAnimation(rewards) {
  gachaResult.classList.add("pod-opening");
  gachaResult.innerHTML = "";
  rewards.forEach((reward, index) => {
    const card = document.createElement("div");
    card.className = `gacha-card hidden ${reward.rarity}`;
    card.innerHTML = `
      <span class="rarity ${reward.rarity}">${reward.rarity}</span>
      <strong>${reward.name}</strong>
      <span>${reward.role}</span>
    `;
    gachaResult.append(card);
    setTimeout(() => {
      card.classList.add("reveal");
    }, index * 220 + 180);
    setTimeout(() => {
      card.classList.remove("hidden");
    }, index * 220 + 160);
  });
  setTimeout(() => {
    gachaResult.classList.remove("pod-opening");
  }, rewards.length * 220 + 800);
}

function getBattleSquad() {
  return meta.deck.map((id) => getTemplateWithUpgrades(id));
}

function spendCarrots(amount) {
  if (state.carrots < amount) return false;
  state.carrots -= amount;
  state.carrotFloat = state.carrots;
  return true;
}

function upgradeFarm() {
  if (!meta.inBattle || !spendCarrots(state.incomeCost)) return;
  const bonus = Math.round(6 + state.incomeLevel * 2.5 + state.wave * 1.2);
  state.waveIncomeBonus += bonus;
  state.incomeLevel += 1;
  state.incomeCost = Math.round(state.incomeCost * 1.55);
  recomputeIncomeRate();
  updateButtons();
}

function createUnit(template, side) {
  const direction = side === PLAYER_SIDE ? 1 : -1;
  return {
    side,
    label: template.label ?? template.name,
    name: template.name ?? template.label,
    role: template.role ?? "",
    x:
      side === PLAYER_SIDE
        ? state.playerBase.x + state.playerBase.width + 12
        : state.enemyBase.x - 12,
    y: GROUND_Y,
    width: 40,
    height: 48,
    health: template.maxHealth,
    maxHealth: template.maxHealth,
    speed: (template.speed ?? 40) * direction,
    baseSpeed: template.speed ?? 40,
    damage: template.damage ?? 18,
    attackSpeed: template.attackSpeed ?? 1,
    attackCooldown: 0,
    attackRange: template.attackRange ?? 32,
    color: template.style?.body ?? "#8ad66c",
    style: template.style ?? {
      body: "#8ad66c",
      mane: "#f0f0f0",
      saddle: "#fcd56b",
      eye: "#f5f5f5",
    },
    projectileSpeed: template.projectileSpeed ?? 0,
    critChance: template.critChance ?? 0.05,
    critMultiplier: template.critMultiplier ?? 1.5,
    idleTime: 0,
    animTime: 0,
    animationOffset: Math.random() * Math.PI * 2,
  };
}

function spawnFriendly(index) {
  const template = state.squad[index];
  if (!template || state.gameOver || !meta.inBattle) return;
  if (state.carrots < template.cost) return;
  state.carrots -= template.cost;
  state.carrotFloat = state.carrots;
  const unit = createUnit(template, PLAYER_SIDE);
  state.units.push(unit);
  spawnEffect({
    type: "burst",
    x: unit.x,
    y: unit.y - unit.height / 2,
    color: "#9cffd4",
    duration: 0.22,
    size: 0.9,
  });
}

function spawnEnemy(template) {
  const unit = createUnit(template, ENEMY_SIDE);
  state.units.push(unit);
  spawnEffect({
    type: "burst",
    x: unit.x,
    y: unit.y - unit.height / 2,
    color: "#ff8ba6",
    duration: 0.22,
    size: 0.9,
  });
}

function getOpponents(unit) {
  return state.units.filter((u) => u.side !== unit.side && !u.dead);
}

function withinRange(unit, target) {
  const distance = Math.abs(target.x - unit.x);
  return distance <= unit.attackRange + 14;
}

function attack(unit, target) {
  const crit = Math.random() < unit.critChance;
  const damage = crit ? Math.round(unit.damage * unit.critMultiplier) : unit.damage;
  target.health -= damage;
  unit.attackCooldown = 1 / unit.attackSpeed;
  if (!unit.projectileSpeed) {
    spawnEffect({
      type: "slash",
      x: target.x,
      y: target.y - target.height / 2,
      color: unit.side === PLAYER_SIDE ? "#9cffd4" : "#ff8ba6",
      direction: unit.side === PLAYER_SIDE ? 1 : -1,
      duration: 0.18,
      size: 1,
    });
  }
  if (target.health <= 0) {
    target.dead = true;
    if (target.side === ENEMY_SIDE) {
      state.carrotFloat += 28 + Math.round(Math.random() * 22);
    }
  }
}

function createProjectile(unit) {
  const direction = unit.side === PLAYER_SIDE ? 1 : -1;
  const role = (unit.role || "").toLowerCase();
  let color = "#ffffff";
  if (role.includes("mystic")) color = "#a7d1ff";
  else if (role.includes("marksman")) color = "#8ff7c2";
  else if (role.includes("support")) color = "#ffd06c";
  else if (role.includes("vanguard") || role.includes("bulwark") || role.includes("charger")) color = "#ff9a6b";
  else if (unit.side === ENEMY_SIDE) color = "#ff7f9a";
  return {
    side: unit.side,
    x: unit.x + (direction > 0 ? unit.width - 6 : -6),
    y: unit.y - unit.height / 2,
    radius: 7,
    speed: unit.projectileSpeed || 220,
    damage: unit.damage,
    critChance: unit.critChance,
    critMultiplier: unit.critMultiplier,
    direction,
    age: 0,
    trail: [],
    color,
  };
}

function updateProjectiles(delta) {
  state.projectiles.forEach((p) => {
    p.age += delta;
    p.x += p.speed * p.direction * delta;

    p.trail.push({ x: p.x, y: p.y, age: p.age });
    if (p.trail.length > 12) p.trail.shift();

    const targets = getOpponents({ side: p.side });
    for (const target of targets) {
      if (Math.abs(target.x - p.x) < 18 && Math.abs(target.y - p.y) < 30) {
        const crit = Math.random() < p.critChance;
        const damage = crit ? Math.round(p.damage * p.critMultiplier) : p.damage;
        target.health -= damage;
        p.dead = true;
        spawnEffect({
          type: "burst",
          x: target.x,
          y: target.y - target.height / 2,
          color: p.color,
          duration: 0.25,
          size: 1,
        });
        if (target.health <= 0) {
          target.dead = true;
          if (target.side === ENEMY_SIDE) {
            state.carrotFloat += 35 + Math.round(Math.random() * 24);
          }
        }
        break;
      }
    }

    if (p.x < state.playerBase.x - 80 || p.x > state.enemyBase.x + 80) {
      p.dead = true;
    }
  });

  state.projectiles = state.projectiles.filter((p) => !p.dead);
}

function handleMovement(unit, delta) {
  const momentum = unit.projectileSpeed ? 0.45 : 1;
  unit.x += unit.speed * momentum * delta;
  unit.x = Math.min(unit.x, state.enemyBase.x - 20);
  unit.x = Math.max(unit.x, state.playerBase.x + state.playerBase.width + 5);
}

function damageBase(targetBase, damage) {
  const burstSize = Math.min(1.8, 1 + damage / 80);
  targetBase.health -= damage;
  spawnEffect({
    type: "burst",
    x: targetBase.x + targetBase.width / 2,
    y: GROUND_Y - BASE_VISUAL_HEIGHT + 40,
    color: targetBase === state.enemyBase ? "#ff8ba6" : "#9cffd4",
    duration: 0.35,
    size: burstSize,
  });
  if (targetBase.health <= 0 && !state.gameOver) {
    targetBase.health = 0;
    if (targetBase === state.enemyBase) {
      handleVictory();
    } else {
      handleDefeat();
    }
  }
}

function scheduleLobbyReveal() {
  setTimeout(() => {
    openLobby(true);
  }, 2500);
}

function markLevelComplete(worldIndex, levelIndex) {
  const progress = meta.progress[worldIndex];
  if (!progress) return;
  progress.worldUnlocked = true;
  progress.highestLevelCleared = Math.max(progress.highestLevelCleared, levelIndex);
  if (levelIndex === 9 && worldIndex < meta.progress.length - 1) {
    meta.progress[worldIndex + 1].worldUnlocked = true;
  }
}

function advanceLevelProgress() {
  const { worldIndex, levelIndex } = state.levelContext || {
    worldIndex: meta.selectedWorld,
    levelIndex: meta.selectedLevel,
  };
  const progress = meta.progress[worldIndex];
  if (!progress) return;
  const nextLevel = Math.min(9, progress.highestLevelCleared + 1);
  if (levelIndex < 9) {
    meta.selectedWorld = worldIndex;
    meta.selectedLevel = nextLevel;
  } else if (worldIndex < WORLD_DATA.length - 1) {
    meta.selectedWorld = worldIndex + 1;
    meta.selectedLevel = Math.max(0, highestUnlockedLevel(worldIndex + 1));
  }
  ensureLevelSelectionWithinProgress();
}

function handleVictory() {
  state.gameOver = true;
  const context = state.levelContext;
  if (context) {
    markLevelComplete(context.worldIndex, context.levelIndex);
  }
  const reward = context ? context.reward : 0;
  const carry = Math.floor(state.carrotFloat + reward);
  state.message = `Victory! Earned ${reward} carrots. Stable reopening soon.`;
  meta.inBattle = false;
  meta.lobbyCarrots = carry;
  syncLobbyCarrots();
  advanceLevelProgress();
  renderWorldGrid();
  updateLevelOptions(meta.selectedWorld);
  scheduleLobbyReveal();
}

function handleDefeat() {
  state.gameOver = true;
  const salvage = Math.max(80, Math.floor(state.carrotFloat * 0.4));
  state.message = `Defeat. Salvaged ${salvage} carrots for the stable.`;
  meta.inBattle = false;
  meta.lobbyCarrots = salvage;
  syncLobbyCarrots();
  scheduleLobbyReveal();
}

function updateUnits(delta) {
  const friendlies = state.units.filter((u) => u.side === PLAYER_SIDE && !u.dead);
  const enemies = state.units.filter((u) => u.side === ENEMY_SIDE && !u.dead);

  state.units.forEach((unit) => {
    if (unit.dead) return;

    unit.animTime += delta;
    unit.attackCooldown = Math.max(0, unit.attackCooldown - delta);

    const opposition = unit.side === PLAYER_SIDE ? enemies : friendlies;
    let target = opposition
      .filter((o) => !o.dead)
      .sort((a, b) => Math.abs(a.x - unit.x) - Math.abs(b.x - unit.x))[0];

    const inRange = target ? withinRange(unit, target) : false;
    if (!inRange) {
      handleMovement(unit, delta);
    }

    if (target && inRange && unit.attackCooldown <= 0) {
      if (unit.projectileSpeed && Math.abs(target.x - unit.x) > 35) {
        state.projectiles.push(createProjectile(unit));
        unit.attackCooldown = 1 / unit.attackSpeed;
      } else {
        attack(unit, target);
      }
    }

    const allies = unit.side === PLAYER_SIDE ? friendlies : enemies;
    const sorted = allies.sort((a, b) => (unit.side === PLAYER_SIDE ? a.x - b.x : b.x - a.x));
    const index = sorted.indexOf(unit);
    if (index > 0) {
      const leader = sorted[index - 1];
      const gap = unit.side === PLAYER_SIDE ? unit.x - leader.x : leader.x - unit.x;
      if (gap < 28) {
        unit.x += unit.side === PLAYER_SIDE ? (28 - gap) : -(28 - gap);
      }
    }

    if (unit.side === PLAYER_SIDE) {
      const distanceToBase = state.enemyBase.x - (unit.x + unit.width);
      if (distanceToBase <= 12 && unit.attackCooldown <= 0) {
        damageBase(state.enemyBase, unit.damage);
        unit.attackCooldown = 1 / unit.attackSpeed;
      }
    } else {
      const distanceToBase = state.playerBase.x + state.playerBase.width - unit.x;
      if (distanceToBase >= -12 && unit.attackCooldown <= 0) {
        damageBase(state.playerBase, unit.damage);
        unit.attackCooldown = 1 / unit.attackSpeed;
      }
    }
  });

  state.units = state.units.filter((unit) => !unit.dead);
}

function updateIncome(delta) {
  state.carrotFloat += state.incomePerSecond * delta;
  state.carrots = Math.floor(state.carrotFloat);
}

function queueWave() {
  const context = state.levelContext;
  if (!context) return;
  const { world, difficulty, levelIndex } = context;
  const bossLevel = levelIndex === 9;
  const waveIndex = state.wave;
  const baseDelay = 1.7;
  const roster = [];

  const families = world.enemyFamilies;
  const bundles = Math.min(6 + waveIndex + levelIndex, 15);

  for (let i = 0; i < bundles; i += 1) {
    const family = families[Math.min(families.length - 1, Math.floor(i / 3))];
    const scale = 0.9 + waveIndex * 0.12 + difficulty * 0.35 + i * 0.03;
    const stats = {
      ...family.base,
      label: family.label,
      style: family.style,
      maxHealth: Math.round(family.base.maxHealth * scale),
      damage: Math.round(family.base.damage * (0.92 + waveIndex * 0.08)),
      speed: family.base.speed * (0.9 + waveIndex * 0.04),
    };
    roster.push({
      time: baseDelay * i + Math.random() * 0.6,
      stats,
    });
  }

  if (bossLevel && waveIndex === 3) {
    const boss = world.boss;
    const bossStats = {
      ...boss.base,
      label: boss.label,
      style: boss.style,
      maxHealth: Math.round(boss.base.maxHealth * (0.9 + difficulty * 0.35)),
      damage: Math.round(boss.base.damage * (1 + difficulty * 0.4)),
      speed: boss.base.speed * (0.9 + difficulty * 0.12),
      attackSpeed: boss.base.attackSpeed * (0.9 + difficulty * 0.08),
      attackRange: boss.base.attackRange,
    };
    roster.push({ time: baseDelay * bundles + 2.5, stats: bossStats });
  }

  state.enemySpawnQueue = roster;
  state.waveTimer = 0;
}

function updateSpawnQueue(delta) {
  if (state.enemySpawnQueue.length === 0) {
    const enemyAlive = state.units.some((u) => u.side === ENEMY_SIDE && !u.dead);
    if (!enemyAlive) {
      state.wave += 1;
      resetWaveEconomy(state.wave);
      updateButtons();
      queueWave();
      waveDisplay.textContent = state.wave;
    }
    return;
  }

  state.waveTimer += delta;
  while (state.enemySpawnQueue.length > 0 && state.waveTimer >= state.enemySpawnQueue[0].time) {
    const entry = state.enemySpawnQueue.shift();
    spawnEnemy(entry.stats);
  }
}

function updateButtons() {
  spawnButtons.forEach((button, index) => {
    const template = state.squad[index];
    if (!template) {
      button.textContent = "Select donkey";
      button.disabled = true;
    } else {
      button.textContent = `Deploy ${template.name} (${template.cost})`;
      button.disabled = state.carrots < template.cost || state.gameOver || !meta.inBattle;
    }
  });
  upgradeIncomeButton.disabled = state.carrots < state.incomeCost || state.gameOver || !meta.inBattle;
  openLobbyButton.disabled = meta.inBattle && !state.gameOver;
}

function updateUI() {
  carrotDisplay.textContent = Math.floor(state.carrots);
  waveDisplay.textContent = state.wave;
  worldDisplay.textContent = (state.levelContext?.worldIndex ?? meta.selectedWorld) + 1;
  levelDisplay.textContent = (state.levelContext?.levelIndex ?? meta.selectedLevel) + 1;
  upgradeIncomeButton.textContent = `Upgrade Farm (${state.incomeCost})`;
  updateButtons();
  syncLobbyCarrots();
}

function drawSkyGradient() {
  const { skyTop, skyBottom } = state.palette;
  const gradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  gradient.addColorStop(0, skyTop);
  gradient.addColorStop(1, skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, GROUND_Y);
}

function drawBackground() {
  drawSkyGradient();
  const { hill1, hill2, cloud, horizon } = state.palette;

  const horizonGradient = ctx.createLinearGradient(0, GROUND_Y - 80, 0, GROUND_Y);
  horizonGradient.addColorStop(0, `${horizon}22`);
  horizonGradient.addColorStop(1, "transparent");
  ctx.fillStyle = horizonGradient;
  ctx.fillRect(0, GROUND_Y - 80, canvas.width, 80);

  ctx.fillStyle = hill1;
  ctx.beginPath();
  ctx.moveTo(-60, GROUND_Y);
  ctx.quadraticCurveTo(180, GROUND_Y - 140, 420, GROUND_Y);
  ctx.quadraticCurveTo(620, GROUND_Y - 90, canvas.width + 80, GROUND_Y);
  ctx.lineTo(canvas.width + 80, GROUND_Y + 20);
  ctx.lineTo(-60, GROUND_Y + 20);
  ctx.fill();

  ctx.fillStyle = hill2;
  ctx.beginPath();
  ctx.moveTo(120, GROUND_Y);
  ctx.quadraticCurveTo(460, GROUND_Y - 100, 760, GROUND_Y);
  ctx.quadraticCurveTo(860, GROUND_Y - 60, canvas.width + 50, GROUND_Y);
  ctx.lineTo(canvas.width + 50, GROUND_Y + 20);
  ctx.lineTo(120, GROUND_Y + 20);
  ctx.fill();

  const time = performance.now() * 0.00005;
  ctx.fillStyle = cloud;
  for (let i = 0; i < 5; i += 1) {
    const offset = ((time + i * 0.2) % 1) * canvas.width * 1.2 - 100;
    ctx.beginPath();
    ctx.ellipse(offset, 100 + i * 20, 80, 24, 0, 0, Math.PI * 2);
    ctx.ellipse(offset + 40, 90 + i * 20, 60, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(offset + 90, 105 + i * 20, 70, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const groundGradient = ctx.createLinearGradient(0, GROUND_Y, 0, canvas.height);
  groundGradient.addColorStop(0, state.palette.groundPrimary);
  groundGradient.addColorStop(1, state.palette.groundSecondary);
  ctx.fillStyle = groundGradient;
  ctx.fillRect(0, GROUND_Y, canvas.width, canvas.height - GROUND_Y);

  // add grass patches
  ctx.fillStyle = withAlpha("#ffffff", 0.05);
  for (let i = 0; i < 8; i += 1) {
    const patchX = 60 + i * 120;
    ctx.beginPath();
    ctx.ellipse(patchX, GROUND_Y - 6, 36, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // fence posts for depth
  ctx.strokeStyle = withAlpha("#ffffff", 0.1);
  ctx.lineWidth = 3;
  for (let i = 0; i < 10; i += 1) {
    const fx = 40 + i * 90;
    ctx.beginPath();
    ctx.moveTo(fx, GROUND_Y - 12);
    ctx.lineTo(fx, GROUND_Y - 38);
    ctx.stroke();
  }
}

function drawBase(base, side) {
  const towerWidth = base.width + 28;
  const bodyX = base.x - 14;
  const palette = side === PLAYER_SIDE
    ? { body: "#f5d089", shadow: "#d38b3a", roof: "#ff9a5c", accent: "#ffe3b0", window: "#fff9d8", flag: "#ffe17c" }
    : { body: "#ff728a", shadow: "#c4495b", roof: "#c12f52", accent: "#ffd0da", window: "#ffe5ec", flag: "#ff99b3" };

  ctx.save();

  // foundation
  ctx.fillStyle = withAlpha(palette.shadow, 0.55);
  ctx.beginPath();
  ctx.roundRect(bodyX - 10, GROUND_Y - 18, towerWidth + 20, 18, 8);
  ctx.fill();

  // tower body
  const bodyGradient = ctx.createLinearGradient(0, GROUND_Y - BASE_VISUAL_HEIGHT, 0, GROUND_Y - 20);
  bodyGradient.addColorStop(0, palette.body);
  bodyGradient.addColorStop(1, withAlpha(palette.shadow, 0.85));
  ctx.fillStyle = bodyGradient;
  ctx.beginPath();
  ctx.roundRect(bodyX, GROUND_Y - BASE_VISUAL_HEIGHT, towerWidth, BASE_VISUAL_HEIGHT - 20, 18);
  ctx.fill();

  // accent band
  ctx.fillStyle = withAlpha(palette.accent, 0.85);
  ctx.fillRect(bodyX, GROUND_Y - BASE_VISUAL_HEIGHT + 32, towerWidth, 10);

  // windows
  ctx.fillStyle = palette.window;
  const windowCount = 3;
  for (let i = 0; i < windowCount; i += 1) {
    const windowWidth = 18;
    const gap = (towerWidth - windowCount * windowWidth) / (windowCount + 1);
    const wx = bodyX + gap + i * (windowWidth + gap);
    ctx.beginPath();
    ctx.roundRect(wx, GROUND_Y - BASE_VISUAL_HEIGHT + 58, windowWidth, 22, 6);
    ctx.fill();
  }

  // roof
  ctx.fillStyle = palette.roof;
  ctx.beginPath();
  ctx.moveTo(bodyX - 8, GROUND_Y - BASE_VISUAL_HEIGHT + 12);
  ctx.lineTo(bodyX + towerWidth / 2, GROUND_Y - BASE_VISUAL_HEIGHT - 30);
  ctx.lineTo(bodyX + towerWidth + 8, GROUND_Y - BASE_VISUAL_HEIGHT + 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = withAlpha("#ffffff", 0.25);
  ctx.lineWidth = 2;
  ctx.stroke();

  // flag mast
  const mastX = side === PLAYER_SIDE ? bodyX + towerWidth - 12 : bodyX + 12;
  ctx.strokeStyle = withAlpha(palette.window, 0.9);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(mastX, GROUND_Y - BASE_VISUAL_HEIGHT - 26);
  ctx.lineTo(mastX, GROUND_Y - BASE_VISUAL_HEIGHT + 18);
  ctx.stroke();

  ctx.fillStyle = palette.flag;
  ctx.beginPath();
  ctx.moveTo(mastX, GROUND_Y - BASE_VISUAL_HEIGHT - 26);
  ctx.lineTo(mastX + (side === PLAYER_SIDE ? 20 : -20), GROUND_Y - BASE_VISUAL_HEIGHT - 14);
  ctx.lineTo(mastX, GROUND_Y - BASE_VISUAL_HEIGHT - 2);
  ctx.closePath();
  ctx.fill();

  // subtle shading
  ctx.fillStyle = withAlpha("#000000", 0.12);
  ctx.beginPath();
  ctx.roundRect(bodyX, GROUND_Y - BASE_VISUAL_HEIGHT, towerWidth, BASE_VISUAL_HEIGHT - 20, 18);
  ctx.fill();

  // health bar
  const healthRatio = base.health / base.maxHealth;
  const barWidth = towerWidth + 30;
  const barX = bodyX - 15;
  const barY = GROUND_Y - BASE_VISUAL_HEIGHT - 24;
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(barX, barY, barWidth, 12);
  ctx.fillStyle = side === PLAYER_SIDE ? "#7cffb1" : "#ff8a9b";
  ctx.fillRect(barX, barY, barWidth * Math.max(0, healthRatio), 12);

  ctx.restore();
}

function drawUnit(unit) {
  ctx.save();
  ctx.translate(unit.x, unit.y);
  const direction = unit.side === PLAYER_SIDE ? 1 : -1;
  ctx.scale(direction, 1);

  const bob = Math.sin(unit.animTime * 6 + unit.animationOffset) * 4;
  ctx.translate(0, -bob);

  ctx.save();
  ctx.scale(1, 0.3);
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(10, 0, 24, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const bodyGradient = ctx.createLinearGradient(0, -unit.height, 0, -12);
  bodyGradient.addColorStop(0, `${unit.style.body}`);
  bodyGradient.addColorStop(1, `${unit.style.body}dd`);
  ctx.fillStyle = bodyGradient;
  ctx.beginPath();
  ctx.moveTo(0, -unit.height + 12);
  ctx.quadraticCurveTo(unit.width * 0.5, -unit.height - 12, unit.width, -unit.height + 16);
  ctx.lineTo(unit.width, -16);
  ctx.quadraticCurveTo(unit.width * 0.6, 0, unit.width * 0.2, -2);
  ctx.lineTo(0, -8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = unit.style.mane;
  ctx.beginPath();
  ctx.moveTo(unit.width * 0.6, -unit.height + 10);
  ctx.quadraticCurveTo(unit.width * 0.8, -unit.height - 12, unit.width * 0.7, -unit.height - 24);
  ctx.quadraticCurveTo(unit.width * 0.5, -unit.height - 10, unit.width * 0.4, -unit.height + 6);
  ctx.fill();

  ctx.fillStyle = `${unit.style.saddle}aa`;
  ctx.beginPath();
  ctx.roundRect(unit.width * 0.4, -unit.height + 18, unit.width * 0.32, unit.height * 0.58, 12);
  ctx.fill();

  ctx.fillStyle = unit.style.body;
  ctx.beginPath();
  ctx.roundRect(unit.width - 16, -unit.height - 10, 20, 24, 8);
  ctx.fill();

  ctx.fillStyle = unit.style.eye;
  ctx.beginPath();
  ctx.ellipse(unit.width, -unit.height, 5, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1b1b1b";
  ctx.beginPath();
  ctx.ellipse(unit.width + 1, -unit.height, 2.4, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  const roleType = (unit.role || "").toLowerCase();
  if (roleType.includes("mystic")) {
    ctx.fillStyle = withAlpha("#bfe3ff", 0.6);
    ctx.beginPath();
    ctx.arc(unit.width - 8, -unit.height - 26, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  if (roleType.includes("marksman")) {
    ctx.fillStyle = withAlpha("#8ff7c2", 0.55);
    ctx.fillRect(unit.width * 0.3, -unit.height + 6, unit.width * 0.35, 6);
  }
  if (roleType.includes("support")) {
    ctx.fillStyle = withAlpha("#ffd06c", 0.65);
    ctx.beginPath();
    ctx.arc(unit.width * 0.35, -unit.height + 24, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = unit.style.mane;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(2, -unit.height + 18);
  ctx.quadraticCurveTo(-8, -unit.height + 28, -12, -unit.height + 6);
  ctx.stroke();

  const gait = Math.sin(unit.animTime * 10 + unit.animationOffset);
  ctx.fillStyle = "#302621";
  for (let i = 0; i < 2; i += 1) {
    const offset = i === 0 ? gait * 3 : -gait * 3;
    ctx.save();
    ctx.translate(unit.width * (0.35 + i * 0.3), offset);
    ctx.fillRect(-4, -10, 8, 12);
    ctx.restore();
  }

  ctx.restore();

  const healthRatio = Math.max(0, unit.health / unit.maxHealth);
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(unit.x - 20, unit.y - unit.height - 28, 46, 7);
  ctx.fillStyle = unit.side === PLAYER_SIDE ? "#7cffb1" : "#ff8a9b";
  ctx.fillRect(unit.x - 20, unit.y - unit.height - 28, 46 * healthRatio, 7);
}

function drawProjectiles() {
  state.projectiles.forEach((p) => {
    p.trail.forEach((trailPoint, index) => {
      const fade = Math.max(0, 0.5 - (p.trail.length - index) * 0.05);
      ctx.fillStyle = withAlpha(p.color, fade);
      ctx.beginPath();
      ctx.arc(trailPoint.x, trailPoint.y, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius + 8);
    gradient.addColorStop(0, withAlpha(p.color, 0.9));
    gradient.addColorStop(1, withAlpha(p.color, 0));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = withAlpha(p.color, 0.95);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawEffects() {
  state.effects.forEach((effect) => {
    const t = Math.max(0, effect.life / effect.duration);
    switch (effect.type) {
      case "slash":
        ctx.save();
        ctx.translate(effect.x, effect.y);
        ctx.rotate(effect.direction * 0.55);
        ctx.fillStyle = withAlpha(effect.color, 0.55 * t + 0.15);
        ctx.fillRect(-28 * effect.size, -5, 56 * effect.size, 10);
        ctx.fillStyle = withAlpha("#ffffff", 0.25 * t);
        ctx.fillRect(-18 * effect.size, -2, 36 * effect.size, 4);
        ctx.restore();
        break;
      case "burst":
        ctx.save();
        ctx.globalAlpha = t;
        ctx.fillStyle = withAlpha(effect.color, 0.45 * t + 0.2);
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, 14 * effect.size * t + 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = withAlpha("#ffffff", 0.28 * t);
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, 6 * effect.size * t + 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      default:
        break;
    }
  });
}

function drawOverlayMessage() {
  if (!state.message) return;
  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#faf5e9";
  ctx.font = "36px Trebuchet MS";
  ctx.textAlign = "center";
  ctx.fillText(state.message, canvas.width / 2, canvas.height / 2);
  ctx.restore();
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBackground();
  drawBase(state.playerBase, PLAYER_SIDE);
  drawBase(state.enemyBase, ENEMY_SIDE);
  state.units.forEach(drawUnit);
  drawEffects();
  drawProjectiles();
  drawOverlayMessage();
}

function update(delta) {
  if (meta.inBattle && !state.gameOver) {
    updateIncome(delta);
    updateSpawnQueue(delta);
    updateUnits(delta);
    updateProjectiles(delta);
  }
  updateUI();
  updateEffects(delta);
}

function gameLoop(timestamp) {
  const delta = Math.min((timestamp - state.lastTimestamp) / 1000, 0.05);
  state.lastTimestamp = timestamp;
  update(delta);
  render();
  requestAnimationFrame(gameLoop);
}

function hydrateSquadFromDeck() {
  state.squad = getBattleSquad();
  updateSpawnButtonLabels();
}

function resetBattle() {
  state.units = [];
  state.projectiles = [];
  state.wave = 1;
  state.waveTimer = 0;
  state.enemySpawnQueue = [];
  state.gameOver = false;
  state.message = "";
  state.effects = [];
  state.waveIncomeBonus = 0;
  hydrateSquadFromDeck();
}

function startExpedition() {
  if (meta.deck.length !== 5) {
    promptBattleLineup();
    return;
  }
  const worldIndex = Number(worldSelect.value);
  const levelIndex = Number(levelSelect.value);
  if (!isWorldUnlocked(worldIndex) || !isLevelUnlocked(worldIndex, levelIndex)) {
    lobbyMessage.textContent = "That level is still locked.";
    return;
  }
  meta.selectedWorld = worldIndex;
  meta.selectedLevel = levelIndex;

  const context = buildLevelContext(worldIndex, levelIndex);
  state.levelContext = context;
  state.palette = context.world.palette;
  state.playerBase.maxHealth = context.playerBaseHealth;
  state.playerBase.health = context.playerBaseHealth;
  state.enemyBase.maxHealth = context.enemyBaseHealth;
  state.enemyBase.health = context.enemyBaseHealth;

  resetBattle();
  const startingCarrots = computeStartingCarrots(worldIndex, levelIndex);
  state.carrotFloat = startingCarrots;
  state.carrots = Math.floor(startingCarrots);
  resetWaveEconomy(1);
  updateButtons();
  queueWave();
  waveDisplay.textContent = state.wave;
  state.lastTimestamp = performance.now();
  meta.inBattle = true;
  syncLobbyCarrots();
  closeLobby();
  lobbyMessage.textContent = "Good luck out there!";
}

function buildLevelContext(worldIndex, levelIndex) {
  const world = WORLD_DATA[worldIndex];
  const difficulty = 1 + worldIndex * 0.2 + levelIndex * 0.12;
  const bossBoost = levelIndex === 9 ? 1.25 + worldIndex * 0.15 : 1;
  return {
    worldIndex,
    levelIndex,
    world,
    difficulty,
    enemyBaseHealth: Math.round(1100 + levelIndex * 120 + worldIndex * 180 * bossBoost),
    playerBaseHealth: Math.round(1100 + levelIndex * 80 + worldIndex * 120),
    reward: world.reward.base + levelIndex * world.reward.perLevel + (levelIndex === 9 ? world.reward.bossBonus : 0),
  };
}

function openLobby(initial = false) {
  lobbyOverlay.classList.add("visible");
  meta.inBattle = initial ? meta.inBattle : false;
  syncLobbyCarrots();
  renderWorldGrid();
  updateLevelOptions(meta.selectedWorld);
  renderStable();
  renderDeck();
  setActiveTab(meta.activeTab || "expedition");
  syncStableControls();
}

function closeLobby() {
  lobbyOverlay.classList.remove("visible");
}

function upgradeDonkey(donkeyId) {
  if (!meta.inventory.has(donkeyId)) return;
  const cost = getUpgradeCost(donkeyId);
  if (cost === null) {
    lobbyMessage.textContent = "That donkey is already max level.";
    return;
  }
  if (meta.lobbyCarrots < cost) {
    lobbyMessage.textContent = "Earn more carrots to upgrade.";
    return;
  }
  meta.lobbyCarrots -= cost;
  meta.upgrades[donkeyId] = (meta.upgrades[donkeyId] ?? 0) + 1;
  syncLobbyCarrots();
  renderStable();
  renderDeck();
  updateSpawnButtonLabels();
  lobbyMessage.textContent = "Donkey upgraded!";
}

function setupEventListeners() {
  spawnButtons.forEach((button, index) => {
    button.addEventListener("click", () => spawnFriendly(index));
  });

  upgradeIncomeButton.addEventListener("click", upgradeFarm);
  openLobbyButton.addEventListener("click", () => openLobby());
  closeLobbyButton.addEventListener("click", closeLobby);
  startExpeditionButton.addEventListener("click", startExpedition);
  openPodButton.addEventListener("click", () => handleGachaRoll(1));
  openFivePodButton.addEventListener("click", () => handleGachaRoll(5));

  battleNowButton.addEventListener("click", promptBattleLineup);

  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      setActiveTab(button.dataset.tab);
    });
  });

  if (stableSortSelect) {
    stableSortSelect.addEventListener("change", (event) => {
      meta.stableSort = event.target.value;
      renderStable();
    });
  }

  if (stableSearchInput) {
    stableSearchInput.addEventListener("input", (event) => {
      meta.stableSearch = event.target.value;
      renderStable();
    });
  }

  stableFilterChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      meta.stableFilter = chip.dataset.filter;
      syncStableControls();
      renderStable();
    });
  });

  worldSelect.addEventListener("change", (event) => {
    const worldIndex = Number(event.target.value);
    setSelectedWorld(worldIndex);
  });

  levelSelect.addEventListener("change", (event) => {
    setSelectedLevel(Number(event.target.value));
  });

  worldGrid.addEventListener("click", (event) => {
    const target = event.target.closest(".world-pill");
    if (!target) return;
    const index = Number(target.dataset.world);
    if (!isWorldUnlocked(index)) {
      lobbyMessage.textContent = "Beat previous worlds to unlock this expedition.";
      return;
    }
    setSelectedWorld(index);
    lobbyMessage.textContent = "";
  });

  levelGrid.addEventListener("click", (event) => {
    const target = event.target.closest(".level-pill");
    if (!target) return;
    const index = Number(target.dataset.level);
    setSelectedLevel(index);
  });

  stableList.addEventListener("click", (event) => {
    const upgradeBtn = event.target.closest("button[data-upgrade]");
    if (upgradeBtn) {
      event.stopPropagation();
      upgradeDonkey(upgradeBtn.dataset.upgrade);
      return;
    }
    const equipBtn = event.target.closest("button[data-equip]");
    if (equipBtn) {
      event.stopPropagation();
      selectDonkeyForDeck(equipBtn.dataset.equip);
      return;
    }
    const card = event.target.closest(".stable-card");
    if (!card) return;
    selectDonkeyForDeck(card.dataset.id);
  });

  deckSlots.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-remove]");
    if (!button) return;
    removeDonkeyFromDeck(button.dataset.remove);
  });

  document.addEventListener("keydown", (event) => {
    if (lobbyOverlay.classList.contains("visible")) return;
    if (state.gameOver || !meta.inBattle) return;
    const key = event.key;
    if (key >= "1" && key <= "5") {
      spawnFriendly(Number(key) - 1);
    }
    if (key.toLowerCase() === "u") upgradeFarm();
  });
}

function init() {
  unlockInitialDonkeys();
  populateWorldOptions();
  renderStable();
  renderDeck();
  updateSpawnButtonLabels();
  syncLobbyCarrots();
  setupEventListeners();
  hydrateSquadFromDeck();
  openLobby(true);
  render();
  requestAnimationFrame((ts) => {
    state.lastTimestamp = ts;
    requestAnimationFrame(gameLoop);
  });
}

init();
