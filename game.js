// ============================================================
// DBUP - Donkey Battle Ultimate Punch
// 75 Levels of Donkey Combat
// ============================================================

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.focus();

const W = canvas.width;
const H = canvas.height;

// ============================================================
// GAME STATE MACHINE
// ============================================================
const State = {
    TITLE: 'TITLE',
    SELECT: 'SELECT',
    LEVEL_INTRO: 'LEVEL_INTRO',
    FIGHT: 'FIGHT',
    LEVEL_CLEAR: 'LEVEL_CLEAR',
    SHOP: 'SHOP',
    BOSS_RETRY: 'BOSS_RETRY',
    GAME_OVER: 'GAME_OVER',
    CUTSCENE: 'CUTSCENE',
    VICTORY: 'VICTORY',
};
let gameState = State.TITLE;
let selectedDonkey = 0;
let currentLevel = 1;
const MAX_LEVEL = 75;
let winner = '';
let titleBlink = 0;
let introTimer = 0;
let clearTimer = 0;

// ============================================================
// INPUT
// ============================================================
const keys = {};
const keysJustPressed = {};

window.addEventListener('keydown', (e) => {
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','Enter','Escape'].includes(e.code)) {
        e.preventDefault();
    }
    if (!keys[e.code]) keysJustPressed[e.code] = true;
    keys[e.code] = true;
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

function justPressed(code) { return !!keysJustPressed[code]; }
function clearJustPressed() { for (const k in keysJustPressed) delete keysJustPressed[k]; }

// ============================================================
// PLAYER DONKEY DEFINITIONS
// ============================================================
const DONKEYS = [
    {
        name: 'Stan Donkey', desc: 'Balanced fighter',
        color: '#4a90d9', earColor: '#3a70b0',
        hp: 100, speed: 280, damage: 12,
        specialName: 'Aggressive Kicking', specialType: 'aggro_kick',
        width: 50, height: 70, attackRange: 65, specialRange: 100,
        attackStartup: 0.08, attackActive: 0.12, attackRecovery: 0.2,
        specialStartup: 0.1, specialActive: 0.6, specialRecovery: 0.3,
        blockReduction: 0.7, isPlayerDonkey: true,
    },
    {
        name: 'Big Donkey', desc: 'Slow but powerful',
        color: '#8B4513', earColor: '#6B3410',
        hp: 110, speed: 180, damage: 18,
        specialName: 'Spit Tidal Wave', specialType: 'tidal_wave',
        width: 65, height: 85, attackRange: 75, specialRange: 500,
        attackStartup: 0.12, attackActive: 0.15, attackRecovery: 0.3,
        specialStartup: 0.3, specialActive: 0.8, specialRecovery: 0.4,
        blockReduction: 0.8, isPlayerDonkey: true,
    },
    {
        name: 'Nom Nom Donkey', desc: 'Kicks rocks at foes',
        color: '#2ecc71', earColor: '#1ea055',
        hp: 105, speed: 250, damage: 10,
        specialName: 'Kick Rock', specialType: 'kick_rock',
        width: 52, height: 72, attackRange: 60, specialRange: 400,
        attackStartup: 0.08, attackActive: 0.12, attackRecovery: 0.2,
        specialStartup: 0.15, specialActive: 0.5, specialRecovery: 0.3,
        blockReduction: 0.7, isPlayerDonkey: true,
    },
    {
        name: 'Tiny Donkey', desc: 'Fast and evasive',
        color: '#e74c3c', earColor: '#c0392b',
        hp: 150, speed: 400, damage: 9,
        specialName: 'Disturbing Knives', specialType: 'knives',
        width: 38, height: 52, attackRange: 55, specialRange: 350,
        attackStartup: 0.05, attackActive: 0.8, attackRecovery: 0.15,
        specialStartup: 0.05, specialActive: 0.7, specialRecovery: 0.2,
        blockReduction: 0.5, isPlayerDonkey: true,
    },
];

// Secret 5th donkey - unlocked via search bar cheat
const ELVEN_DONKY_DEF = {
    name: 'Elven Donky', desc: 'Secret ancient warrior',
    color: '#9b59b6', earColor: '#8e44ad',
    hp: 300, speed: 600, damage: 50,
    specialName: 'The Multispear', specialType: 'multispear',
    width: 45, height: 65, attackRange: 70, specialRange: 450,
    attackStartup: 0.04, attackActive: 0.1, attackRecovery: 0.12,
    specialStartup: 0.05, specialActive: 0.5, specialRecovery: 0.2,
    blockReduction: 0.6, isPlayerDonkey: true, isElven: true,
};
let elvenUnlocked = false;

// ============================================================
// BOSS DEFINITIONS (Levels 25, 50, 75)
// ============================================================
const BOSS_DRAGON_FRUIT = {
    name: '🐉 Dragon Fruit',
    desc: 'BOSS - An Actual Dragon!',
    color: '#ff2d55', earColor: '#cc0033',
    hp: 300, speed: 220, damage: 20, specialDamage: 45,
    specialName: 'Fire Breath', specialCooldown: 3.0, specialType: 'fire',
    width: 90, height: 100, attackRange: 80, specialRange: 200,
    attackStartup: 0.1, attackActive: 0.15, attackRecovery: 0.25,
    specialStartup: 0.3, specialActive: 0.4, specialRecovery: 0.4,
    blockReduction: 0.8,
    isBoss: true, isMiniBoss: false, isDragon: true, level: 25,
};

const BOSS_GRAMPA = {
    name: '👴 Grampa Donky',
    desc: 'BOSS - With Grandma Donkys!',
    color: '#b0b0b0', earColor: '#888888',
    hp: 250, speed: 160, damage: 16, specialDamage: 30,
    specialName: 'Cane Whack', specialCooldown: 2.0, specialType: 'attack',
    width: 55, height: 75, attackRange: 80, specialRange: 85,
    attackStartup: 0.1, attackActive: 0.15, attackRecovery: 0.25,
    specialStartup: 0.2, specialActive: 0.2, specialRecovery: 0.3,
    blockReduction: 0.75,
    isBoss: true, isMiniBoss: false, isGrampa: true, level: 50,
};

const GRANDMA_DONKY_DEF = {
    name: 'Grandma Donky',
    desc: 'Helper',
    color: '#d4a0d4', earColor: '#b080b0',
    hp: 80, speed: 200, damage: 8, specialDamage: 15,
    specialName: 'Purse Swing', specialCooldown: 3.0, specialType: 'attack',
    width: 40, height: 58, attackRange: 55, specialRange: 60,
    attackStartup: 0.08, attackActive: 0.12, attackRecovery: 0.2,
    specialStartup: 0.15, specialActive: 0.15, specialRecovery: 0.3,
    blockReduction: 0.6,
    isBoss: false, isMiniBoss: false, isGrandma: true, level: 50,
};

const BOSS_EVIL_DONKY = {
    name: '💀 Evil Donky',
    desc: 'FINAL BOSS',
    color: '#111111', earColor: '#222222',
    hp: 400, speed: 300, damage: 25, specialDamage: 55,
    specialName: 'Dark Annihilation', specialCooldown: 2.5, specialType: 'dark',
    width: 75, height: 95, attackRange: 85, specialRange: 180,
    attackStartup: 0.06, attackActive: 0.15, attackRecovery: 0.2,
    specialStartup: 0.2, specialActive: 0.3, specialRecovery: 0.3,
    blockReduction: 0.85,
    isBoss: true, isMiniBoss: false, isEvil: true, level: 75,
};

// ============================================================
// ENEMY DONKEY GENERATOR (regular levels)
// ============================================================
const ENEMY_FIRST_NAMES = [
    'Grumpy','Dusty','Rusty','Cranky','Muddy','Rocky','Stubborn','Wild',
    'Angry','Sleepy','Sneaky','Rowdy','Burly','Feisty','Wicked','Shady',
    'Thunder','Iron','Shadow','Bone','Frost','Storm','Blaze','Stone',
    'Copper','Silver','Gold','Razor','Venom','Fang','Claw','Spike',
    'Brutal','Savage','Grim','Dark','Doom','Chaos','Rage','Fury',
    'Mighty','Swift','Heavy','Flash','Ghost','Flame','Smoke','Ash',
    'Steel','Bronze','Crimson','Scarlet','Cobalt','Jade','Onyx','Ivory',
    'Obsidian','Granite','Marble','Titan','Colossal','Ancient','Cursed','Dire',
    'Phantom','Rogue','Bandit','Outlaw','Rebel','Brute','Hulk','Goliath',
    'Mammoth','Behemoth','Apex','Alpha','Omega','Ultra','Supreme',
];

const ENEMY_COLORS = [
    '#c0392b','#e67e22','#8e44ad','#2c3e50','#d35400',
    '#7f8c8d','#27ae60','#2980b9','#f39c12','#1abc9c',
    '#e74c3c','#9b59b6','#34495e','#e91e63','#ff5722',
    '#795548','#607d8b','#3f51b5','#009688','#ff9800',
];

const ENEMY_SPECIALS = [
    { name: 'Head Butt', type: 'attack', dmgMult: 1.8, rangeMult: 1.0 },
    { name: 'Tail Whip', type: 'attack', dmgMult: 1.5, rangeMult: 1.3 },
    { name: 'Hoof Slam', type: 'attack', dmgMult: 2.0, rangeMult: 0.9 },
    { name: 'Charge Rush', type: 'dash', dmgMult: 1.6, rangeMult: 1.8 },
    { name: 'Bray Blast', type: 'attack', dmgMult: 1.7, rangeMult: 1.2 },
    { name: 'Donkey Kick', type: 'attack', dmgMult: 1.9, rangeMult: 1.1 },
    { name: 'Mud Fling', type: 'attack', dmgMult: 1.4, rangeMult: 1.5 },
    { name: 'Iron Hoof', type: 'attack', dmgMult: 2.2, rangeMult: 0.8 },
    { name: 'Stampede', type: 'dash', dmgMult: 1.8, rangeMult: 2.0 },
    { name: 'Mega Bray', type: 'attack', dmgMult: 2.5, rangeMult: 1.0 },
];

function seededRandom(seed) {
    let s = seed;
    return function() {
        s = (s * 16807 + 0) % 2147483647;
        return (s - 1) / 2147483646;
    };
}

function generateEnemyDonkey(level) {
    // Boss levels use hand-crafted definitions
    if (level === 25) return BOSS_DRAGON_FRUIT;
    if (level === 50) return BOSS_GRAMPA;
    if (level === 75) return BOSS_EVIL_DONKY;

    const rng = seededRandom(level * 7919 + 31);
    const isMiniBoss = level % 10 === 0;

    const t = (level - 1) / (MAX_LEVEL - 1);
    const difficultyMult = 1 + t * 2.5;

    const colorIdx = Math.floor(rng() * ENEMY_COLORS.length);
    const specialIdx = Math.floor(rng() * ENEMY_SPECIALS.length);
    const special = ENEMY_SPECIALS[specialIdx];

    let widthBase = 42 + rng() * 25;
    let heightBase = 55 + rng() * 35;
    if (isMiniBoss) { widthBase *= 1.2; heightBase *= 1.15; }

    const baseHp = 50 + rng() * 30;
    const baseSpeed = 160 + rng() * 150;
    const baseDmg = 6 + rng() * 6;

    let prefix = isMiniBoss ? '⚔ ' : '';
    const name = prefix + ENEMY_FIRST_NAMES[level - 1] + ' Donkey';
    const color = ENEMY_COLORS[colorIdx];
    const earColor = darkenColor(color, 0.3);
    const mbMult = isMiniBoss ? 1.5 : 1.0;

    return {
        name, desc: isMiniBoss ? 'Mini-Boss' : `Level ${level}`,
        color, earColor,
        hp: Math.round(baseHp * difficultyMult * mbMult),
        speed: Math.round(Math.min(baseSpeed * (1 + t * 0.8), 450)),
        damage: Math.round(baseDmg * difficultyMult * (isMiniBoss ? 1.3 : 1)),
        specialDamage: Math.round(baseDmg * special.dmgMult * difficultyMult * (isMiniBoss ? 1.3 : 1)),
        specialName: special.name, specialType: special.type,
        specialCooldown: Math.max(1.0, 2.5 - t * 1.0),
        width: Math.round(widthBase), height: Math.round(heightBase),
        attackRange: Math.round(55 + rng() * 20 + (isMiniBoss ? 10 : 0)),
        specialRange: Math.round(65 * special.rangeMult + (isMiniBoss ? 10 : 0)),
        attackStartup: Math.max(0.05, 0.12 - t * 0.04),
        attackActive: 0.12 + rng() * 0.05,
        attackRecovery: Math.max(0.15, 0.3 - t * 0.1),
        specialStartup: Math.max(0.08, 0.25 - t * 0.1),
        specialActive: 0.15 + rng() * 0.1,
        specialRecovery: Math.max(0.15, 0.4 - t * 0.15),
        blockReduction: 0.5 + rng() * 0.3,
        isBoss: false, isMiniBoss, level,
    };
}

function darkenColor(hex, amount) {
    const r = Math.max(0, Math.round(parseInt(hex.slice(1,3), 16) * (1 - amount)));
    const g = Math.max(0, Math.round(parseInt(hex.slice(3,5), 16) * (1 - amount)));
    const b = Math.max(0, Math.round(parseInt(hex.slice(5,7), 16) * (1 - amount)));
    return `#${r.toString(16).padStart(2,'0')}${g.toString(16).padStart(2,'0')}${b.toString(16).padStart(2,'0')}`;
}

const ENEMIES = [];
for (let i = 1; i <= MAX_LEVEL; i++) {
    ENEMIES.push(generateEnemyDonkey(i));
}

// ============================================================
// FIGHTER CLASS
// ============================================================
class Fighter {
    constructor(def, x, facing, isCPU) {
        this.def = def;
        this.x = x;
        this.y = 0;
        this.facing = facing;
        this.isCPU = isCPU;
        this.hp = def.hp;
        this.maxHp = def.hp;
        this.vy = 0;
        this.grounded = true;

        this.action = 'idle';
        this.actionTimer = 0;
        this.actionPhase = '';

        this.specialCooldownTimer = 0;
        this.specialUsed = false; // Once-per-level for player donkeys
        this.hitStun = 0;
        this.invincible = 0;

        this.flashTimer = 0;
        this.shakeX = 0;
        this.shakeY = 0;
        this.dashVx = 0;

        // For multi-hit specials (aggressive kicking, knives)
        this.specialHitTimer = 0;
    }

    get groundY() { return H - 80 - this.def.height; }
    get centerX() { return this.x + this.def.width / 2; }

    canAct() {
        return (this.action === 'idle' || this.action === 'walk' || this.action === 'block') && this.hitStun <= 0;
    }

    startAttack() {
        if (!this.canAct()) return;
        this.action = 'attack';
        this.actionPhase = 'startup';
        this.actionTimer = this.def.attackStartup;
    }

    startSpecial() {
        if (!this.canAct()) return;
        // Player donkeys: once per level, no cooldown
        if (this.def.isPlayerDonkey) {
            if (this.specialUsed) return;
            this.specialUsed = true;
        } else {
            // CPU enemies still use cooldown
            if (this.specialCooldownTimer > 0) return;
            this.specialCooldownTimer = this.def.specialCooldown;
        }
        this.action = 'special';
        this.actionPhase = 'startup';
        this.actionTimer = this.def.specialStartup;
        this.specialHitTimer = 0;
        if (this.def.specialType === 'dash' || this.def.name === 'Tiny Donkey') {
            this.dashVx = this.facing * 600;
        }
    }

    takeHit(damage, knockback) {
        if (this.invincible > 0) return;

        // Speed-based dodge: faster = higher chance to avoid damage entirely
        // Speed 400 = ~40% dodge, Speed 280 = ~20%, Speed 180 = ~5%
        if (!this.isCPU) {
            const dodgeChance = Math.min(0.5, (this.def.speed - 100) / 750);
            if (Math.random() < dodgeChance) {
                // Dodged! Quick flash but no damage
                this.flashTimer = 0.05;
                this.invincible = 0.1;
                return;
            }
        }

        let actualDamage = damage + Math.floor(Math.random() * 31) - 15; // ±15 variance
        actualDamage = Math.max(1, actualDamage); // minimum 1 damage
        if (this.action === 'block') {
            actualDamage = Math.round(damage * (1 - this.def.blockReduction));
            knockback *= 0.3;
        }
        this.hp = Math.max(0, this.hp - actualDamage);
        this.flashTimer = 0.15;
        if (this.action !== 'block') {
            this.action = 'hit';
            this.actionTimer = 0.25;
            this.hitStun = 0.25;
        }
        this.x += knockback;
        this.invincible = 0.15;
        if (this.hp <= 0) this.action = 'ko';
    }

    update(dt, opponent) {
        if (this.specialCooldownTimer > 0) this.specialCooldownTimer -= dt;
        if (this.hitStun > 0) this.hitStun -= dt;
        if (this.invincible > 0) this.invincible -= dt;
        if (this.flashTimer > 0) this.flashTimer -= dt;
        this.shakeX *= 0.9;
        this.shakeY *= 0.9;

        if (this.action === 'ko') return;

        if (this.canAct() && opponent) {
            this.facing = opponent.centerX > this.centerX ? 1 : -1;
        }

        if (this.action === 'attack' || this.action === 'special' || this.action === 'hit') {
            this.actionTimer -= dt;
            if (this.actionTimer <= 0) {
                if (this.actionPhase === 'startup') {
                    this.actionPhase = 'active';
                    if (this.action === 'attack') {
                        this.actionTimer = this.def.attackActive;
                        this.tryHit(opponent, this.def.damage, this.def.attackRange, 15 * this.facing);
                    } else if (this.action === 'special') {
                        this.actionTimer = this.def.specialActive;
                        if (this.def.isPlayerDonkey) {
                            // Player specials: 3x damage, launch projectiles
                            spawnPlayerSpecial(this);
                        } else if (this.def.specialHeal) {
                            this.hp = Math.min(this.maxHp, this.hp + this.def.specialHeal);
                            this.flashTimer = 0.3;
                        } else {
                            this.tryHit(opponent, this.def.specialDamage, this.def.specialRange, 25 * this.facing);
                        }
                    }
                } else if (this.actionPhase === 'active') {
                    this.actionPhase = 'recovery';
                    this.actionTimer = this.action === 'attack' ? this.def.attackRecovery : this.def.specialRecovery;
                } else {
                    this.action = 'idle';
                    this.dashVx = 0;
                }
            }
        }

        if (this.action === 'hit' && this.actionTimer <= 0) {
            this.action = 'idle';
        }

        if (this.dashVx !== 0 && this.action === 'special') {
            this.x += this.dashVx * dt;
        }

        if (!this.grounded) {
            this.vy += 1200 * dt;
            this.y += this.vy * dt;
            if (this.y >= this.groundY) {
                this.y = this.groundY;
                this.vy = 0;
                this.grounded = true;
            }
        } else {
            this.y = this.groundY;
        }

        this.x = Math.max(10, Math.min(W - this.def.width - 10, this.x));
    }

    tryHit(opponent, damage, range, knockback) {
        if (!opponent || opponent.action === 'ko') return;
        // Distance from attacker center to nearest edge of opponent
        const oppLeft = opponent.x;
        const oppRight = opponent.x + opponent.def.width;
        const dist = (this.centerX < oppLeft) ? oppLeft - this.centerX :
                     (this.centerX > oppRight) ? this.centerX - oppRight : 0;
        const inFront = (this.facing === 1 && opponent.centerX >= this.centerX) ||
                        (this.facing === -1 && opponent.centerX <= this.centerX);
        if (dist < range && inFront) {
            opponent.takeHit(damage, knockback);
            screenShake(4, 0.1);
            hitPause(0.05);
        }
    }

    // Hits all opponents in range (for player hitting multiple enemies)
    tryHitAll(opponents, damage, range, knockback) {
        for (const opp of opponents) {
            this.tryHit(opp, damage, range, knockback);
        }
    }

    draw() {
        if (this.action === 'ko') { this.drawKO(); return; }

        // Custom draw for special bosses
        if (this.def.isDragon) { this.drawDragon(); return; }
        if (this.def.isGrandma) { this.drawGrandma(); return; }
        if (this.def.isGrampa) { this.drawGrampa(); return; }

        const blink = this.invincible > 0 && Math.floor(this.invincible * 20) % 2 === 0;
        if (blink) return;

        const flash = this.flashTimer > 0;
        const baseColor = flash ? '#ffffff' : this.def.color;
        const earColor = flash ? '#dddddd' : this.def.earColor;
        const w = this.def.width;
        const h = this.def.height;
        const x = this.x + this.shakeX;
        const y = this.y + this.shakeY;

        ctx.save();

        // Body
        ctx.fillStyle = baseColor;
        ctx.fillRect(x, y + h * 0.3, w, h * 0.7);

        // Head
        const headW = w * 0.7;
        const headH = h * 0.35;
        const headX = this.facing === 1 ? x + w * 0.2 : x + w * 0.1;
        const headY = y;
        ctx.fillRect(headX, headY, headW, headH);

        // Snout
        ctx.fillStyle = earColor;
        const snoutW = w * 0.35;
        const snoutX = this.facing === 1 ? headX + headW - snoutW * 0.3 : headX - snoutW * 0.7;
        ctx.fillRect(snoutX, headY + headH * 0.5, snoutW, h * 0.15);

        // Ears
        const earW = w * 0.12;
        const earH = h * 0.22;
        ctx.fillStyle = earColor;
        ctx.fillRect(headX + headW * 0.2, headY - earH + 2, earW, earH);
        ctx.fillRect(headX + headW * 0.6, headY - earH + 2, earW, earH);

        // Evil Donky horns
        if (this.def.isEvil) {
            ctx.fillStyle = flash ? '#ffffff' : '#cc0000';
            const hornW = w * 0.08;
            const hornH = h * 0.18;
            ctx.fillRect(headX + headW * 0.15, headY - earH - hornH + 2, hornW, hornH);
            ctx.fillRect(headX + headW * 0.65, headY - earH - hornH + 2, hornW, hornH);
        }

        // Elven Donky pointy ears
        if (this.def.isElven) {
            ctx.fillStyle = flash ? '#ffffff' : '#8e44ad';
            ctx.beginPath();
            ctx.moveTo(headX + headW * 0.15, headY - earH + 5);
            ctx.lineTo(headX - w * 0.1, headY - earH - h * 0.2);
            ctx.lineTo(headX + headW * 0.25, headY - earH + 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(headX + headW * 0.65, headY - earH + 5);
            ctx.lineTo(headX + headW + w * 0.1, headY - earH - h * 0.2);
            ctx.lineTo(headX + headW * 0.72, headY - earH + 2);
            ctx.fill();
        }

        // Eye
        ctx.fillStyle = '#fff';
        const eyeX = this.facing === 1 ? headX + headW * 0.55 : headX + headW * 0.25;
        ctx.fillRect(eyeX, headY + headH * 0.3, 6, 6);
        ctx.fillStyle = '#000';
        ctx.fillRect(eyeX + (this.facing === 1 ? 3 : -1), headY + headH * 0.3 + 2, 3, 3);

        // Mini-boss star
        if (this.def.isMiniBoss) {
            ctx.fillStyle = '#e67e22';
            const starX = headX + headW * 0.3;
            const starY = headY - earH - 6;
            ctx.fillRect(starX, starY, headW * 0.4, 5);
            ctx.fillRect(starX + headW * 0.15, starY - 4, headW * 0.1, 4);
        }

        // Legs
        ctx.fillStyle = baseColor;
        const legW = w * 0.18;
        const legH = h * 0.2;
        ctx.fillRect(x + w * 0.1, y + h, legW, legH);
        ctx.fillRect(x + w * 0.65, y + h, legW, legH);

        // Tail
        ctx.fillStyle = earColor;
        ctx.fillRect(this.facing === 1 ? x - 4 : x + w, y + h * 0.35, 5, h * 0.15);

        this.drawAttackEffects(x, y, w, h);
        ctx.restore();
    }

    drawAttackEffects(x, y, w, h) {
        if (this.action === 'attack' && this.actionPhase === 'active') {
            ctx.fillStyle = 'rgba(255, 255, 100, 0.7)';
            const atkX = this.facing === 1 ? x + w : x - 25;
            ctx.fillRect(atkX, y + h * 0.3, 25, 15);
        }
        if (this.action === 'special' && (this.actionPhase === 'active' || this.actionPhase === 'startup')) {
            // Player donkey special channeling effects
            if (this.def.specialType === 'tidal_wave') {
                // Spit wind-up: mouth glow
                ctx.fillStyle = 'rgba(30, 100, 200, 0.6)';
                const mx = this.facing === 1 ? x + w * 0.7 : x;
                ctx.fillRect(mx, y + h * 0.15, w * 0.3, h * 0.15);
            } else if (this.def.specialType === 'kick_rock') {
                // Leg glow
                ctx.fillStyle = 'rgba(46, 204, 113, 0.6)';
                const lx = this.facing === 1 ? x + w * 0.6 : x;
                ctx.fillRect(lx, y + h * 0.8, w * 0.4, h * 0.3);
            } else if (this.def.specialType === 'knives') {
                // Menacing red aura
                ctx.fillStyle = 'rgba(231, 76, 60, 0.3)';
                ctx.fillRect(x - 8, y - 8, w + 16, h + 16);
            } else if (this.def.specialType === 'aggro_kick') {
                // Rapid kick: leg blur
                ctx.fillStyle = 'rgba(74, 144, 217, 0.5)';
                const kickX = this.facing === 1 ? x + w : x - 30;
                for (let i = 0; i < 3; i++) {
                    ctx.fillRect(kickX, y + h * 0.4 + i * 12, 25, 8);
                }
            } else if (this.def.specialType === 'multispear') {
                // Purple elven energy channeling
                ctx.fillStyle = 'rgba(155, 89, 182, 0.4)';
                ctx.fillRect(x - 5, y - 5, w + 10, h + 10);
                ctx.fillStyle = 'rgba(155, 89, 182, 0.7)';
                const armX = this.facing === 1 ? x + w * 0.7 : x;
                ctx.fillRect(armX, y + h * 0.3, w * 0.3, h * 0.15);
            } else if (this.def.specialType === 'fire') {
                ctx.fillStyle = 'rgba(255, 100, 0, 0.8)';
                const fbX = this.facing === 1 ? x + w : x - 120;
                for (let i = 0; i < 8; i++) {
                    const fx = fbX + Math.random() * 120;
                    const fy = y + h * 0.2 + Math.random() * h * 0.4;
                    const fs = 5 + Math.random() * 12;
                    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,80,0,0.8)' : 'rgba(255,200,0,0.7)';
                    ctx.fillRect(fx, fy, fs, fs * 0.6);
                }
            } else if (this.def.specialType === 'dark') {
                ctx.fillStyle = 'rgba(100, 0, 200, 0.6)';
                const dkX = this.facing === 1 ? x + w : x - 100;
                for (let i = 0; i < 10; i++) {
                    const dx2 = dkX + Math.random() * 100;
                    const dy2 = y - 20 + Math.random() * (h + 40);
                    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(80,0,160,0.7)' : 'rgba(200,0,255,0.5)';
                    ctx.fillRect(dx2, dy2, 6 + Math.random() * 8, 3 + Math.random() * 6);
                }
            } else if (this.def.specialType === 'dash') {
                ctx.fillStyle = `${this.def.color}66`;
                const trailX = this.facing === 1 ? x - 40 : x + w;
                ctx.fillRect(trailX, y + 5, 40, h - 10);
            } else {
                ctx.fillStyle = 'rgba(255, 200, 100, 0.7)';
                const atkX = this.facing === 1 ? x + w : x - 35;
                ctx.fillRect(atkX, y + h * 0.35, 35, 20);
            }
        }
        if (this.action === 'block') {
            ctx.strokeStyle = 'rgba(100, 200, 255, 0.8)';
            ctx.lineWidth = 3;
            ctx.strokeRect(x - 3, y - 3, w + 6, h * 1.2 + 6);
        }
    }

    // ---- DRAGON FRUIT (Level 25 Boss) ----
    drawDragon() {
        const blink = this.invincible > 0 && Math.floor(this.invincible * 20) % 2 === 0;
        if (blink) return;

        const flash = this.flashTimer > 0;
        const w = this.def.width;
        const h = this.def.height;
        const x = this.x + this.shakeX;
        const y = this.y + this.shakeY;

        ctx.save();

        // Dragon body (larger, more menacing)
        ctx.fillStyle = flash ? '#fff' : '#ff2d55';
        ctx.fillRect(x, y + h * 0.25, w, h * 0.6);

        // Belly
        ctx.fillStyle = flash ? '#eee' : '#ff8fa0';
        ctx.fillRect(x + w * 0.15, y + h * 0.35, w * 0.5, h * 0.4);

        // Dragon head (larger, elongated)
        const headW = w * 0.6;
        const headH = h * 0.35;
        const headX = this.facing === 1 ? x + w * 0.3 : x + w * 0.1;
        const headY = y - h * 0.05;
        ctx.fillStyle = flash ? '#fff' : '#ff2d55';
        ctx.fillRect(headX, headY, headW, headH);

        // Snout / jaw
        const jawW = w * 0.4;
        const jawH = h * 0.12;
        const jawX = this.facing === 1 ? headX + headW - jawW * 0.2 : headX - jawW * 0.8;
        ctx.fillStyle = flash ? '#eee' : '#cc0033';
        ctx.fillRect(jawX, headY + headH * 0.6, jawW, jawH);

        // Teeth
        ctx.fillStyle = '#fff';
        for (let i = 0; i < 4; i++) {
            ctx.fillRect(jawX + 4 + i * (jawW / 4.5), headY + headH * 0.6 + jawH - 2, 4, 5);
        }

        // Horns
        ctx.fillStyle = flash ? '#ddd' : '#cc0033';
        const hornH = h * 0.2;
        ctx.fillRect(headX + headW * 0.15, headY - hornH, 6, hornH);
        ctx.fillRect(headX + headW * 0.6, headY - hornH, 6, hornH);

        // Eye (menacing, red)
        ctx.fillStyle = '#ffd700';
        const eyeX = this.facing === 1 ? headX + headW * 0.5 : headX + headW * 0.3;
        ctx.fillRect(eyeX, headY + headH * 0.2, 10, 8);
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(eyeX + 3, headY + headH * 0.2 + 2, 5, 5);

        // Wings
        ctx.fillStyle = flash ? '#ddd' : 'rgba(255, 45, 85, 0.7)';
        const wingY = y + h * 0.1;
        const wingH = h * 0.4;
        if (this.facing === 1) {
            // Wing on the back (left side)
            ctx.beginPath();
            ctx.moveTo(x, wingY + wingH);
            ctx.lineTo(x - 25, wingY - 10);
            ctx.lineTo(x - 10, wingY);
            ctx.lineTo(x - 35, wingY - 20);
            ctx.lineTo(x + 5, wingY + wingH * 0.3);
            ctx.closePath();
            ctx.fill();
        } else {
            ctx.beginPath();
            ctx.moveTo(x + w, wingY + wingH);
            ctx.lineTo(x + w + 25, wingY - 10);
            ctx.lineTo(x + w + 10, wingY);
            ctx.lineTo(x + w + 35, wingY - 20);
            ctx.lineTo(x + w - 5, wingY + wingH * 0.3);
            ctx.closePath();
            ctx.fill();
        }

        // Dragon legs (thicker, clawed)
        ctx.fillStyle = flash ? '#fff' : '#cc0033';
        const legW = w * 0.2;
        const legH = h * 0.25;
        ctx.fillRect(x + w * 0.1, y + h * 0.85, legW, legH);
        ctx.fillRect(x + w * 0.65, y + h * 0.85, legW, legH);
        // Claws
        ctx.fillStyle = '#ffd700';
        ctx.fillRect(x + w * 0.05, y + h * 0.85 + legH, legW + 6, 4);
        ctx.fillRect(x + w * 0.6, y + h * 0.85 + legH, legW + 6, 4);

        // Tail (spiky)
        ctx.fillStyle = flash ? '#eee' : '#cc0033';
        const tailDir = this.facing === 1 ? -1 : 1;
        const tailX = this.facing === 1 ? x : x + w;
        ctx.fillRect(tailX + tailDir * 5, y + h * 0.5, 20 * tailDir, 8);
        ctx.fillRect(tailX + tailDir * 25, y + h * 0.45, 15 * tailDir, 6);
        // Tail spike
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.moveTo(tailX + tailDir * 40, y + h * 0.48);
        ctx.lineTo(tailX + tailDir * 55, y + h * 0.42);
        ctx.lineTo(tailX + tailDir * 40, y + h * 0.42);
        ctx.closePath();
        ctx.fill();

        this.drawAttackEffects(x, y, w, h);
        ctx.restore();
    }

    // ---- GRAMPA DONKY (Level 50 Boss) ----
    drawGrampa() {
        const blink = this.invincible > 0 && Math.floor(this.invincible * 20) % 2 === 0;
        if (blink) return;

        const flash = this.flashTimer > 0;
        const w = this.def.width;
        const h = this.def.height;
        const x = this.x + this.shakeX;
        const y = this.y + this.shakeY;

        ctx.save();

        // Body (grey, slightly hunched)
        ctx.fillStyle = flash ? '#fff' : '#b0b0b0';
        ctx.fillRect(x, y + h * 0.3, w, h * 0.7);

        // Head
        const headW = w * 0.7;
        const headH = h * 0.35;
        const headX = this.facing === 1 ? x + w * 0.2 : x + w * 0.1;
        const headY = y + 3; // Slightly lower - old and hunched
        ctx.fillRect(headX, headY, headW, headH);

        // Snout
        ctx.fillStyle = flash ? '#ddd' : '#888888';
        const snoutW = w * 0.35;
        const snoutX = this.facing === 1 ? headX + headW - snoutW * 0.3 : headX - snoutW * 0.7;
        ctx.fillRect(snoutX, headY + headH * 0.5, snoutW, h * 0.15);

        // Ears (droopy)
        const earW2 = w * 0.12;
        const earH2 = h * 0.18;
        ctx.fillStyle = flash ? '#ddd' : '#999';
        ctx.fillRect(headX + headW * 0.1, headY - earH2 + 6, earW2, earH2);
        ctx.fillRect(headX + headW * 0.65, headY - earH2 + 6, earW2, earH2);

        // Eye with glasses
        ctx.fillStyle = '#fff';
        const eyeX = this.facing === 1 ? headX + headW * 0.5 : headX + headW * 0.2;
        ctx.fillRect(eyeX - 2, headY + headH * 0.25, 10, 10);
        ctx.strokeStyle = '#555';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(eyeX - 3, headY + headH * 0.2, 12, 12);
        ctx.fillStyle = '#333';
        ctx.fillRect(eyeX + 2, headY + headH * 0.3, 3, 3);

        // Mustache
        ctx.fillStyle = '#ccc';
        ctx.fillRect(snoutX + 2, headY + headH * 0.5 + h * 0.13, snoutW - 4, 3);

        // Hat
        ctx.fillStyle = '#665544';
        ctx.fillRect(headX + headW * 0.05, headY - 12, headW * 0.9, 8);
        ctx.fillRect(headX + headW * 0.15, headY - 22, headW * 0.6, 12);

        // Cane (in front when attacking)
        const caneX = this.facing === 1 ? x + w + 2 : x - 8;
        ctx.fillStyle = '#8B6914';
        ctx.fillRect(caneX, y + h * 0.2, 5, h * 0.9);
        ctx.fillStyle = '#B8860B';
        ctx.fillRect(caneX - 3, y + h * 0.15, 11, 6);

        // Legs
        ctx.fillStyle = flash ? '#fff' : '#b0b0b0';
        ctx.fillRect(x + w * 0.1, y + h, w * 0.18, h * 0.2);
        ctx.fillRect(x + w * 0.65, y + h, w * 0.18, h * 0.2);

        this.drawAttackEffects(x, y, w, h);
        ctx.restore();
    }

    // ---- GRANDMA DONKY (Level 50 helpers) ----
    drawGrandma() {
        const blink = this.invincible > 0 && Math.floor(this.invincible * 20) % 2 === 0;
        if (blink) return;

        const flash = this.flashTimer > 0;
        const w = this.def.width;
        const h = this.def.height;
        const x = this.x + this.shakeX;
        const y = this.y + this.shakeY;

        ctx.save();

        // Body (purple-ish)
        ctx.fillStyle = flash ? '#fff' : '#d4a0d4';
        ctx.fillRect(x, y + h * 0.3, w, h * 0.7);

        // Dress pattern
        ctx.fillStyle = flash ? '#eee' : '#c080c0';
        for (let i = 0; i < 3; i++) {
            ctx.fillRect(x + 3, y + h * 0.45 + i * 14, w - 6, 3);
        }

        // Head
        const headW = w * 0.7;
        const headH = h * 0.35;
        const headX = this.facing === 1 ? x + w * 0.2 : x + w * 0.1;
        const headY = y;
        ctx.fillStyle = flash ? '#fff' : '#d4a0d4';
        ctx.fillRect(headX, headY, headW, headH);

        // Snout
        ctx.fillStyle = flash ? '#ddd' : '#b080b0';
        const snoutW = w * 0.3;
        const snoutX = this.facing === 1 ? headX + headW - snoutW * 0.3 : headX - snoutW * 0.7;
        ctx.fillRect(snoutX, headY + headH * 0.5, snoutW, h * 0.12);

        // Ears
        ctx.fillRect(headX + headW * 0.15, headY - h * 0.12, w * 0.1, h * 0.14);
        ctx.fillRect(headX + headW * 0.6, headY - h * 0.12, w * 0.1, h * 0.14);

        // Glasses
        ctx.fillStyle = '#fff';
        const eyeX = this.facing === 1 ? headX + headW * 0.5 : headX + headW * 0.2;
        ctx.fillRect(eyeX - 1, headY + headH * 0.25, 8, 8);
        ctx.strokeStyle = '#c06';
        ctx.lineWidth = 1;
        ctx.strokeRect(eyeX - 2, headY + headH * 0.2, 10, 10);
        ctx.fillStyle = '#333';
        ctx.fillRect(eyeX + 2, headY + headH * 0.3, 3, 3);

        // Hair bun
        ctx.fillStyle = '#ccc';
        ctx.beginPath();
        ctx.arc(headX + headW * 0.5, headY - 6, 8, 0, Math.PI * 2);
        ctx.fill();

        // Purse
        ctx.fillStyle = '#8B0000';
        const purseX = this.facing === 1 ? x + w - 5 : x - 8;
        ctx.fillRect(purseX, y + h * 0.5, 12, 10);
        ctx.fillRect(purseX + 2, y + h * 0.43, 8, 8);

        // Legs
        ctx.fillStyle = flash ? '#fff' : '#d4a0d4';
        ctx.fillRect(x + w * 0.15, y + h, w * 0.15, h * 0.15);
        ctx.fillRect(x + w * 0.6, y + h, w * 0.15, h * 0.15);

        this.drawAttackEffects(x, y, w, h);
        ctx.restore();
    }

    // ---- EVIL DONKY (Level 75 Final Boss) ----
    drawEvil() {
        const blink = this.invincible > 0 && Math.floor(this.invincible * 20) % 2 === 0;
        if (blink) return;

        const flash = this.flashTimer > 0;
        const w = this.def.width;
        const h = this.def.height;
        const x = this.x + this.shakeX;
        const y = this.y + this.shakeY;

        ctx.save();

        // Dark aura
        ctx.fillStyle = 'rgba(80, 0, 160, 0.15)';
        ctx.fillRect(x - 12, y - 15, w + 24, h + 30);

        // Body (very dark purple/black)
        ctx.fillStyle = flash ? '#fff' : '#1a0a2e';
        ctx.fillRect(x, y + h * 0.3, w, h * 0.7);

        // Evil rune marks on body
        ctx.fillStyle = '#8000ff';
        ctx.fillRect(x + w * 0.2, y + h * 0.4, 3, 15);
        ctx.fillRect(x + w * 0.6, y + h * 0.45, 3, 12);
        ctx.fillRect(x + w * 0.4, y + h * 0.5, 12, 3);

        // Head
        const headW = w * 0.7;
        const headH = h * 0.35;
        const headX = this.facing === 1 ? x + w * 0.2 : x + w * 0.1;
        const headY = y;
        ctx.fillStyle = flash ? '#fff' : '#1a0a2e';
        ctx.fillRect(headX, headY, headW, headH);

        // Snout
        ctx.fillStyle = flash ? '#ddd' : '#0d0518';
        const snoutW = w * 0.35;
        const snoutX = this.facing === 1 ? headX + headW - snoutW * 0.3 : headX - snoutW * 0.7;
        ctx.fillRect(snoutX, headY + headH * 0.5, snoutW, h * 0.15);

        // Evil horns (curved)
        ctx.fillStyle = '#8000ff';
        const hornH2 = h * 0.28;
        ctx.fillRect(headX + headW * 0.1, headY - hornH2, 5, hornH2);
        ctx.fillRect(headX + headW * 0.05, headY - hornH2, 8, 4);
        ctx.fillRect(headX + headW * 0.7, headY - hornH2, 5, hornH2);
        ctx.fillRect(headX + headW * 0.67, headY - hornH2, 8, 4);

        // Glowing evil eyes
        ctx.fillStyle = '#ff0000';
        const eyeX1 = this.facing === 1 ? headX + headW * 0.45 : headX + headW * 0.2;
        const eyeX2 = this.facing === 1 ? headX + headW * 0.65 : headX + headW * 0.05;
        ctx.fillRect(eyeX1, headY + headH * 0.25, 8, 6);
        ctx.fillRect(eyeX2, headY + headH * 0.25, 8, 6);
        // Eye glow
        ctx.fillStyle = 'rgba(255, 0, 0, 0.3)';
        ctx.fillRect(eyeX1 - 3, headY + headH * 0.2, 14, 12);

        // Evil grin
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(snoutX + 3, headY + headH * 0.5 + h * 0.12, snoutW - 6, 2);

        // Dark ears (sharp, pointed up)
        ctx.fillStyle = '#1a0a2e';
        const earH3 = h * 0.2;
        ctx.fillRect(headX + headW * 0.2, headY - earH3 + 2, w * 0.1, earH3);
        ctx.fillRect(headX + headW * 0.6, headY - earH3 + 2, w * 0.1, earH3);

        // Cape / cloak
        ctx.fillStyle = 'rgba(60, 0, 120, 0.6)';
        const capeX = this.facing === 1 ? x - 8 : x + w - 5;
        ctx.fillRect(capeX, y + h * 0.25, 14, h * 0.8);
        ctx.fillRect(capeX + (this.facing === 1 ? -4 : 4), y + h * 0.6, 8, h * 0.5);

        // Legs
        ctx.fillStyle = flash ? '#fff' : '#1a0a2e';
        ctx.fillRect(x + w * 0.1, y + h, w * 0.18, h * 0.22);
        ctx.fillRect(x + w * 0.65, y + h, w * 0.18, h * 0.22);

        // Hooves glow
        ctx.fillStyle = '#8000ff';
        ctx.fillRect(x + w * 0.08, y + h + h * 0.2, w * 0.22, 3);
        ctx.fillRect(x + w * 0.63, y + h + h * 0.2, w * 0.22, 3);

        this.drawAttackEffects(x, y, w, h);
        ctx.restore();
    }

    drawKO() {
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = this.def.color;
        ctx.fillRect(this.x, H - 80 - 20, this.def.width + 20, 20);
        ctx.restore();
    }
}

// ============================================================
// SCREEN EFFECTS
// ============================================================
let screenShakeAmount = 0;
let screenShakeTimer = 0;
let hitPauseTimer = 0;

function screenShake(amount, duration) {
    screenShakeAmount = amount;
    screenShakeTimer = duration;
}
function hitPause(duration) {
    hitPauseTimer = duration;
}

// ============================================================
// PROJECTILES (Player Special Attacks)
// ============================================================
let projectiles = [];

function spawnPlayerSpecial(fighter) {
    const type = fighter.def.specialType;
    const dmg = fighter.def.damage * 3; // 3x damage
    const dir = fighter.facing;
    const cx = fighter.centerX;
    const y = fighter.y + fighter.def.height * 0.3;

    screenShake(8, 0.3);
    hitPause(0.1);

    // Always hit ALL alive enemies
    for (const c of cpuFighters) {
        if (c.action === 'ko') continue;
        const kb = (c.centerX > cx ? 1 : -1) * 30;
        c.takeHit(dmg, kb);
    }

    // Spawn visual-only projectiles (hit flag pre-set so they don't double-damage)
    switch (type) {
        case 'tidal_wave':
            projectiles.push({
                type: 'tidal_wave', x: cx, y: H - 80 - 120, w: 80, h: 120,
                vx: dir * 350, damage: 0, knockback: 0,
                life: 2.5, hit: true, dir,
            });
            break;

        case 'kick_rock':
            projectiles.push({
                type: 'kick_rock', x: cx + dir * 20, y: y, w: 28, h: 24,
                vx: dir * 500, vy: -200, damage: 0, knockback: 0,
                life: 3.0, hit: true, dir, bounced: false,
            });
            break;

        case 'knives':
            for (let i = 0; i < 12; i++) {
                const angle = (dir === 1 ? -0.5 : Math.PI - 0.5) + (Math.random() - 0.5) * 1.2;
                const speed = 350 + Math.random() * 250;
                projectiles.push({
                    type: 'knife', x: cx, y: y + Math.random() * fighter.def.height * 0.4,
                    w: 14, h: 4,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    damage: 0, knockback: 0,
                    life: 1.5, hit: true, dir, rotation: angle,
                });
            }
            break;

        case 'aggro_kick':
            for (let i = 0; i < 6; i++) {
                projectiles.push({
                    type: 'kick_burst',
                    x: cx + dir * (30 + i * 12), y: y - 10 + Math.random() * 30,
                    w: 20, h: 15,
                    vx: dir * 100, vy: 0,
                    damage: 0, knockback: 0,
                    life: 0.15 + i * 0.1, delay: i * 0.08,
                    hit: true, dir,
                });
            }
            break;

        case 'multispear':
            projectiles.push({
                type: 'multispear', x: cx + dir * 20, y: y,
                w: 60, h: 12,
                vx: dir * 600, vy: 0,
                damage: 0, knockback: 0,
                life: 2.0, hit: true, dir,
                rotation: 0,
            });
            break;
    }
}

function updateProjectiles(dt) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];

        // Handle delayed projectiles (for kick burst timing)
        if (p.delay && p.delay > 0) {
            p.delay -= dt;
            continue;
        }

        p.life -= dt;
        if (p.life <= 0) { projectiles.splice(i, 1); continue; }

        p.x += p.vx * dt;
        if (p.vy !== undefined) {
            p.vy += (p.type === 'kick_rock' ? 600 : 0) * dt; // gravity for rock
            p.y += p.vy * dt;
        }

        // Rock bounces off ground
        if (p.type === 'kick_rock' && p.y > H - 80 - p.h) {
            p.y = H - 80 - p.h;
            if (!p.bounced) {
                p.vy = -250;
                p.bounced = true;
            } else {
                p.vy = 0;
            }
        }

        // Tidal wave grows
        if (p.type === 'tidal_wave') {
            p.w += 60 * dt;
            p.y = H - 80 - p.h;
        }

        // Remove if off screen
        if (p.x < -100 || p.x > W + 100 || p.y > H + 50) {
            projectiles.splice(i, 1);
            continue;
        }

        // Hit check against all CPU fighters
        if (!p.hit || p.type === 'tidal_wave') {
            for (const c of cpuFighters) {
                if (c.action === 'ko') continue;
                if (p.type === 'tidal_wave' && p['hit_' + cpuFighters.indexOf(c)]) continue;

                const px = p.x - p.w / 2;
                const overlapX = Math.max(0, Math.min(px + p.w, c.x + c.def.width) - Math.max(px, c.x));
                const overlapY = Math.max(0, Math.min(p.y + p.h, c.y + c.def.height) - Math.max(p.y, c.y));
                if (overlapX > 0 && overlapY > 0) {
                    c.takeHit(p.damage, p.knockback);
                    screenShake(5, 0.1);
                    hitPause(0.04);
                    if (p.type === 'tidal_wave') {
                        p['hit_' + cpuFighters.indexOf(c)] = true;
                    } else {
                        p.hit = true;
                        if (p.type !== 'kick_burst') { projectiles.splice(i, 1); break; }
                    }
                }
            }
        }
    }
}

