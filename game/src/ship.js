// ISV Serai herself: thrust, drift, fuel burn and hull. The ship flies with
// real inertia — thrust adds velocity, nothing stops her but drag — so a route
// is a decision: every burn spends fuel you cannot get back.
export const THRUST = 260;
export const DRAG = 0.55;
export const BURN_PER_SECOND = 2.2;
export const MAX_SPEED = 420;

export function createShip() {
  return {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: 100,
    maxFuel: 100,
    hull: 100,
    data: 0,
    shield: false,
    tankLevel: 0,
    trail: [],
  };
}

/** Steer the ship for one fixed step. `thrust` is -1..1 along `aimAngle`. */
export function stepShip(ship, dt, thrust, aimAngle) {
  if (thrust > 0 && ship.fuel > 0) {
    ship.vx += Math.cos(aimAngle) * THRUST * thrust * dt;
    ship.vy += Math.sin(aimAngle) * THRUST * thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - BURN_PER_SECOND * thrust * dt);
    ship.angle = aimAngle;
  }
  // Drag: the drift you can see, fading slowly rather than stopping dead.
  const drag = Math.exp(-DRAG * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Engine trail: the visible record of where the burn took her.
  ship.trail.push({ x: ship.x, y: ship.y, life: 1 });
  if (ship.trail.length > 42) ship.trail.shift();
  for (const p of ship.trail) p.life -= dt * 1.4;
  ship.trail = ship.trail.filter((p) => p.life > 0);
  return speed;
}

/** Fuel cost of a jump, by map distance: far routes cost more. */
export function jumpFuelCost(from, to) {
  const d = Math.hypot(to.x - from.x, to.y - from.y);
  return 4 + Math.round(d / 55);
}

/** Distance on the star map between two systems. */
export function mapDistance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
