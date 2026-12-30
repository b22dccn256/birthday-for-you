import * as THREE from "three";

// Cut each branch as a tapered six-sided prism. Duplicate vertices per
// triangle so pavilion, crown and narrow polished edges stay optically distinct.
function cutSnowflake() {
  const vertices = [];
  const point = (a, r, z = 0) => [Math.sin(a) * r, Math.cos(a) * r, z];
  const tri = (a, b, c) => vertices.push(...a, ...b, ...c);
  function prism(p, q, r) {
    const dx = q[0] - p[0],
      dy = q[1] - p[1],
      len = Math.hypot(dx, dy);
    const ring = (t, k) =>
      Array.from({ length: 8 }, (_, i) => {
        const a = ((i + 0.5) * Math.PI) / 4,
          side = Math.cos(a) * r * k;
        return [
          p[0] + dx * t + (side * dy) / len,
          p[1] + dy * t - (side * dx) / len,
          p[2] + (q[2] - p[2]) * t + Math.sin(a) * r * k * 0.85,
        ];
      });
    let prev = ring(0, 0.02);
    for (const [t, k] of [
      [0.16, 0.83],
      [0.67, 1],
      [0.83, 0.83],
      [1, 0.015],
    ]) {
      const next = ring(t, k);
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8;
        tri(prev[i], prev[j], next[j]);
        tri(prev[i], next[j], next[i]);
      }
      prev = next;
    }
  }
  const sixth = Math.PI / 3;
  for (let i = 0; i < 6; i++) {
    const a = i * sixth;
    prism(point(a, 0.04), point(a, 1), 0.055);
    prism(point(a, 0.69, 0.015), point(a, 1.04, 0.025), 0.075);
    for (const sign of [-1, 1]) {
      const fork = (r, len, w, angle, z) => {
        const p = point(a, r, z),
          v = point(a + sign * angle, len);
        prism(p, [p[0] + v[0], p[1] + v[1], z + 0.021], w);
      };
      fork(0.62, 0.31, 0.043, 0.99, 0);
      fork(0.47, 0.29, 0.036, 1.07, 0.015);
      fork(0.265, 0.245, 0.044, 1.3, -0.015);
      prism(point(a, 0.43), point(a + (sign * sixth) / 2, 0.245), 0.023);
      prism(point(a, 0.16), point(a + (sign * sixth) / 2, 0.34), 0.029);
    }
    prism(
      point(a + sixth / 2, 0.18, -0.02),
      point(a + sixth / 2, 0.54, 0.01),
      0.047,
    );
    for (let j = 0; j < 2; j++) {
      const t = a + (j * sixth) / 2,
        b = t + sixth / 2;
      const p = point(t, 0.2, 0.07),
        q = point(b, 0.2, 0.07),
        m = point(t + sixth / 4, 0.113, 0.146);
      tri(p, q, m);
      tri(m, q, point(b + sixth / 4, 0.113, 0.146));
      tri([0, 0, 0.173], m, point(b + sixth / 4, 0.113, 0.146));
      tri(p, q, [0, 0, -0.17]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  g.computeVertexNormals();
  return g;
}

// A studio environment with a blue ground plane and high window lights.
// Evaluate the reflected ray and the refracted ray separately per facet.
function crystalMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: `
 varying vec3 N, P;
 void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   N=normalMatrix*normal;P=p.xyz;
   gl_Position=projectionMatrix*p;
 }`,
    fragmentShader: `
 varying vec3 N, P;
 vec3 sky(vec3 d){
   float y=d.y+.12*d.x+.12*sin(d.z*9.);
   vec3 c=mix(vec3(.12,.28,.47),vec3(.86,.95,1.),smoothstep(-.76,.62,y));
   c=mix(c,vec3(.09,.24,.4),smoothstep(.43,.48,abs(d.x))*(1.-smoothstep(.62,.66,abs(d.x))));
   c+=.82*smoothstep(.92,.995,abs(dot(d,normalize(vec3(.72,.34,.6)))));
   c+=.63*(1.-smoothstep(.018,.07,abs(d.y+.26*d.x-.12)));
   return c;
 }
 void main(){
   vec3 v=normalize(P),n=faceforward(normalize(N),v,normalize(N));
   vec3 r=reflect(v,n),t=refract(v,n,.69);
   vec3 inner=reflect(t,normalize(vec3(-n.y,n.x,.66)));
   float f=pow(1.-abs(dot(v,n)),3.);
   vec3 c=mix(sky(inner)*vec3(.76,.91,1.),sky(r),.36+.5*f);
   c+=.14*sky(t)+vec3(.8,.95,1.)*pow(max(0.,dot(r,normalize(vec3(-.36,.73,.55)))),42.);
   c=(c-.54)*1.65+.58;
   
   float luminance=dot(c,vec3(.24,.62,.14));
   c=mix(vec3(luminance),c,.49)+vec3(.015,.013,.02);
   gl_FragColor=vec4(c,1.);
 }`,
  });
}