function drawProjectiles() {
    for (const p of projectiles) {
        if (p.delay && p.delay > 0) continue;

        ctx.save();
        switch (p.type) {
            case 'tidal_wave': {
                // Big blue/brown water wave
                const waveX = p.x - p.w / 2;
                // Water body
                ctx.fillStyle = 'rgba(30, 100, 200, 0.7)';
                ctx.fillRect(waveX, p.y, p.w, p.h);
                // Foam/crest
                ctx.fillStyle = 'rgba(200, 230, 255, 0.8)';
                ctx.fillRect(waveX + (p.dir === 1 ? p.w - 15 : 0), p.y, 15, p.h * 0.7);
                // Spray particles
                ctx.fillStyle = 'rgba(150, 200, 255, 0.6)';
                for (let j = 0; j < 6; j++) {
                    ctx.fillRect(
                        waveX + Math.random() * p.w,
                        p.y - 5 + Math.random() * 20,
                        3 + Math.random() * 5, 3
                    );
                }
                // Spit drool detail
                ctx.fillStyle = 'rgba(180, 255, 180, 0.4)';
                ctx.fillRect(waveX + p.w * 0.3, p.y + 5, p.w * 0.2, p.h * 0.3);
                break;
            }
            case 'kick_rock': {
                // Grey-brown rock
                const rx = p.x - p.w / 2;
                ctx.fillStyle = '#777';
                ctx.fillRect(rx, p.y, p.w, p.h);
                ctx.fillStyle = '#999';
                ctx.fillRect(rx + 3, p.y + 3, p.w * 0.4, p.h * 0.4);
                ctx.fillStyle = '#555';
                ctx.fillRect(rx + p.w * 0.5, p.y + p.h * 0.5, p.w * 0.3, p.h * 0.3);
                // Impact lines
                if (p.bounced) {
                    ctx.fillStyle = 'rgba(200,200,200,0.5)';
                    ctx.fillRect(rx - 5, p.y + p.h, p.w + 10, 3);
                }
                break;
            }
            case 'knife': {
                // Disturbing knife — small, sharp, menacing
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rotation || 0);
                // Blade
                ctx.fillStyle = '#c0c0c0';
                ctx.fillRect(-7, -2, 14, 4);
                // Edge
                ctx.fillStyle = '#e0e0e0';
                ctx.fillRect(-7, -1, 14, 1);
                // Handle
                ctx.fillStyle = '#8B0000';
                ctx.fillRect(-10, -3, 4, 6);
                // Blood drip (disturbing!)
                ctx.fillStyle = 'rgba(180, 0, 0, 0.7)';
                ctx.fillRect(3, 2, 2, 3 + Math.random() * 3);
                break;
            }
            case 'kick_burst': {
                // Aggressive kick shockwave
                const kx = p.x - p.w / 2;
                ctx.fillStyle = 'rgba(74, 144, 217, 0.8)';
                ctx.fillRect(kx, p.y, p.w, p.h);
                ctx.fillStyle = 'rgba(255, 255, 100, 0.6)';
                ctx.fillRect(kx + (p.dir === 1 ? p.w - 6 : 0), p.y, 6, p.h);
                // Impact star
                ctx.fillStyle = 'rgba(255, 255, 200, 0.7)';
                ctx.fillRect(kx + p.w / 2 - 3, p.y - 3, 6, 6);
                break;
            }
            case 'multispear': {
                // Elven spear with 6 points
                ctx.translate(p.x, p.y);
                const spearLen = 60;
                const d = p.dir;
                // Main shaft
                ctx.fillStyle = '#8B5A2B';
                ctx.fillRect(d === 1 ? -spearLen * 0.3 : -spearLen * 0.7, -2, spearLen, 4);
                // Central spearhead
                ctx.fillStyle = '#c0c0ff';
                const tipX = d === 1 ? spearLen * 0.7 : -spearLen * 0.7;
                ctx.beginPath();
                ctx.moveTo(tipX, 0);
                ctx.lineTo(tipX - d * 18, -6);
                ctx.lineTo(tipX - d * 18, 6);
                ctx.fill();
                // 6 side points (3 per side)
                ctx.fillStyle = '#9b59b6';
                for (let i = 0; i < 3; i++) {
                    const px = tipX - d * (8 + i * 12);
                    const pointLen = 10 - i * 2;
                    // Top point
                    ctx.beginPath();
                    ctx.moveTo(px, -3);
                    ctx.lineTo(px + d * 4, -3 - pointLen);
                    ctx.lineTo(px - d * 3, -3);
                    ctx.fill();
                    // Bottom point
                    ctx.beginPath();
                    ctx.moveTo(px, 3);
                    ctx.lineTo(px + d * 4, 3 + pointLen);
                    ctx.lineTo(px - d * 3, 3);
                    ctx.fill();
                }
                // Glow trail
                ctx.fillStyle = `rgba(155, 89, 182, ${0.3 + Math.sin(p.life * 15) * 0.15})`;
                ctx.fillRect(d === 1 ? -spearLen * 0.5 : -spearLen * 0.1, -4, spearLen * 0.4, 8);
                break;
            }
        }
        ctx.restore();
    }
}

