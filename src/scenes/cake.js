import * as T from "three";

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
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(640, 640, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const group = new T.Group();
  scene.add(group);
  const white = 0xfffaf6,
    blue = 0x438dff,
    pink = 0xff9eb7,
    dark = 0x162c60,
    gold = 0xffbd38;
  const sphere = new T.SphereGeometry(1, 36, 24);
  function mesh(geo, c, x, y, z, parent = group) {
    const obj = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ color: c, roughness: 0.39 }),
    );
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
  round(0x345378, -2.02, 2.54, 0.13, 0.06);
  round(0xe6edf7, -1.94, 2.5, 0.12, 0.055);
  round(0xfff5df, -0.77, 1.96, 2.28, 0.1);
  function ring(n, r, f) {
    for (let i = 0; i < n; i++) {
      let t = (2 * Math.PI * i) / n;
      f(r * Math.sin(t), r * Math.cos(t), i, t);
    }
  }
  ring(88, 1.923, (x, z) => ball(0xfff8eb, x, -0.77, z, 0.084, 1.126, 0.084));
  round(0x183b67, -1.42, 2.015, 0.32, 0.015);
  for (const y of [-1.57, -1.27]) round(0xc79853, y, 2.02, 0.024, 0.01);
  round(0xfff8eb, 0.32, 1.995, 0.14, 0.069);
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
      ball(i % 2 ? 0x172e53 : 0x314b77, x, 0.4 + rad, z, rad);
      ball(0x112543, x, 0.395 + 2 * rad, z, 0.045, 0.014, 0.045);
    }
    if (i % 3 === 0)
      ball(0xd8a65c, x * 0.79, 0.46, z * 0.79, 0.076).material.metalness = 0.48;
  }
  const flames = [];
  for (const [x, z, h] of [
    [-0.79, -0.3, 1.77],
    [0.05, 0.1, 2.21],
    [0.87, -0.23, 1.49],
  ]) {
    const shaft = mesh(
      new T.CylinderGeometry(0.042, 0.047, h, 24),
      0xe5ae60,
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
  }
  scene.add(new T.HemisphereLight(0xfffaff, 0x9bb1cf, 1.32));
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
    0xb4d9f3,
    0,
    -2.39,
    0,
  );
  ice.material.flatShading = true;
  ice.material.roughness = 0.13;
  ice.material.metalness = 0.35;
  ring(32, 2.65, (x, z, i, t) => {
    const edge = mesh(new T.OctahedronGeometry(0.12), 0xe7faff, x, -2.4, z);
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
  function draw(t) {
    group.rotation.y = angle + (reduce ? 0 : 0.105 * Math.sin(t * 0.0008));
    group.position.y = reduce ? 0 : 0.05 * Math.sin(t * 0.0017);
    for (const [i, f] of flames.entries()) {
      f.visible =
        Math.floor(i / 3) >= Number(document.body.dataset.extinguished || 0);
      if (f.isMesh && !reduce)
        f.scale.y =
          (f.scale.x < 0.07 ? 0.105 : 0.18) +
          0.018 * Math.sin(t * 0.009 + f.position.x);
    }
    renderer.render(scene, cam);
  }
  draw(0);
  document.body.classList.add("ready");

  new MutationObserver(() => draw(performance.now())).observe(document.body, {
    attributes: true,
    attributeFilter: ["data-extinguished"],
  });
  const active = () => {
    if (reduce) return;
    renderer.setAnimationLoop(
      view.closest("section").hidden
        ? null
        : (t) => {
            if (t - last > 35) {
              draw(t);
              last = t;
            }
          },
    );
  };
  new MutationObserver(active).observe(view.closest("section"), {
    attributes: true,
    attributeFilter: ["hidden"],
  });
  active();
}
