export type Level = 'must' | 'smart' | 'skip';

export interface Step {
  id: string;
  text: string;
  level: Level;
  why?: string;
  warn?: boolean;
}

export interface Phase {
  id: string;
  title: string;
  subtitle: string;
  steps: Step[];
}

export interface Video {
  id: string;
  title: string;
}

export const LEVELS: Record<Level, { label: string; short: string; cls: string; desc: string }> = {
  must: { label: 'Must-do', short: 'Must', cls: 'badge-primary', desc: 'Skip it and something breaks, leaks or won’t fit through the door.' },
  smart: { label: 'Smart insurance', short: 'Smart', cls: 'badge-warning', desc: 'Cheap protection. You can skip these, but they prevent the most common post-move headaches.' },
  skip: { label: 'Optional', short: 'Optional', cls: 'badge-ghost', desc: 'Nice-to-have. Safe to skip, especially since you’ve moved this bed before.' },
};

export const BED = {
  model: 'p6 360 Smart Bed',
  size: 'Split King (two Twin XL mattresses)',
  base: 'FlexFit 2 adjustable base',
  notes: ['Magnet attachment', 'Head + foot adjust, under-bed lighting', 'No foot warming'],
};

export const VERDICT = {
  headline: 'Why your last move went fine',
  body:
    'Sleep Number’s official checklist is written for the worst case — hired movers, long storage, first-timers. In practice, only a handful of steps actually prevent damage. Most of the rest just make reassembly faster.',
  points: [
    'Capping is the step most people skip. An uncapped mattress simply deflates. The real risk is the air chambers folding or twisting inside the cover during transport, which shows up as lumps or an uneven side. The fix is to straighten them before you inflate.',
    'When people do have problems, it’s usually one of these: a cracked hose fitting from lifting the mattress with the hose still attached, lost frame links or hardware, a pump that rattled loose, or a leg snapped off while carrying a base on its side.',
    'Photos, labels and noting your settings are optional for you. The hoses are color-coded (white = left, blue = right), the connectors only fit one way, and your settings are saved to your Sleep Number account.',
  ],
};

export const VIDEOS: Video[] = [
  { id: 'emXRbR1bEps', title: '360 mattress (p6) — 5 steps' },
  { id: 'Ixv8gGzxRKQ', title: 'FlexFit base takedown' },
];