// ============================================================
// CPU AI
// ============================================================
class CPUAI {
    constructor(fighter, level) {
        this.fighter = fighter;
        this.thinkTimer = 0;
        this.decision = 'approach';
        const t = (level - 1) / (MAX_LEVEL - 1);
        this.reactionDelay = Math.max(0.05, 0.2 - t * 0.15);
        this.aggressiveness = 0.4 + t * 0.4;
        this.blockChance = 0.1 + t * 0.35;
    }

    update(dt, opponent) {
        const f = this.fighter;
        if (f.action === 'ko' || !f.canAct()) return;

        this.thinkTimer -= dt;
        if (this.thinkTimer <= 0) {
            this.thinkTimer = this.reactionDelay + Math.random() * 0.2;
            this.decide(opponent);
        }

        const dist = Math.abs(f.centerX - opponent.centerX);

        switch (this.decision) {
            case 'approach':
                if (dist > f.def.attackRange * 0.8) {
                    f.x += f.facing * f.def.speed * dt;
                    f.action = 'walk';
                } else {
                    this.decision = 'attack';
                }
                break;
            case 'attack':
                if (dist < f.def.attackRange) {
                    f.startAttack();
                    this.thinkTimer = 0.3;
                    this.decision = 'wait';
                } else {
                    this.decision = 'approach';
                }
                break;
            case 'special':
                if (f.specialCooldownTimer <= 0) {
                    if (f.def.specialRange === 0 || dist < f.def.specialRange) {
                        f.startSpecial();
                        this.thinkTimer = 0.5;
                        this.decision = 'wait';
                    } else {
                        this.decision = 'approach';
                    }
                } else {
                    this.decision = 'approach';
                }
                break;
            case 'block':
                f.action = 'block';
                this.thinkTimer = 0.2 + Math.random() * 0.3;
                this.decision = 'approach';
                break;
            case 'retreat':
                f.x -= f.facing * f.def.speed * 0.7 * dt;
                f.action = 'walk';
                break;
            case 'wait':
                this.decision = 'approach';
                break;
        }
    }

