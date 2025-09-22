const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const carrotDisplay = document.getElementById("carrotCount");
const waveDisplay = document.getElementById("waveDisplay");
const spawnButtons = {
  basic: document.getElementById("spawnDonkey"),
  heavy: document.getElementById("spawnKnight"),
  mystic: document.getElementById("spawnMage"),
};
const upgradeIncomeButton = document.getElementById("upgradeIncome");

const GROUND_Y = canvas.height - 60;
const PLAYER_SIDE = "player";
const ENEMY_SIDE = "enemy";

const donkeyCatalog = {
  basic: {
    label: "Plains Donkey",
    cost: 50,
    maxHealth: 85,
    speed: 55,
    damage: 12,
    attackSpeed: 1.1,
    attackRange: 35,
    color: "#8ad66c",
    critChance: 0.05,
    critMultiplier: 2.0,
  },
  heavy: {
    label: "Armored Donkey",
    cost: 120,
    maxHealth: 230,
    speed: 32,
    damage: 28,
    attackSpeed: 0.75,
    attackRange: 40,
    color: "#6c9f4c",
    critChance: 0.08,
    critMultiplier: 1.6,
  },
  mystic: {
    label: "Mystic Donkey",
    cost: 200,
    maxHealth: 140,
    speed: 45,
    damage: 12,
    attackSpeed: 1.5,
    attackRange: 120,
    projectileSpeed: 240,
    color: "#a3f7ff",
    critChance: 0.18,
    critMultiplier: 2.5,
  },
};

const enemyRoster = [
  {
    label: "Rowdy Goat",
    maxHealth: 70,
    speed: 50,
    damage: 11,
    attackSpeed: 1.0,
    attackRange: 30,
    color: "#f45d6a",
  },
  {
    label: "War Boar",
    maxHealth: 140,
    speed: 36,
    damage: 20,
    attackSpeed: 0.9,
    attackRange: 36,
    color: "#e03652",
  },
  {
    label: "Siege Yak",
    maxHealth: 260,
    speed: 24,
    damage: 36,
    attackSpeed: 0.6,
    attackRange: 55,
    color: "#ff838f",
  },
];

const state = {
  carrots: 120,
  carrotFloat: 120,
  incomePerSecond: 28,
  incomeLevel: 1,
  incomeCost: 150,
  units: [],
  projectiles: [],
  wave: 1,
  waveTimer: 0,
  enemySpawnQueue: [],
  playerBase: { x: 80, width: 40, health: 1200, maxHealth: 1200 },
  enemyBase: { x: canvas.width - 120, width: 40, health: 1200, maxHealth: 1200 },
  lastTimestamp: performance.now(),
  gameOver: false,
  message: "",
};

function createUnit(stats, side) {
  const direction = side === PLAYER_SIDE ? 1 : -1;
  return {
    side,
    label: stats.label,
    x: side === PLAYER_SIDE ? state.playerBase.x + state.playerBase.width + 10 : state.enemyBase.x - 10,
    y: GROUND_Y,
    width: 36,
    height: 46,
    health: stats.maxHealth,
    maxHealth: stats.maxHealth,
    speed: stats.speed * direction,
    baseSpeed: stats.speed,
    damage: stats.damage,
    attackSpeed: stats.attackSpeed,
    attackCooldown: 0,
    attackRange: stats.attackRange,
    color: stats.color,
    projectileSpeed: stats.projectileSpeed ?? 0,
    critChance: stats.critChance ?? 0,
    critMultiplier: stats.critMultiplier ?? 1,
    idleTime: 0,
  };
}

function createProjectile(unit) {
  const direction = unit.side === PLAYER_SIDE ? 1 : -1;
  return {
    side: unit.side,
    x: unit.x + (direction > 0 ? unit.width : -8),
    y: unit.y - unit.height / 2,
    radius: 6,
    speed: unit.projectileSpeed || 220,
    damage: unit.damage,
    critChance: unit.critChance,
    critMultiplier: unit.critMultiplier,
    direction,
  };
}

