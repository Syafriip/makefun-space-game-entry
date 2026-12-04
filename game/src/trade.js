// Stations: the Guild's three docks. Data is the currency — scans earn it,
// the station spends it. Refuel, fit the storm shield, or fit a bigger tank.
export const TRADE = {
  refuel: { label: 'Refuel — full tanks', cost: 12, blurb: 'Guild rate: 12 Data, tanks to full.' },
  shield: { label: 'Storm Shield', cost: 20, blurb: 'Ride out storm systems without hull loss.' },
  tank: { label: 'Tank Upgrade +25', cost: 30, blurb: 'Bigger tanks. Longer legs between docks.' },
};

/** The station's offers with what the ship can afford and already owns. */
export function tradeOffers(state) {
  const ship = state.ship;
  return [
    { id: 'refuel', ...TRADE.refuel, owned: ship.fuel >= ship.maxFuel, afford: ship.data >= TRADE.refuel.cost },
    { id: 'shield', ...TRADE.shield, owned: ship.shield, afford: ship.data >= TRADE.shield.cost },
    { id: 'tank', ...TRADE.tank, owned: ship.tankLevel >= 2, afford: ship.data >= TRADE.tank.cost },
  ];
}

/** Buy an offer; returns a message for the log line. */
export function buyOffer(state, id) {
  const ship = state.ship;
  const offer = TRADE[id];
  if (!offer) return 'No such offer.';
  if (id === 'refuel' && ship.fuel >= ship.maxFuel) return 'Tanks already full.';
  if (id === 'shield' && ship.shield) return 'Shield already fitted.';
  if (id === 'tank' && ship.tankLevel >= 2) return 'Tanks already at Guild maximum.';
  if (ship.data < offer.cost) return `Needs ${offer.cost} Data — ${ship.data} aboard.`;
  ship.data -= offer.cost;
  if (id === 'refuel') ship.fuel = ship.maxFuel;
  if (id === 'shield') ship.shield = true;
  if (id === 'tank') {
    ship.tankLevel += 1;
    ship.maxFuel += 25;
    ship.fuel = ship.maxFuel;
  }
  const line = `SOL ${state.sols}: Bought ${offer.label} at ${state.galaxy.systems[state.currentSystem].station.name}. −${offer.cost} Data.`;
  state.log.push(line);
  return `${offer.label} fitted. −${offer.cost} Data.`;
}
