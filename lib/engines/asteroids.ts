// Porte de references/started-games/01-asteroids/game.js.

import type { CreateEngine, EngineStats } from "./types";

const W = 800;
const H = 600;

type Keys = Readonly<Record<string, boolean>>;

// Teclas que no deben desplazar la página durante la partida.
const GAME_KEYS = ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

// ── Utilidades ────────────────────────────────────────────────────────────────
const wrap = (v: number, max: number) => ((v % max) + max) % max;
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const randInt = (min: number, max: number) => Math.floor(rand(min, max + 1));

// ── Power-up: Disparo Triple ──────────────────────────────────────────────────
const TRIPLE_DURATION = 10; // segundos
const PICKUP_TTL = 10; // segundos antes de que el ítem desaparezca
const TRIPLE_SPREAD = 0.2; // separación del abanico (rad)

// ── Power-up: Bomba Nova ──────────────────────────────────────────────────────
const NOVA_FX_TIME = 0.8; // duración de la onda expansiva (s)

// ── Skins ─────────────────────────────────────────────────────────────────────
type Skin = {
  name: string;
  background: string; // también separa las rocas macizas y dibuja los iconos
  ship: string;
  rock: string;
  bullet: string;
  flame: string;
  debris: string; // partículas de explosión
  triple: string; // ítem y rótulo de Disparo Triple
  nova: string; // ítem, rótulo y onda de la Bomba Nova
  fillAlpha: number; // relleno: 1 macizo, 0 solo contorno
  outline: number; // grosor del contorno; 0, sin él
  debrisWidth: number;
  glow: number; // resplandor; 0, sin él
  shine: string | null; // brillo plano
};

// En el orden del selector.
const SKINS = {
  clasico: {
    name: "Clásico",
    background: "#000000",
    ship: "#e8e8f0",
    rock: "#8a6d55",
    bullet: "#ffe030",
    flame: "#ff5a1f",
    debris: "#d9b48f",
    triple: "#00c8e0",
    nova: "#ff9800",
    fillAlpha: 1,
    outline: 0,
    debrisWidth: 2,
    glow: 0,
    shine: null,
  },
  neon: {
    name: "Neon",
    background: "#0a0a0f",
    ship: "#00f0ff",
    rock: "#ff2bd6",
    bullet: "#fff200",
    flame: "#ff6a00",
    debris: "#ff9ce9",
    triple: "#39ff14",
    nova: "#ff9100",
    fillAlpha: 0.18,
    outline: 2,
    debrisWidth: 2,
    glow: 12,
    shine: null,
  },
  retro: {
    name: "Retro",
    background: "#1a1a25",
    ship: "#81c784",
    rock: "#7d7398",
    bullet: "#ffd54f",
    flame: "#e57373",
    debris: "#b3a9cc",
    triple: "#4dd0e1",
    nova: "#ffb74d",
    fillAlpha: 1,
    outline: 0,
    debrisWidth: 2,
    glow: 0,
    shine: "rgba(255, 255, 255, 0.18)",
  },
  // El aspecto del original: líneas blancas, sin relleno.
  vectorial: {
    name: "Vectorial",
    background: "#000000",
    ship: "#ffffff",
    rock: "#ffffff",
    bullet: "#ffffff",
    flame: "rgba(255, 130, 0, 0.85)",
    debris: "#ffffff",
    triple: "#00ffff",
    nova: "#ffaa00",
    fillAlpha: 0,
    outline: 1.5,
    debrisWidth: 1,
    glow: 0,
    shine: null,
  },
} satisfies Record<string, Skin>;

type SkinId = keyof typeof SKINS;

const SKIN_IDS = Object.keys(SKINS) as SkinId[];
const DEFAULT_SKIN: SkinId = "clasico";

// Para ENGINES: la barra del reproductor cambia de skin con estos datos.
export const ASTEROIDS_SKINS = SKIN_IDS.map((id) => ({
  id,
  name: SKINS[id].name,
}));

// Pinta el trazado actual con el relleno y el contorno de la skin. Cambia el
// estado del contexto: quien llama lo guarda y lo restaura.
function paint(ctx: CanvasRenderingContext2D, skin: Skin, color: string) {
  if (skin.fillAlpha > 0) {
    ctx.globalAlpha = skin.fillAlpha;
    ctx.fillStyle = color;
    ctx.shadowBlur = 0; // el resplandor es solo del contorno
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (skin.outline > 0) {
    ctx.strokeStyle = color;
    ctx.lineWidth = skin.outline;
    ctx.lineJoin = "round";
    ctx.shadowColor = color;
    ctx.shadowBlur = skin.glow;
    ctx.stroke();
  }
}

// ── Bullet ────────────────────────────────────────────────────────────────────
class Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ttl = 1.1;
  radius = 2;
  dead = false;

  constructor(x: number, y: number, angle: number) {
    const SPEED = 520;
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
  }

  update(dt: number) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }
}

