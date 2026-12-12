import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/* ------------------------------------------------------------------
 * Procedural molar: displaced sphere crown + two lathe roots.
 * ------------------------------------------------------------------ */
function buildCrownGeometry() {
  const geo = new THREE.SphereGeometry(1, 160, 160);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const cusps = [
    [0.42, 0.38], [-0.42, 0.38], [0.42, -0.36], [-0.42, -0.36],
  ];

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    let { x, y, z } = v;

    // body proportions
    x *= 1.0;
    z *= 0.88;
    y *= y > 0 ? 0.72 : 0.62;

    // flatten the occlusal surface and add cusps
    if (y > 0) {
      const top = Math.max(0, v.y); // 0..1 on the original sphere
      let bump = 0;
      for (const [cx, cz] of cusps) {
        const d2 = (x - cx) ** 2 + (z - cz) ** 2;
        bump += 0.2 * Math.exp(-d2 / 0.07);
      }
      // central fissure groove
      const groove = 0.14 * Math.exp(-(x * x) / 0.012) * Math.exp(-(z * z) / 0.35)
                   + 0.08 * Math.exp(-(z * z) / 0.01) * Math.exp(-(x * x) / 0.3);
      y = y * 0.78 + (bump - groove) * Math.pow(top, 2.2);
    }

    // subtle waist at the cemento-enamel junction
    const waist = 1 - 0.1 * Math.exp(-((y + 0.25) ** 2) / 0.04);
    x *= waist;
    z *= waist;

    pos.setXYZ(i, x, y, z);
  }
  geo.deleteAttribute("normal");
  geo.deleteAttribute("uv");
  const merged = mergeVertices(geo);
  merged.computeVertexNormals();
  return merged;
}

function buildRootGeometry() {
  const pts = [];
  const len = 1.55;
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 top -> 1 tip
    const r = 0.36 * Math.pow(1 - t, 0.75) + 0.02;
    pts.push(new THREE.Vector2(t === 1 ? 0 : r, -t * len));
  }
  pts.unshift(new THREE.Vector2(0, 0.001));
  const geo = new THREE.LatheGeometry(pts, 64);
  geo.computeVertexNormals();
  return geo;
}