function queueWave(waveNumber) {
  const baseDelay = 1.8;
  const difficultyScale = 1 + (waveNumber - 1) * 0.18;
  const roster = [];

  const bundleCount = Math.min(5 + waveNumber, 14);
  for (let i = 0; i < bundleCount; i += 1) {
    const template = enemyRoster[Math.min(enemyRoster.length - 1, Math.floor(i / 3))];
    const scaled = {
      ...template,
      maxHealth: Math.round(template.maxHealth * difficultyScale),
      damage: Math.round(template.damage * (0.9 + difficultyScale * 0.4)),
      speed: template.speed * (0.9 + waveNumber * 0.02),
    };
    roster.push({
      time: baseDelay * i + Math.random() * 0.6,
      stats: scaled,
    });
  }

  state.enemySpawnQueue = roster;
  state.waveTimer = 0;
}

function spendCarrots(amount) {
  if (state.carrots < amount) return false;
  state.carrots -= amount;
  state.carrotFloat = state.carrots;
  return true;
}

function spawnFriendly(key) {
  const stats = donkeyCatalog[key];
  if (!stats) return;
  if (!spendCarrots(stats.cost)) return;
  state.units.push(createUnit(stats, PLAYER_SIDE));
}

function spawnEnemy(stats) {
  state.units.push(createUnit(stats, ENEMY_SIDE));
}

function upgradeFarm() {
  if (!spendCarrots(state.incomeCost)) return;
  state.incomeLevel += 1;
  state.incomePerSecond += 8 + state.incomeLevel * 3;
  state.incomeCost = Math.round(state.incomeCost * 1.55);
  upgradeIncomeButton.textContent = `Upgrade Farm (${state.incomeCost})`;
}

function isOpposing(a, b) {
  return a.side !== b.side;
}

function getEnemiesFor(unit) {
  return state.units.filter((u) => isOpposing(unit, u) && !u.dead);
}

function handleMovement(unit, delta) {
  if (unit.projectileSpeed) {
    // ranged units nudge forward but can shoot from distance
    unit.x += unit.speed * 0.4 * delta;
  } else {
    unit.x += unit.speed * delta;
  }

  // Keep within battlefield bounds
  unit.x = Math.min(unit.x, state.enemyBase.x - 25);
  unit.x = Math.max(unit.x, state.playerBase.x + state.playerBase.width + 5);
}

function withinRange(unit, target) {
  const distance = Math.abs(target.x - unit.x);
  return distance <= unit.attackRange + 12;
}

function attack(unit, target) {
  const crit = Math.random() < unit.critChance;
  const damage = crit ? Math.round(unit.damage * unit.critMultiplier) : unit.damage;
  target.health -= damage;
  unit.attackCooldown = 1 / unit.attackSpeed;
  if (target.health <= 0) {
    target.dead = true;
    if (target.side === ENEMY_SIDE) {
      state.carrotFloat += 24 + Math.round(Math.random() * 20);
    }
  }
}

function updateProjectiles(delta) {
  state.projectiles.forEach((p) => {
    p.x += p.speed * p.direction * delta;
    const targets = state.units.filter((u) => u.side !== p.side && !u.dead);
    for (const target of targets) {
      if (Math.abs(target.x - p.x) < 16 && Math.abs(target.y - p.y) < 24) {
        const crit = Math.random() < p.critChance;
        const damage = crit ? Math.round(p.damage * p.critMultiplier) : p.damage;
        target.health -= damage;
        p.dead = true;
        if (target.health <= 0) {
          target.dead = true;
          if (target.side === ENEMY_SIDE) {
            state.carrotFloat += 28 + Math.round(Math.random() * 25);
          }
        }
        break;
      }
    }

    if (p.x < state.playerBase.x - 40 || p.x > state.enemyBase.x + 40) {
      p.dead = true;
    }
  });

  state.projectiles = state.projectiles.filter((p) => !p.dead);
}

function damageBase(targetBase, damage) {
  targetBase.health -= damage;
  if (targetBase.health <= 0 && !state.gameOver) {
    targetBase.health = 0;
    state.gameOver = true;
    state.message = targetBase === state.enemyBase ? "The enemy barn falls! You win!" : "Your barn collapsed. Defeat.";
  }
}