// Todas en un trazado, para calcular el resplandor una sola vez.
function drawBullets(
  ctx: CanvasRenderingContext2D,
  skin: Skin,
  bullets: Bullet[],
) {
  ctx.save();
  ctx.fillStyle = skin.bullet;
  ctx.shadowColor = skin.bullet;
  ctx.shadowBlur = skin.glow;
  ctx.beginPath();
  for (const { x, y, radius } of bullets) {
    ctx.moveTo(x + radius, y);
    ctx.arc(x, y, radius, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII = [0, 16, 30, 50]; // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32]; // velocidad base por tamaño
const POINTS = [0, 100, 50, 20]; // puntos por tamaño

class Asteroid {
  x: number;
  y: number;
  size: number;
  radius: number;
  dead = false;
  vx: number;
  vy: number;
  rotSpeed: number;
  rot: number;
  verts: [number, number][] = [];

  constructor(x: number, y: number, size = 3) {
    this.x = x;
    this.y = y;
    this.size = size;
    this.radius = RADII[size];

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);

    // Polígono irregular
    const n = randInt(8, 13);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt: number) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split(): Asteroid[] {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  // Añade su polígono al trazado actual. `scale` y `shift` sirven al brillo.
  trace(ctx: CanvasRenderingContext2D, scale = 1, shift = 0) {
    ctx.save();
    ctx.translate(this.x + shift, this.y + shift);
    ctx.rotate(this.rot);
    ctx.scale(scale, scale);
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.restore();
  }
}

function drawAsteroids(
  ctx: CanvasRenderingContext2D,
  skin: Skin,
  asteroids: Asteroid[],
) {
  ctx.save();
  if (skin.fillAlpha === 1) {
    // Macizas: una a una, con un borde del color del fondo que las separa.
    ctx.lineWidth = 1.5;
    ctx.lineJoin = "round";
    for (const a of asteroids) {
      ctx.fillStyle = skin.rock;
      ctx.strokeStyle = skin.background;
      ctx.beginPath();
      a.trace(ctx);
      ctx.fill();
      ctx.stroke();
      if (!skin.shine) continue;
      // Arriba a la izquierda, aunque la roca gire.
      ctx.fillStyle = skin.shine;
      ctx.beginPath();
      a.trace(ctx, 0.5, -a.radius * 0.12);
      ctx.fill();
    }
  } else {
    // Con contorno: un solo trazado, para calcular el resplandor una sola vez.
    ctx.beginPath();
    for (const a of asteroids) a.trace(ctx);
    paint(ctx, skin, skin.rock);
  }
  ctx.restore();
}

// ── Ship ──────────────────────────────────────────────────────────────────────
class Ship {
  x = 0;
  y = 0;
  angle = 0;
  vx = 0;
  vy = 0;
  radius = 12;
  thrusting = false;
  invincible = 0;
  shootCooldown = 0;
  dead = false;

  constructor() {
    this.reset();
  }

  reset() {
    this.x = W / 2;
    this.y = H / 2;
    this.angle = -Math.PI / 2;
    this.vx = 0;
    this.vy = 0;
    this.radius = 12;
    this.thrusting = false;
    this.invincible = 3;
    this.shootCooldown = 0;
    this.dead = false;
  }

  update(dt: number, keys: Keys) {
    if (this.dead) return;
    if (this.invincible > 0) this.invincible -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;

    const ROT = 3.5; // rad/s
    const THRUST = 260; // px/s²
    const DRAG = 0.987;

    if (keys["ArrowLeft"]) this.angle -= ROT * dt;
    if (keys["ArrowRight"]) this.angle += ROT * dt;

    this.thrusting = !!keys["ArrowUp"];
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * dt;
      this.vy += Math.sin(this.angle) * THRUST * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot(triple: boolean): Bullet[] {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const NOSE = 21;
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;
    const spreads = triple ? [-TRIPLE_SPREAD, 0, TRIPLE_SPREAD] : [0];
    return spreads.map((s) => new Bullet(ox, oy, this.angle + s));
  }

  draw(ctx: CanvasRenderingContext2D, skin: Skin) {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0)
      return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    // Silueta clásica: triángulo con muesca trasera
    ctx.beginPath();
    ctx.moveTo(20, 0); // nariz
    ctx.lineTo(-12, -9); // ala izquierda
    ctx.lineTo(-7, 0); // muesca trasera
    ctx.lineTo(-12, 9); // ala derecha
    ctx.closePath();
    paint(ctx, skin, skin.ship);

    if (skin.shine) {
      // Brillo plano en el ala izquierda
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(-12, -9);
      ctx.lineTo(-7, 0);
      ctx.fillStyle = skin.shine;
      ctx.fill();
    }

    // Llama del propulsor
    if (this.thrusting && Math.random() > 0.35) {
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-8 - rand(6, 14), 0);
      ctx.lineTo(-8, 4);
      paint(ctx, skin, skin.flame);
    }

    ctx.restore();
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  ttl: number;
  dead = false;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl = this.life;
  }

  update(dt: number) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  // Sin resplandor: cada una se desvanece por su cuenta y son muchas.
  draw(ctx: CanvasRenderingContext2D, skin: Skin) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.ttl / this.life);
    ctx.strokeStyle = skin.debris;
    ctx.lineWidth = skin.debrisWidth;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
    ctx.restore();
  }
}