    decide(opponent) {
        const f = this.fighter;
        const dist = Math.abs(f.centerX - opponent.centerX);
        const hpRatio = f.hp / f.maxHp;
        const roll = Math.random();

        if (hpRatio < 0.3 && f.def.specialHeal && f.specialCooldownTimer <= 0) {
            if (dist > 100) { this.decision = 'special'; return; }
            this.decision = 'retreat'; return;
        }

        if (dist < f.def.attackRange * 1.2) {
            if (opponent.action === 'attack' && opponent.actionPhase === 'startup' && roll < this.blockChance) {
                this.decision = 'block'; return;
            }
            if (roll < 0.2 && f.specialCooldownTimer <= 0) { this.decision = 'special'; return; }
            if (roll < this.aggressiveness + 0.3) { this.decision = 'attack'; return; }
            if (roll < this.aggressiveness + 0.5) { this.decision = 'block'; return; }
            this.decision = 'retreat'; return;
        }

        if (dist < 200) {
            if (roll < 0.3 && f.specialCooldownTimer <= 0) { this.decision = 'special'; return; }
            this.decision = 'approach'; return;
        }

        this.decision = 'approach';
    }
}

// ============================================================
// FIGHT STATE
// ============================================================
let player = null;
let cpuFighters = [];   // Array of all CPU fighters (supports multi-enemy)
let cpuAIs = [];         // AI for each CPU fighter
let fightTimer = 0;
let roundStartTimer = 0;
let playerCarryHp = -1;
let gold = 0;
let goldEarned = 0; // gold earned from last level clear
let shopSelection = 0;
let shopPhase = 'menu'; // 'menu' or 'pick_donkey'
let shopPickedItem = null; // which item is being assigned
let shopDonkeySelection = 0; // which donkey is highlighted in pick phase
let donkeyBonuses = [
    { hp: 0, dmg: 0, spd: 0 },
    { hp: 0, dmg: 0, spd: 0 },
    { hp: 0, dmg: 0, spd: 0 },
    { hp: 0, dmg: 0, spd: 0 },
];
// Boss retry system
let bossRetries = 0; // retries used in current boss fight
let bossMaxRetries = 0; // max retries allowed for current boss
let bossUsedDonkeys = []; // donkey indices already used/died in this boss fight
let bossSavedHp = []; // saved HP for each CPU fighter to resume
let bossRetrySelection = 0;

function initFight() {
    const pDef = DONKEYS[selectedDonkey];
    player = new Fighter(pDef, 150, 1, false);
    player.specialUsed = false; // Reset once-per-level special

    // Apply shop bonuses
    const bonuses = donkeyBonuses[selectedDonkey];
    player.maxHp += bonuses.hp;
    player.hp += bonuses.hp;
    player.def = Object.assign({}, player.def, {
        hp: pDef.hp + bonuses.hp,
        damage: pDef.damage + bonuses.dmg,
        speed: pDef.speed + bonuses.spd,
    });

    if (playerCarryHp > 0) {
        player.hp = playerCarryHp;
    }

    // If resuming a boss fight, restore boss HP
    if (bossSavedHp.length > 0) {
        // Don't recreate CPU fighters, just swap in new player
        // cpuFighters/cpuAIs already exist from previous attempt
        for (let i = 0; i < cpuFighters.length; i++) {
            cpuFighters[i].hp = bossSavedHp[i];
            cpuFighters[i].action = bossSavedHp[i] > 0 ? 'idle' : 'ko';
            cpuFighters[i].actionTimer = 0;
            cpuFighters[i].hitStun = 0;
            cpuFighters[i].invincible = 0;
            cpuFighters[i].flashTimer = 0;
        }
        projectiles = [];
        bossSavedHp = [];
    } else {
        cpuFighters = [];
        cpuAIs = [];
        projectiles = [];

        if (currentLevel === 50) {
            // Grampa + 2 Grandma Donkys
            const grampa = new Fighter(BOSS_GRAMPA, W - 170, -1, true);
            const gma1 = new Fighter(GRANDMA_DONKY_DEF, W - 300, -1, true);
            const gma2 = new Fighter(GRANDMA_DONKY_DEF, W - 80, -1, true);
            cpuFighters.push(grampa, gma1, gma2);
            cpuAIs.push(new CPUAI(grampa, 50), new CPUAI(gma1, 45), new CPUAI(gma2, 45));
        } else {
            const eDef = ENEMIES[currentLevel - 1];
            const cpu = new Fighter(eDef, W - 150 - eDef.width, -1, true);
            cpuFighters.push(cpu);
            cpuAIs.push(new CPUAI(cpu, currentLevel));
        }

        // Set up boss retry allowances
        const enemy = ENEMIES[currentLevel - 1];
        if (enemy.isBoss) {
            bossRetries = 0;
            bossUsedDonkeys = [selectedDonkey];
            if (currentLevel === 25) bossMaxRetries = 1;
            else if (currentLevel === 50) bossMaxRetries = 2;
            else if (currentLevel === 75) bossMaxRetries = 3;
            else bossMaxRetries = 0;
        } else {
            bossMaxRetries = 0;
        }
    }

    fightTimer = 0;
    roundStartTimer = 2.0;
    winner = '';
}

