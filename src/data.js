// Vehicles, regions and the numbers the physics uses.

/*
 * Car numbers
 *   top    km/h            power  W/kg, sets how hard it pulls
 *   grip   lateral g       brake  g
 *   aero   extra grip at speed (1 = double grip at 90 m/s)
 *   drift  how far the tail will hang out, 1 = normal
 *   rally  0..1, how little it minds leaving the road
 *   awd    0..1, how much of its grip it can use to pull away
 *   hands  how quickly steering and pedals answer, 1 = an ordinary car
 */
/** What the player drives. `cam` lifts the chase camera. */
export const HIRE = [
  { id: 'taxi', name: 'Pune Taxi', top: 150, power: 112, grip: 0.96, brake: 0.98, aero: 0, mass: 1120, drift: 1.1, rally: 0.1, awd: 0.56,
    body: 'taxi', len: 4.0, wid: 1.74, wb: 2.45, wheel: 0.31, color: '#f6f7f8', blurb: 'White, tough and allergic to lanes.', voice: 0.9, cam: 0.15 },
  { id: 'truck', name: 'Painted Truck', hands: 0.72, top: 100, power: 70, grip: 0.72, brake: 0.78, aero: 0, mass: 3900, drift: 0.7, rally: 0.25, awd: 0.55,
    body: 'truck', len: 6.1, wid: 2.1, wb: 3.45, wheel: 0.42, color: '#f0641e', blurb: 'Medium size, maximum paint.', voice: 0.52, cam: 1.15 },
];
/** Your own car, for roaming. `who` is at the wheel, `paints` are the colours to choose from. */
export const ROAM = [
  { id: 'zippy', name: 'City Hatch', hands: 1.1, top: 185, power: 128, grip: 1.04, brake: 1.06, aero: 0.02, mass: 1080, drift: 0.8, rally: 0.2, awd: 0.72,
    body: 'hatch', len: 3.85, wid: 1.74, wb: 2.5, wheel: 0.32, alloy: true, blurb: 'Fits into every gap in Laxmi Road.', voice: 1.1, cam: 0, paints: ['#e8590c', '#1c7ed6', '#f1f3f5', '#c2255c', '#2b8a3e'] },
  { id: 'nawab', name: 'Old Nawab', hands: 0.85, top: 150, power: 96, grip: 0.9, brake: 1.0, aero: 0, mass: 1140, drift: 1.15, rally: 0.15, awd: 0.64,
    body: 'sedan', len: 4.3, wid: 1.74, wb: 2.6, wheel: 0.33, blurb: 'Grandfather drove it. So will your grandchildren.', voice: 0.8, cam: 0.05, paints: ['#8fd0c4', '#f3ead2', '#7b1e2b', '#25364f', '#17191f'] },
  { id: 'ghat', name: 'Ghat 4x4', hands: 0.88, top: 165, power: 126, grip: 0.95, brake: 1.02, aero: 0, mass: 1750, drift: 0.9, rally: 0.95, awd: 0.96,
    body: 'jeep', len: 4.05, wid: 1.86, wb: 2.5, wheel: 0.4, alloy: true, blurb: 'Roads are only a suggestion.', voice: 0.7, cam: 0.5, paints: ['#5c7a3a', '#b02a1c', '#d9a441', '#2b303a', '#f1f3f5'] },
  { id: 'monsoon', name: 'Monsoon Coupe', hands: 1.2, top: 225, power: 215, grip: 1.26, brake: 1.15, aero: 0.05, mass: 1380, drift: 1.05, rally: 0, awd: 0.74,
    body: 'coupe', len: 4.4, wid: 1.85, wb: 2.6, wheel: 0.34, alloy: true, blurb: 'Quick, low, and afraid of speed breakers.', voice: 1.0, cam: -0.05, paints: ['#1971c2', '#e03131', '#f2b705', '#f1f3f5', '#17191f'] },
  { id: 'deccan', name: 'Deccan GT', hands: 1.15, top: 245, power: 250, grip: 1.3, brake: 1.2, aero: 0.08, mass: 1510, drift: 1.05, rally: 0, awd: 0.78,
    body: 'gt', len: 4.65, wid: 1.96, wb: 2.7, wheel: 0.36, alloy: true, blurb: 'For the expressway, early on a Sunday.', voice: 0.85, cam: 0, paints: ['#8c1c2b', '#0b7285', '#adb5bd', '#5f3dc4', '#17191f'] },
].map((c) => ({ ...c, color: c.paints[0], own: true }));
/** Ordinary cars, seen in traffic. */
export const CARS = [
  { id: 'hatch', name: 'Hatchback', top: 170, power: 95, grip: 1.05, brake: 1.0, aero: 0, mass: 1080, drift: 0.8, rally: 0.1, awd: 0.66,
    body: 'hatch', len: 3.85, wid: 1.74, wb: 2.5, wheel: 0.32, color: '#f2b632' },
  { id: 'sedan', name: 'Old saloon', top: 140, power: 70, grip: 0.98, brake: 0.95, aero: 0, mass: 1120, drift: 1, rally: 0.1, awd: 0.62,
    body: 'sedan', len: 4.15, wid: 1.7, wb: 2.5, wheel: 0.32, color: '#f1efe8' },
];
export const CAR = Object.fromEntries([...CARS, ...ROAM, ...HIRE].map((c) => [c.id, c]));

/** Physics numbers for a vehicle. */
export function carSpec(id) {
  const c = CAR[id];
  return { id, car: c, vTop: c.top / 3.6, power: c.power, grip: c.grip, brake: c.brake, aero: c.aero, mass: c.mass, drift: c.drift, rally: c.rally, awd: c.awd, wb: c.wb, len: c.len, wid: c.wid };
}

export const REGIONS = {
  city: { name: 'Pune' },
  meadow: { name: 'Green fields' },
  forest: { name: 'Mulshi hills' },
  desert: { name: 'Bhima plains' },
  alpine: { name: 'Sahyadri' },
  coast: { name: 'The shore' },
};
