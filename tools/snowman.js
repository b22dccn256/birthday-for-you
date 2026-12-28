import * as T from "three";

// The square viewport is 1000 design units. A separate foreground layer
// lets the thumbs wrap over a live, selectable photograph.
const scene = new T.Scene();
const camera = new T.OrthographicCamera(-500, 500, 500, -500, 1, 4000);
camera.position.z = 2100;
const renderer = new T.WebGLRenderer({
  alpha: true,
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.setSize(1080, 1080, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const navy = 0x203f65,
  knit = 0x305785,
  white = 0xf1f8ff,
  charcoal = 0x172133,
  yarn = 0xe2efff;
const shape = new T.SphereGeometry(1, 48, 32);
const fabrics = new Map();
function put(parent, obj, x, y, z) {
  obj.position.set(x, -y, z);
  parent.add(obj);
  return obj;
}
function piece(parent, geometry, color, x, y, z) {
  if (!fabrics.has(color))
    fabrics.set(
      color,
      new T.MeshStandardMaterial({
        color,
        roughness: color === charcoal ? 0.32 : 0.84,
      }),
    );
  const obj = new T.Mesh(geometry, fabrics.get(color));
  obj.castShadow = obj.receiveShadow = true;
  return put(parent, obj, x, y, z);
}
function oval(parent, color, x, y, z, w, h = w, d = w) {
  const o = piece(parent, shape, color, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
function thread(parent, color, points, r) {
  const path = new T.CatmullRomCurve3(
    points.map(([x, y, z]) => new T.Vector3(x, -y, z)),
  );
  return piece(parent, new T.TubeGeometry(path, 20, r, 10), color, 0, 0, 0);
}
const body = new T.Group(),
  hands = new T.Group();
body.position.y = hands.position.y = 500;
scene.add(body, hands);
oval(body, white, 0, 678, 0, 346, 312, 280);
const head = put(body, new T.Group(), 0, 261, 0);
head.rotation.z = 0.108;
oval(head, white, 0, 0, 0, 144, 129, 132);
for (const s of [-1, 1]) {
  oval(head, charcoal, s * 50, -7, 124, 11.5, 13, 10);
  oval(head, 0xffffff, s * 50 - 3, -11, 133, 2.8);
  oval(head, 0xf9b9ae, s * 82, 27, 106, 20, 10, 4).rotation.y = s * 0.62;
}
for (let i = -2; i <= 2; i++)
  oval(head, charcoal, i * 18, 57 - 4.5 * i * i, 119, 4.5);
const nose = piece(
  head,
  new T.ConeGeometry(17, 72, 44),
  0xff862a,
  -14,
  14,
  158,
);
nose.rotation.x = 1.58;
nose.rotation.z = 0.44;
// Knitted hat and rolled cuff
oval(head, navy, 0, -104, -5, 137, 103, 131);
for (let i = 0; i < 64; i++) {
  const a = (Math.PI * i) / 32;
  oval(head, knit, 132 * Math.sin(a), -84, 128 * Math.cos(a), 10.8, 23, 10.8);
}
oval(head, white, 0, -214, 0, 28);
for (let i = 0; i < 72; i++) {
  const a = i * 2.4,
    y = i / 36 - 1,
    r = Math.sqrt(1 - y * y) * 27;
  oval(head, white, r * Math.cos(a), -214 + 27 * y, r * Math.sin(a), 7.7);
}
function stitch(parent, x, y, z, r) {
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const pt = (u, v) => [
      x + r * (u * Math.cos(a) - v * Math.sin(a)),
      y + r * (u * Math.sin(a) + v * Math.cos(a)),
      z,
    ];
    thread(parent, yarn, [pt(0, 0), pt(0.5, 0), pt(1, 0)], 1.55);
    thread(parent, yarn, [pt(0.76, 0.21), pt(0.54, 0), pt(0.76, -0.21)], 1.4);
  }
}
stitch(head, 0, -141, 122, 24);
oval(body, navy, 0, 375, 30, 163, 31, 150).rotation.z = -0.04;
oval(body, knit, 0, 360, 37, 154, 19, 145).rotation.z = -0.04;
// Curved branches disappear behind the mitten cuffs.
for (const s of [-1, 1]) {
  thread(
    body,
    0x694436,
    [
      [s * 258, 743, 40],
      [s * 373, 706, 175],
      [s * 397, 661 + s * 10, 212],
      [s * 354, 610 + s * 12, 245],
    ],
    14,
  );
  oval(body, white, s * 221, 934, 192, 76, 52, 85).rotation.z = -s * 0.09;
  const hand = put(hands, new T.Group(), s * 330, 595, 320);
  hand.rotation.z = s * 0.67;
  oval(hand, knit, 0, 43, 0, 48, 24, 45);
  for (let i = 0; i < 32; i++) {
    const a = (Math.PI * i) / 16;
    oval(hand, knit, 44 * Math.cos(a), 46, 41 * Math.sin(a), 5.6, 19, 5.6);
  }
  oval(hand, yarn, 0, 32, 0, 48, 5, 46);
  oval(hand, navy, 0, -15, 3, 56, 67, 52);
  oval(hand, navy, -s * 45, 5, 26, 25, 39, 27).rotation.z = s * 0.35;
  stitch(hand, 0, -17, 55, 19);
}
scene.add(new T.HemisphereLight(0xf9fbff, 0x97b6db, 1.65));
const sun = put(scene, new T.DirectionalLight(0xfff6e8, 2.1), -600, -920, 880);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -720,
  right: 720,
  top: 720,
  bottom: -720,
  near: 100,
  far: 2400,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 1.5;
put(scene, new T.DirectionalLight(0xe2f4ff, 2.05), 520, -300, -560);
window.renderLayer = (front) => {
  body.visible = !front;
  hands.visible = front;
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL().split(",")[1];
};
