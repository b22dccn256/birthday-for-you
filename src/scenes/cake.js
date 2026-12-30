import * as T from "three";
import { card } from "../config.js";
import { lightMode } from "../core/quality.js";

// One clock keeps the wicks, light and smoke in step with the scene.
export const wish = { started: null, out: [1520, 2020, 2520] };
function ease(n) {
  const x = Math.max(0, Math.min(1, n));
  return x * x * (3 - 2 * x);
}
export function init() {
  const view = document.querySelector("#cake"),
    reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 80);
  cam.position.set(0, 4.2, 14);
  cam.lookAt(0, 0, 0);
  const renderer = new T.WebGLRenderer({
    canvas: view,
    antialias: true,
    alpha: true,
  });
  function quality() {
    const light = lightMode();
    renderer.setPixelRatio(
      light ? 1 : Math.min(devicePixelRatio, innerWidth < 650 ? 1 : 1.25),
    );
    const size = light ? 416 : 640;
    renderer.setSize(size, size, false);
    renderer.shadowMap.enabled = !light;
  }
  quality();
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const group = new T.Group();
  scene.add(group);
  const cake = card.tokens.cake;
  const white = 0xfffaf6,
    blue = cake.accent,
    pink = 0xff9eb7,
    dark = cake.dark,
    gold = 0xffbd38;
  const sphere = new T.SphereGeometry(1, 20, 14);
  const materials = new Map();
  function mesh(geo, c, x, y, z, parent = group) {
    if (!materials.has(c))
      materials.set(
        c,
        new T.MeshStandardMaterial({ color: c, roughness: 0.34 }),
      );
    const obj = new T.Mesh(geo, materials.get(c));
    obj.position.set(x, y, z);
    obj.castShadow = obj.receiveShadow = true;
    parent.add(obj);
    return obj;
  }
  function ball(c, x, y, z, a, b = a, d = a, p) {
    const o = mesh(sphere, c, x, y, z, p);
    o.scale.set(a, b, d);
    return o;
  }
  function round(c, y, r, h, e) {
    const points = [];
    for (let j = 0; j < 2; j++)
      for (let i = 0; i <= 12; i++) {
        const t = ((j - 1 + i / 12) * Math.PI) / 2;
        points.push(
          new T.Vector2(
            r - e + e * Math.cos(t),
            (j - 0.5) * (h - 2 * e) + e * Math.sin(t),
          ),
        );
      }
    points.unshift(new T.Vector2(0, -h / 2));
    points.push(new T.Vector2(0, h / 2));
    return mesh(new T.LatheGeometry(points, 96), c, 0, y, 0);
  }
  round(cake.base, -2.02, 2.54, 0.13, 0.06);
  round(0xe6edf7, -1.94, 2.5, 0.12, 0.055);
  round(0xfffaf6, -0.77, 1.96, 2.28, 0.1);
  function ring(n, r, f) {
    for (let i = 0; i < n; i++) {
      let t = (2 * Math.PI * i) / n;
      f(r * Math.sin(t), r * Math.cos(t), i, t);
    }
  }
  ring(88, 1.923, (x, z) => ball(0xfafcff, x, -0.77, z, 0.084, 1.126, 0.084));
  round(cake.ribbon, -1.42, 2.015, 0.32, 0.015);
  for (const y of [-1.57, -1.27]) round(cake.decoration, y, 2.02, 0.024, 0.01);
  round(0xfafcff, 0.32, 1.995, 0.14, 0.069);
  ring(75, 1.88, (x, z) => ball(0xfff9ee, x, 0.4, z, 0.082));
  for (let i = 0; i < 30; i++) {
    const t = 1.1 + i * 0.126,
      r = 1.48 + 0.19 * Math.sin(i * 4),
      x = r * Math.sin(t),
      z = r * Math.cos(t);
    const rad = 0.113 + (0.062 * (1 + Math.cos(i * 2.4))) / 2;
    if (i % 4 === 0) {
      const leaf = ball(0x527669, x, 0.5, z, 0.095, 0.045, 0.32);
      leaf.rotation.order = "YXZ";
      leaf.rotation.y = t + 0.55;
      leaf.rotation.x = -0.48;
    } else {
      const berry = i % 2 ? cake.berry : cake.berryAlt;
      ball(berry, x, 0.4 + rad, z, rad);
      ball(cake.berryTip, x, 0.395 + 2 * rad, z, 0.045, 0.014, 0.045);
    }
    if (i % 3 === 0)
      ball(0xdbe9ff, x * 0.79, 0.46, z * 0.79, 0.076).material.metalness = 0.48;
  }
  const gleam = document.createElement("canvas");
  gleam.width = gleam.height = 128;
  const gc = gleam.getContext("2d"),
    ramp = gc.createRadialGradient(64, 64, 1, 64, 64, 64);
  ramp.addColorStop(0, "#ffffeaff");
  ramp.addColorStop(0.2, "#ffd99b8f");
  ramp.addColorStop(0.55, "#ffad4426");
  ramp.addColorStop(1, "#ff990000");
  gc.fillStyle = ramp;
  gc.fillRect(0, 0, 128, 128);
  const flareMat = new T.SpriteMaterial({
    map: new T.CanvasTexture(gleam),
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const sparkles = [];
  const flames = [];
  for (const [x, z, h] of [
    [-0.79, -0.3, 1.77],
    [0.05, 0.1, 2.21],
    [0.87, -0.23, 1.49],
  ]) {
    const shaft = mesh(
      new T.CylinderGeometry(0.042, 0.047, h, 24),
      cake.candle,
      x,
      0.38 + h / 2,
      z,
    );
    shaft.material.metalness = 0.32;
    mesh(new T.CylinderGeometry(0.01, 0.01, 0.11), dark, x, h + 0.42, z);
    const fire = ball(0xffad38, x, h + 0.62, z, 0.083, 0.18, 0.083);
    fire.material.emissive.setHex(0xff6800);
    flames.push(fire);
    const core = ball(0xffeca2, x, h + 0.59, z + 0.045, 0.051, 0.111, 0.055);
    core.material.emissive.setHex(0xffcb70);
    flames.push(core);
    const light = new T.PointLight(0xff9922, 1.25, 2.25);
    light.position.set(x, h + 0.53, z);
    group.add(light);
    flames.push(light);
    const sprite = new T.Sprite(flareMat);
    sprite.position.copy(light.position);
    sprite.scale.setScalar(1.53);
    group.add(sprite);
    sparkles.push(sprite);
  }
  const ambient = new T.HemisphereLight(0xf6fbff, 0x86aed2, 1.45);
  scene.add(ambient);
  const sun = new T.DirectionalLight(0xfff5e8, 1.95);
  sun.position.set(-4, 7, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.019;
  scene.add(sun);
  const rim = new T.DirectionalLight(0xeafaff, 2.2);
  rim.position.set(3, 4, -4);
  scene.add(rim);

  const ice = mesh(
    new T.CylinderGeometry(2.55, 2.78, 0.54, 32),
    cake.ice,
    0,
    -2.39,
    0,
  );
  ice.material.flatShading = true;
  ice.material.roughness = 0.13;
  ice.material.metalness = 0.21;
  ice.material.transparent = true;
  ice.material.opacity = 0.8;
  const flake = new T.BufferGeometry(),
    points = [];
  const arms = cake.motif === "flower" ? 5 : 6;
  for (let k = 0; k < arms; k++) {
    const a = (k * 2 * Math.PI) / arms,
      v = (x, y) => [
        Math.sin(a) * x + Math.cos(a) * y,
        Math.cos(a) * x - Math.sin(a) * y,
        0,
      ];
    if (cake.motif === "flower") {
      for (const sign of [-1, 1]) {
        const tip = v(0.112, 0),
          side = v(0.076, 0.041 * sign);
        points.push(0, 0, 0, ...side, ...side, ...tip);
      }
      continue;
    }
    points.push(0, 0, 0, ...v(0.115, 0));
    for (const sign of [-1, 1])
      points.push(...v(0.053, 0), ...v(0.09, 0.04 * sign));
  }
  flake.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  const lineMat = new T.LineBasicMaterial({ color: 0xf2faff });
  ring(18, 2.027, (x, z, i, t) => {
    const motif = new T.LineSegments(flake, lineMat);
    motif.position.set(x, -1.42, z);
    motif.rotation.y = t;
    group.add(motif);
  });
  const prism = new T.OctahedronGeometry(0.12);

  ring(32, 2.65, (x, z, i, t) => {
    const edge = mesh(prism, 0xe7faff, x, -2.4, z);
    edge.scale.y = 2.2;
    edge.rotation.y = t;
  });
  let drag = null,
    angle = 0,
    last = 0;
  view.onpointerdown = (e) => {
    drag = e.clientX;
    view.setPointerCapture(e.pointerId);
  };
  view.onpointermove = (e) => {
    if (drag !== null) {
      angle += (e.clientX - drag) * 0.012;
      drag = e.clientX;
      draw(performance.now());
    }
  };
  view.onlostpointercapture = () => (drag = null);
  view.onkeydown = (e) => {
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      angle += e.key === "ArrowLeft" ? -0.25 : 0.25;
      draw(performance.now());
    }
  };

  const world = new T.Vector3();
  function draw(t) {
    const elapsed = wish.started === null ? 0 : Math.max(0, t - wish.started);
    const progress = ease(elapsed / 3150);
    cam.zoom = 1 + 0.07 * ease(elapsed / 4100);
    cam.updateProjectionMatrix();
    sun.intensity = 1.95 - progress * 1.33;
    ambient.intensity = 1.45 - progress * 0.81;
    rim.intensity = 2.2 + progress * 0.66;

    group.rotation.y = angle + (reduce ? 0 : 0.105 * Math.sin(t * 0.0008));
    group.position.y = 0;
    for (const [j, glow] of sparkles.entries()) {
      const [fire, core, light] = flames.slice(3 * j, 3 * j + 3);
      const tail = wish.out[j] - elapsed;
      const strength = ease(tail / 430);
      const lean = ease(1 - tail / 680) * (0.82 + 0.11 * Math.sin(t * 0.029));
      const flicker = reduce
        ? 0
        : 0.018 * Math.sin(t * 0.009 + fire.position.x);
      for (const flame of [fire, core]) {
        const inner = flame === core;
        const height = ((inner ? 0.105 : 0.18) + flicker) * strength;
        flame.visible = strength > 0;
        flame.scale.set(
          (inner ? 0.051 : 0.083) * strength,
          height,
          (inner ? 0.055 : 0.083) * strength,
        );
        flame.rotation.z = -lean;
        flame.position.x = light.position.x + Math.sin(lean) * height * 0.65;
        flame.position.y =
          light.position.y - 0.05 + Math.cos(lean) * height * 0.8;
      }
      // A zero-intensity light keeps Three's light count (and shader) stable.
      light.intensity = 1.25 * strength;
      glow.visible = strength > 0;
      glow.scale.setScalar(1.53 * strength);
      if (wish.started !== null) {
        light.getWorldPosition(world).project(cam);
        view.dataset["x" + j] = 50 + world.x * 50;
        view.dataset["y" + j] = 50 - world.y * 50;
      }
    }
    renderer.render(scene, cam);
  }
  draw(0);
  const events = new AbortController();
  const { signal } = events;
  document.addEventListener(
    "qualitychange",
    () => {
      quality();
      if (!view.closest("section").hidden) draw(performance.now());
    },
    { signal },
  );
  document.body.classList.add("ready");

  const observer = new MutationObserver(() => {
    if (!view.closest("section").hidden) draw(performance.now());
  });
  observer.observe(document.body, {
    attributes: true,
    attributeFilter: ["data-extinguished"],
  });
  const active = () => {
    if (reduce) {
      if (!view.closest("section").hidden && !document.hidden)
        draw(performance.now());
      return;
    }
    renderer.setAnimationLoop(
      view.closest("section").hidden || document.hidden
        ? null
        : (t) => {
            if (t - last >= (lightMode() || innerWidth < 650 ? 31 : 16)) {
              draw(t);
              last = t;
            }
          },
    );
  };
  view.addEventListener(
    "webglcontextlost",
    () => document.body.classList.remove("ready"),
    { signal },
  );
  view.addEventListener(
    "webglcontextrestored",
    () => {
      document.body.classList.add("ready");
      draw(performance.now());
    },
    { signal },
  );
  const pause = () => renderer.setAnimationLoop(null);
  return {
    enter: active,
    pause,
    resume: active,
    exit: pause,
    dispose() {
      pause();
      events.abort();
      observer.disconnect();
      view.onpointerdown =
        view.onpointermove =
        view.onlostpointercapture =
        view.onkeydown =
          null;
      const resources = new Set();
      scene.traverse((o) => {
        if (o.geometry) resources.add(o.geometry);
        if (o.material) {
          resources.add(o.material);
          if (o.material.map) resources.add(o.material.map);
        }
      });
      for (const resource of resources) resource.dispose();
      renderer.dispose();
    },
  };
}
