import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Sweep a strip of satin with a curved cross-section along the centre line.
function ribbon(points, width, twist, mat) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  const pos = [],
    idx = [];
  for (let i = 0; i <= 64; i++) {
    const u = i / 64,
      p = curve.getPointAt(u),
      v = curve.getTangentAt(u);
    const axis = new T.Vector3(0, 0, 1).cross(v).normalize();
    const across = new T.Vector3()
      .crossVectors(v, axis)
      .applyAxisAngle(v, twist(u));
    const normal = new T.Vector3().crossVectors(across, v);
    for (let j = 0; j <= 8; j++) {
      const q = j / 4 - 1,
        k = i * 9 + j;
      pos.push(
        ...p
          .clone()
          .addScaledVector(across, (width * q) / 2)
          .addScaledVector(normal, 0.027 * (1 - q * q))
          .toArray(),
      );
      if (i && j) idx.push(k - 10, k - 1, k, k - 10, k, k - 9);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new T.Mesh(g, mat);
}
import { lightMode } from "../core/quality.js";
import { card } from "../config.js";
export function makePresent(canvas) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  function quality() {
    const size = lightMode() ? 360 : innerWidth < 600 ? 520 : 760;
    renderer.setSize(size, size, false);
  }
  quality();
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(33, 1, 0.1, 40);
  cam.position.set(0, 3.4, 9.8);
  cam.lookAt(0, 0.18, 0);
  const root = new T.Group(),
    lid = new T.Group(),
    bow = new T.Group();
  scene.add(root);
  root.add(lid);
  lid.add(bow);
  const satin = new T.MeshStandardMaterial({
    color: card.petals ? 0xffe0cf : 0xd8e6fc,
    metalness: 0.35,
    roughness: 0.28,
    side: T.DoubleSide,
  });
  const blue = new T.MeshStandardMaterial({
    color: card.petals ? 0xac2756 : 0x174475,
    metalness: 0.24,
    roughness: 0.36,
  });
  const silver = new T.MeshStandardMaterial({
    color: card.petals ? 0xffbd8f : 0xbad5ef,
    metalness: 0.52,
    roughness: 0.23,
  });
  function solid(parent, g, m, x, y, z) {
    const part = new T.Mesh(g, m);
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }
  const box = (p, w, h, d, m, x, y, z, r = 0.035) =>
    solid(p, new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z);
  for (const s of [-1, 1]) {
    box(root, 3, 2.25, 0.1, blue, 0, -0.34, 1.45 * s);
    box(root, 0.1, 2.25, 2.85, blue, 1.45 * s, -0.34, 0);
    box(root, 0.43, 2.26, 0.035, satin, 0, -0.34, 1.506 * s);
    box(root, 0.035, 2.26, 0.43, satin, 1.506 * s, -0.34, 0);
    box(lid, 0.046, 0.5, 0.45, satin, 1.585 * s, 0, 0);
    box(lid, 0.45, 0.5, 0.046, satin, 0, 0, 1.585 * s);
    const loop = ribbon(
      [
        [0.02, 0.38, 0],
        [0.48 * s, 0.89, -0.12],
        [1.1 * s, 1.02, -0.09],
        [1.24 * s, 0.65, 0.04],
        [0.84 * s, 0.44, 0.1],
        [0, 0.42, 0.03],
      ],
      0.42,
      (t) => s * (0.34 + 1.1 * t),
      satin,
    );
    loop.rotation.y = s < 0 ? -0.1 : 0.26;
    bow.add(loop);
    bow.add(
      ribbon(
        [
          [0, 0.36, 0],
          [0.62 * s, 0.49, 0.43],
          [1.04 * s, 0.32, 1.14],
          [1.2 * s, 0.22, 1.58],
          [1.17 * s, -0.23, 1.72],
          [1.08 * s, -0.63, 1.88],
        ],
        0.35,
        (t) => s * (1.25 - 0.92 * t),
        satin,
      ),
    );
  }
  box(root, 2.97, 0.12, 2.97, blue, 0, -1.4, 0);
  box(lid, 3.17, 0.49, 3.17, blue, 0, 0, 0, 0.055);
  box(lid, 3.16, 0.028, 3.16, silver, 0, -0.21, 0);
  box(lid, 0.45, 0.034, 3.19, satin, 0, 0.25, 0);
  box(lid, 3.19, 0.035, 0.45, satin, 0, 0.251, 0);
  box(bow, 0.45, 0.37, 0.48, satin, 0, 0.46, 0.04, 0.13);
  const ice = new T.MeshStandardMaterial({
    color: card.petals ? 0xff8393 : 0x85bae3,
    metalness: 0.28,
    roughness: 0.18,
    flatShading: true,
    transparent: true,
    opacity: 0.72,
  });
  solid(root, new T.CylinderGeometry(2.34, 2.41, 0.3, 48), ice, 0, -1.62, 0);
  solid(
    root,
    new T.CylinderGeometry(2.36, 2.36, 0.045, 48),
    silver,
    0,
    -1.48,
    0,
  );
  const glow = new T.PointLight(0xbfeaff, 0, 5);
  glow.position.y = 1;
  root.add(glow);
  scene.add(new T.HemisphereLight(0xf5fbff, 0xa7cbfd, 1.55));
  for (const [x, y, z, l] of [
    [3, 6, 4, 2.3],
    [-5, 1, 2, 1.45],
    [1, 4, -5, 3],
  ]) {
    const light = new T.DirectionalLight(0xe3f3ff, l);
    light.position.set(x, y, z);
    scene.add(light);
  }
  function draw(yaw, u) {
    root.rotation.y = yaw;
    lid.position.y = 0.965 + 3.3 * u * u;
    lid.rotation.z = -u * 0.45;
    bow.scale.set(1 + 0.24 * u, 1 + u, 1);
    bow.position.y = u * 0.6;
    glow.intensity = 10 * u;
    renderer.render(scene, cam);
  }
  return {
    draw,
    quality,
    dispose() {
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      renderer.dispose();
    },
  };
}