function updateUnits(delta) {
  const friendlyOrder = state.units
    .filter((u) => u.side === PLAYER_SIDE && !u.dead)
    .sort((a, b) => a.x - b.x);
  const enemyOrder = state.units
    .filter((u) => u.side === ENEMY_SIDE && !u.dead)
    .sort((a, b) => b.x - a.x);

  state.units.forEach((unit) => {
    if (unit.dead) return;

    unit.attackCooldown = Math.max(0, unit.attackCooldown - delta);

    const enemies = getEnemiesFor(unit);
    let target = null;

    if (enemies.length > 0) {
      enemies.sort((a, b) => Math.abs(a.x - unit.x) - Math.abs(b.x - unit.x));
      target = enemies[0];
    }

    let inRange = false;
    if (target) {
      inRange = withinRange(unit, target);
    }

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

    // Prevent overlap with allies to keep battle line clean
    const order = unit.side === PLAYER_SIDE ? friendlyOrder : enemyOrder;
    const index = order.indexOf(unit);
    if (index > 0) {
      const frontAlly = order[index - 1];
      const gap = unit.side === PLAYER_SIDE ? unit.x - frontAlly.x : frontAlly.x - unit.x;
      if (gap < 28) {
        unit.x += unit.side === PLAYER_SIDE ? (28 - gap) : -(28 - gap);
      }
    }

    // base damage check
    if (unit.side === PLAYER_SIDE) {
      const distanceToBase = state.enemyBase.x - (unit.x + unit.width);
      if (distanceToBase <= 10 && unit.attackCooldown <= 0) {
        damageBase(state.enemyBase, unit.damage);
        unit.attackCooldown = 1 / unit.attackSpeed;
      }
    } else {
      const distanceToBase = (state.playerBase.x + state.playerBase.width) - unit.x;
      if (distanceToBase >= -10 && unit.attackCooldown <= 0) {
        damageBase(state.playerBase, unit.damage);
        unit.attackCooldown = 1 / unit.attackSpeed;
      }
    }
  });

  state.units = state.units.filter((unit) => !unit.dead);
}

function updateButtons() {
  spawnButtons.basic.disabled = state.carrots < donkeyCatalog.basic.cost || state.gameOver;
  spawnButtons.heavy.disabled = state.carrots < donkeyCatalog.heavy.cost || state.gameOver;
  spawnButtons.mystic.disabled = state.carrots < donkeyCatalog.mystic.cost || state.gameOver;
  upgradeIncomeButton.disabled = state.carrots < state.incomeCost || state.gameOver;
}

function updateIncome(delta) {
  state.carrotFloat += state.incomePerSecond * delta;
  if (state.carrotFloat > state.carrots + 0.5) {
    state.carrots = Math.floor(state.carrotFloat);
  } else {
    state.carrots = Math.floor(state.carrotFloat);
  }
}

