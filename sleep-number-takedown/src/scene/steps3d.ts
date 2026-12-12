export type Vec = [number, number, number];
export type Anchor = Vec | string;

export interface P {
  // persistent state
  bedding: number;
  head: number;
  foot: number;
  plug: number;
  inflate: number;
  hoseL: number;
  hoseR: number;
  capL: number;
  capR: number;
  matL: number;
  matR: number;
  bagL: number;
  bagR: number;
  pump: number;
  cables: number;
  links: number;
  sep: number;
  legs: number;
  rails: number;
  hoseCoil: number;
  hw: number;
  // one-step effects
  people: number;
  carry: number;
  caps: number;
  supplies: number;
  flash: number;
  settings: number;
  remote: number;
  pumpBox: number;
  truck: number;
  dry: number;
  openBox: number;
  wifi: number;
  art: number;
  chambers: number;
  zzz: number;
}

const FX: (keyof P)[] = [
  'people', 'carry', 'caps', 'supplies', 'flash', 'settings', 'remote', 'pumpBox',
  'truck', 'dry', 'openBox', 'wifi', 'art', 'chambers', 'zzz',
];

export const DEFAULT_P: P = {
  bedding: 1, head: 0.55, foot: 0.25, plug: 1, inflate: 0.86, hoseL: 1, hoseR: 1, capL: 0, capR: 0,
  matL: 0, matR: 0, bagL: 0, bagR: 0, pump: 0, cables: 1, links: 1, sep: 0, legs: 1, rails: 1, hoseCoil: 0, hw: 0,
  people: 0, carry: 0, caps: 0, supplies: 0, flash: 0, settings: 0, remote: 0, pumpBox: 0, truck: 0, dry: 0,
  openBox: 0, wifi: 0, art: 0, chambers: 0, zzz: 0,
};

export interface Cam { p: Vec; t: Vec }
export interface Label { t: string; at: Anchor; warn?: boolean }

const CAM: Record<string, Cam> = {
  overview: { p: [10, 8.5, 13], t: [0, 1.4, 0] },
  side: { p: [13, 4.5, 3], t: [0, 1.6, -0.5] },
  foot: { p: [3.5, 3.4, 9.5], t: [0.2, 1.2, 3.8] },
  capsC: { p: [2.5, 4.6, 10.5], t: [0, 2.4, 3.8] },
  pumpMounted: { p: [7, 1.1, 9], t: [2.7, 0.45, 3.1] },
  pumpFloor: { p: [8.8, 3.4, 11], t: [4.9, 0.4, 5.9] },
  outlet: { p: [8.5, 3.5, 3], t: [4.4, 0.9, -4.6] },
  floorFront: { p: [-0.5, 4.2, 12], t: [-3.4, 0.4, 6.1] },
  wide: { p: [0, 11.5, 17.5], t: [0, 1, 0.5] },
  staging: { p: [15.5, 6.5, 11], t: [8.3, 0.6, 0.5] },
  settingsC: { p: [3, 6.5, 15], t: [-1, 1.6, 2.5] },
  under: { p: [1.2, 0.5, 8.2], t: [0, 0.36, 2.4] },
  linksC: { p: [1.5, 4.2, 10], t: [0, 1, 2.8] },
  top: { p: [0, 14, 11], t: [0, 0.8, 0] },
  legsC: { p: [2.2, 2.4, 10.5], t: [3.2, 0.4, 2.5] },
  railsC: { p: [1.2, 4.6, 11.5], t: [2.6, 1.4, 2.8] },
  hwC: { p: [5.5, 3.2, 10.5], t: [3.4, 0.9, 3.8] },
  wifiC: { p: [7, 6, 11], t: [0, 2.8, -1.5] },
  boxC: { p: [-1, 4, 12], t: [-4.2, 0.6, 6.6] },
};

interface Spec {
  set?: Partial<P>;
  fx?: (keyof P)[];
  cam: string;
  hl?: string[];
  labels?: Label[];
  dur?: number;
  prop?: Vec;
}