export class ToothScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.mouse = new THREE.Vector2();
    this.mouseEased = new THREE.Vector2();
    this.timer = new THREE.Timer();

    // values tweened by GSAP from scroll
    this.state = {
      x: 1.5, y: -0.1, scale: 1, spin: 0, tilt: 0,
      scan: 0, wire: 0, tint: 0, glow: 0, explode: 0, ring: 1, opacity: 1,
    };

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.localClippingEnabled = true;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    this.camera.position.set(0, 0, 7);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    this.#lights();
    this.#tooth();
    this.#halo();
    this.#bubbles();
    this.#particles();

    this.resize();
    window.addEventListener("resize", () => this.resize());
    window.addEventListener("pointermove", (e) => {
      this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    });

    this.renderer.setAnimationLoop(() => this.render());
  }

  #lights() {
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(3, 4, 5);
    const rim = new THREE.DirectionalLight(0x9fffe0, 3);
    rim.position.set(-4, 1, -3);
    const fill = new THREE.DirectionalLight(0xc8b8ff, 1.6);
    fill.position.set(-3, -3, 4);
    this.scene.add(key, rim, fill, new THREE.AmbientLight(0xffffff, 0.3));
  }

  #tooth() {
    this.pivot = new THREE.Group(); // scroll-driven transform
    this.tooth = new THREE.Group(); // idle + mouse motion
    this.pivot.add(this.tooth);
    this.scene.add(this.pivot);

    this.enamel = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.14,
      metalness: 0.0,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      sheen: 1,
      sheenColor: new THREE.Color(0xbff8ff),
      sheenRoughness: 0.4,
      iridescence: 0.55,
      iridescenceIOR: 1.4,
      iridescenceThicknessMinimum: 200,
      iridescenceThicknessMaximum: 600,
      emissive: new THREE.Color(0x5ff2c9),
      emissiveIntensity: 0,
    });

    this.scanPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
    this.wireMat = new THREE.MeshBasicMaterial({
      color: 0x14c995, wireframe: true, transparent: true, opacity: 0,
      clippingPlanes: [this.scanPlane],
    });

    const crownGeo = buildCrownGeometry();
    const rootGeo = buildRootGeometry();

    this.crown = new THREE.Mesh(crownGeo, this.enamel);
    this.crownWire = new THREE.Mesh(crownGeo, this.wireMat);
    this.crownWire.scale.setScalar(1.004);

    this.roots = [];
    [-1, 1].forEach((side) => {
      const r = new THREE.Mesh(rootGeo, this.enamel);
      r.position.set(side * 0.4, -0.18, 0);
      r.rotation.z = side * 0.13;
      r.userData.side = side;
      const w = new THREE.Mesh(rootGeo, this.wireMat);
      w.scale.setScalar(1.006);
      r.add(w);
      this.roots.push(r);
    });

    this.tooth.add(this.crown, this.crownWire, ...this.roots);
    this.tooth.position.y = 0.35;

    // scanning ring
    this.scanRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.25, 0.008, 8, 128),
      new THREE.MeshBasicMaterial({ color: 0x14c995, transparent: true, opacity: 0 })
    );
    this.scanRing.rotation.x = Math.PI / 2;
    this.tooth.add(this.scanRing);
  }

  #halo() {
    this.halo = new THREE.Group();
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0x0c0e12, roughness: 0.25, metalness: 0.9, clearcoat: 1,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.018, 16, 200), mat);
    ring.rotation.x = Math.PI / 2.3;
    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(2.2, 0.006, 8, 200),
      new THREE.MeshBasicMaterial({ color: 0x0c0e12, transparent: true, opacity: 0.35 })
    );
    ring2.rotation.set(Math.PI / 1.8, 0.4, 0);

    // little satellite pearls on the ring
    const pearlMat = new THREE.MeshPhysicalMaterial({ color: 0x5ff2c9, roughness: 0.1, clearcoat: 1, emissive: 0x5ff2c9, emissiveIntensity: 0.25 });
    this.pearls = [];
    for (let i = 0; i < 3; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.07, 32, 32), pearlMat);
      p.userData.offset = (i / 3) * Math.PI * 2;
      this.pearls.push(p);
      ring.add(p);
    }
    this.ring = ring;
    this.halo.add(ring, ring2);
    this.pivot.add(this.halo);
  }

  #bubbles() {
    this.bubbles = [];
    const colors = [0x5ff2c9, 0xb8a6ff, 0xffc9a8, 0xffffff, 0xb8a6ff, 0x5ff2c9];
    const geo = new THREE.IcosahedronGeometry(1, 20);
    colors.forEach((c, i) => {
      const mat = new THREE.MeshPhysicalMaterial({
        color: c, roughness: 0.05, transmission: 0.9, thickness: 1.2, ior: 1.35,
        clearcoat: 1, iridescence: 0.4, transparent: true,
      });
      const m = new THREE.Mesh(geo, mat);
      const s = 0.12 + Math.random() * 0.25;
      m.scale.setScalar(s);
      m.userData = {
        base: new THREE.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 5, -1 - Math.random() * 3),
        speed: 0.2 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2,
        depth: 0.5 + i * 0.25,
      };
      this.bubbles.push(m);
      this.scene.add(m);
    });
  }

  #particles() {
    const count = 500;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 16;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 12;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const sprite = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const g = c.getContext("2d");
      const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grd.addColorStop(0, "rgba(255,255,255,1)");
      grd.addColorStop(0.3, "rgba(255,255,255,.6)");
      grd.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grd;
      g.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })();
    this.particles = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ size: 0.06, map: sprite, color: 0x6a6f7a, transparent: true, opacity: 0.55, depthWrite: false })
    );
    this.scene.add(this.particles);
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // pull back on portrait screens so the tooth fits
    this.camera.position.z = w / h < 1 ? 10 : 7;
    this.camera.updateProjectionMatrix();
    this.isMobile = w < 860;
  }

  render() {
    this.timer.update();
    const t = this.timer.getElapsed();
    const s = this.state;

    this.mouseEased.lerp(this.mouse, 0.05);

    // scroll-driven pivot (x is in "screen-half" units scaled to viewport width)
    const halfW = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.position.z * this.camera.aspect;
    const xFactor = this.isMobile ? 0 : halfW / 3.4;
    this.pivot.position.x = s.x * xFactor;
    this.pivot.position.y = s.y + (this.isMobile ? 0.3 : 0);
    this.pivot.scale.setScalar(s.scale * (this.isMobile ? 0.85 : 1));
    this.pivot.rotation.y = s.spin;
    this.pivot.rotation.z = s.tilt;

    // idle float + mouse follow
    this.tooth.position.y = 0.35 + Math.sin(t * 1.1) * 0.08;
    this.tooth.rotation.y = t * 0.25 + this.mouseEased.x * 0.6;
    this.tooth.rotation.x = -this.mouseEased.y * 0.35 + 0.15;

    // exploded view
    this.roots.forEach((r) => {
      r.position.y = -0.18 - s.explode * 0.55;
      r.position.x = r.userData.side * (0.4 + s.explode * 0.25);
      r.rotation.z = r.userData.side * (0.13 + s.explode * 0.25);
    });

    // scan
    const scanY = 1.0 - s.scan * 2.9; // sweeps top -> root tips (local)
    this.scanRing.position.y = scanY;
    this.scanRing.material.opacity = s.wire * (s.scan > 0 && s.scan < 1 ? 1 : 0.0);
    const ringScale = 0.6 + 0.6 * Math.exp(-((scanY - 0.1) ** 2) / 0.5);
    this.scanRing.scale.setScalar(ringScale);
    // update clipping plane in world space: keep wireframe above the scan line
    const worldY = new THREE.Vector3(0, scanY, 0).applyMatrix4(this.tooth.matrixWorld).y;
    this.scanPlane.set(new THREE.Vector3(0, 1, 0), -worldY);
    this.wireMat.opacity = s.wire * 0.55;

    // tint / glow
    const tint = this.enamel.color;
    tint.setRGB(1, 1, 1).lerp(new THREE.Color(0xd9ceff), s.tint);
    this.enamel.emissiveIntensity = s.glow * (0.35 + Math.sin(t * 3) * 0.08);
    this.enamel.opacity = s.opacity;

    // halo
    this.halo.rotation.y = -t * 0.2;
    this.halo.rotation.x = Math.sin(t * 0.5) * 0.1;
    this.halo.scale.setScalar(s.ring);
    this.halo.visible = s.ring > 0.01;
    this.pearls.forEach((p) => {
      const a = t * 0.6 + p.userData.offset;
      p.position.set(Math.cos(a) * 1.9, Math.sin(a) * 1.9, 0);
    });

    // bubbles drift with parallax
    const scrollY = window.scrollY || 0;
    this.bubbles.forEach((b) => {
      const { base, speed, phase, depth } = b.userData;
      b.position.set(
        base.x + Math.sin(t * speed + phase) * 0.4 + this.mouseEased.x * depth * 0.3,
        base.y + Math.cos(t * speed * 0.8 + phase) * 0.4 + ((scrollY * 0.0012 * depth) % 8) - this.mouseEased.y * depth * 0.2,
        base.z
      );
      if (b.position.y > 4.5) b.position.y -= 9;
      b.rotation.x = t * speed;
    });

    this.particles.rotation.y = t * 0.02 + this.mouseEased.x * 0.05;
    this.particles.position.y = (scrollY * 0.0008) % 4;

    this.renderer.render(this.scene, this.camera);
  }
}
