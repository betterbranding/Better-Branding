import { getTHREE } from './three-lib';
import { P, Step3D, Anchor, Label } from './steps3d';

type Any = any;

const PINK = 0xff2d8a;
const BW = 3.8;
const BL = 8;
const LEG_H = 0.6;
const FRAME_H = 0.45;
const DECK_T = 0.12;
const FRAME_Y = LEG_H + FRAME_H / 2;
const DECK_Y = LEG_H + FRAME_H + DECK_T / 2;
const DECK_TOP = DECK_Y + DECK_T / 2;
const MAT_H = 1.1;
const HEAD_HINGE = -1;
const FOOT_HINGE = 2.5;
const STAGE_X = 8.3;
const PUMP_MOUNT: [number, number, number] = [0.85, 0.42, 3.05];
const PUMP_FLOOR: [number, number, number] = [5.3, 0.17, 6.3];
const HOLD0 = 0.6;
const HOLD1 = 1.8;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const backOut = (t: number) => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

interface BaseRefs { g: Any; headPivot: Any; footPivot: Any; legs: { m: Any; x: number; z: number }[]; rails: Any[] }
interface MatRefs { g: Any; headPivot: Any; footPivot: Any; segs: Any[]; tops: Any[]; blankets: Any[]; pillow: Any; port: Any; chamber: Any; bag: Any }

export class BedScene {
  playing = true;
  private T: Any;
  private renderer: Any;
  private scene: Any;
  private camera: Any;
  private clock: Any;
  private container: HTMLElement;
  private overlay: HTMLElement;
  private groups: Record<string, Any[]> = {};
  private raf = 0;
  private time = 0;
  private stepTime = 0;
  private step: Step3D | null = null;
  private camPos: Any;
  private camTgt: Any;
  private yaw = 0;
  private pitch = 0;
  private zoom = 1;
  private ro: ResizeObserver | null = null;
  private labelEls: HTMLDivElement[] = [];
  private anchors: Record<string, Any> = {};
  private o: Any = {};
  private drag: { x: number; y: number } | null = null;
  private first = true;

  constructor(container: HTMLElement, overlay: HTMLElement) {
    const T = getTHREE();
    this.T = T;
    this.container = container;
    this.overlay = overlay;

    const r = new T.WebGLRenderer({ antialias: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFSoftShadowMap;
    if (T.sRGBEncoding) r.outputEncoding = T.sRGBEncoding;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.95;
    container.appendChild(r.domElement);
    this.renderer = r;

    const scene = new T.Scene();
    scene.background = new T.Color(0xe9f6f8);
    scene.fog = new T.Fog(0xe9f6f8, 34, 70);
    this.scene = scene;
    this.camera = new T.PerspectiveCamera(38, 1, 0.1, 200);
    this.camPos = new T.Vector3(10, 8, 13);
    this.camTgt = new T.Vector3(0, 1.4, 0);
    this.clock = new T.Clock();

    scene.add(new T.HemisphereLight(0xffffff, 0xbfdde3, 0.55));
    const dir = new T.DirectionalLight(0xffffff, 0.9);
    dir.position.set(8, 16, 10);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    const sc = dir.shadow.camera;
    sc.left = -15; sc.right = 15; sc.top = 15; sc.bottom = -15; sc.near = 1; sc.far = 50;
    dir.shadow.bias = -0.0006;
    scene.add(dir);
    const fill = new T.DirectionalLight(0xffffff, 0.25);
    fill.position.set(-8, 6, -4);
    scene.add(fill);

    this.buildWorld();

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.resize();

    const el = r.domElement as HTMLCanvasElement;
    el.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    el.addEventListener('wheel', this.onWheel, { passive: false });

    (window as any).__bed = this;
    this.tick();
  }

  /** Jump to the end state of the current step (used for previews/tests). */
  seekEnd() {
    if (!this.step) return;
    this.playing = false;
    this.stepTime = HOLD0 + this.step.dur + 0.05;
    const g = this.goalCam();
    this.camPos.copy(g.p);
    this.camTgt.copy(g.t);
  }

  // ---------- public API ----------
  setStep(step: Step3D) {
    this.step = step;
    this.stepTime = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.zoom = 1;
    this.overlay.innerHTML = '';
    this.labelEls = step.labels.map((l: Label) => {
      const d = document.createElement('div');
      d.className = 'ap-3d-label' + (l.warn ? ' warn' : '');
      d.textContent = l.t;
      d.style.opacity = '0';
      this.overlay.appendChild(d);
      return d;
    });
    if (step.labels.length === 0 && step.end.zzz) this.labelEls = [];
    if (this.first) {
      this.first = false;
      const goal = this.goalCam();
      this.camPos.copy(goal.p);
      this.camTgt.copy(goal.t);
    }
  }

  replay() {
    this.stepTime = 0;
    this.playing = true;
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    const el = this.renderer.domElement as HTMLCanvasElement;
    el.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    el.removeEventListener('wheel', this.onWheel);
    this.scene.traverse((obj: Any) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach((m: Any) => m.dispose());
    });
    this.renderer.dispose();
    el.remove();
    this.overlay.innerHTML = '';
  }

  // ---------- input ----------
  private onDown = (e: PointerEvent) => {
    this.drag = { x: e.clientX, y: e.clientY };
  };
  private onMove = (e: PointerEvent) => {
    if (!this.drag) return;
    this.yaw -= (e.clientX - this.drag.x) * 0.008;
    this.pitch = clamp(this.pitch + (e.clientY - this.drag.y) * 0.006, -0.5, 0.7);
    this.drag = { x: e.clientX, y: e.clientY };
  };
  private onUp = () => {
    this.drag = null;
  };
  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.zoom = clamp(this.zoom * (1 + e.deltaY * 0.001), 0.55, 1.8);
  };