// ============================================================
// UPDATE FUNCTIONS
// ============================================================
function updateTitle(dt) {
    titleBlink += dt;
    if (justPressed('Enter') || justPressed('Space')) {
        gameState = State.SELECT;
        selectedDonkey = 0;
    }
}

function updateSelect(dt) {
    if (justPressed('ArrowRight')) selectedDonkey = (selectedDonkey + 1) % DONKEYS.length;
    if (justPressed('ArrowLeft')) selectedDonkey = (selectedDonkey + DONKEYS.length - 1) % DONKEYS.length;
    if (justPressed('Enter') || justPressed('Space')) {
        currentLevel = 1;
        playerCarryHp = -1;
        gold = 0;
        donkeyBonuses = DONKEYS.map(() => ({ hp: 0, dmg: 0, spd: 0 }));
        introTimer = 3.0;
        gameState = State.LEVEL_INTRO;
    }
    if (justPressed('Escape')) gameState = State.TITLE;
}

function updateLevelIntro(dt) {
    introTimer -= dt;
    if (introTimer <= 0 || justPressed('Enter') || justPressed('Space')) {
        initFight();
        gameState = State.FIGHT;
    }
}

function updateFight(dt) {
    if (roundStartTimer > 0) { roundStartTimer -= dt; return; }
    fightTimer += dt;

    // Find nearest alive CPU for player to target
    let nearestCpu = null;
    let nearestDist = Infinity;
    for (const c of cpuFighters) {
        if (c.action === 'ko') continue;
        const d = Math.abs(player.centerX - c.centerX);
        if (d < nearestDist) { nearestDist = d; nearestCpu = c; }
    }

    // Player input
    if (player.action !== 'ko') {
        if (player.canAct()) {
            let moving = false;
            if (keys['ArrowLeft']) { player.x -= player.def.speed * dt; moving = true; }
            if (keys['ArrowRight']) { player.x += player.def.speed * dt; moving = true; }
            if (keys['ArrowUp'] && player.grounded) { player.vy = -500; player.grounded = false; }

            if (moving) {
                player.action = 'walk';
            } else if (player.action === 'walk') {
                player.action = 'idle';
            }

            if (justPressed('Space')) player.startAttack();
            if (justPressed('ShiftLeft') || justPressed('ShiftRight')) player.startSpecial();
        }
    }

    // Player faces nearest enemy
    if (nearestCpu && player.canAct()) {
        player.facing = nearestCpu.centerX > player.centerX ? 1 : -1;
    }

    // Update all CPU AIs and fighters
    for (let i = 0; i < cpuFighters.length; i++) {
        cpuAIs[i].update(dt, player);
        cpuFighters[i].update(dt, player);
    }

    // Player update - hits nearest enemy but check all for active hits
    player.update(dt, nearestCpu);

    // Update projectiles (player specials)
    updateProjectiles(dt);

    // Push fighters apart (only when both on ground — player can jump over enemies)
    for (const c of cpuFighters) {
        if (c.action === 'ko') continue;
        // Skip push if player is airborne (allows jumping over)
        if (!player.grounded) continue;
        const overlap = getOverlap(player, c);
        if (overlap > 0) {
            const push = overlap / 2 + 1;
            if (player.centerX < c.centerX) { player.x -= push; c.x += push; }
            else { player.x += push; c.x -= push; }
        }
    }
    // Push CPUs apart from each other
    for (let i = 0; i < cpuFighters.length; i++) {
        for (let j = i + 1; j < cpuFighters.length; j++) {
            if (cpuFighters[i].action === 'ko' || cpuFighters[j].action === 'ko') continue;
            const overlap = getOverlap(cpuFighters[i], cpuFighters[j]);
            if (overlap > 0) {
                const push = overlap / 2 + 1;
                if (cpuFighters[i].centerX < cpuFighters[j].centerX) {
                    cpuFighters[i].x -= push; cpuFighters[j].x += push;
                } else {
                    cpuFighters[i].x += push; cpuFighters[j].x -= push;
                }
            }
        }
    }

    // Check win/lose
    if (player.hp <= 0 && winner === '') {
        winner = 'enemy';
        donkeyBonuses[selectedDonkey].hp -= 10; // permanent death penalty
        const enemy = ENEMIES[currentLevel - 1];
        if (enemy.isBoss && bossRetries < bossMaxRetries) {
            // Save boss HP for retry
            bossSavedHp = cpuFighters.map(c => c.hp);
            bossRetries++;
            // Find available donkeys (not yet used in this boss fight)
            const available = Array.from({length: DONKEYS.length}, (_, i) => i).filter(i => !bossUsedDonkeys.includes(i));
            bossRetrySelection = available.length > 0 ? available[0] : 0;
            setTimeout(() => { gameState = State.BOSS_RETRY; }, 1500);
        } else {
            setTimeout(() => { gameState = State.GAME_OVER; }, 1500);
        }
    }

    const allCpuDead = cpuFighters.every(c => c.hp <= 0);
    if (allCpuDead && winner === '') {
        winner = 'player';
        const missingHp = player.maxHp - player.hp;
        playerCarryHp = Math.min(player.maxHp, player.hp + Math.round(missingHp * 0.5));
        clearTimer = 3.0;
        setTimeout(() => {
            const enemy = ENEMIES[currentLevel - 1];
            if (enemy.isBoss) {
                goldEarned = currentLevel;
            } else {
                goldEarned = Math.floor(currentLevel / 5) + 1;
            }
            gold += goldEarned;
            if (currentLevel >= MAX_LEVEL) {
                cutsceneTimer = 0;
                cutscenePhase = 0;
                cutsceneGooDrops = [];
                cutsceneGoopyDonkeys = [];
                cutsceneShip = { x: W + 100, y: -100 };
                cutsceneTextAlpha = 0;
                cutsceneDialogueIndex = 0;
                gameState = State.CUTSCENE;
            } else {
                gameState = State.LEVEL_CLEAR;
            }
        }, 1500);
    }
}

function getOverlap(a, b) {
    return Math.max(0, Math.min(a.x + a.def.width, b.x + b.def.width) - Math.max(a.x, b.x));
}

function updateLevelClear(dt) {
    clearTimer -= dt;
    if (clearTimer <= 0 || justPressed('Enter') || justPressed('Space')) {
        currentLevel++;
        const nextEnemy = ENEMIES[currentLevel - 1];
        const isShopLevel = (currentLevel - 1) % 5 === 0 && currentLevel - 1 < MAX_LEVEL;
        const isBeforeBoss = nextEnemy && nextEnemy.isBoss;
        if (isShopLevel || isBeforeBoss) {
            shopSelection = 0;
            shopPhase = 'menu';
            gameState = State.SHOP;
        } else {
            introTimer = 3.0;
            gameState = State.LEVEL_INTRO;
        }
    }
}

function getShopItems() {
    const tier = Math.floor((currentLevel - 1) / 5); // 0-based tier
    const hpCost = 3 + tier * 2;
    const dmgCost = 4 + tier * 2;
    const spdCost = 3 + tier * 2;
    return [
        { name: '+15 Max HP', stat: 'hp', amount: 15, cost: hpCost },
        { name: '+3 Strength', stat: 'dmg', amount: 3, cost: dmgCost },
        { name: '+20 Speed', stat: 'spd', amount: 20, cost: spdCost },
    ];
}

function updateShop(dt) {
    const items = getShopItems();
    if (shopPhase === 'menu') {
        if (justPressed('ArrowDown')) shopSelection = (shopSelection + 1) % 5;
        if (justPressed('ArrowUp')) shopSelection = (shopSelection + 4) % 5;
        if (justPressed('Enter') || justPressed('Space')) {
            if (shopSelection === 4) {
                introTimer = 3.0;
                gameState = State.LEVEL_INTRO;
            } else if (shopSelection === 3) {
                selectedDonkey = (selectedDonkey + 1) % DONKEYS.length;
                playerCarryHp = -1;
            } else {
                const item = items[shopSelection];
                if (gold >= item.cost) {
                    shopPickedItem = item;
                    shopDonkeySelection = selectedDonkey;
                    shopPhase = 'pick_donkey';
                }
            }
        }
        if (justPressed('Escape')) {
            introTimer = 3.0;
            gameState = State.LEVEL_INTRO;
        }
    } else if (shopPhase === 'pick_donkey') {
        if (justPressed('ArrowLeft')) shopDonkeySelection = (shopDonkeySelection + DONKEYS.length - 1) % DONKEYS.length;
        if (justPressed('ArrowRight')) shopDonkeySelection = (shopDonkeySelection + 1) % DONKEYS.length;
        if (justPressed('ArrowUp')) shopDonkeySelection = (shopDonkeySelection + DONKEYS.length - 1) % DONKEYS.length;
        if (justPressed('ArrowDown')) shopDonkeySelection = (shopDonkeySelection + 1) % DONKEYS.length;
        if (justPressed('Enter') || justPressed('Space')) {
            gold -= shopPickedItem.cost;
            const b = donkeyBonuses[shopDonkeySelection];
            if (shopPickedItem.stat === 'hp') {
                b.hp += shopPickedItem.amount;
                if (shopDonkeySelection === selectedDonkey && playerCarryHp > 0) playerCarryHp += shopPickedItem.amount;
            } else if (shopPickedItem.stat === 'dmg') {
                b.dmg += shopPickedItem.amount;
            } else if (shopPickedItem.stat === 'spd') {
                b.spd += shopPickedItem.amount;
            }
            shopPhase = 'menu';
        }
        if (justPressed('Escape')) {
            shopPhase = 'menu';
        }
    }
}

function drawShop() {
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#f1c40f';
    ctx.font = 'bold 36px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('🏪 SHOP', W / 2, 50);

    ctx.fillStyle = '#f1c40f';
    ctx.font = '18px monospace';
    ctx.fillText(`Gold: ${gold}G`, W / 2, 80);

    if (shopPhase === 'pick_donkey') {
        drawShopDonkeyPicker();
        return;
    }

    const items = getShopItems();
    const startY = 120;

    for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const y = startY + i * 65;
        const selected = i === shopSelection;
        const canAfford = gold >= item.cost;

        ctx.fillStyle = selected ? '#2a2a4e' : '#151528';
        ctx.fillRect(W / 2 - 200, y - 12, 400, 50);
        if (selected) {
            ctx.strokeStyle = '#f1c40f';
            ctx.lineWidth = 2;
            ctx.strokeRect(W / 2 - 200, y - 12, 400, 50);
        }

        ctx.fillStyle = canAfford ? '#eee' : '#666';
        ctx.font = 'bold 18px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(item.name, W / 2 - 180, y + 12);

        ctx.fillStyle = canAfford ? '#f1c40f' : '#664400';
        ctx.textAlign = 'right';
        ctx.fillText(`${item.cost}G`, W / 2 + 180, y + 12);

        if (!canAfford && selected) {
            ctx.fillStyle = '#e74c3c';
            ctx.font = '11px monospace';
            ctx.textAlign = 'right';
            ctx.fillText('Not enough gold!', W / 2 + 180, y + 28);
        }
    }

    // Switch active donkey option
    const switchY = startY + 3 * 65;
    const switchSelected = shopSelection === 3;
    const pDef = DONKEYS[selectedDonkey];
    ctx.fillStyle = switchSelected ? '#2a2a4e' : '#151528';
    ctx.fillRect(W / 2 - 200, switchY - 12, 400, 50);
    if (switchSelected) {
        ctx.strokeStyle = '#9b59b6';
        ctx.lineWidth = 2;
        ctx.strokeRect(W / 2 - 200, switchY - 12, 400, 50);
    }
    ctx.fillStyle = '#9b59b6';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`🔄 Switch Donkey (playing: ${pDef.name})`, W / 2, switchY + 12);

    // Leave option
    const leaveY = startY + 4 * 65;
    const leaveSelected = shopSelection === 4;
    ctx.fillStyle = leaveSelected ? '#2a2a4e' : '#151528';
    ctx.fillRect(W / 2 - 200, leaveY - 12, 400, 50);
    if (leaveSelected) {
        ctx.strokeStyle = '#2ecc71';
        ctx.lineWidth = 2;
        ctx.strokeRect(W / 2 - 200, leaveY - 12, 400, 50);
    }
    ctx.fillStyle = '#2ecc71';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('▶ Continue to next level', W / 2, leaveY + 12);

    ctx.fillStyle = '#aaa';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('↑↓ Select  |  ENTER Buy/Confirm  |  ESC Skip', W / 2, H - 20);
}

function drawShopDonkeyPicker() {
    ctx.fillStyle = '#e0e0e0';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`Give "${shopPickedItem.name}" to which donkey?`, W / 2, 110);

    const cardW = DONKEYS.length > 4 ? 150 : 180;
    const cardH = 240;
    const gap = DONKEYS.length > 4 ? 10 : 20;
    const totalW = DONKEYS.length * cardW + (DONKEYS.length - 1) * gap;
    const startX = (W - totalW) / 2;
    const cardY = 140;

    for (let i = 0; i < DONKEYS.length; i++) {
        const x = startX + i * (cardW + gap);
        const def = DONKEYS[i];
        const b = donkeyBonuses[i];
        const selected = i === shopDonkeySelection;

        ctx.fillStyle = selected ? '#2a2a4e' : '#151528';
        ctx.fillRect(x, cardY, cardW, cardH);
        if (selected) {
            ctx.strokeStyle = '#f1c40f';
            ctx.lineWidth = 3;
            ctx.strokeRect(x, cardY, cardW, cardH);
        }

        // Donkey color swatch
        ctx.fillStyle = def.color;
        ctx.fillRect(x + 10, cardY + 10, cardW - 20, 40);

        // Name
        ctx.fillStyle = '#eee';
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(def.name, x + cardW / 2, cardY + 70);

        // Stats
        ctx.font = '12px monospace';
        ctx.textAlign = 'left';
        const statX = x + 15;

        ctx.fillStyle = shopPickedItem.stat === 'hp' ? '#2ecc71' : '#aaa';
        ctx.fillText(`HP:  ${def.hp + b.hp}`, statX, cardY + 100);

        ctx.fillStyle = shopPickedItem.stat === 'dmg' ? '#e74c3c' : '#aaa';
        ctx.fillText(`STR: ${def.damage + b.dmg}`, statX, cardY + 120);

        ctx.fillStyle = shopPickedItem.stat === 'spd' ? '#3498db' : '#aaa';
        ctx.fillText(`SPD: ${def.speed + b.spd}`, statX, cardY + 140);

        // Show what it'll become
        if (selected) {
            ctx.fillStyle = '#f1c40f';
            ctx.font = 'bold 12px monospace';
            let newVal = '';
            if (shopPickedItem.stat === 'hp') newVal = `→ ${def.hp + b.hp + shopPickedItem.amount}`;
            if (shopPickedItem.stat === 'dmg') newVal = `→ ${def.damage + b.dmg + shopPickedItem.amount}`;
            if (shopPickedItem.stat === 'spd') newVal = `→ ${def.speed + b.spd + shopPickedItem.amount}`;
            ctx.fillText(newVal, statX + 70, shopPickedItem.stat === 'hp' ? cardY + 100 : shopPickedItem.stat === 'dmg' ? cardY + 120 : cardY + 140);
        }

        // Playing indicator
        if (i === selectedDonkey) {
            ctx.fillStyle = '#2ecc71';
            ctx.font = '11px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('⭐ ACTIVE', x + cardW / 2, cardY + cardH - 15);
        }
    }

    ctx.fillStyle = '#aaa';
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('← → Pick donkey  |  ENTER Confirm  |  ESC Cancel', W / 2, H - 20);
}

