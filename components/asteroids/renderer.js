import { PICKUP_TYPES, SPECIAL_WEAPONS } from "./gameConfig";

export function drawSpaceship(ctx, ship, palette, state) {
  const {
    now,
    thrusting,
    reversing = false,
    turnDir = 0,
    weaponTier = 1,
    activeSpecial = null,
    hasShield = false,
    lastShotAt = 0,
  } = state;

  const specialMeta = activeSpecial ? SPECIAL_WEAPONS[activeSpecial] : null;
  const accentColor = specialMeta
    ? palette[specialMeta.colorKey] || palette.wingTrim
    : palette.wingTrim;

  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);

  // Subtle banking squish while steering
  const bankScaleY = 1 - Math.min(1, Math.abs(turnDir)) * 0.12;
  ctx.scale(1, bankScaleY);

  // Twin afterburner thruster cones
  const flameLen = thrusting
    ? 11 + Math.sin(now * 0.06) * 3.5 + Math.random() * 3
    : reversing
    ? 1.8 + Math.sin(now * 0.03) * 0.6
    : 3.5 + Math.sin(now * 0.03) * 1.2;

  for (const offsetY of [-5.5, 5.5]) {
    const outerGrad = ctx.createLinearGradient(-11, offsetY, -11 - flameLen, offsetY);
    outerGrad.addColorStop(0, palette.thrusterOuter);
    outerGrad.addColorStop(1, "rgba(255, 100, 0, 0)");

    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    ctx.moveTo(-11, offsetY - 2.6);
    ctx.lineTo(-11 - flameLen, offsetY);
    ctx.lineTo(-11, offsetY + 2.6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette.thrusterCore;
    ctx.beginPath();
    ctx.moveTo(-11, offsetY - 1.3);
    ctx.lineTo(-11 - flameLen * 0.55, offsetY);
    ctx.lineTo(-11, offsetY + 1.3);
    ctx.closePath();
    ctx.fill();
  }

  // Forward-pointing retro-thruster jets when reversing
  if (reversing) {
    const retroLen = 6 + Math.sin(now * 0.07) * 2 + Math.random() * 2;
    for (const offsetY of [-8.2, 8.2]) {
      const retroGrad = ctx.createLinearGradient(5, offsetY, 5 + retroLen, offsetY);
      retroGrad.addColorStop(0, palette.canopyStart);
      retroGrad.addColorStop(1, "rgba(56, 189, 248, 0)");

      ctx.fillStyle = retroGrad;
      ctx.beginPath();
      ctx.moveTo(5, offsetY - 1.8);
      ctx.lineTo(5 + retroLen, offsetY);
      ctx.lineTo(5, offsetY + 1.8);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.moveTo(5, offsetY - 0.8);
      ctx.lineTo(5 + retroLen * 0.45, offsetY);
      ctx.lineTo(5, offsetY + 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // Swept delta wings
  ctx.fillStyle = palette.wingFill;
  ctx.strokeStyle = palette.hullStroke;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(6, -4);
  ctx.lineTo(-9, -15);
  ctx.lineTo(-13, -13);
  ctx.lineTo(-8, -4);
  ctx.lineTo(-8, 4);
  ctx.lineTo(-13, 13);
  ctx.lineTo(-9, 15);
  ctx.lineTo(6, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wing accent trim stripes
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-1, -6.5);
  ctx.lineTo(-9.5, -13);
  ctx.moveTo(-1, 6.5);
  ctx.lineTo(-9.5, 13);
  ctx.stroke();

  // Wingtip cannon pods (scale visually with weaponTier)
  if (weaponTier >= 2) {
    ctx.fillStyle = accentColor;
    ctx.fillRect(-3, -13.5, 7, 2.2);
    ctx.fillRect(-3, 11.3, 7, 2.2);
  }
  if (weaponTier >= 4) {
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(4, -12.4);
    ctx.lineTo(10, -12.4);
    ctx.moveTo(4, 12.4);
    ctx.lineTo(10, 12.4);
    ctx.stroke();
  }

  // Twin rear engine nacelles
  ctx.fillStyle = palette.hullFill;
  ctx.strokeStyle = palette.hullStroke;
  ctx.lineWidth = 1.3;
  for (const offsetY of [-5.5, 5.5]) {
    ctx.beginPath();
    ctx.roundRect(-12, offsetY - 2.6, 8, 5.2, 1.5);
    ctx.fill();
    ctx.stroke();
  }

  // Main starfighter fuselage
  ctx.fillStyle = palette.hullFill;
  ctx.strokeStyle = palette.hullStroke;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(19, 0);
  ctx.lineTo(9, -5.2);
  ctx.lineTo(-6, -6.2);
  ctx.lineTo(-10, -3.5);
  ctx.lineTo(-10, 3.5);
  ctx.lineTo(-6, 6.2);
  ctx.lineTo(9, 5.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Nose laser emitter tip
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(18.5, 0, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Glass cockpit canopy
  const canopyGrad = ctx.createLinearGradient(0, -3, 9, 3);
  canopyGrad.addColorStop(0, palette.canopyStart);
  canopyGrad.addColorStop(1, palette.canopyEnd);
  ctx.fillStyle = canopyGrad;
  ctx.beginPath();
  ctx.ellipse(3.5, 0, 5.8, 2.7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Canopy specular highlight
  ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(1.5, -1.2);
  ctx.lineTo(6.2, -0.7);
  ctx.stroke();

  // Muzzle flash
  if (now - lastShotAt < 55) {
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(20, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();
    if (weaponTier >= 2) {
      ctx.beginPath();
      ctx.arc(6, -12.4, 2.5, 0, Math.PI * 2);
      ctx.arc(6, 12.4, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Active energy shield bubble
  if (hasShield) {
    const pulse = 0.55 + Math.sin(now * 0.008) * 0.2;
    ctx.strokeStyle = palette.shield;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(1, 0, 22, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = palette.shield;
    ctx.globalAlpha = 0.08;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

export function drawAsteroid(ctx, ast, palette, now) {
  ctx.save();
  ctx.translate(ast.x, ast.y);

  // Outer hull
  ctx.save();
  ctx.rotate(ast.angle);
  ctx.fillStyle = palette.asteroidFill;
  ctx.strokeStyle = ast.isBoss
    ? palette.bossStroke
    : ast.maxHp > 1
    ? palette.armoredStroke
    : palette.asteroidStroke;
  ctx.lineWidth = ast.isBoss ? 2.6 : ast.maxHp > 1 ? 2.2 : 1.6;

  ctx.beginPath();
  for (let v = 0; v < ast.offsets.length; v++) {
    const theta = (Math.PI * 2 * v) / ast.offsets.length;
    const rad = ast.radius * ast.offsets[v];
    const px = Math.cos(theta) * rad;
    const py = Math.sin(theta) * rad;
    if (v === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner craters / metallic bevel
  ctx.strokeStyle = ast.isBoss
    ? palette.bossStroke
    : ast.maxHp > 1
    ? palette.armoredStroke
    : palette.asteroidStroke;
  ctx.globalAlpha = ast.isBoss ? 0.65 : 0.35;
  ctx.lineWidth = 1.1;

  if (ast.isBoss) {
    const pulse = 0.45 + Math.sin(now * 0.007) * 0.25;
    ctx.beginPath();
    ctx.arc(0, 0, ast.radius * 0.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = palette.bossStroke;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(0, 0, ast.radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (ast.radius >= 16) {
    ctx.beginPath();
    ctx.arc(ast.radius * 0.26, -ast.radius * 0.18, ast.radius * 0.18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-ast.radius * 0.28, ast.radius * 0.22, ast.radius * 0.14, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // HP bar for boss or damaged armored asteroids
  if (ast.isBoss || (ast.maxHp > 1 && ast.hp < ast.maxHp)) {
    const barW = ast.isBoss ? Math.max(54, ast.radius * 1.4) : Math.max(24, ast.radius * 1.2);
    const barH = ast.isBoss ? 5 : 3.5;
    const barY = -ast.radius - (ast.isBoss ? 14 : 9);
    const ratio = Math.max(0, Math.min(1, ast.hp / ast.maxHp));

    if (ast.isBoss) {
      ctx.font = "700 9px monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = palette.bossStroke;
      ctx.fillText(ast.bossLabel || "BOSS", 0, barY - 4);
    }

    ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
    ctx.fillRect(-barW / 2, barY, barW, barH);
    ctx.fillStyle = ast.isBoss ? palette.bossStroke : palette.armoredStroke;
    ctx.fillRect(-barW / 2, barY, barW * ratio, barH);
  }

  ctx.restore();
}

export function drawEnemyDrone(ctx, drone, palette, now) {
  ctx.save();
  ctx.translate(drone.x, drone.y);
  const pulse = 0.7 + Math.sin(now * 0.01 + drone.phase) * 0.3;

  // Saucer / interceptor body
  ctx.fillStyle = palette.enemyFill;
  ctx.strokeStyle = palette.enemyStroke;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(14, 0);
  ctx.lineTo(7, 8);
  ctx.lineTo(-7, 8);
  ctx.lineTo(-14, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dome & pulsing core
  ctx.beginPath();
  ctx.arc(0, -2, 4.5, Math.PI, 0);
  ctx.stroke();

  ctx.fillStyle = palette.enemyStroke;
  ctx.globalAlpha = pulse;
  ctx.beginPath();
  ctx.arc(0, 2, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  if (drone.maxHp > 1 && drone.hp < drone.maxHp) {
    const barW = 24;
    ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
    ctx.fillRect(-barW / 2, -17, barW, 3);
    ctx.fillStyle = palette.enemyStroke;
    ctx.fillRect(-barW / 2, -17, barW * (drone.hp / drone.maxHp), 3);
  }

  ctx.restore();
}

export function drawBullet(ctx, bullet, palette) {
  if (bullet.fromEnemy) {
    ctx.save();
    ctx.translate(bullet.x, bullet.y);
    ctx.rotate(Math.atan2(bullet.vy, bullet.vx));
    ctx.fillStyle = palette.enemyBolt;
    ctx.beginPath();
    ctx.moveTo(5, 0);
    ctx.lineTo(0, 3.2);
    ctx.lineTo(-5, 0);
    ctx.lineTo(0, -3.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  const angle = Math.atan2(bullet.vy, bullet.vx);
  const color = bullet.color || palette.bolt;

  ctx.save();
  ctx.translate(bullet.x, bullet.y);
  ctx.rotate(angle);

  if (bullet.kind === "homing") {
    // Guided mini-missile
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.lineTo(-3, -3);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-3, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(2, 0, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (bullet.kind === "blast") {
    // Heavy plasma orb
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (bullet.kind === "pierce") {
    // Piercing railbeam lance
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(8, 0);
    ctx.stroke();

    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(7, 0);
    ctx.stroke();
  } else {
    // Laser streak
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(5, 0);
    ctx.stroke();

    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(3.5, 0, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawPickup(ctx, pickup, now) {
  const meta = PICKUP_TYPES[pickup.type] || PICKUP_TYPES.power;
  const remaining = pickup.expiresAt - now;
  if (remaining < 2500 && Math.floor(now / 110) % 2 === 0) {
    return;
  }

  ctx.save();
  ctx.translate(pickup.x, pickup.y);

  // Soft outer aura
  const pulse = 1 + Math.sin(now * 0.008 + pickup.phase) * 0.12;
  ctx.fillStyle = meta.color;
  ctx.globalAlpha = 0.16;
  ctx.beginPath();
  ctx.arc(0, 0, 16 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Rotating hexagon shell
  ctx.save();
  ctx.rotate(now * 0.0022 + pickup.phase);
  ctx.fillStyle = "rgba(12, 14, 22, 0.86)";
  ctx.strokeStyle = meta.color;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * 2 * i) / 6;
    const px = Math.cos(a) * 12;
    const py = Math.sin(a) * 12;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Crisp badge text
  ctx.font = "700 8.5px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = meta.color;
  ctx.fillText(meta.badge, 0, 0.5);

  ctx.restore();
}

export function drawEffects(ctx, particles, shockwaves, popups, palette) {
  // Shockwaves
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    sw.radius += (sw.maxRadius - sw.radius) * 0.16 + 1.4;
    sw.life -= sw.decay || 0.045;
    if (sw.life <= 0) {
      shockwaves.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, sw.life));
    ctx.strokeStyle = sw.color || palette.bolt;
    ctx.lineWidth = sw.lineWidth || 2;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Particles
  for (let p = particles.length - 1; p >= 0; p--) {
    const pt = particles[p];
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.vx *= 0.96;
    pt.vy *= 0.96;
    pt.life -= pt.decay;
    if (pt.life <= 0) {
      particles.splice(p, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.life));
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Score / event popups with outline for readability across themes
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = popups.length - 1; i >= 0; i--) {
    const pop = popups[i];
    pop.y -= pop.rise ?? 0.72;
    pop.life -= pop.decay ?? 0.022;
    if (pop.life <= 0) {
      popups.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = Math.min(1, pop.life);
    ctx.font = pop.font || "700 11px monospace";
    ctx.lineWidth = 3;
    ctx.strokeStyle = palette.popupStroke;
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillStyle = pop.color || palette.popupText;
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }
}