  private resize() {
    const w = this.container.clientWidth || 1;
    const h = this.container.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // ---------- helpers ----------
  private mat(color: number, opts: { r?: number; m?: number; o?: number; e?: number } = {}) {
    const T = this.T;
    const m = new T.MeshStandardMaterial({
      color,
      roughness: opts.r ?? 0.7,
      metalness: opts.m ?? 0,
      transparent: (opts.o ?? 1) < 1,
      opacity: opts.o ?? 1,
    });
    if (opts.e) {
      m.emissive = new T.Color(color);
      m.emissiveIntensity = opts.e;
    }
    if ((opts.o ?? 1) < 1) m.depthWrite = false;
    m.userData.baseOpacity = opts.o ?? 1;
    return m;
  }

  private mesh(geo: Any, material: Any, key?: string, shadow = true) {
    const me = new this.T.Mesh(geo, material);
    me.castShadow = shadow;
    me.receiveShadow = shadow;
    if (key) (this.groups[key] ||= []).push(me);
    return me;
  }

  private box(w: number, h: number, d: number) {
    return new this.T.BoxGeometry(w, h, d);
  }

  private rbox(w: number, h: number, d: number, r: number) {
    const T = this.T;
    const bev = Math.min(0.08, h * 0.2);
    const bs = bev * 0.8;
    const W = w - 2 * bs;
    const D = d - 2 * bs;
    const rr = Math.min(r, W / 2, D / 2);
    const s = new T.Shape();
    const x = -W / 2;
    const y = -D / 2;
    s.moveTo(x + rr, y);
    s.lineTo(x + W - rr, y);
    s.quadraticCurveTo(x + W, y, x + W, y + rr);
    s.lineTo(x + W, y + D - rr);
    s.quadraticCurveTo(x + W, y + D, x + W - rr, y + D);
    s.lineTo(x + rr, y + D);
    s.quadraticCurveTo(x, y + D, x, y + D - rr);
    s.lineTo(x, y + rr);
    s.quadraticCurveTo(x, y, x + rr, y);
    const g = new T.ExtrudeGeometry(s, {
      depth: Math.max(0.001, h - 2 * bev),
      bevelEnabled: true,
      bevelThickness: bev,
      bevelSize: bs,
      bevelSegments: 3,
      curveSegments: 6,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -(h - 2 * bev) / 2, 0);
    g.computeVertexNormals();
    return g;
  }

  private v(x = 0, y = 0, z = 0) {
    return new this.T.Vector3(x, y, z);
  }

  private setOpacity(obj: Any, o: number) {
    obj.visible = o > 0.01;
    obj.traverse((c: Any) => {
      if (!c.material) return;
      const m = c.material;
      const base = m.userData.baseOpacity ?? 1;
      const target = base * clamp(o);
      const tr = target < 0.999;
      if (m.transparent !== tr) {
        m.transparent = tr;
        m.needsUpdate = true;
      }
      m.opacity = target;
      m.depthWrite = !tr || base >= 1 ? target > 0.6 : false;
    });
  }

  private pop(obj: Any, v: number, base = 1) {
    obj.visible = v > 0.01;
    obj.scale.setScalar(Math.max(0.001, backOut(clamp(v)) * base));
  }

  private tube(color: number, key: string, r = 0.045) {
    const m = this.mesh(new this.T.BufferGeometry(), this.mat(color, { r: 0.45 }), key);
    m.userData.r = r;
    this.scene.add(m);
    return m;
  }

  private setTube(m: Any, pts: Any[]) {
    const T = this.T;
    const curve = new T.CatmullRomCurve3(pts);
    const g = new T.TubeGeometry(curve, 48, m.userData.r, 8, false);
    m.geometry.dispose();
    m.geometry = g;
    return curve;
  }

  // ---------- world ----------
  private buildWorld() {
    const T = this.T;
    const s = this.scene;
    const o = this.o;

    const floor = this.mesh(new T.PlaneGeometry(90, 90), this.mat(0xdcedf1, { r: 1 }));
    floor.rotation.x = -Math.PI / 2;
    floor.castShadow = false;
    s.add(floor);
    const wall = this.mesh(new T.PlaneGeometry(44, 14), this.mat(0xf1f7f9, { r: 1 }));
    wall.position.set(0, 7, -5.6);
    wall.castShadow = false;
    s.add(wall);
    const skirting = this.mesh(this.box(44, 0.35, 0.06), this.mat(0xffffff, { r: 0.6 }));
    skirting.position.set(0, 0.175, -5.56);
    s.add(skirting);

    o.bases = [this.buildBase(), this.buildBase()] as BaseRefs[];
    o.mats = [this.buildMattress(1), this.buildMattress(-1)] as MatRefs[];

    // Pump
    const pump = new T.Group();
    const body = this.mesh(this.rbox(1.0, 0.34, 0.7, 0.08), this.mat(0x1d1d20, { r: 0.5 }), 'pump');
    pump.add(body);
    const led = this.mesh(new T.SphereGeometry(0.03, 10, 10), this.mat(PINK, { e: 1.2 }), undefined, false);
    led.position.set(-0.35, 0.05, 0.36);
    pump.add(led);
    o.pumpPorts = [0.2, -0.2].map((x, i) => {
      const pp = this.mesh(new T.CylinderGeometry(0.06, 0.06, 0.1, 14), this.mat(i === 0 ? 0xf2f2f2 : 0x3b82f6, { r: 0.4 }), 'pump');
      pp.rotation.x = Math.PI / 2;
      pp.position.set(x, 0, 0.38);
      pump.add(pp);
      return pp;
    });
    o.coils = [0xf7f7f7, 0x3b82f6].map((c, i) => {
      const t = this.mesh(new T.TorusGeometry(0.24, 0.04, 8, 28), this.mat(c, { r: 0.45 }), 'hoses');
      t.rotation.x = Math.PI / 2;
      t.position.set(i === 0 ? 0.24 : -0.24, 0.22, 0);
      pump.add(t);
      return t;
    });
    const dryBag = this.mesh(this.rbox(1.3, 0.6, 1.0, 0.2), this.mat(0xcff3f8, { o: 0.45, r: 0.15 }), 'pump', false);
    dryBag.position.y = 0.05;
    pump.add(dryBag);
    o.dryBag = dryBag;
    s.add(pump);
    o.pump = pump;

    // Pump box (cardboard)
    const pb = new T.Group();
    const card = 0xc9a27c;
    const pbBottom = this.mesh(this.box(1.5, 0.04, 1.2), this.mat(card), 'pumpBox');
    pbBottom.position.y = 0.02;
    pb.add(pbBottom);
    [[0, 0.6], [0, -0.6]].forEach(([x, z]) => {
      const w = this.mesh(this.box(1.5, 0.6, 0.04), this.mat(card), 'pumpBox');
      w.position.set(x, 0.3, z);
      pb.add(w);
    });
    [[0.75, 0], [-0.75, 0]].forEach(([x, z]) => {
      const w = this.mesh(this.box(0.04, 0.6, 1.2), this.mat(card), 'pumpBox');
      w.position.set(x, 0.3, z);
      pb.add(w);
    });
    pb.position.set(PUMP_FLOOR[0], 0, PUMP_FLOOR[2]);
    s.add(pb);
    o.pumpBox = pb;

    // Hoses, connectors, caps
    o.hoses = [this.tube(0xf7f7f7, 'hoses'), this.tube(0x3b82f6, 'hoses')];
    const conGeo = () => {
      const g = new T.CylinderGeometry(0.075, 0.075, 0.18, 14);
      g.rotateX(Math.PI / 2);
      return g;
    };
    o.hoseEnds = [0xe6e6e6, 0x2f6fd8].map((c) => {
      const m = this.mesh(conGeo(), this.mat(c, { r: 0.4 }), 'hoses');
      s.add(m);
      return m;
    });
    o.caps = [0, 1].map(() => {
      const g = new T.CylinderGeometry(0.12, 0.12, 0.14, 18);
      g.rotateX(Math.PI / 2);
      const m = this.mesh(g, this.mat(0xffffff, { r: 0.3 }), 'caps');
      s.add(m);
      return m;
    });

    // Outlet, plug, cord
    const outlet = this.mesh(this.box(0.45, 0.7, 0.04), this.mat(0xffffff, { r: 0.4 }), 'plug');
    outlet.position.set(4.6, 1.0, -5.57);
    s.add(outlet);
    [0.14, -0.14].forEach((dy) => {
      const slot = this.mesh(this.box(0.16, 0.12, 0.02), this.mat(0x9aa0a8), undefined, false);
      slot.position.set(4.6, 1.0 + dy, -5.545);
      s.add(slot);
    });
    const plug = this.mesh(this.rbox(0.24, 0.3, 0.22, 0.05), this.mat(0x222225, { r: 0.5 }), 'plug');
    s.add(plug);
    o.plug = plug;
    o.cord = this.tube(0x222225, 'plug', 0.03);

    // Cables between bases
    o.cables = [this.tube(0x18181a, 'cables', 0.05), this.tube(0x18181a, 'cables', 0.05)];
    o.cableEnds = [0, 1].map(() => {
      const m = this.mesh(this.box(0.2, 0.14, 0.2), this.mat(0x2b2b2e), 'cables');
      s.add(m);
      return m;
    });

    // Frame links
    o.links = [-1, 1].map(() => {
      const g = new T.Group();
      const plate = this.mesh(this.box(1.1, 0.26, 0.05), this.mat(0xb7bcc3, { m: 0.7, r: 0.35 }), 'links');
      g.add(plate);
      [-0.38, 0.38].forEach((x) => {
        const bolt = this.mesh(new T.CylinderGeometry(0.05, 0.05, 0.05, 12), this.mat(0x8c9198, { m: 0.8, r: 0.3 }), 'links');
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(x, 0, 0.04);
        g.add(bolt);
      });
      s.add(g);
      return g;
    });

    // Hardware bag
    const hw = new T.Group();
    hw.add(this.mesh(this.rbox(0.6, 0.45, 0.16, 0.06), this.mat(0xdff5f9, { o: 0.6, r: 0.15 }), 'hwBag', false));
    const tape = this.mesh(this.box(0.66, 0.09, 0.18), this.mat(PINK, { r: 0.6 }), 'hwBag', false);
    tape.position.y = 0.12;
    hw.add(tape);
    s.add(hw);
    o.hwBag = hw;

    // People
    o.people = [0, 1].map(() => {
      const g = new T.Group();
      const pm = () => this.mat(0x8e99a5, { r: 0.8, o: 0.95 });
      const body = this.mesh(new T.CapsuleGeometry(0.55, 3.4, 6, 14), pm(), 'people');
      body.position.y = 2.25;
      g.add(body);
      const head = this.mesh(new T.SphereGeometry(0.5, 20, 16), pm(), 'people');
      head.position.y = 5.1;
      g.add(head);
      s.add(g);
      return g;
    });

    // Remote kit
    const kit = new T.Group();
    const remote = new T.Group();
    remote.add(this.mesh(this.rbox(0.3, 0.09, 0.8, 0.1), this.mat(0x232326, { r: 0.4 }), 'remote'));
    const screen = this.mesh(this.box(0.2, 0.01, 0.3), this.mat(PINK, { e: 0.8 }), undefined, false);
    screen.position.set(0, 0.05, -0.15);
    remote.add(screen);
    kit.add(remote);
    o.remote = remote;
    const cordCoil = this.mesh(new T.TorusGeometry(0.32, 0.035, 8, 30), this.mat(0x222225), 'remote');
    cordCoil.rotation.x = Math.PI / 2;
    cordCoil.position.set(0.75, 0.04, 0);
    kit.add(cordCoil);
    const kitBag = this.mesh(this.rbox(1.9, 0.22, 1.2, 0.15), this.mat(0xdff5f9, { o: 0.45, r: 0.15 }), 'remote', false);
    kitBag.position.set(0.35, 0.11, 0);
    kit.add(kitBag);
    o.kitExtras = [cordCoil, kitBag];
    kit.position.set(-3.2, 0.06, 6.2);
    s.add(kit);
    o.kit = kit;

    // Supplies
    const sup = new T.Group();
    [-4.4, -2.5].forEach((x) => {
      const b = this.mesh(this.rbox(1.6, 0.14, 2.2, 0.15), this.mat(0xc9eef4, { r: 0.25, o: 0.9 }), 'supplies');
      b.position.set(x + 1.0, 0.07, 6.4);
      sup.add(b);
    });
    const zb = this.mesh(this.rbox(0.7, 0.08, 0.55, 0.08), this.mat(0xdff5f9, { o: 0.75, r: 0.15 }), 'supplies');
    zb.position.set(-0.3, 0.04, 7.2);
    sup.add(zb);
    s.add(sup);
    o.supplies = sup;

    // Camera prop
    const cam = new T.Group();
    cam.add(this.mesh(this.rbox(0.6, 0.4, 0.22, 0.06), this.mat(0x232326, { r: 0.4 }), 'cameraProp'));
    const lensG = new T.CylinderGeometry(0.13, 0.13, 0.18, 18);
    lensG.rotateX(Math.PI / 2);
    const lens = this.mesh(lensG, this.mat(0x111113, { r: 0.2, m: 0.5 }), 'cameraProp');
    lens.position.z = -0.18;
    cam.add(lens);
    const flash = this.mesh(new T.SphereGeometry(0.5, 16, 12), this.mat(0xffffff, { e: 2, o: 0.9 }), undefined, false);
    flash.position.set(0.18, 0.16, -0.3);
    cam.add(flash);
    o.flash = flash;
    s.add(cam);
    o.cameraProp = cam;

    // Truck
    const truck = new T.Group();
    const tf = this.mesh(this.box(5.2, 0.06, 10), this.mat(0xd6dbe0, { r: 0.9 }), 'truck');
    tf.position.y = -0.02;
    truck.add(tf);
    [[2.6, 0], [-2.6, 0]].forEach(([x]) => {
      const w = this.mesh(this.box(0.08, 3.2, 10), this.mat(0xb8c0c8, { o: 0.25, r: 0.9 }), 'truck', false);
      w.position.set(x, 1.6, 0);
      truck.add(w);
    });
    const fw = this.mesh(this.box(5.2, 3.2, 0.08), this.mat(0xb8c0c8, { o: 0.25, r: 0.9 }), 'truck', false);
    fw.position.set(0, 1.6, -5);
    truck.add(fw);
    truck.position.set(STAGE_X, 0, 0.5);
    s.add(truck);
    o.truck = truck;

    // Open-first box
    const ob = new T.Group();
    ob.add(this.mesh(this.box(1.6, 1.2, 1.2), this.mat(card), 'openBox'));
    const obTape = this.mesh(this.box(1.62, 0.18, 1.22), this.mat(PINK), 'openBox');
    obTape.position.y = 0.2;
    ob.add(obTape);
    ob.position.set(-4.2, 0.6, 6.6);
    s.add(ob);
    o.openBox = ob;

    // Wi-Fi
    const wifi = new T.Group();
    o.wifiArcs = [0.4, 0.8, 1.2].map((r) => {
      const a = this.mesh(new T.TorusGeometry(r, 0.07, 8, 32, Math.PI / 2), this.mat(PINK, { e: 0.6, o: 0.99 }), undefined, false);
      a.rotation.z = Math.PI / 4;
      wifi.add(a);
      return a;
    });
    const dot = this.mesh(new T.SphereGeometry(0.11, 14, 12), this.mat(PINK, { e: 0.6 }), undefined, false);
    wifi.add(dot);
    wifi.position.set(0, 4.3, -3.2);
    s.add(wifi);
    o.wifi = wifi;
  }

  private buildBase(): BaseRefs {
    const T = this.T;
    const g = new T.Group();
    const frame = this.mesh(this.box(BW - 0.08, FRAME_H, BL - 0.08), this.mat(0x2a2b2e, { r: 0.6 }), 'frame');
    frame.position.y = FRAME_Y;
    g.add(frame);
    const legs: BaseRefs['legs'] = [];
    [-1, 1].forEach((sx) =>
      [-1, 1].forEach((sz) => {
        const m = this.mesh(new T.CylinderGeometry(0.11, 0.13, LEG_H, 16), this.mat(0x111113, { r: 0.5 }), 'legs');
        const x = sx * (BW / 2 - 0.45);
        const z = sz * (BL / 2 - 0.6);
        m.position.set(x, LEG_H / 2, z);
        g.add(m);
        legs.push({ m, x, z });
      }),
    );
    const deckMat = () => this.mat(0x3b3c40, { r: 0.65 });
    const seatLen = FOOT_HINGE - HEAD_HINGE;
    const seat = this.mesh(this.box(BW - 0.04, DECK_T, seatLen), deckMat(), 'deck');
    seat.position.set(0, DECK_Y, (HEAD_HINGE + FOOT_HINGE) / 2);
    g.add(seat);
    const headPivot = new T.Group();
    headPivot.position.set(0, DECK_Y, HEAD_HINGE);
    const headLen = HEAD_HINGE + BL / 2;
    const hd = this.mesh(this.box(BW - 0.04, DECK_T, headLen - 0.02), deckMat(), 'deck');
    hd.position.z = -headLen / 2;
    headPivot.add(hd);
    g.add(headPivot);
    const footPivot = new T.Group();
    footPivot.position.set(0, DECK_Y, FOOT_HINGE);
    const footLen = BL / 2 - FOOT_HINGE;
    const fd = this.mesh(this.box(BW - 0.04, DECK_T, footLen - 0.02), deckMat(), 'deck');
    fd.position.z = footLen / 2;
    footPivot.add(fd);
    g.add(footPivot);
    // magnets
    [[-1.2, -1.0], [1.2, -1.0], [-1.2, 1.0], [1.2, 1.0]].forEach(([x, z]) => {
      const mg = this.mesh(new T.CylinderGeometry(0.17, 0.17, 0.03, 20), this.mat(0x9aa0a8, { m: 0.6, r: 0.3 }), 'magnets', false);
      mg.position.set(x, DECK_T / 2 + 0.016, z);
      seat.add(mg);
    });
    // rails
    const mkRail = () => {
      const r = new T.Group();
      const bar = this.mesh(this.box(BW - 0.7, 0.06, 0.06), this.mat(0x2a2b2e, { r: 0.5 }), 'rails');
      bar.position.y = 0.45;
      r.add(bar);
      [-1, 1].forEach((sx) => {
        const post = this.mesh(this.box(0.06, 0.45, 0.06), this.mat(0x2a2b2e, { r: 0.5 }), 'rails');
        post.position.set(sx * (BW / 2 - 0.35), 0.225, 0);
        r.add(post);
      });
      return r;
    };
    const footRail = mkRail();
    footRail.position.set(0, DECK_T / 2, footLen + 0.06);
    footPivot.add(footRail);
    const headRail = mkRail();
    headRail.position.set(0, DECK_T / 2, -headLen - 0.06);
    headPivot.add(headRail);
    footRail.userData.y = DECK_T / 2;
    headRail.userData.y = DECK_T / 2;
    this.scene.add(g);
    return { g, headPivot, footPivot, legs, rails: [footRail, headRail] };
  }

  private buildMattress(side: number): MatRefs {
    const T = this.T;
    const g = new T.Group();
    const headPivot = new T.Group();
    headPivot.position.set(0, 0, HEAD_HINGE);
    g.add(headPivot);
    const footPivot = new T.Group();
    footPivot.position.set(0, 0, FOOT_HINGE);
    g.add(footPivot);
    const headLen = HEAD_HINGE + BL / 2;
    const seatLen = FOOT_HINGE - HEAD_HINGE;
    const footLen = BL / 2 - FOOT_HINGE;
    const tops: Any[] = [];
    const mkSeg = (len: number) => {
      const sg = new T.Group();
      const band = this.mesh(this.rbox(BW - 0.06, 0.34, len - 0.03, 0.22), this.mat(0xaab3bc, { r: 0.95 }), 'mattress');
      band.position.y = 0.17;
      sg.add(band);
      const top = this.mesh(this.rbox(BW - 0.08, MAT_H - 0.34, len - 0.05, 0.22), this.mat(0xe4e7ea, { r: 0.95 }), 'mattress');
      top.position.y = 0.34 + (MAT_H - 0.34) / 2;
      sg.add(top);
      tops.push(band, top);
      return sg;
    };
    const hs = mkSeg(headLen);
    hs.position.z = -headLen / 2;
    headPivot.add(hs);
    const ss = mkSeg(seatLen);
    ss.position.z = (HEAD_HINGE + FOOT_HINGE) / 2;
    g.add(ss);
    const fs = mkSeg(footLen);
    fs.position.z = footLen / 2;
    footPivot.add(fs);

    const blanketMat = () => this.mat(0xd9cbb6, { r: 1 });
    const mkBlanket = (len: number, parent: Any, z: number, footDrape = false) => {
      const bg = new T.Group();
      const top = this.mesh(this.box(BW + 0.12, 0.1, len), blanketMat(), 'bedding');
      bg.add(top);
      const drape = this.mesh(this.box(0.08, 0.55, len), blanketMat(), 'bedding');
      drape.position.set(side * (BW / 2 + 0.06), -0.27, 0);
      bg.add(drape);
      if (footDrape) {
        const fdp = this.mesh(this.box(BW + 0.12, 0.55, 0.08), blanketMat(), 'bedding');
        fdp.position.set(0, -0.27, len / 2 + 0.04);
        bg.add(fdp);
      }
      bg.position.z = z;
      parent.add(bg);
      return bg;
    };
    const blankets = [
      mkBlanket(headLen * 0.55, headPivot, -headLen * 0.275),
      mkBlanket(seatLen, g, (HEAD_HINGE + FOOT_HINGE) / 2),
      mkBlanket(footLen, footPivot, footLen / 2, true),
    ];
    const pillow = this.mesh(this.rbox(BW * 0.66, 0.34, 1.15, 0.3), this.mat(0xf2f2f2, { r: 0.9 }), 'bedding');
    headPivot.add(pillow);

    const portG = new T.CylinderGeometry(0.07, 0.07, 0.12, 14);
    portG.rotateX(Math.PI / 2);
    const port = this.mesh(portG, this.mat(0x8a9099, { r: 0.4 }), 'ports');
    port.position.set(-side * 0.8, 0.72, footLen + 0.03);
    footPivot.add(port);

    const chamber = this.mesh(this.rbox(BW - 0.5, 0.62, BL - 0.7, 0.3), this.mat(0xbfe8ef, { r: 0.5 }), 'chambers');
    chamber.position.y = 0.5;
    g.add(chamber);

    const bag = this.mesh(this.box(BW + 0.16, MAT_H + 0.16, BL + 0.16), this.mat(0xd2f1f6, { o: 0.4, r: 0.15 }), 'bag', false);
    bag.position.y = MAT_H / 2;
    g.add(bag);

    this.scene.add(g);
    return { g, headPivot, footPivot, segs: [hs, ss, fs], tops, blankets, pillow, port, chamber, bag };
  }

  // ---------- frame update ----------
  private apply(p: P) {
    const o = this.o;
    const t = this.time;
    const V = (x = 0, y = 0, z = 0) => this.v(x, y, z);
    const a2 = clamp((p.art - 0.3) / 0.7);
    const headEff = Math.max(p.head, 0.6 * Math.sin(Math.PI * a2));
    const footEff = Math.max(p.foot, 0.3 * Math.sin(Math.PI * a2));
    const leftX = 1.9 + 1.3 * p.sep;
    const carryY = 0.9 * ease(p.carry) + (p.carry > 0.99 ? 0.05 * Math.sin(t * 3) : 0);
    const baseX = [leftX, -leftX];
    const baseY = [carryY, 0];

    o.bases.forEach((b: BaseRefs, i: number) => {
      b.g.position.set(baseX[i], baseY[i], 0);
      b.headPivot.rotation.x = headEff * 0.95;
      b.footPivot.rotation.x = -footEff * 0.45;
      const lo = 1 - p.legs;
      b.legs.forEach((l) => {
        l.m.position.set(l.x + Math.sign(l.x) * lo * 0.9, LEG_H / 2 - lo * 0.25, l.z + Math.sign(l.z) * lo * 0.4);
        l.m.rotation.y = lo * 8;
        this.setOpacity(l.m, clamp(p.legs * 1.4));
      });
      b.rails.forEach((r: Any) => {
        r.position.y = r.userData.y + (1 - p.rails) * 1.6;
        this.setOpacity(r, clamp(p.rails * 1.3));
      });
    });

    // mattresses
    const matP = [p.matL, p.matR];
    const bagP = [p.bagL, p.bagR];
    const reveal = clamp(p.chambers / 0.35);
    const twist = 1 - ease(clamp((p.chambers - 0.35) / 0.65));
    o.mats.forEach((m: MatRefs, i: number) => {
      const side = i === 0 ? 1 : -1;
      const k = matP[i];
      const e = ease(k);
      m.g.position.set(lerp(baseX[i], side * STAGE_X, e), lerp(DECK_TOP + baseY[i], 0, e) + 2.3 * Math.sin(Math.PI * k), lerp(0, 0.5, e));
      m.headPivot.rotation.x = headEff * 0.95 * (1 - k);
      m.footPivot.rotation.x = -footEff * 0.45 * (1 - k);
      m.segs.forEach((sg: Any) => (sg.scale.y = p.inflate));
      const by = MAT_H * p.inflate + 0.05 + (1 - p.bedding) * 3.5;
      m.blankets.forEach((bl: Any) => {
        bl.position.y = by;
        this.setOpacity(bl, p.bedding);
      });
      m.pillow.position.set(0, MAT_H * p.inflate + 0.2 + (1 - p.bedding) * 4, -2.35);
      this.setOpacity(m.pillow, p.bedding);
      m.tops.forEach((tp: Any, j: number) => this.setOpacity(tp, j % 2 === 1 ? 1 - 0.82 * reveal : 1 - 0.5 * reveal));
      m.chamber.visible = reveal > 0.01;
      m.chamber.rotation.set(0, 0.12 * twist * side, 0.2 * twist * side);
      m.chamber.scale.set(1, 1 + 0.5 * twist, 1 - 0.2 * twist);
      m.chamber.position.y = 0.5 + 0.22 * twist;
      this.setOpacity(m.bag, bagP[i]);
    });

    // pump
    const pk = p.pump;
    const mount = V(leftX + PUMP_MOUNT[0], PUMP_MOUNT[1] + carryY, PUMP_MOUNT[2]);
    const floor = V(...PUMP_FLOOR);
    const pumpPos = mount.clone().lerp(floor, ease(pk));
    pumpPos.y += 1.0 * Math.sin(Math.PI * pk);
    o.pump.position.copy(pumpPos);
    o.coils.forEach((c: Any) => this.pop(c, p.hoseCoil));
    this.setOpacity(o.dryBag, p.dry);
    this.pop(o.pumpBox, p.pumpBox);

    this.scene.updateMatrixWorld(true);

    // hoses
    const conn = [p.hoseL, p.hoseR];
    const capOn = [p.capL, p.capR];
    const portW: Any[] = o.mats.map((m: MatRefs) => m.port.getWorldPosition(V()));
    o.hoses.forEach((h: Any, i: number) => {
      const start = o.pumpPorts[i].getWorldPosition(V());
      const dangle = V(start.x + (i === 0 ? 0.45 : -0.45), 0.06, start.z + 1.1);
      let end = dangle.clone().lerp(portW[i], conn[i]);
      end = end.lerp(start.clone().add(V(0, 0.25, 0.15)), p.hoseCoil);
      const approach = V(0, 0.02, 0.4).lerp(V(0, -0.3, 0.55), conn[i]);
      const p1 = start.clone().add(V(0, -0.02, 0.55));
      const p2 = V((start.x + end.x) / 2, Math.max(0.1, Math.min(start.y, end.y) - 0.08), Math.max(start.z, end.z) + 0.55 * (1 - p.hoseCoil));
      const p3 = end.clone().add(approach);
      const curve = this.setTube(h, [start, p1, p2, p3, end]);
      h.visible = p.hoseCoil < 0.97;
      o.hoseEnds[i].visible = h.visible;
      o.hoseEnds[i].position.copy(end.clone().add(V(0, 0, 0.09 * conn[i])));
      const tan = curve.getTangent(1);
      o.hoseEnds[i].lookAt(o.hoseEnds[i].position.clone().sub(tan));
      this.anchors[i === 0 ? 'hoseL' : 'hoseR'] = curve.getPoint(0.55).add(V(0, 0.45, 0));
      // caps
      const show = V(i === 0 ? 0.6 : -0.6, 3.3 + 0.12 * Math.sin(t * 2 + i), 4.4);
      const capPos = show.clone().lerp(portW[i].clone().add(V(0, 0, 0.09)), ease(capOn[i]));
      const cap = o.caps[i];
      cap.position.copy(capPos);
      const vis = Math.max(capOn[i], p.caps);
      cap.visible = vis > 0.01;
      cap.scale.setScalar(Math.max(0.001, capOn[i] > 0 ? 1 : backOut(p.caps)));
      cap.rotation.y = capOn[i] > 0.99 ? 0 : t * 1.5;
      if (i === 0) this.anchors.caps = show.clone().add(V(0.6, 0.45, 0));
    });
    this.anchors.portL = portW[0].clone().add(V(0, 0.6, 0));

    // plug + cord
    const plugged = V(4.6, 1.0, -5.42);
    const un = V(4.0, 0.15, -4.3);
    const pp = un.clone().lerp(plugged, ease(p.plug));
    pp.y += 0.4 * Math.sin(Math.PI * p.plug);
    o.plug.position.copy(pp);
    o.plug.rotation.x = (1 - p.plug) * 0.6;
    const pumpBack = pumpPos.clone().add(V(0.0, 0, -0.38));
    this.setTube(o.cord, [
      pp.clone().add(V(0, 0, 0.13)),
      V(pp.x, Math.max(0.04, pp.y - 0.5), pp.z + 0.5),
      V((pp.x + pumpBack.x) / 2 + 0.6, 0.04, (pp.z + pumpBack.z) / 2),
      V(pumpBack.x, 0.06, pumpBack.z - 0.4),
      pumpBack,
    ]);
    this.anchors.plug = pp.clone().add(V(0, 0.5, 0));

    // cables
    [0, 1].forEach((i) => {
      const sgn = i === 0 ? 1 : -1;
      const start = V(baseX[i] - sgn * 1.3, 0.58 + baseY[i], 2.4);
      const joined = V(sgn * 0.08, 0.3, 2.4);
      const hang = start.clone().add(V(-sgn * 0.35, -0.38, 0.4));
      const end = hang.clone().lerp(joined, ease(p.cables));
      const mid = start.clone().lerp(end, 0.5);
      mid.y = Math.min(start.y, end.y) - 0.1;
      this.setTube(o.cables[i], [start, start.clone().add(V(-sgn * 0.1, -0.12, 0)), mid, end]);
      o.cableEnds[i].position.copy(end);
    });

    // links
    const bagPos = V(leftX + 0.9, 0.82 + carryY, BL / 2 + 0.1);
    o.links.forEach((lk: Any, i: number) => {
      const zs = i === 0 ? -1 : 1;
      const mountL = V(0, FRAME_Y, zs * (BL / 2 + 0.03));
      const lift = mountL.clone().add(V(0, 1.9, zs * 0.5));
      const pos = mountL.clone().lerp(lift, ease(1 - p.links)).lerp(bagPos, ease(p.hw));
      lk.position.copy(pos);
      lk.rotation.y = (1 - p.links) * (1 - p.hw) * 0.4;
      const sc = 1 - 0.7 * p.hw;
      lk.scale.setScalar(sc);
      lk.visible = p.hw < 0.97;
    });
    this.anchors.links = V(0, 2.6 + (1 - p.links) * 1.2, BL / 2 + 0.3);
    o.hwBag.position.copy(bagPos);
    o.hwBag.rotation.y = 0;
    this.pop(o.hwBag, p.hw);
    this.anchors.hwBag = bagPos.clone().add(V(0, 0.6, 0));

    // people
    const idle = [V(5.0, 0, 6.4), V(-5.0, 0, 6.4)];
    const carryPos = [V(leftX, 0, 5.4), V(leftX, 0, -4.9)];
    o.people.forEach((pg: Any, i: number) => {
      pg.position.copy(idle[i].clone().lerp(carryPos[i], ease(p.carry)));
      pg.position.y = p.carry > 0.99 ? 0.04 * Math.abs(Math.sin(t * 3)) : 0;
      this.setOpacity(pg, Math.max(p.people, p.carry));
      this.anchors['person' + i] = pg.position.clone().add(V(0, 6.0, 0));
    });

    // remote kit / settings
    const rv = Math.max(p.remote, p.settings);
    this.pop(o.kit, rv);
    o.kitExtras.forEach((x: Any) => (x.visible = p.remote > 0.01));
    o.remote.position.set(0, 2.6 * p.settings, -0.6 * p.settings);
    o.remote.rotation.x = p.settings * 0.9;
    o.remote.rotation.y = p.settings * Math.sin(t) * 0.2;
    this.anchors.remote = V(-3.2, 0.9 + 2.6 * p.settings, 6.0);

    this.pop(o.supplies, p.supplies);

    // camera prop
    const prop = this.step?.prop || [3.2, 2.4, 7.8];
    o.cameraProp.position.set(prop[0], prop[1], prop[2]);
    if (this.step) o.cameraProp.lookAt(this.v(...this.step.cam.t).multiplyScalar(-1).add(o.cameraProp.position.clone().multiplyScalar(2)));
    this.pop(o.cameraProp, p.flash, 0.9);
    const fl = p.flash > 0.95 ? Math.pow(Math.max(0, Math.sin(t * 3)), 40) : 0;
    this.setOpacity(o.flash, fl);

    this.setOpacity(o.truck, p.truck);
    this.pop(o.openBox, p.openBox);

    o.wifi.visible = p.wifi > 0.01;
    o.wifi.scale.setScalar(Math.max(0.001, backOut(p.wifi)));
    o.wifiArcs.forEach((a: Any, i: number) => this.setOpacity(a, p.wifi * (0.25 + 0.75 * clamp(Math.sin(t * 3 - i * 0.9) * 0.5 + 0.5))));

    // anchors
    this.anchors.bed = V(0, 3.4, 0.5);
    this.anchors.pump = pumpPos.clone().add(V(0, 0.75 + 0.6 * p.pumpBox, 0));
    this.anchors.matL = o.mats[0].g.position.clone().add(V(0, 1.9, 0));
    this.anchors.baseL = V(leftX, 2.2 + carryY, 0);
    this.anchors.legs = V(leftX + BW / 2, 1.3, BL / 2 - 0.6);
    this.anchors.rails = V(leftX, 2.4 + (1 - p.rails) * 1.6, BL / 2 + 0.1);
    this.anchors.openBox = V(-4.2, 1.8, 6.6);

    // highlight
    const hl = this.step?.hl || [];
    const pulse = 0.18 + 0.32 * (0.5 + 0.5 * Math.sin(t * 4.5));
    Object.entries(this.groups).forEach(([key, meshes]) => {
      const on = hl.includes(key);
      meshes.forEach((me: Any) => {
        const m = me.material;
        if (!m.emissive) return;
        if (on) {
          m.emissive.setHex(PINK);
          m.emissiveIntensity = pulse;
        } else if (m.emissiveIntensity !== 0 && m.emissive.getHex() === PINK) {
          m.emissiveIntensity = 0;
        }
      });
    });
  }

  private goalCam() {
    const cam = this.step?.cam || { p: [10, 8.5, 13], t: [0, 1.4, 0] };
    const t = this.v(...cam.t);
    const off = this.v(...cam.p).sub(t);
    const aspect = this.camera.aspect || 1.6;
    const fit = aspect < 1.5 ? Math.min(1.85, 1.5 / aspect) : 1;
    const sph = new this.T.Spherical().setFromVector3(off);
    sph.theta += this.yaw;
    sph.phi = clamp(sph.phi - this.pitch, 0.15, 1.53);
    sph.radius *= fit * this.zoom;
    const p = new this.T.Vector3().setFromSpherical(sph).add(t);
    return { p, t };
  }

  private tick = () => {
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, this.clock.getDelta());
    this.time += dt;
    if (!this.step) {
      this.renderer.render(this.scene, this.camera);
      return;
    }
    if (this.playing) this.stepTime += dt;
    const s = this.step;
    const cycle = HOLD0 + s.dur + HOLD1;
    const tt = this.stepTime % cycle;
    const k = clamp((tt - HOLD0) / s.dur);
    const p = {} as P;
    (Object.keys(s.start) as (keyof P)[]).forEach((key) => {
      p[key] = lerp(s.start[key], s.end[key], k);
    });
    this.apply(p);

    const goal = this.goalCam();
    const f = 1 - Math.exp(-dt * 3.2);
    this.camPos.lerp(goal.p, f);
    this.camTgt.lerp(goal.t, f);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTgt);
    this.camera.updateMatrixWorld();

    // labels
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const lo = clamp((k - 0.12) / 0.2);
    s.labels.forEach((l: Label, i: number) => {
      const el = this.labelEls[i];
      if (!el) return;
      const pos = this.anchorPos(l.at);
      if (!pos) return;
      const v = pos.clone().project(this.camera);
      const x = (v.x * 0.5 + 0.5) * w;
      const y = (-v.y * 0.5 + 0.5) * h;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
      el.style.opacity = v.z < 1 ? String(lo) : '0';
    });

    this.renderer.render(this.scene, this.camera);
  };

  private anchorPos(a: Anchor) {
    if (Array.isArray(a)) return this.v(a[0], a[1], a[2]);
    return this.anchors[a] || null;
  }
}