const SPECS: Record<string, Spec> = {
  // Before you start
  helper: { fx: ['people'], cam: 'wide', hl: ['people'], labels: [{ t: 'Person 1', at: 'person0' }, { t: 'Person 2', at: 'person1' }] },
  bedding: { set: { bedding: 0 }, cam: 'overview', hl: ['bedding'], labels: [{ t: 'Strip both sides', at: 'bed' }] },
  flat: {
    set: { head: 0, foot: 0 }, cam: 'side', hl: ['deck'],
    labels: [{ t: 'Flatten before you unplug', at: [0, 4.4, -1], warn: true }],
  },
  caps: { fx: ['caps'], cam: 'capsC', hl: ['caps'], labels: [{ t: '2 white air chamber caps', at: 'caps' }] },
  supplies: {
    fx: ['supplies'], cam: 'floorFront', hl: ['supplies'],
    labels: [{ t: '2 Twin XL mattress bags', at: [-3.5, 1.2, 6.4] }, { t: 'Hardware bag', at: [-1.2, 0.9, 7.2] }],
  },
  photos: { fx: ['flash'], cam: 'foot', hl: ['hoses', 'ports'], labels: [{ t: 'Snap the connections', at: [0.4, 2.6, 4.4] }], prop: [-1.8, 2.4, 6.6] },
  settings: { fx: ['settings'], cam: 'settingsC', labels: [{ t: 'Settings are saved to your account', at: 'remote' }] },
  // Mattresses
  inflate: { set: { inflate: 1 }, cam: 'overview', hl: ['mattress'], labels: [{ t: 'Both sides → 100', at: 'bed' }] },
  unplug: { set: { plug: 0 }, cam: 'outlet', hl: ['plug'], labels: [{ t: 'Unplug from the wall', at: 'plug' }] },
  hoses: {
    set: { hoseL: 0, hoseR: 0 }, cam: 'foot', hl: ['hoses', 'ports'],
    labels: [{ t: 'Disconnect before lifting', at: [0, 2.9, 4.2], warn: true }],
  },
  cap: { set: { capL: 1, capR: 1 }, cam: 'foot', hl: ['caps'], labels: [{ t: 'Cap each port', at: 'portL' }] },
  magnets: {
    set: { matL: 1, matR: 1 }, fx: ['people'], cam: 'wide', hl: ['magnets'], dur: 3.4,
    labels: [{ t: 'Fingers clear of the magnets', at: [0, 1.9, 0], warn: true }],
  },
  bag: { set: { bagL: 1, bagR: 1 }, cam: 'staging', hl: ['bag'], labels: [{ t: 'Bag each mattress', at: 'matL' }] },
  'label-hoses': {
    cam: 'pumpMounted', hl: ['hoses'],
    labels: [{ t: 'White = left', at: 'hoseL' }, { t: 'Blue = right', at: 'hoseR' }],
  },
  // Pump
  'pump-secure': {
    set: { pump: 1 }, cam: 'pumpFloor', hl: ['pump'], dur: 3,
    labels: [{ t: 'Remove it, or strap it tight', at: 'pump', warn: true }],
  },
  remote: { fx: ['remote'], cam: 'floorFront', hl: ['remote'], labels: [{ t: 'Remote + power cord, one bag', at: 'remote' }] },
  'pump-box': { fx: ['pumpBox'], cam: 'pumpFloor', hl: ['pumpBox'], labels: [{ t: 'Pad and box the pump', at: 'pump' }] },
  'pump-photo': { fx: ['flash'], cam: 'pumpFloor', hl: ['pump'], labels: [{ t: 'Photo of the ports', at: 'pump' }], prop: [3.2, 1.7, 7.6] },
  // Base
  'ff-cables': { set: { cables: 0 }, cam: 'under', hl: ['cables'], labels: [{ t: 'Unplug the cables between bases', at: [0, 1.0, 2.4] }] },
  'ff-links': { set: { links: 0 }, cam: 'linksC', hl: ['links'], labels: [{ t: 'Remove head + foot links', at: 'links' }] },
  'ff-separate': { set: { sep: 1 }, cam: 'top', hl: ['frame'], labels: [{ t: '76″ together → 38″ each', at: [0, 2.6, 0] }] },
  'ff-hoses': { set: { hoseCoil: 1 }, cam: 'pumpFloor', hl: ['hoses'], labels: [{ t: 'Coil loosely, no kinks', at: 'pump' }] },
  'ff-legs': { set: { legs: 0 }, cam: 'legsC', hl: ['legs'], labels: [{ t: 'Optional: unscrew the legs', at: 'legs' }] },
  'ff-rails': { set: { rails: 0 }, cam: 'railsC', hl: ['rails'], labels: [{ t: 'Optional: remove the rails', at: 'rails' }] },
  // Pack
  hardware: { set: { hw: 1 }, cam: 'hwC', hl: ['links', 'hwBag'], labels: [{ t: 'One bag, taped to the base', at: 'hwBag' }] },
  load: { fx: ['truck'], cam: 'staging', hl: ['mattress'], labels: [{ t: 'Flat, nothing stacked on top', at: 'matL' }] },
  'base-carry': {
    fx: ['carry', 'people'], cam: 'wide', hl: ['frame'], dur: 3,
    labels: [{ t: 'Lift by the frame', at: 'baseL' }],
  },
  dry: { fx: ['dry'], cam: 'pumpFloor', hl: ['pump'], labels: [{ t: 'Keep electronics dry', at: 'pump' }] },
  'open-first': { fx: ['openBox'], cam: 'boxC', hl: ['openBox'], labels: [{ t: 'OPEN FIRST · Bedroom', at: 'openBox' }] },
  // At the new house
  'r-legs': { set: { legs: 1 }, cam: 'legsC', hl: ['legs'], labels: [{ t: 'Same height on both bases', at: 'legs' }] },
  'r-base': { set: { sep: 0, links: 1, hw: 0 }, cam: 'top', hl: ['links'], dur: 3, labels: [{ t: 'Push together, reinstall links', at: [0, 2.6, 4.2] }] },
  'r-cables': { set: { cables: 1 }, cam: 'under', hl: ['cables'], labels: [{ t: 'Reconnect the cables', at: [0, 1.0, 2.4] }] },
  'r-pump': { set: { pump: 0, hoseCoil: 0 }, cam: 'pumpFloor', hl: ['pump'], dur: 3, labels: [{ t: 'Sleeper-left foot', at: 'pump' }] },
  'r-chambers': {
    set: { bagL: 0, bagR: 0 }, fx: ['chambers'], cam: 'staging', hl: ['chambers'], dur: 3.4,
    labels: [{ t: 'Flat + untwisted before inflating', at: 'matL', warn: true }],
  },
  'r-mattress': { set: { matL: 0, matR: 0 }, fx: ['people'], cam: 'wide', hl: ['magnets'], dur: 3.4, labels: [{ t: 'Center it, let the magnets seat', at: 'bed' }] },
  'r-hoses': { set: { hoseL: 1, hoseR: 1, capL: 0, capR: 0 }, cam: 'foot', hl: ['hoses', 'ports'], labels: [{ t: 'Push until it clicks', at: [0, 2.9, 4.2], warn: true }] },
  'r-power': { set: { plug: 1 }, fx: ['art'], cam: 'overview', hl: ['plug', 'deck'], dur: 3.4, labels: [{ t: 'Test both sides', at: 'bed' }] },
  'r-wifi': { fx: ['wifi'], cam: 'wifiC', labels: [{ t: 'Reconnect in the Sleep Number app', at: [0, 5.8, -3.2] }] },
  'r-rails': { set: { rails: 1 }, cam: 'railsC', hl: ['rails'], labels: [{ t: 'Reattach rails', at: 'rails' }] },
  'r-settle': { set: { bedding: 1 }, fx: ['zzz'], cam: 'overview', hl: ['bedding'], labels: [{ t: 'Give it a few nights', at: 'bed' }] },
};

export interface Step3D {
  id: string;
  start: P;
  end: P;
  cam: Cam;
  hl: string[];
  labels: Label[];
  dur: number;
  prop?: Vec;
}

/** Build per-step start/end states by walking the full ordered list of step ids. */
export function build3DSteps(order: string[]): Record<string, Step3D> {
  const out: Record<string, Step3D> = {};
  let cur: P = { ...DEFAULT_P };
  for (const id of order) {
    const spec = SPECS[id];
    if (!spec) continue;
    const base = { ...cur };
    FX.forEach((k) => (base[k] = 0));
    const end: P = { ...base, ...(spec.set || {}) };
    (spec.fx || []).forEach((k) => (end[k] = 1));
    out[id] = {
      id,
      start: base,
      end,
      cam: CAM[spec.cam] || CAM.overview,
      hl: spec.hl || [],
      labels: spec.labels || [],
      dur: spec.dur || 2.6,
      prop: spec.prop,
    };
    cur = { ...cur, ...(spec.set || {}) };
  }
  return out;
}