export const PHASES: Phase[] = [
  {
    id: 'prep',
    title: 'Before you start',
    subtitle: 'Gather what you need',
    steps: [
      { id: 'helper', level: 'must', text: 'Line up a second person', why: 'Each FlexFit 2 Twin XL base is heavy and awkward. Two people means no dropped base and no pinched fingers.' },
      { id: 'bedding', level: 'must', text: 'Strip all bedding, pads and toppers from both sides' },
      { id: 'flat', level: 'must', text: 'Lower both sides of the base to flat — before unplugging', why: 'Once it’s unplugged the base can’t move. If it’s still raised, it’s top-heavy to carry and strains the motors.', warn: true },
      { id: 'caps', level: 'smart', text: 'Find the 2 white air chamber caps', why: 'Usually tucked inside the cover near each hose connection. Missing them? Sleep Number stores hand them out free. If you can’t get them, you can still move it uncapped, like last time.' },
      { id: 'supplies', level: 'smart', text: 'Get 2 Twin XL mattress bags + a zip-top bag for hardware' },
      { id: 'photos', level: 'skip', text: 'Photograph the hose, cable and pump connections', why: 'Helpful, but the hoses are color-coded and the plugs only fit one way.' },
      { id: 'settings', level: 'skip', text: 'Note both Sleep Numbers and favorite positions', why: 'Saved to your Sleep Number account; nothing is lost.' },
    ],
  },
  {
    id: 'mattress',
    title: 'Mattresses',
    subtitle: 'Two Twin XL mattresses',
    steps: [
      { id: 'inflate', level: 'smart', text: 'Inflate both sides to 100 (while still plugged in)', why: 'Only matters if you’re capping. A firm chamber keeps its shape in the truck.' },
      { id: 'unplug', level: 'must', text: 'Unplug the bed from the wall' },
      { id: 'hoses', level: 'must', text: 'Disconnect the air hose at each mattress before lifting it', why: 'The #1 way people break these beds: lifting the mattress with the hose still attached and cracking the fitting.', warn: true },
      { id: 'cap', level: 'smart', text: 'Snap a white cap on each chamber right after disconnecting', why: 'Keeps air in (so the chambers can’t fold or twist) and keeps dust and debris out of the ports. No caps? Tape a sandwich bag over each port.' },
      { id: 'magnets', level: 'must', text: 'Release the magnets and lift each mattress off with two people', why: 'Keep your fingers out from between the mattress and the base. Keep the magnets away from pacemakers.', warn: true },
      { id: 'bag', level: 'smart', text: 'Bag each mattress', why: 'Trucks are dirty, and December can be wet. The bags are cheap.' },
      { id: 'label-hoses', level: 'skip', text: 'Label the hoses L and R', why: 'Already color-coded: white = left, blue = right.' },
    ],
  },
  {
    id: 'pump',
    title: 'Pump & electronics',
    subtitle: 'Mounted at the sleeper-left foot',
    steps: [
      { id: 'pump-secure', level: 'must', text: 'Remove the pump — or zip-tie/tape it firmly to its bracket', why: 'It’s the bed’s most expensive electronic part. Left loose, it rattles off when the base is tilted or carried on its side.', warn: true },
      { id: 'remote', level: 'smart', text: 'Bag the remote, power cord and any adapters together', why: 'A lost power cord is the most common reason a bed is “dead” at the new house.' },
      { id: 'pump-box', level: 'skip', text: 'Box the pump separately with padding', why: 'Only if you removed it.' },
      { id: 'pump-photo', level: 'skip', text: 'Photograph the pump ports' },
    ],
  },
  {
    id: 'base',
    title: 'FlexFit 2 base (split)',
    subtitle: 'Two Twin XL bases',
    steps: [
      { id: 'ff-cables', level: 'must', text: 'Disconnect the cables that run between the two bases', why: 'If they’re still connected when you pull the bases apart, they rip.' },
      { id: 'ff-links', level: 'must', text: 'Remove the frame links at the head and foot', why: 'You can’t separate the bases without removing them.' },
      { id: 'ff-separate', level: 'must', text: 'Move each base separately', why: 'Linked together it’s about 76 inches wide. It won’t fit through doors and twists the links.' },
      { id: 'ff-hoses', level: 'smart', text: 'Unclip the hoses from the foot rail and coil them loosely', why: 'Avoids kinks and snagging when the base is carried.' },
      { id: 'ff-legs', level: 'skip', text: 'Remove the legs', why: 'Only if a doorway needs it or you’ll carry the base on its side. Legs snap easily when a base is set down sideways.' },
      { id: 'ff-rails', level: 'skip', text: 'Remove the head and foot rails', why: 'Only if they’re in the way.' },
    ],
  },
  {
    id: 'pack',
    title: 'Pack & load',
    subtitle: 'Protect the parts that matter',
    steps: [
      { id: 'hardware', level: 'must', text: 'Put the frame links and any screws/legs in ONE bag, taped to a base', why: 'Lost hardware is the top complaint after DIY moves.' },
      { id: 'load', level: 'smart', text: 'Load mattresses flat or on their side with nothing stacked on them', why: 'Especially important if they’re uncapped, because heavy items crease deflated chambers.' },
      { id: 'base-carry', level: 'smart', text: 'Carry bases by the frame, not the moving deck panels' },
      { id: 'dry', level: 'smart', text: 'Keep the pump and electronics dry' },
      { id: 'open-first', level: 'skip', text: 'Mark the parts box “Open first — Bedroom”' },
    ],
  },
  {
    id: 'reconnect',
    title: 'At the new house',
    subtitle: 'Reassemble and verify',
    steps: [
      { id: 'r-legs', level: 'must', text: 'Reinstall legs (if removed) at equal height on both bases' },
      { id: 'r-base', level: 'must', text: 'Push the bases together and reinstall the head and foot frame links' },
      { id: 'r-cables', level: 'must', text: 'Reconnect the cables between the bases' },
      { id: 'r-pump', level: 'must', text: 'Mount the pump at the sleeper-left foot and reconnect its harnesses' },
      { id: 'r-chambers', level: 'must', text: 'If uncapped: unzip each cover and check that the air chambers lie flat and untwisted', why: 'This is the key step if you skipped the caps. Inflating a folded chamber causes lumps and stresses the seams. Skip it if you capped.', warn: true },
      { id: 'r-mattress', level: 'must', text: 'Center each mattress on its base and let the magnets seat' },
      { id: 'r-hoses', level: 'must', text: 'Remove the caps (if used) and reconnect each hose until it clicks', why: 'Most “bed won’t hold air” calls after a move turn out to be a hose that isn’t fully seated.' },
      { id: 'r-power', level: 'must', text: 'Plug in and test firmness, head and foot movement on both sides', why: 'Use an outlet that isn’t on a wall switch.' },
      { id: 'r-wifi', level: 'smart', text: 'Reconnect to the new Wi-Fi in the Sleep Number app', why: 'Needed for app control and sleep tracking. Turn on Bluetooth first. Same account.' },
      { id: 'r-rails', level: 'skip', text: 'Reattach head and foot rails (if removed)' },
      { id: 'r-settle', level: 'skip', text: 'Give it a few nights before big comfort changes' },
    ],
  },
];

export const GUIDE_LINKS: { label: string; url: string }[] = [
  { label: 'Move, store & reconnect guide', url: 'https://support.sleepnumber.com/hc/en-us/articles/360020305694' },
  { label: '360 mattress (p6) disassembly', url: 'https://support.sleepnumber.com/hc/en-us/articles/39286381466647' },
  { label: 'FlexFit base disassembly', url: 'https://support.sleepnumber.com/hc/en-us/articles/39101167017495' },
  { label: 'Air chamber caps', url: 'https://www.sleepnumber.com/products/air-chamber-caps' },
];