function updateSpawnQueue(delta) {
  if (state.enemySpawnQueue.length === 0) {
    // Start next wave if battlefield is clear
    const enemyUnitsLeft = state.units.some((u) => u.side === ENEMY_SIDE && !u.dead);
    if (!enemyUnitsLeft) {
      state.wave += 1;
      queueWave(state.wave);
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

function drawGround() {
  ctx.fillStyle = "#2e6430";
  ctx.fillRect(0, GROUND_Y, canvas.width, canvas.height - GROUND_Y);
}

function drawBackground() {
  ctx.fillStyle = "#79bfe3";
  ctx.fillRect(0, 0, canvas.width, GROUND_Y);

  // distant hills
  ctx.fillStyle = "#6fb36f";
  ctx.beginPath();
  ctx.moveTo(-50, GROUND_Y);
  ctx.quadraticCurveTo(160, GROUND_Y - 120, 420, GROUND_Y);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(260, GROUND_Y);
  ctx.quadraticCurveTo(580, GROUND_Y - 80, 960, GROUND_Y);
  ctx.fill();
}

function drawBase(base, side) {
  const baseHeight = 120;
  ctx.save();
  ctx.fillStyle = side === PLAYER_SIDE ? "#f0b43c" : "#f45d6a";
  ctx.fillRect(base.x, GROUND_Y - baseHeight, base.width, baseHeight);
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  ctx.fillRect(base.x, GROUND_Y - baseHeight, base.width, baseHeight);

  // health bar
  const healthRatio = base.health / base.maxHealth;
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(base.x - 10, GROUND_Y - baseHeight - 16, base.width + 20, 10);
  ctx.fillStyle = "#6cf39f";
  ctx.fillRect(base.x - 10, GROUND_Y - baseHeight - 16, (base.width + 20) * healthRatio, 10);
  ctx.restore();
}

function drawUnit(unit) {
  ctx.save();
  ctx.translate(unit.x, unit.y);

  const direction = unit.side === PLAYER_SIDE ? 1 : -1;
  ctx.scale(direction, 1);

  // body
  ctx.fillStyle = unit.color;
  ctx.fillRect(direction > 0 ? 0 : -unit.width, -unit.height, unit.width, unit.height);

  // head
  ctx.fillStyle = "#f0f0f0";
  const headWidth = 18;
  ctx.fillRect(direction > 0 ? unit.width - headWidth : -unit.width, -unit.height - 16, headWidth, 18);

  // ear triangles
  ctx.fillStyle = "#f7d28c";
  ctx.beginPath();
  const earBaseX = direction > 0 ? unit.width - headWidth / 2 : -unit.width + headWidth / 2;
  ctx.moveTo(earBaseX, -unit.height - 16);
  ctx.lineTo(earBaseX + direction * 8, -unit.height - 32);
  ctx.lineTo(earBaseX + direction * 4, -unit.height - 16);
  ctx.fill();

  // legs
  ctx.fillStyle = "#3a3326";
  ctx.fillRect(direction > 0 ? unit.width * 0.2 : -unit.width * 0.8, -6, 6, 12);
  ctx.fillRect(direction > 0 ? unit.width * 0.6 : -unit.width * 0.4, -6, 6, 12);

  ctx.restore();

  // health bar
  const healthRatio = Math.max(0, unit.health / unit.maxHealth);
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(unit.x - 18, unit.y - unit.height - 26, 40, 6);
  ctx.fillStyle = unit.side === PLAYER_SIDE ? "#7cffb1" : "#ffadba";
  ctx.fillRect(unit.x - 18, unit.y - unit.height - 26, 40 * healthRatio, 6);
}

function drawProjectiles() {
  ctx.fillStyle = "#fff";
  state.projectiles.forEach((p) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawOverlayMessage() {
  if (!state.message) return;
  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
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
  drawGround();
  drawBase(state.playerBase, PLAYER_SIDE);
  drawBase(state.enemyBase, ENEMY_SIDE);
  state.units.forEach(drawUnit);
  drawProjectiles();
  drawOverlayMessage();
}

function updateUI() {
  carrotDisplay.textContent = Math.floor(state.carrots);
  updateButtons();
}

function update(delta) {
  if (!state.gameOver && state.enemyBase.health > 0 && state.playerBase.health > 0) {
    updateIncome(delta);
    updateSpawnQueue(delta);
    updateUnits(delta);
    updateProjectiles(delta);
  }
  updateUI();
}

function gameLoop(timestamp) {
  const delta = (timestamp - state.lastTimestamp) / 1000;
  state.lastTimestamp = timestamp;
  update(delta);
  render();
  requestAnimationFrame(gameLoop);
}

spawnButtons.basic.addEventListener("click", () => spawnFriendly("basic"));
spawnButtons.heavy.addEventListener("click", () => spawnFriendly("heavy"));
spawnButtons.mystic.addEventListener("click", () => spawnFriendly("mystic"));
upgradeIncomeButton.addEventListener("click", upgradeFarm);

document.addEventListener("keydown", (event) => {
  if (state.gameOver) return;
  if (event.key === "1") spawnFriendly("basic");
  if (event.key === "2") spawnFriendly("heavy");
  if (event.key === "3") spawnFriendly("mystic");
  if (event.key.toLowerCase() === "u") upgradeFarm();
});

function init() {
  queueWave(state.wave);
  waveDisplay.textContent = state.wave;
  updateUI();
  render();
  requestAnimationFrame((ts) => {
    state.lastTimestamp = ts;
    requestAnimationFrame(gameLoop);
  });
}

init();