// ── Ítems de power-up ─────────────────────────────────────────────────────────
type PickupType = "triple" | "nova";

class Pickup {
  x: number;
  y: number;
  type: PickupType;
  radius = 14;
  ttl = PICKUP_TTL;
  dead = false;

  constructor(x: number, y: number, type: PickupType = "triple") {
    this.x = x;
    this.y = y;
    this.type = type;
  }

  update(dt: number) {
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw(ctx: CanvasRenderingContext2D, skin: Skin) {
    // Parpadeo en los últimos 3 segundos
    if (this.ttl < 3 && Math.floor(this.ttl * 8) % 2 === 0) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    const color = this.type === "nova" ? skin.nova : skin.triple;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    paint(ctx, skin, color);

    if (skin.shine) {
      ctx.beginPath();
      ctx.arc(0, 0, this.radius - 2, Math.PI, Math.PI * 2);
      ctx.fillStyle = skin.shine;
      ctx.fill();
    }

    // Sobre un disco macizo, el icono va en el color del fondo.
    ctx.strokeStyle = skin.fillAlpha === 1 ? skin.background : color;
    ctx.lineWidth = skin.outline || 2;
    ctx.beginPath();
    if (this.type === "nova") {
      // Icono: estrella de ocho puntas
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = i % 2 === 0 ? 10 : 6;
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
    } else {
      // Icono: abanico de tres líneas
      for (const a of [-0.5, 0, 0.5]) {
        ctx.moveTo(0, 6);
        ctx.lineTo(Math.sin(a) * 13, 6 - Math.cos(a) * 13);
      }
    }
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = color;
    ctx.font = "12px monospace";
    ctx.textAlign = "center";
    // Junto al borde inferior, el contador va encima para que no se corte
    const labelY = this.y > H - 30 ? -this.radius - 6 : this.radius + 14;
    ctx.fillText(`${Math.ceil(this.ttl)}s`, 0, labelY);
    ctx.restore();
  }
}

// ── Motor ─────────────────────────────────────────────────────────────────────
type GameState = "playing" | "dead" | "gameover";

export const createAsteroids: CreateEngine = (canvas, callbacks, options) => {
  const ctx = canvas.getContext("2d")!;
  let skinId: SkinId = DEFAULT_SKIN; // restart() la conserva

  // Estado de la partida
  let ship: Ship;
  let bullets: Bullet[];
  let asteroids: Asteroid[];
  let particles: Particle[];
  let score: number;
  let lives: number;
  let level: number;
  let state: GameState;
  let deadTimer: number;
  let tripleTimer: number; // segundos restantes de Disparo Triple
  let pickups: Pickup[];
  let levelKills: number; // asteroides destruidos en el nivel actual
  let dropAt: number; // número de destrucción que suelta el ítem
  let hasNova: boolean; // bomba guardada
  let novaLevel: number; // nivel de la partida en el que sale la Nova
  let novaDropAt: number; // número de destrucción que la suelta (0 = no sale)
  let novaFx: { x: number; y: number; t: number } | null; // onda expansiva activa

  // Entrada: teclas mantenidas y pulsaciones pendientes
  const keys: Record<string, boolean> = {};
  const justPressed: Record<string, boolean> = {};

  function pressed(code: string) {
    const val = justPressed[code];
    justPressed[code] = false;
    return val;
  }

  function spawnAsteroids(count: number) {
    const SAFE_DIST = 130;
    // Cada asteroide grande da 7 destrucciones (1 + 2 + 4). Se excluye la última
    // para que el ítem no salga justo al cambiar de nivel.
    levelKills = 0;
    dropAt = randInt(1, count * 7 - 1);
    novaDropAt = 0;
    if (level === novaLevel) {
      do {
        novaDropAt = randInt(1, count * 7 - 1);
      } while (novaDropAt === dropAt);
    }
    for (let i = 0; i < count; i++) {
      let x: number, y: number;
      do {
        x = rand(0, W);
        y = rand(0, H);
      } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
      asteroids.push(new Asteroid(x, y, 3));
    }
  }

  function initGame() {
    ship = new Ship();
    bullets = [];
    asteroids = [];
    particles = [];
    score = 0;
    lives = 3;
    level = 1;
    state = "playing";
    tripleTimer = 0;
    pickups = [];
    hasNova = false;
    novaFx = null;
    novaLevel = randInt(1, 3);
    spawnAsteroids(4);
  }

  function nextLevel() {
    level++;
    bullets = [];
    particles = [];
    ship.reset();
    spawnAsteroids(3 + level);
  }

  function explode(x: number, y: number, count = 8) {
    for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
  }

  function killShip() {
    explode(ship.x, ship.y, 14);
    ship.dead = true;
    tripleTimer = 0;
    lives--;
    if (lives <= 0) {
      state = "gameover";
    } else {
      state = "dead";
      deadTimer = 2;
    }
  }

  function detonateNova() {
    // El nivel termina antes de tiempo: soltar el Disparo Triple si aún no salió
    if (levelKills < dropAt) {
      const a = asteroids[randInt(0, asteroids.length - 1)];
      pickups.push(new Pickup(a.x, a.y));
      levelKills = dropAt;
    }
    for (const a of asteroids) {
      score += POINTS[a.size];
      explode(a.x, a.y, a.size * 5);
    }
    asteroids = [];
    hasNova = false;
    novaFx = { x: ship.x, y: ship.y, t: NOVA_FX_TIME };
  }

  // ── Actualización ───────────────────────────────────────────────────────────
  function update(dt: number) {
    // Se consume siempre para que una pulsación anterior no detone la bomba después
    const novaPressed = pressed("KeyB");

    if (state === "gameover") {
      particles.forEach((p) => p.update(dt));
      particles = particles.filter((p) => !p.dead);
      return;
    }

    if (state === "dead") {
      deadTimer -= dt;
      particles.forEach((p) => p.update(dt));
      particles = particles.filter((p) => !p.dead);
      asteroids.forEach((a) => a.update(dt));
      if (deadTimer <= 0) {
        state = "playing";
        ship.reset();
      }
      return;
    }

    tripleTimer = Math.max(0, tripleTimer - dt);
    if (novaFx && (novaFx.t -= dt) <= 0) novaFx = null;

    // Disparar
    if (pressed("Space")) {
      bullets.push(...ship.tryShoot(tripleTimer > 0));
    }

    ship.update(dt, keys);
    bullets.forEach((b) => b.update(dt));
    asteroids.forEach((a) => a.update(dt));
    particles.forEach((p) => p.update(dt));

    bullets = bullets.filter((b) => !b.dead);
    particles = particles.filter((p) => !p.dead);

    // Ítem: caducidad y recogida
    pickups.forEach((p) => p.update(dt));
    for (const p of pickups) {
      if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
        p.dead = true;
        if (p.type === "nova") hasNova = true;
        else tripleTimer = TRIPLE_DURATION;
      }
    }
    pickups = pickups.filter((p) => !p.dead);

    // Bala vs asteroide
    const newAsteroids: Asteroid[] = [];
    for (const b of bullets) {
      for (const a of asteroids) {
        if (!a.dead && !b.dead && dist(b, a) < a.radius) {
          b.dead = true;
          a.dead = true;
          score += POINTS[a.size];
          explode(a.x, a.y, a.size * 5);
          newAsteroids.push(...a.split());
          levelKills++;
          if (levelKills === dropAt) pickups.push(new Pickup(a.x, a.y));
          if (levelKills === novaDropAt)
            pickups.push(new Pickup(a.x, a.y, "nova"));
        }
      }
    }
    asteroids = asteroids.filter((a) => !a.dead).concat(newAsteroids);
    bullets = bullets.filter((b) => !b.dead);

    // Bomba Nova
    if (novaPressed && hasNova && asteroids.length > 0) detonateNova();

    // Nave vs asteroide
    if (ship.invincible <= 0) {
      for (const a of asteroids) {
        if (dist(ship, a) < ship.radius + a.radius * 0.82) {
          killShip();
          break;
        }
      }
    }

    // Nivel completado (espera a que termine la onda de la Nova)
    if (asteroids.length === 0 && !novaFx) nextLevel();
  }