function updateBossRetry(dt) {
    const available = Array.from({length: DONKEYS.length}, (_, i) => i).filter(i => !bossUsedDonkeys.includes(i));
    if (justPressed('ArrowLeft') || justPressed('ArrowUp')) {
        const idx = available.indexOf(bossRetrySelection);
        bossRetrySelection = available[(idx + available.length - 1) % available.length];
    }
    if (justPressed('ArrowRight') || justPressed('ArrowDown')) {
        const idx = available.indexOf(bossRetrySelection);
        bossRetrySelection = available[(idx + 1) % available.length];
    }
    if (justPressed('Enter') || justPressed('Space')) {
        selectedDonkey = bossRetrySelection;
        bossUsedDonkeys.push(selectedDonkey);
        playerCarryHp = -1;
        initFight();
        gameState = State.FIGHT;
    }
}

function drawBossRetry() {
    ctx.fillStyle = '#1a0a2e';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#e67e22';
    ctx.font = 'bold 36px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('💀 DONKEY DOWN!', W / 2, 50);

    const deadDef = DONKEYS[bossUsedDonkeys[bossUsedDonkeys.length - 1]];
    ctx.fillStyle = '#e74c3c';
    ctx.font = '18px monospace';
    ctx.fillText(`${deadDef.name} has fallen!`, W / 2, 85);

    const retriesLeft = bossMaxRetries - bossRetries;
    ctx.fillStyle = '#f1c40f';
    ctx.font = '16px monospace';
    ctx.fillText(`${retriesLeft} retr${retriesLeft === 1 ? 'y' : 'ies'} remaining`, W / 2, 115);

    // Show boss HP remaining
    ctx.fillStyle = '#e74c3c';
    ctx.font = '14px monospace';
    const bossHpLeft = bossSavedHp.reduce((sum, hp) => sum + Math.max(0, hp), 0);
    const bossHpMax = cpuFighters.reduce((sum, c) => sum + c.maxHp, 0);
    ctx.fillText(`Boss HP: ${bossHpLeft} / ${bossHpMax}`, W / 2, 140);

    ctx.fillStyle = '#eee';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('Choose your next donkey:', W / 2, 175);

    const available = Array.from({length: DONKEYS.length}, (_, i) => i).filter(i => !bossUsedDonkeys.includes(i));
    const cardW = DONKEYS.length > 4 ? 150 : 180;
    const cardH = 220;
    const gap = DONKEYS.length > 4 ? 10 : 20;
    const totalW = DONKEYS.length * cardW + (DONKEYS.length - 1) * gap;
    const startX = (W - totalW) / 2;
    const cardY = 195;

    for (let i = 0; i < DONKEYS.length; i++) {
        const x = startX + i * (cardW + gap);
        const def = DONKEYS[i];
        const b = donkeyBonuses[i];
        const isAvailable = available.includes(i);
        const selected = i === bossRetrySelection && isAvailable;
        const isDead = bossUsedDonkeys.includes(i);

        ctx.fillStyle = isDead ? '#0a0a0a' : selected ? '#2a2a4e' : '#151528';
        ctx.globalAlpha = isDead ? 0.4 : 1.0;
        ctx.fillRect(x, cardY, cardW, cardH);
        if (selected) {
            ctx.strokeStyle = '#f1c40f';
            ctx.lineWidth = 3;
            ctx.strokeRect(x, cardY, cardW, cardH);
        }

        // Donkey color swatch
        ctx.fillStyle = def.color;
        ctx.fillRect(x + 10, cardY + 10, cardW - 20, 40);

        // Name
        ctx.fillStyle = isDead ? '#666' : '#eee';
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(def.name, x + cardW / 2, cardY + 70);

        // Stats
        ctx.font = '12px monospace';
        ctx.textAlign = 'left';
        const statX = x + 15;
        ctx.fillStyle = isDead ? '#444' : '#2ecc71';
        ctx.fillText(`HP:  ${def.hp + b.hp}`, statX, cardY + 95);
        ctx.fillStyle = isDead ? '#444' : '#e74c3c';
        ctx.fillText(`STR: ${def.damage + b.dmg}`, statX, cardY + 115);
        ctx.fillStyle = isDead ? '#444' : '#3498db';
        ctx.fillText(`SPD: ${def.speed + b.spd}`, statX, cardY + 135);

        if (isDead) {
            ctx.fillStyle = '#e74c3c';
            ctx.font = 'bold 16px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('☠ FALLEN', x + cardW / 2, cardY + cardH - 20);
        }

        ctx.globalAlpha = 1.0;
    }

    ctx.fillStyle = '#aaa';
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('← → Pick donkey  |  ENTER to fight!', W / 2, H - 20);
}

function updateGameOver(dt) {
    if (justPressed('ArrowLeft')) selectedDonkey = (selectedDonkey + DONKEYS.length - 1) % DONKEYS.length;
    if (justPressed('ArrowRight')) selectedDonkey = (selectedDonkey + 1) % DONKEYS.length;
    if (justPressed('Enter') || justPressed('Space')) {
        // Continue as current donkey on same level
        playerCarryHp = -1;
        introTimer = 3.0;
        gameState = State.LEVEL_INTRO;
    }
    if (justPressed('Escape')) gameState = State.TITLE;
}

// Cutscene variables
let cutsceneTimer = 0;
let cutscenePhase = 0;
let cutsceneGooDrops = [];
let cutsceneGoopyDonkeys = [];
let cutsceneShip = { x: 0, y: 0 };
let cutsceneTextAlpha = 0;
let cutsceneDialogueIndex = 0;

const CUTSCENE_DIALOGUE = [
    "Purple Elven Donky: Greetings, warrior...",
    "Purple Elven Donky: That black goo... it's not from this world.",
    "Purple Elven Donky: It hides on Neptune, growing stronger.",
    "Purple Elven Donky: You must travel there and destroy it.",
    "Purple Elven Donky: The fate of all donkeys depends on you.",
    "TO BE CONTINUED...",
];

function updateCutscene(dt) {
    cutsceneTimer += dt;

    // Phase 0: Evil Donky body on ground (0-2s)
    // Phase 1: Goo drops from ceiling (2-5s)
    // Phase 2: Goo forms into 3 goopy donkeys (5-7s)
    // Phase 3: Goopy donkeys carry Evil Donky off screen (7-10s)
    // Phase 4: Spaceship arrives (10-13s)
    // Phase 5: Purple Elven Donky dialogue (13s+, advance with ENTER)

    if (cutscenePhase === 0 && cutsceneTimer > 2) {
        cutscenePhase = 1;
        // Spawn goo drops
        for (let i = 0; i < 30; i++) {
            cutsceneGooDrops.push({
                x: 100 + Math.random() * (W - 200),
                y: -10 - Math.random() * 200,
                speed: 80 + Math.random() * 120,
                size: 3 + Math.random() * 6,
                landed: false,
                landY: 350 + Math.random() * 50,
            });
        }
    }

    if (cutscenePhase === 1) {
        for (const d of cutsceneGooDrops) {
            if (!d.landed) {
                d.y += d.speed * dt;
                if (d.y >= d.landY) { d.y = d.landY; d.landed = true; }
            }
        }
        if (cutsceneTimer > 5) {
            cutscenePhase = 2;
            // Form 3 goopy donkeys from the goo puddles
            const positions = [W / 2 - 150, W / 2, W / 2 + 150];
            for (let i = 0; i < 3; i++) {
                cutsceneGoopyDonkeys.push({
                    x: positions[i], y: 360,
                    formProgress: 0, carryX: 0,
                });
            }
        }
    }

    if (cutscenePhase === 2) {
        for (const gd of cutsceneGoopyDonkeys) {
            gd.formProgress = Math.min(1, gd.formProgress + dt * 0.8);
        }
        if (cutsceneTimer > 7) cutscenePhase = 3;
    }

    if (cutscenePhase === 3) {
        // Goopy donkeys walk to Evil Donky and carry off screen
        const evilX = W / 2 - 30;
        for (let i = 0; i < cutsceneGoopyDonkeys.length; i++) {
            const gd = cutsceneGoopyDonkeys[i];
            const targetX = evilX - 40 + i * 40;
            if (cutsceneTimer < 8.5) {
                gd.x += (targetX - gd.x) * dt * 2;
            } else {
                gd.x -= 120 * dt;
            }
        }
        if (cutsceneTimer > 10) cutscenePhase = 4;
    }

    if (cutscenePhase === 4) {
        // Spaceship flies in from top-right
        const targetX = W / 2 - 60;
        const targetY = 120;
        cutsceneShip.x += (targetX - cutsceneShip.x) * dt * 1.5;
        cutsceneShip.y += (targetY - cutsceneShip.y) * dt * 1.5;
        if (cutsceneTimer > 13) {
            cutscenePhase = 5;
            cutsceneDialogueIndex = 0;
            cutsceneTextAlpha = 0;
        }
    }

    if (cutscenePhase === 5) {
        cutsceneTextAlpha = Math.min(1, cutsceneTextAlpha + dt * 2);
        if (justPressed('Enter') || justPressed('Space')) {
            cutsceneDialogueIndex++;
            cutsceneTextAlpha = 0;
            if (cutsceneDialogueIndex >= CUTSCENE_DIALOGUE.length) {
                gameState = State.VICTORY;
            }
        }
    }
}