import { lightMode, reportSlowFrames } from "../core/quality.js";
export function arrival() {
  const canvas = document.querySelector("#jewel"),
    intro = document.querySelector("#intro");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const live = () => !intro.hidden && !document.hidden && !motion.matches;
  let last = 0,
    samples = 0,
    renderer,
    gem,
    scene,
    camera,
    frame,
    start = 0,
    x = 0,
    y = 0,
    tiltX = 0,
    tiltY = 0;
  function init() {
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    if (!gl) return false;
    renderer = new THREE.WebGLRenderer({
      canvas,
      context: gl,
      alpha: true,
      antialias: true,
    });
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(32, 1, 0.1, 12);
    gem = new THREE.Mesh(cutSnowflake(), crystalMaterial());
    scene.add(gem);
    return true;
  }
  function render(now) {
    frame = 0;
    if (!live()) return;
    if (now - last < 15 && now !== start) {
      frame = requestAnimationFrame(render);
      return;
    }
    const t = (now - start) / 1000 + 1.08;
    if (t > 1.4 && t < 4 && now - last > 42) samples++;
    if (samples > 10 && renderer.domElement.width > 310) {
      reportSlowFrames();
      renderer.setSize(310, 310, false);
    }
    last = now;
    tiltX += (x - tiltX) * 0.065;
    tiltY += (y - tiltY) * 0.065;
    camera.position.z = 4.02 + 0.8 * Math.exp(-t * 1.55);
    gem.rotation.set(
      0.12 * Math.sin(t * 0.56) + tiltY,
      0.24 * Math.cos(t * 0.6) + tiltX,
      0.15 * Math.cos(t * 0.44) + 0.4 * Math.exp(-t * 1.65),
    );
    gem.position.y = 0.027 * Math.sin(t * 1.45);
    renderer.render(scene, camera);
    canvas.classList.add("rendered");
    frame = requestAnimationFrame(render);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (!live()) {
      canvas.classList.remove("rendered");
      return;
    }
    try {
      if (!renderer && !init()) return;
      const size = lightMode()
        ? 310
        : Math.min(
            560,
            Math.max(
              320,
              Math.round(canvas.clientWidth * devicePixelRatio * 1.45),
            ),
          );
      renderer.setSize(size, size, false);
      samples = 0;
      start = performance.now();
      render(start);
    } catch {
      dispose();
    }
  }
  function dispose() {
    cancelAnimationFrame(frame);
    canvas.classList.remove("rendered");
    gem?.geometry.dispose();
    gem?.material.dispose();
    renderer?.dispose();
    renderer = null;
  }
  intro.addEventListener("pointermove", (e) => {
    x = (e.clientX / innerWidth - 0.5) * 0.65;
    y = (e.clientY / innerHeight - 0.5) * 0.45;
  });
  intro.addEventListener("pointerleave", () => {
    x = y = 0;
  });
  canvas.addEventListener("webglcontextlost", dispose);
  canvas.addEventListener("webglcontextrestored", sync);
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", sync);
  addEventListener("pagehide", dispose);
  addEventListener("pageshow", (e) => {
    if (e.persisted) sync();
  });
  new MutationObserver(sync).observe(intro, {
    attributes: true,
    attributeFilter: ["hidden"],
  });
  // Let the offline still and text paint before creating a GPU context.
  frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(sync);
  });
}