  // ── Dibujo ──────────────────────────────────────────────────────────────────
  // Puntuación, vidas, nivel y fin de partida los muestra el reproductor.
  function drawHUD(skin: Skin) {
    ctx.font = "15px monospace";

    if (tripleTimer > 0) {
      ctx.textAlign = "center";
      ctx.fillStyle = skin.triple;
      ctx.fillText(`DISPARO TRIPLE  ${Math.ceil(tripleTimer)}s`, W / 2, 48);
    }

    if (hasNova && state !== "gameover") {
      ctx.textAlign = "left";
      ctx.fillStyle = skin.nova;
      ctx.fillText(options?.touch ? "NOVA" : "NOVA [B]", 14, 48);
    }
  }

  function drawNova(skin: Skin, fx: { x: number; y: number; t: number }) {
    const p = 1 - fx.t / NOVA_FX_TIME; // progreso 0 → 1
    ctx.save();
    ctx.globalAlpha = Math.max(0, 0.35 * (1 - p));
    ctx.fillStyle = skin.nova;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = Math.max(0, 1 - p);
    ctx.strokeStyle = skin.nova;
    ctx.lineWidth = 4;
    ctx.shadowColor = skin.nova;
    ctx.shadowBlur = skin.glow;
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, p * Math.hypot(W, H), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function draw() {
    const skin = SKINS[skinId];
    ctx.fillStyle = skin.background;
    ctx.fillRect(0, 0, W, H);

    drawAsteroids(ctx, skin, asteroids);
    // Encima de las rocas: las macizas taparían la explosión.
    particles.forEach((p) => p.draw(ctx, skin));
    if (state !== "gameover") pickups.forEach((p) => p.draw(ctx, skin));
    drawBullets(ctx, skin, bullets);
    ship.draw(ctx, skin);
    if (novaFx) drawNova(skin, novaFx);

    drawHUD(skin);
  }

  // ── Teclado ─────────────────────────────────────────────────────────────────
  let paused = false;

  // Devuelve si la pulsación entra: en pausa o sin partida no hace nada.
  function press(code: string) {
    if (paused || state === "gameover") return false;
    justPressed[code] = !keys[code];
    keys[code] = true;
    return true;
  }

  function release(code: string) {
    keys[code] = false;
  }

  function onKeyDown(e: KeyboardEvent) {
    // Si no entra, la tecla es de la página.
    if (press(e.code) && GAME_KEYS.includes(e.code)) e.preventDefault();
  }

  function onKeyUp(e: KeyboardEvent) {
    release(e.code);
  }

  function clearInput() {
    for (const code in keys) keys[code] = false;
    for (const code in justPressed) justPressed[code] = false;
  }

  // ── Avisos ──────────────────────────────────────────────────────────────────
  let sent: EngineStats | null = null;
  let gameOverSent = false;

  function notify() {
    if (
      !sent ||
      sent.score !== score ||
      sent.level !== level ||
      sent.lives !== lives
    ) {
      sent = { score, level, lives };
      callbacks.onStats(sent);
    }
    if (state === "gameover" && !gameOverSent) {
      gameOverSent = true;
      callbacks.onGameOver(score);
    }
  }

  // ── Bucle ───────────────────────────────────────────────────────────────────
  let frame = 0;
  let lastTime: number | null = null;
  let destroyed = false;

  function loop(ts: number) {
    // Se pide antes de avisar: un aviso puede pausar o destruir el motor.
    frame = requestAnimationFrame(loop);
    const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
    lastTime = ts;
    update(dt);
    draw();
    notify();
  }

  function start() {
    lastTime = null; // el tiempo parado no cuenta
    frame = requestAnimationFrame(loop);
  }

  function pause() {
    if (paused || destroyed) return;
    paused = true;
    cancelAnimationFrame(frame);
    clearInput();
  }

  function resume() {
    if (!paused || destroyed) return;
    paused = false;
    start();
  }

  function restart() {
    if (destroyed) return;
    cancelAnimationFrame(frame);
    initGame();
    clearInput();
    paused = false;
    sent = null;
    gameOverSent = false;
    start();
    notify();
  }

  function setSkin(id: string) {
    if (destroyed) return;
    skinId = Object.hasOwn(SKINS, id) ? (id as SkinId) : DEFAULT_SKIN;
    draw(); // en pausa no hay bucle que redibuje
  }

  function destroy() {
    destroyed = true;
    cancelAnimationFrame(frame);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  restart();

  return { pause, resume, restart, destroy, setSkin, press, release };
};
