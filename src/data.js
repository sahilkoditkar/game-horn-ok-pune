// Vehicles, regions and the numbers the physics uses.

/*
 * Car numbers
 *   top    km/h            power  W/kg, sets how hard it pulls
 *   grip   lateral g       brake  g
 *   aero   extra grip at speed (1 = double grip at 90 m/s)
 *   drift  how far the tail will hang out, 1 = normal
 *   rally  0..1, how little it minds leaving the road
 *   awd    0..1, how much of its grip it can use to pull away
 */
/** What the player drives. `cam` lifts the chase camera. */
export const HIRE = [
  { id: 'taxi', name: 'Pune Taxi', top: 150, power: 135, grip: 1.05, brake: 1.02, aero: 0, mass: 1120, drift: 1.15, rally: 0.1, awd: 0.66,
    body: 'taxi', len: 4.15, wid: 1.7, wb: 2.5, wheel: 0.32, color: '#ffc21a', blurb: 'Yellow, tough and allergic to lanes.', voice: 0.9, cam: 0.15 },
  { id: 'truck', name: 'Painted Truck', top: 100, power: 74, grip: 0.76, brake: 0.8, aero: 0, mass: 3900, drift: 0.7, rally: 0.25, awd: 0.55,
    body: 'truck', len: 6.1, wid: 2.1, wb: 3.45, wheel: 0.42, color: '#f0641e', blurb: 'Medium size, maximum paint.', voice: 0.52, cam: 1.15 },
];
/** Ordinary cars, seen in traffic. */
export const CARS = [
  { id: 'hatch', name: 'Hatchback', top: 170, power: 95, grip: 1.05, brake: 1.0, aero: 0, mass: 1080, drift: 0.8, rally: 0.1, awd: 0.66,
    body: 'hatch', len: 3.85, wid: 1.74, wb: 2.5, wheel: 0.32, color: '#f2b632' },
  { id: 'sedan', name: 'Old saloon', top: 140, power: 70, grip: 0.98, brake: 0.95, aero: 0, mass: 1120, drift: 1, rally: 0.1, awd: 0.62,
    body: 'sedan', len: 4.15, wid: 1.7, wb: 2.5, wheel: 0.32, color: '#f1efe8' },
];
export const CAR = Object.fromEntries([...CARS, ...HIRE].map((c) => [c.id, c]));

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