function drawCutscene() {
    // Dark arena background
    ctx.fillStyle = '#1a1a3e';
    ctx.fillRect(0, 0, W, H);

    // Ground
    ctx.fillStyle = '#2a2050';
    ctx.fillRect(0, H - 80, W, 80);
    ctx.fillStyle = '#201840';
    ctx.fillRect(0, H - 80, W, 3);

    // Phase 0-3: Evil Donky body on the ground
    if (cutscenePhase <= 3) {
        const evilX = W / 2 - 30;
        let evilBodyX = evilX;
        // In phase 3 after 8.5s, body gets carried left
        if (cutscenePhase === 3 && cutsceneTimer > 8.5) {
            evilBodyX = evilX - (cutsceneTimer - 8.5) * 120;
        }
        ctx.save();
        ctx.globalAlpha = cutscenePhase === 3 && cutsceneTimer > 9.5 ? Math.max(0, 1 - (cutsceneTimer - 9.5) * 2) : 1;
        // Draw Evil Donky lying down (rotated)
        ctx.translate(evilBodyX + 30, H - 115);
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#111111';
        ctx.fillRect(-30, -20, 60, 40);
        // Horns
        ctx.fillStyle = '#cc0000';
        ctx.fillRect(-25, -28, 5, 10);
        ctx.fillRect(10, -28, 5, 10);
        // X eyes
        ctx.fillStyle = '#ff0000';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('X', 5, -5);
        ctx.restore();
    }

    // Goo drops
    if (cutscenePhase >= 1) {
        for (const d of cutsceneGooDrops) {
            ctx.fillStyle = d.landed ? 'rgba(10, 10, 10, 0.8)' : 'rgba(20, 20, 20, 0.9)';
            if (d.landed) {
                // Puddle
                ctx.beginPath();
                ctx.ellipse(d.x, d.y, d.size * 1.5, d.size * 0.5, 0, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.fillRect(d.x - d.size / 2, d.y, d.size, d.size * 2);
            }
        }
    }

    // Goopy donkeys
    if (cutscenePhase >= 2) {
        for (const gd of cutsceneGoopyDonkeys) {
            const p = gd.formProgress;
            ctx.save();
            // Dripping goo effect
            ctx.fillStyle = '#0a0a0a';
            ctx.globalAlpha = p;
            const gw = 35 * p;
            const gh = 50 * p;
            const gy = gd.y - gh;
            // Body
            ctx.fillRect(gd.x - gw / 2, gy, gw, gh);
            // Head
            ctx.fillRect(gd.x - gw * 0.3, gy - gh * 0.3, gw * 0.6, gh * 0.35);
            // Glowing eyes
            ctx.fillStyle = '#00ff88';
            ctx.fillRect(gd.x - 5, gy - gh * 0.15, 4, 4);
            ctx.fillRect(gd.x + 3, gy - gh * 0.15, 4, 4);
            // Goo drips
            ctx.fillStyle = '#0a0a0a';
            for (let d = 0; d < 3; d++) {
                const dripX = gd.x - gw / 2 + Math.random() * gw;
                ctx.fillRect(dripX, gy + gh, 2, 5 + Math.random() * 8);
            }
            // Legs
            ctx.fillRect(gd.x - gw * 0.35, gy + gh, gw * 0.2, gh * 0.25);
            ctx.fillRect(gd.x + gw * 0.15, gy + gh, gw * 0.2, gh * 0.25);
            ctx.restore();
        }
    }

    // Spaceship (Phase 4+)
    if (cutscenePhase >= 4) {
        const sx = cutsceneShip.x;
        const sy = cutsceneShip.y;
        ctx.save();
        // Ship body (oval/saucer)
        ctx.fillStyle = '#555577';
        ctx.beginPath();
        ctx.ellipse(sx + 60, sy + 30, 70, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        // Dome
        ctx.fillStyle = '#7777aa';
        ctx.beginPath();
        ctx.ellipse(sx + 60, sy + 20, 30, 25, 0, Math.PI, 0);
        ctx.fill();
        // Window
        ctx.fillStyle = '#aaddff';
        ctx.beginPath();
        ctx.ellipse(sx + 60, sy + 15, 15, 12, 0, Math.PI, 0);
        ctx.fill();
        // Lights
        const lightBlink = Math.sin(cutsceneTimer * 5) > 0;
        ctx.fillStyle = lightBlink ? '#00ffaa' : '#005533';
        ctx.fillRect(sx + 20, sy + 28, 6, 4);
        ctx.fillStyle = !lightBlink ? '#ff00aa' : '#550033';
        ctx.fillRect(sx + 94, sy + 28, 6, 4);
        // Engine glow
        ctx.fillStyle = `rgba(100, 0, 255, ${0.3 + Math.sin(cutsceneTimer * 8) * 0.15})`;
        ctx.beginPath();
        ctx.ellipse(sx + 60, sy + 50, 40, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Purple Elven Donky inside/below ship (visible from phase 4)
        const pdx = sx + 40;
        const pdy = sy + 55;
        ctx.fillStyle = '#9b59b6';
        // Body
        ctx.fillRect(pdx, pdy + 15, 40, 30);
        // Head
        ctx.fillRect(pdx + 8, pdy, 25, 18);
        // Pointy elf ears
        ctx.fillStyle = '#8e44ad';
        ctx.beginPath();
        ctx.moveTo(pdx + 8, pdy + 5);
        ctx.lineTo(pdx - 5, pdy - 10);
        ctx.lineTo(pdx + 13, pdy + 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(pdx + 28, pdy + 5);
        ctx.lineTo(pdx + 42, pdy - 10);
        ctx.lineTo(pdx + 25, pdy + 2);
        ctx.fill();
        // Eyes
        ctx.fillStyle = '#00ffcc';
        ctx.fillRect(pdx + 14, pdy + 6, 4, 4);
        ctx.fillRect(pdx + 24, pdy + 6, 4, 4);

        ctx.restore();
    }

    // Dialogue (Phase 5)
    if (cutscenePhase === 5 && cutsceneDialogueIndex < CUTSCENE_DIALOGUE.length) {
        ctx.save();
        ctx.globalAlpha = cutsceneTextAlpha;
        const text = CUTSCENE_DIALOGUE[cutsceneDialogueIndex];
        const isLastLine = cutsceneDialogueIndex === CUTSCENE_DIALOGUE.length - 1;

        // Dialogue box
        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
        ctx.fillRect(50, H - 140, W - 100, 100);
        ctx.strokeStyle = isLastLine ? '#ffd700' : '#9b59b6';
        ctx.lineWidth = 2;
        ctx.strokeRect(50, H - 140, W - 100, 100);

        ctx.fillStyle = isLastLine ? '#ffd700' : '#eee';
        ctx.font = isLastLine ? 'bold 22px monospace' : '16px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(text, W / 2, H - 85);

        ctx.fillStyle = '#666';
        ctx.font = '11px monospace';
        ctx.fillText('ENTER to continue', W / 2, H - 55);
        ctx.restore();
    }

    // Phase label
    if (cutscenePhase < 5) {
        ctx.fillStyle = '#444';
        ctx.font = '11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('...', W / 2, H - 20);
    }
}

function updateVictory(dt) {
    titleBlink += dt;
    if (justPressed('Enter') || justPressed('Space') || justPressed('Escape')) {
        gameState = State.TITLE;
    }
}

// ============================================================
// DRAW HELPERS
// ============================================================
function drawMiniDonkey(x, y, def, scale) {
    ctx.save();
    const w = def.width * scale;
    const h = def.height * scale;

    if (def.isDragon) {
        drawMiniDragon(x, y, def, scale);
        ctx.restore();
        return;
    }

    ctx.fillStyle = def.color;
    ctx.fillRect(x, y, w, h);
    ctx.fillRect(x + w * 0.2, y - h * 0.2, w * 0.6, h * 0.3);
    ctx.fillStyle = def.earColor;
    ctx.fillRect(x + w * 0.25, y - h * 0.35, w * 0.1, h * 0.18);
    ctx.fillRect(x + w * 0.55, y - h * 0.35, w * 0.1, h * 0.18);

    if (def.isBoss) {
        ctx.fillStyle = '#ffd700';
        ctx.fillRect(x + w * 0.2, y - h * 0.45, w * 0.6, h * 0.08);
        for (let i = 0; i < 3; i++) {
            ctx.fillRect(x + w * 0.25 + i * w * 0.2, y - h * 0.52, w * 0.08, h * 0.1);
        }
    }
    if (def.isGrampa) {
        // Hat
        ctx.fillStyle = '#665544';
        ctx.fillRect(x + w * 0.1, y - h * 0.32, w * 0.8, h * 0.06);
        ctx.fillRect(x + w * 0.2, y - h * 0.42, w * 0.6, h * 0.12);
    }
    if (def.isGrandma) {
        // Hair bun
        ctx.fillStyle = '#ccc';
        ctx.beginPath();
        ctx.arc(x + w * 0.5, y - h * 0.28, w * 0.12, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

function drawMiniDragon(x, y, def, scale) {
    const w = def.width * scale;
    const h = def.height * scale;

    // Body
    ctx.fillStyle = '#ff2d55';
    ctx.fillRect(x, y, w, h);

    // Head
    ctx.fillRect(x + w * 0.3, y - h * 0.15, w * 0.5, h * 0.25);

    // Horns
    ctx.fillStyle = '#cc0033';
    ctx.fillRect(x + w * 0.35, y - h * 0.3, w * 0.06, h * 0.18);
    ctx.fillRect(x + w * 0.6, y - h * 0.3, w * 0.06, h * 0.18);

    // Wings
    ctx.fillStyle = 'rgba(255,45,85,0.6)';
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.3);
    ctx.lineTo(x - w * 0.3, y - h * 0.1);
    ctx.lineTo(x + w * 0.15, y + h * 0.15);
    ctx.closePath();
    ctx.fill();

    // Eye
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(x + w * 0.55, y - h * 0.08, w * 0.08, h * 0.06);
}

function drawMiniEvil(x, y, def, scale) {
    const w = def.width * scale;
    const h = def.height * scale;

    // Dark aura
    ctx.fillStyle = 'rgba(80,0,160,0.2)';
    ctx.fillRect(x - 5, y - 8, w + 10, h + 16);

    // Body
    ctx.fillStyle = '#1a0a2e';
    ctx.fillRect(x, y, w, h);
    ctx.fillRect(x + w * 0.2, y - h * 0.2, w * 0.6, h * 0.3);

    // Horns
    ctx.fillStyle = '#8000ff';
    ctx.fillRect(x + w * 0.2, y - h * 0.4, w * 0.08, h * 0.22);
    ctx.fillRect(x + w * 0.65, y - h * 0.4, w * 0.08, h * 0.22);

    // Eyes
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(x + w * 0.35, y - h * 0.1, w * 0.1, h * 0.06);
    ctx.fillRect(x + w * 0.55, y - h * 0.1, w * 0.1, h * 0.06);
}

function drawHealthBar(x, y, w, h, hp, maxHp, color, name, flip) {
    ctx.fillStyle = '#111';
    ctx.fillRect(x, y, w, h);
    const ratio = Math.max(0, hp / maxHp);
    const hpColor = ratio > 0.5 ? color : ratio > 0.25 ? '#e67e22' : '#e74c3c';
    ctx.fillStyle = hpColor;
    if (flip) ctx.fillRect(x + w * (1 - ratio), y, w * ratio, h);
    else ctx.fillRect(x, y, w * ratio, h);
    ctx.strokeStyle = '#eee';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText(name, flip ? x + w - 5 : x + 5, y - 5);
    ctx.font = '12px monospace';
    ctx.fillText(`${Math.ceil(hp)}/${maxHp}`, flip ? x + w - 5 : x + 5, y + h / 2 + 4);
}

function drawCooldown(x, y, fighter) {
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    if (fighter.def.isPlayerDonkey) {
        // Once-per-level special
        if (fighter.specialUsed) {
            ctx.fillStyle = '#666';
            ctx.fillText(`${fighter.def.specialName}: USED`, x, y);
        } else {
            ctx.fillStyle = '#ffd700';
            ctx.font = 'bold 11px monospace';
            ctx.fillText(`[SHIFT] ${fighter.def.specialName}: READY (3x DMG!)`, x, y);
        }
    } else if (fighter.specialCooldownTimer > 0) {
        ctx.fillStyle = '#e74c3c';
        ctx.fillText(`${fighter.def.specialName}: ${fighter.specialCooldownTimer.toFixed(1)}s`, x, y);
    } else {
        ctx.fillStyle = '#2ecc71';
        ctx.fillText(`${fighter.def.specialName}: READY`, x, y);
    }
}

// ============================================================
// DRAW SCREENS
// ============================================================
function drawTitle() {
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#e94560';
    ctx.font = 'bold 72px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('DBUP', W / 2, 160);

    ctx.fillStyle = '#eee';
    ctx.font = '18px monospace';
    ctx.fillText('Donkey Battle Ultimate Punch', W / 2, 200);

    ctx.fillStyle = '#aaa';
    ctx.font = '14px monospace';
    ctx.fillText('75 levels of donkey combat await!', W / 2, 230);

    drawMiniDonkey(W/2 - 180, 270, DONKEYS[0], 0.7);
    drawMiniDonkey(W/2 - 60, 260, DONKEYS[1], 0.9);
    drawMiniDonkey(W/2 + 50, 270, DONKEYS[2], 0.7);
    drawMiniDonkey(W/2 + 140, 280, DONKEYS[3], 0.6);

    if (Math.floor(titleBlink * 2) % 2 === 0) {
        ctx.fillStyle = '#aaa';
        ctx.font = '20px monospace';
        ctx.fillText('Press ENTER to Start', W / 2, 430);
    }

    ctx.fillStyle = '#666';
    ctx.font = '14px monospace';
    ctx.fillText('Choose your donkey. Defeat them all.', W / 2, 480);
}

function drawSelect() {
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#e94560';
    ctx.font = 'bold 36px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Choose Your Donkey', W / 2, 60);

    const cardW = DONKEYS.length > 4 ? 160 : 190;
    const gap = DONKEYS.length > 4 ? 15 : 30;
    const startX = (W - (cardW * DONKEYS.length + gap * (DONKEYS.length - 1))) / 2;

    for (let i = 0; i < DONKEYS.length; i++) {
        const d = DONKEYS[i];
        const cx = startX + i * (cardW + gap);
        const cy = 90;
        const selected = i === selectedDonkey;

        ctx.fillStyle = selected ? '#2a2a4e' : '#16213e';
        ctx.fillRect(cx, cy, cardW, 320);

        if (selected) {
            ctx.strokeStyle = '#e94560';
            ctx.lineWidth = 3;
            ctx.strokeRect(cx, cy, cardW, 320);
            ctx.fillStyle = '#e94560';
            ctx.font = '12px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('▼', cx + cardW / 2, cy - 5);
        }

        drawMiniDonkey(cx + cardW / 2 - d.width * 0.35, cy + 25, d, 0.7);

        ctx.fillStyle = d.color;
        ctx.font = 'bold 15px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(d.name, cx + cardW / 2, cy + 110);

        ctx.fillStyle = '#aaa';
        ctx.font = '12px monospace';
        ctx.fillText(d.desc, cx + cardW / 2, cy + 130);

        ctx.textAlign = 'left';
        ctx.font = '12px monospace';
        const stats = [
            ['HP', d.hp, 140], ['SPD', d.speed, 400],
            ['ATK', d.damage, 18],
        ];
        let sy = cy + 155;
        for (const [label, val, max] of stats) {
            ctx.fillStyle = '#888';
            ctx.fillText(label, cx + 10, sy);
            ctx.fillStyle = '#0a0a1a';
            ctx.fillRect(cx + 45, sy - 10, 120, 12);
            ctx.fillStyle = d.color;
            ctx.fillRect(cx + 45, sy - 10, 120 * Math.min(val / max, 1), 12);
            sy += 22;
        }

        ctx.textAlign = 'center';
        ctx.fillStyle = '#ddd';
        ctx.font = '11px monospace';
        ctx.fillText('Special:', cx + cardW / 2, sy + 5);
        ctx.fillStyle = '#ffd700';
        ctx.fillText(d.specialName, cx + cardW / 2, sy + 22);
        ctx.fillStyle = '#e94560';
        ctx.font = '10px monospace';
        ctx.fillText('Once per level | 3x DMG', cx + cardW / 2, sy + 38);
    }

    ctx.fillStyle = '#666';
    ctx.font = '14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('← → to select  |  ENTER to start  |  ESC for title', W / 2, H - 30);
}

function drawProgressBar(barX, barY, barW, barH) {
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = '#e94560';
    ctx.fillRect(barX, barY, barW * ((currentLevel - 1) / MAX_LEVEL), barH);
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barW, barH);
    // Boss markers at 25, 50, 75
    for (const bl of [25, 50, 75]) {
        const mx = barX + barW * (bl / MAX_LEVEL);
        ctx.fillStyle = '#ffd700';
        ctx.fillRect(mx - 1, barY - 3, 3, barH + 6);
    }
}

function drawLevelIntro() {
    const enemy = ENEMIES[currentLevel - 1];
    const isBoss = enemy.isBoss;
    const isMiniBoss = enemy.isMiniBoss;

    // Background color based on boss type
    if (enemy.isDragon) ctx.fillStyle = '#2e1000';
    else if (enemy.isGrampa) ctx.fillStyle = '#1e1e28';
    else if (enemy.isEvil) ctx.fillStyle = '#0a0014';
    else if (isBoss) ctx.fillStyle = '#2c1810';
    else if (isMiniBoss) ctx.fillStyle = '#1a1a2e';
    else ctx.fillStyle = '#16213e';
    ctx.fillRect(0, 0, W, H);

    // Level number
    ctx.fillStyle = isBoss ? '#ffd700' : '#e94560';
    ctx.font = `bold ${isBoss ? 28 : 22}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(`LEVEL ${currentLevel} / ${MAX_LEVEL}`, W / 2, 80);

    if (isBoss) {
        let bossLabel = '⚠ BOSS FIGHT ⚠';
        if (enemy.isDragon) bossLabel = '🐉 DRAGON BOSS 🐉';
        if (enemy.isGrampa) bossLabel = '👴 FAMILY BOSS 👴';
        if (enemy.isEvil) bossLabel = '💀 FINAL BOSS 💀';
        ctx.fillStyle = enemy.isEvil ? '#8000ff' : '#e94560';
        ctx.font = 'bold 36px monospace';
        ctx.fillText(bossLabel, W / 2, 130);
    } else if (isMiniBoss) {
        ctx.fillStyle = '#e67e22';
        ctx.font = 'bold 28px monospace';
        ctx.fillText('⚔ MINI-BOSS ⚔', W / 2, 130);
    }

    // Enemy preview
    if (currentLevel === 50) {
        // Show Grampa + Grandmas
        drawMiniDonkey(W / 2 - 80, 175, BOSS_GRAMPA, 0.9);
        drawMiniDonkey(W / 2 - 180, 190, GRANDMA_DONKY_DEF, 0.7);
        drawMiniDonkey(W / 2 + 80, 190, GRANDMA_DONKY_DEF, 0.7);
    } else {
        drawMiniDonkey(W / 2 - enemy.width * 0.5, 170, enemy, 1.0);
    }

    // Enemy name
    ctx.fillStyle = enemy.color;
    ctx.font = 'bold 26px monospace';
    const nameY = currentLevel === 50 ? 310 : 290;
    ctx.fillText(enemy.name, W / 2, nameY);

    if (currentLevel === 50) {
        ctx.fillStyle = GRANDMA_DONKY_DEF.color;
        ctx.font = '16px monospace';
        ctx.fillText('+ 2 Grandma Donkys!', W / 2, nameY + 25);
    }

    // Enemy stats
    ctx.font = '14px monospace';
    ctx.fillStyle = '#aaa';
    const statsY = nameY + 40;
    ctx.fillText(`HP: ${enemy.hp}  |  ATK: ${enemy.damage}  |  SPD: ${enemy.speed}`, W / 2, statsY);
    ctx.fillText(`Special: ${enemy.specialName} (${enemy.specialDamage} dmg)`, W / 2, statsY + 25);

    // Player HP status
    if (playerCarryHp > 0) {
        const pDef = DONKEYS[selectedDonkey];
        ctx.fillStyle = '#2ecc71';
        ctx.font = '14px monospace';
        ctx.fillText(`Your HP: ${playerCarryHp} / ${pDef.hp}`, W / 2, statsY + 60);
    }

    // Progress bar
    drawProgressBar((W - 400) / 2, H - 80, 400, 16);
    ctx.fillStyle = '#888';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Progress (★ = Boss)', W / 2, H - 60);

    // Prompt
    ctx.fillStyle = '#666';
    ctx.font = '16px monospace';
    ctx.fillText('Press ENTER to fight!', W / 2, H - 30);
}

function drawFight() {
    const enemy = ENEMIES[currentLevel - 1];
    const isBoss = enemy.isBoss;

    // Arena background
    let bgTop = '#0a1628';
    let bgBot = '#0f3460';
    let groundColor = '#533e2d';
    let groundLine = '#3d2e20';

    if (enemy.isDragon) { bgTop = '#1a0500'; bgBot = '#3d1000'; groundColor = '#4a2010'; groundLine = '#351508'; }
    else if (enemy.isGrampa) { bgTop = '#0e0e16'; bgBot = '#1e1e30'; groundColor = '#3d3050'; groundLine = '#2d2040'; }
    else if (enemy.isEvil) { bgTop = '#05001a'; bgBot = '#150030'; groundColor = '#1a0035'; groundLine = '#100025'; }
    else if (isBoss) { bgTop = '#1a0800'; bgBot = '#3d0c02'; groundColor = '#4a2010'; groundLine = '#351508'; }

    const grad = ctx.createLinearGradient(0, 0, 0, H - 80);
    grad.addColorStop(0, bgTop);
    grad.addColorStop(1, bgBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H - 80);

    ctx.fillStyle = groundColor;
    ctx.fillRect(0, H - 80, W, 80);
    ctx.fillStyle = groundLine;
    ctx.fillRect(0, H - 80, W, 4);

    // Evil Donky dark particles
    if (enemy.isEvil && winner === '') {
        for (let i = 0; i < 8; i++) {
            const px = Math.random() * W;
            const py = Math.random() * (H - 80);
            ctx.fillStyle = `rgba(128, 0, 255, ${0.1 + Math.random() * 0.15})`;
            ctx.fillRect(px, py, 3 + Math.random() * 4, 2 + Math.random() * 3);
        }
    }

    // Dragon fire ambiance
    if (enemy.isDragon && winner === '') {
        for (let i = 0; i < 5; i++) {
            const px = Math.random() * W;
            const py = H - 80 - Math.random() * 30;
            ctx.fillStyle = `rgba(255, ${50 + Math.floor(Math.random()*100)}, 0, ${0.1 + Math.random() * 0.1})`;
            ctx.fillRect(px, py, 4 + Math.random() * 6, 3 + Math.random() * 4);
        }
    }

    ctx.save();
    if (screenShakeTimer > 0) {
        ctx.translate((Math.random() - 0.5) * screenShakeAmount * 2, (Math.random() - 0.5) * screenShakeAmount * 2);
    }

    // Draw all fighters
    player.draw();
    for (const c of cpuFighters) c.draw();

    // Draw projectiles
    drawProjectiles();

    ctx.restore();

    // HUD - Player health bar (left)
    drawHealthBar(30, 20, 300, 22, player.hp, player.maxHp, player.def.color, player.def.name, false);
    drawCooldown(30, 50, player);

    // HUD - Enemy health bars (right, stacked for multi-enemy)
    let hbY = 20;
    for (const c of cpuFighters) {
        const barW = currentLevel === 50 ? 200 : 300;
        drawHealthBar(W - barW - 30, hbY, barW, 22, c.hp, c.maxHp, c.def.color, c.def.name, true);
        hbY += 32;
    }

    // Level indicator
    ctx.fillStyle = '#eee';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`LVL ${currentLevel}`, W / 2, 25);
    ctx.fillStyle = '#f1c40f';
    ctx.font = '12px monospace';
    ctx.fillText(`${gold}G`, W / 2, 42);
    ctx.fillStyle = '#aaa';
    ctx.font = '11px monospace';
    ctx.fillText(`${Math.floor(fightTimer)}s`, W / 2, 56);

    if (isBoss) {
        let label = '👑 BOSS';
        if (enemy.isDragon) label = '🐉 DRAGON';
        if (enemy.isGrampa) label = '👴 FAMILY';
        if (enemy.isEvil) label = '💀 FINAL';
        ctx.fillStyle = enemy.isEvil ? '#8000ff' : '#ffd700';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(label, W / 2, 56);
    } else if (enemy.isMiniBoss) {
        ctx.fillStyle = '#e67e22';
        ctx.font = 'bold 12px monospace';
        ctx.fillText('⚔ MINI-BOSS', W / 2, 56);
    }

    // Round start
    if (roundStartTimer > 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#e94560';
        ctx.font = 'bold 64px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(roundStartTimer > 1 ? 'READY' : 'FIGHT!', W / 2, H / 2);
        ctx.fillStyle = '#eee';
        ctx.font = '20px monospace';
        const vsName = currentLevel === 50 ? `${BOSS_GRAMPA.name} & Grandmas` : cpuFighters[0].def.name;
        ctx.fillText(`${player.def.name}  vs  ${vsName}`, W / 2, H / 2 + 50);
    }

    // KO
    if (winner) {
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(0, H / 2 - 50, W, 100);
        ctx.fillStyle = '#e94560';
        ctx.font = 'bold 48px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('K.O.!', W / 2, H / 2 + 15);
    }

    // Controls
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('← → Move | ↑ Jump | SPACE Attack | SHIFT Special', W / 2, H - 10);
}

function drawLevelClear() {
    ctx.fillStyle = '#1a2e1a';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#2ecc71';
    ctx.font = 'bold 48px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LEVEL CLEAR!', W / 2, 130);

    ctx.fillStyle = '#eee';
    ctx.font = '22px monospace';
    ctx.fillText(`Level ${currentLevel} defeated!`, W / 2, 180);

    const enemy = ENEMIES[currentLevel - 1];
    ctx.fillStyle = enemy.color;
    ctx.font = '18px monospace';
    if (currentLevel === 50) {
        ctx.fillText(`${BOSS_GRAMPA.name} & the Grandmas have fallen!`, W / 2, 220);
    } else {
        ctx.fillText(`${enemy.name} has fallen!`, W / 2, 220);
    }

    // HP recovery info
    const pDef = DONKEYS[selectedDonkey];
    ctx.fillStyle = '#2ecc71';
    ctx.font = '16px monospace';
    ctx.fillText(`HP recovered to ${playerCarryHp} / ${pDef.hp}`, W / 2, 270);
    ctx.fillStyle = '#aaa';
    ctx.font = '12px monospace';
    ctx.fillText('(50% of missing HP restored)', W / 2, 290);

    // Gold earned
    ctx.fillStyle = '#f1c40f';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`+${goldEarned}G earned!  Total: ${gold}G`, W / 2, 315);

    // Progress
    drawProgressBar((W - 400) / 2, 330, 400, 20);
    ctx.fillStyle = '#eee';
    ctx.font = '14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${currentLevel} / ${MAX_LEVEL}`, W / 2, 370);

    // Next enemy preview
    if (currentLevel < MAX_LEVEL) {
        const next = ENEMIES[currentLevel];
        ctx.fillStyle = '#aaa';
        ctx.font = '14px monospace';
        ctx.fillText('Next opponent:', W / 2, 410);
        ctx.fillStyle = next.color;
        ctx.font = 'bold 16px monospace';
        ctx.fillText(next.name, W / 2, 435);
        if (next.isBoss) {
            ctx.fillStyle = '#ffd700';
            ctx.font = '14px monospace';
            ctx.fillText('⚠ BOSS FIGHT INCOMING! ⚠', W / 2, 458);
        }
    }

    ctx.fillStyle = '#666';
    ctx.font = '16px monospace';
    ctx.fillText('Press ENTER to continue', W / 2, H - 40);
}

function drawGameOver() {
    ctx.fillStyle = '#2e1a1a';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#e74c3c';
    ctx.font = 'bold 56px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', W / 2, 160);

    ctx.fillStyle = '#eee';
    ctx.font = '22px monospace';
    ctx.fillText(`Defeated on Level ${currentLevel}`, W / 2, 220);

    const enemy = ENEMIES[currentLevel - 1];
    ctx.fillStyle = enemy.color;
    ctx.font = '18px monospace';
    ctx.fillText(`${enemy.name} wins!`, W / 2, 260);

    drawMiniDonkey(W / 2 - enemy.width * 0.5, 290, enemy, 1.0);

    ctx.fillStyle = '#aaa';
    ctx.font = '14px monospace';
    ctx.fillText(`You made it through ${currentLevel - 1} of ${MAX_LEVEL} levels`, W / 2, 390);
    const pct = Math.round(((currentLevel - 1) / MAX_LEVEL) * 100);
    ctx.fillText(`${pct}% complete`, W / 2, 415);

    // Donkey switch UI
    const pDef = DONKEYS[selectedDonkey];
    ctx.fillStyle = '#9b59b6';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`Continue as: ${pDef.name}`, W / 2, 460);
    ctx.fillStyle = '#888';
    ctx.font = '13px monospace';
    ctx.fillText('← → to switch donkey', W / 2, 480);

    ctx.fillStyle = '#666';
    ctx.font = '16px monospace';
    ctx.fillText('ENTER to continue  |  ESC for title', W / 2, H - 40);
}

function drawVictory() {
    ctx.fillStyle = '#0a0a1e';
    ctx.fillRect(0, 0, W, H);

    // Gold shimmer
    for (let i = 0; i < 30; i++) {
        const sx = (Math.sin(titleBlink * 2 + i * 0.7) + 1) * W / 2;
        const sy = (Math.cos(titleBlink * 1.5 + i * 1.1) + 1) * H / 2;
        ctx.fillStyle = `rgba(255, 215, 0, ${0.1 + Math.sin(titleBlink * 3 + i) * 0.08})`;
        ctx.fillRect(sx - 2, sy - 2, 5, 5);
    }

    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 52px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('🏆 VICTORY! 🏆', W / 2, 120);

    ctx.fillStyle = '#eee';
    ctx.font = '20px monospace';
    ctx.fillText('All 75 levels conquered!', W / 2, 170);
    ctx.fillText('Evil Donky has been vanquished!', W / 2, 200);

    const pDef = DONKEYS[selectedDonkey];
    ctx.fillStyle = pDef.color;
    ctx.font = 'bold 24px monospace';
    ctx.fillText(`${pDef.name} is the champion!`, W / 2, 250);

    drawMiniDonkey(W / 2 - pDef.width * 0.7, 280, pDef, 1.4);

    // Defeated bosses showcase
    ctx.fillStyle = '#aaa';
    ctx.font = '14px monospace';
    ctx.fillText('Bosses defeated:', W / 2, 400);

    drawMiniDonkey(W / 2 - 200, 420, BOSS_DRAGON_FRUIT, 0.5);
    drawMiniDonkey(W / 2 - 40, 425, BOSS_GRAMPA, 0.5);
    drawMiniDonkey(W / 2 + 100, 420, BOSS_EVIL_DONKY, 0.5);

    ctx.font = '10px monospace';
    ctx.fillStyle = BOSS_DRAGON_FRUIT.color;
    ctx.fillText('Dragon Fruit', W / 2 - 175, 480);
    ctx.fillStyle = BOSS_GRAMPA.color;
    ctx.fillText('Grampa Donky', W / 2 - 10, 480);
    ctx.fillStyle = '#8000ff';
    ctx.fillText('Evil Donky', W / 2 + 130, 480);

    ctx.fillStyle = '#666';
    ctx.font = '16px monospace';
    ctx.fillText('Press ENTER to return to title', W / 2, H - 40);
}

// ============================================================
// GAME LOOP
// ============================================================
let lastTime = performance.now();

function gameLoop(now) {
    let dt = (now - lastTime) / 1000;
    lastTime = now;
    dt = Math.min(dt, 0.05);

    if (hitPauseTimer > 0) { hitPauseTimer -= dt; dt = 0; }
    if (screenShakeTimer > 0) screenShakeTimer -= dt;

    switch (gameState) {
        case State.TITLE:       updateTitle(dt); break;
        case State.SELECT:      updateSelect(dt); break;
        case State.LEVEL_INTRO: updateLevelIntro(dt); break;
        case State.FIGHT:       updateFight(dt); break;
        case State.LEVEL_CLEAR: updateLevelClear(dt); break;
        case State.SHOP:        updateShop(dt); break;
        case State.BOSS_RETRY:  updateBossRetry(dt); break;
        case State.CUTSCENE:    updateCutscene(dt); break;
        case State.GAME_OVER:   updateGameOver(dt); break;
        case State.VICTORY:     updateVictory(dt); break;
    }
    clearJustPressed();

    switch (gameState) {
        case State.TITLE:       drawTitle(); break;
        case State.SELECT:      drawSelect(); break;
        case State.LEVEL_INTRO: drawLevelIntro(); break;
        case State.FIGHT:       drawFight(); break;
        case State.LEVEL_CLEAR: drawLevelClear(); break;
        case State.SHOP:        drawShop(); break;
        case State.BOSS_RETRY:  drawBossRetry(); break;
        case State.CUTSCENE:    drawCutscene(); break;
        case State.GAME_OVER:   drawGameOver(); break;
        case State.VICTORY:     drawVictory(); break;
    }

    requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);

// Search bar cheat code
const searchBar = document.getElementById('searchBar');
searchBar.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
        const val = searchBar.value.trim().toLowerCase();
        if (val === 'link donky' && !elvenUnlocked) {
            elvenUnlocked = true;
            DONKEYS.push(ELVEN_DONKY_DEF);
            donkeyBonuses.push({ hp: 0, dmg: 0, spd: 0 });
            searchBar.value = '';
            searchBar.blur();
            canvas.focus();
        }
    }
});
searchBar.addEventListener('keyup', (e) => { e.stopPropagation(); });
