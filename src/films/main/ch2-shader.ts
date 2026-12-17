// Chapter 2's black hole: one full-screen quad, a ray-bending fragment shader (Schwarzschild, units of rs = 1).
// The disk and the shadow are ray traced; the sky is lensed with a thin-lens map of a texture of the shared sky (drawn
// with drawStars), tapered to no deflection away from the hole, so the GL sky meets the 2D sky underneath seamlessly.
import * as THREE from 'three';
import { drawStars, H, SPACE, W } from './world';

export const CAM_D = 28; // camera distance from the hole, rs
const B_CRIT = (3 * Math.sqrt(3)) / 2; // critical impact parameter, rs
/** Focal length (px) that makes the shadow S px in radius. */
export const focalFor = (S: number) => {
  const th = Math.asin((B_CRIT * Math.sqrt(1 - 1 / CAM_D)) / CAM_D);
  return Math.max(1, S) / Math.tan(th);
};

export type BHState = {
  on: number; // 0: draw nothing
  hx: number; // hole on screen, px (full-res, y down)
  hy: number;
  S: number; // shadow radius, px
  incl: number; // radians: 0 face-on
  roll: number; // radians
  disk: number; // disk brightness 0..1
  form: number; // formation 0..1 (spiral arms -> full disk)
  phase: number; // disk rotation, accumulated
  arm: number; // rotation since the gas started to fall in (winds the infalling streams)
  lens: number; // sky lensing 0..1
  shadowA: number; // shadow opacity 0..1
  sky: { zoom: number; rot: number; dx: number; dy: number; f: number };
};

/** Where a point in the disk plane (rs units) lands on screen, unbent (for 2D overlays). */
export const project = (st: Pick<BHState, 'hx' | 'hy' | 'S' | 'incl' | 'roll'>, x: number, y: number, z: number) => {
  const F = focalFor(st.S);
  const ci = Math.cos(st.incl);
  const si = Math.sin(st.incl);
  const pos = [0, CAM_D * ci, CAM_D * si];
  const fwd = [0, -ci, -si];
  const up = [0, si, -ci];
  // right = fwd x up
  const right = [fwd[1] * up[2] - fwd[2] * up[1], fwd[2] * up[0] - fwd[0] * up[2], fwd[0] * up[1] - fwd[1] * up[0]];
  const d = [x - pos[0], y - pos[1], z - pos[2]];
  const dz = d[0] * fwd[0] + d[1] * fwd[1] + d[2] * fwd[2];
  const cx = (F * (d[0] * right[0] + d[1] * right[1] + d[2] * right[2])) / dz;
  const cy = (F * (d[0] * up[0] + d[1] * up[1] + d[2] * up[2])) / dz;
  // the shader rolls screen -> camera by +roll; invert
  const cr = Math.cos(-st.roll);
  const sr = Math.sin(-st.roll);
  const sx = cr * cx - sr * cy;
  const sy = sr * cx + cr * cy;
  return { x: st.hx + sx, y: st.hy - sy, depth: dz };
};

const frag = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform vec2 uHole;
uniform float uS, uF, uD, uIncl, uRoll, uDisk, uForm, uPhase, uArm, uLens, uShadowA;
uniform sampler2D uSky;

const vec3 SPACE_DEEP = vec3(6.0, 12.0, 24.0) / 255.0;
const vec3 GROUND = vec3(10.0, 18.0, 34.0) / 255.0;
const vec3 C_WHITE = vec3(255.0, 246.0, 226.0) / 255.0;
const vec3 C_HOT = vec3(255.0, 226.0, 168.0) / 255.0;
const vec3 C_GOLD = vec3(255.0, 185.0, 56.0) / 255.0;
const vec3 C_EMBER = vec3(226.0, 104.0, 58.0) / 255.0;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p, float per) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float y0 = mod(i.y, per);
  float y1 = mod(i.y + 1.0, per);
  float a = hash(vec2(i.x, y0));
  float b = hash(vec2(i.x + 1.0, y0));
  float c = hash(vec2(i.x, y1));
  float d = hash(vec2(i.x + 1.0, y1));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

vec3 sampleSky(vec2 src) {
  vec2 uv = vec2(src.x / ${W}.0, 1.0 - src.y / ${H}.0);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return GROUND;
  vec2 e = vec2(0.6 / ${W}.0, 0.6 / ${H}.0);
  vec3 a = texture2D(uSky, uv + vec2(e.x, e.y)).rgb;
  vec3 b = texture2D(uSky, uv + vec2(-e.x, e.y)).rgb;
  vec3 c = texture2D(uSky, uv + vec2(e.x, -e.y)).rgb;
  vec3 d = texture2D(uSky, uv + vec2(-e.x, -e.y)).rgb;
  return max(max(a, b), max(c, d));
}

vec3 ramp(float x) {
  vec3 c = mix(C_EMBER, C_GOLD, smoothstep(0.32, 0.68, x));
  c = mix(c, C_HOT, smoothstep(0.72, 0.98, x));
  return mix(c, C_WHITE, smoothstep(1.05, 1.4, x));
}

// emission of the disk where the ray crosses the plane: rgb (premultiplied) and alpha
vec4 disk(vec3 pc, vec3 v) {
  float r = length(pc.xz);
  float rin = 3.0;
  float rout = mix(13.0, 9.5, smoothstep(0.4, 1.0, uForm));
  if (r < rin * 0.85 || r > rout) return vec4(0.0);
  float ang = atan(pc.z, pc.x);
  float om = pow(r, -1.5);
  float a2 = ang - uPhase * om;
  float A = a2 / 6.2831853;
  float lr = log(r);
  float n = vnoise(vec2(lr * 6.0, A * 24.0), 24.0) * 0.62 + vnoise(vec2(lr * 9.0, A * 36.0), 36.0) * 0.38;
  float prof = smoothstep(rin * 0.86, rin * 1.22, r) * (1.0 - smoothstep(rout * mix(0.8, 0.55, uForm), rout, r));
  float I = pow(rin / r, 1.5) * prof;
  // formation: two spiral streams fall in from the outside, then fill into a disk
  float arms = pow(0.5 + 0.5 * cos(2.0 * (ang - uArm * om) + 4.5 * lr), 3.0);
  float front = mix(rout * 0.62, rin * 0.85, smoothstep(0.0, 0.75, uForm));
  float dens = mix(arms, 1.0, smoothstep(0.45, 1.0, uForm)) * smoothstep(front, front + 1.2, r);
  // Doppler: the side moving toward us is brighter and hotter
  vec3 vel = normalize(vec3(-pc.z, 0.0, pc.x));
  float beta = 0.85 * sqrt(0.5 / max(r - 1.0, 0.5));
  float cosT = dot(vel, -normalize(v));
  float gam = 1.0 / sqrt(1.0 - beta * beta);
  float dop = 1.0 / (gam * (1.0 - beta * cosT));
  float boost = clamp(pow(dop, 3.0), 0.12, 4.0);
  float grav = sqrt(max(0.0, 1.0 - 1.0 / r));
  float t = pow(rin / r, 0.75) * mix(1.0, dop, 0.55) * (0.8 + 0.2 * grav);
  // while the gas is still falling in, the streams glow brighter than their radius alone would make them
  float early = 1.0 + 2.6 * (1.0 - smoothstep(0.25, 0.85, uForm)) * smoothstep(rin * 1.5, rin * 2.5, r);
  float e = I * dens * (0.35 + 1.25 * n) * boost * grav * early;
  vec3 col = ramp(t) * e * 1.35 * uDisk;
  float a = clamp(I * dens * (0.45 + 0.9 * n) * 1.6 * early, 0.0, 0.94) * uDisk;
  return vec4(col, a);
}

void main() {
  if (uS < 0.5) { gl_FragColor = vec4(0.0); return; }
  vec2 P = vec2(gl_FragCoord.x / uRes.x * ${W}.0, (1.0 - gl_FragCoord.y / uRes.y) * ${H}.0);
  vec2 d2 = P - uHole;
  float rho = length(d2);
  float S = uS;

  // the sky, lensed (thin lens, tapered to nothing away from the hole)
  float taper = 1.0 - smoothstep(2.4 * S, 4.4 * S, rho);
  float wSky = (1.0 - smoothstep(4.4 * S, 5.4 * S, rho)) * smoothstep(0.0, 0.08, uLens);
  vec3 sky = vec3(0.0);
  if (wSky > 0.001) {
    float K = 2.25 * S * S * uLens * taper;
    float rs = rho - K / max(rho, 1.0);
    vec2 dir = rho > 0.01 ? d2 / rho : vec2(1.0, 0.0);
    sky = sampleSky(uHole + dir * rs);
    // magnification: images near the Einstein ring are stretched and brightened
    float mu = 1.0 / max(0.25, abs((rs / max(rho, 1.0)) * (1.0 + K / max(rho * rho, 1.0))));
    sky = GROUND + (sky - GROUND) * clamp(mu, 1.0, 3.5);
  }

  // the ray
  vec2 s = vec2(d2.x, -d2.y);
  float cr = cos(uRoll);
  float sr = sin(uRoll);
  s = vec2(cr * s.x - sr * s.y, sr * s.x + cr * s.y);
  vec3 pos = uD * vec3(0.0, cos(uIncl), sin(uIncl));
  vec3 fwd = -normalize(pos);
  vec3 up = vec3(0.0, sin(uIncl), -cos(uIncl));
  vec3 right = cross(fwd, up);
  vec3 v = normalize(fwd * uF + right * s.x + up * s.y);
  vec3 p = pos;
  vec3 hv = cross(p, v);
  float h2 = dot(hv, hv);
  // rays that pass far from the hole and miss the disk need no integration
  bool trace = uDisk > 0.001 || h2 < 40.0;
  vec3 acc = vec3(0.0);
  float A = 0.0;
  bool hit = false;
  float minR = 1e3;
  if (trace) {
    for (int i = 0; i < 120; i++) {
      float r2 = dot(p, p);
      float r = sqrt(r2);
      if (r < 1.0) { hit = true; break; }
      minR = min(minR, r);
      if (r > uD + 1.0 && dot(p, v) > 0.0) break;
      float dt = clamp(0.075 * (r - 0.85), 0.025, 2.6);
      vec3 a = -1.5 * h2 * p / (r2 * r2 * r);
      vec3 vn = v + a * dt;
      vec3 pn = p + vn * dt;
      if (uDisk > 0.001 && p.y * pn.y < 0.0) {
        float t = p.y / (p.y - pn.y);
        vec4 e = disk(mix(p, pn, t), vn);
        acc += (1.0 - A) * e.rgb;
        A += (1.0 - A) * e.a;
      }
      p = pn;
      v = vn;
      if (A > 0.985) break;
    }
  } else {
    hit = false;
  }
  vec3 bg;
  float bgA;
  if (hit) {
    bg = SPACE_DEEP * uShadowA;
    bgA = uShadowA;
  } else {
    // a faint photon ring where rays skimmed the photon sphere
    float ring = exp(-pow((minR - 1.5) * 4.0, 2.0)) * 0.32 * uLens;
    bg = sky * wSky + C_HOT * ring;
    bgA = clamp(wSky + ring, 0.0, 1.0);
  }
  vec3 rgb = acc + (1.0 - A) * bg;
  float alpha = A + (1.0 - A) * bgA;
  // soft compression so the hot inner edge rolls to warm white, never clips flat
  float m = max(max(rgb.r, rgb.g), rgb.b);
  rgb = rgb / (1.0 + 0.22 * max(0.0, m - 0.55));
  // dither half a level so the 8-bit premultiplied blend never bands
  rgb += (hash(gl_FragCoord.xy * 0.73 + 0.17) - 0.5) / 255.0 * alpha;
  rgb = clamp(rgb, vec3(0.0), vec3(alpha));
  gl_FragColor = vec4(rgb, alpha);
}
`;

const vert = /* glsl */ `
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export type BHWorld = {
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  mat: THREE.ShaderMaterial;
  sky: HTMLCanvasElement;
  tex: THREE.CanvasTexture;
};

export const buildBH = (): BHWorld => {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const sky = document.createElement('canvas');
  sky.width = W;
  sky.height = H;
  const tex = new THREE.CanvasTexture(sky);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  const mat = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      uRes: { value: new THREE.Vector2(1, 1) },
      uHole: { value: new THREE.Vector2(960, 470) },
      uS: { value: 0 },
      uF: { value: 1000 },
      uD: { value: CAM_D },
      uIncl: { value: 0 },
      uRoll: { value: 0 },
      uDisk: { value: 0 },
      uForm: { value: 0 },
      uPhase: { value: 0 },
      uArm: { value: 0 },
      uLens: { value: 0 },
      uShadowA: { value: 1 },
      uSky: { value: tex },
    },
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
    toneMapped: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  scene.add(quad);
  return { scene, camera, mat, sky, tex };
};

export const drawBH = (w: BHWorld, st: BHState, r: THREE.WebGLRenderer, pw: number, ph: number) => {
  r.toneMapping = THREE.NoToneMapping;
  const u = w.mat.uniforms;
  u.uRes.value.set(pw, ph);
  u.uHole.value.set(st.hx, st.hy);
  u.uS.value = st.on ? st.S : 0;
  u.uF.value = focalFor(st.S);
  u.uIncl.value = st.incl;
  u.uRoll.value = st.roll;
  u.uDisk.value = st.disk;
  u.uForm.value = st.form;
  u.uPhase.value = st.phase;
  u.uArm.value = st.arm;
  u.uLens.value = st.lens;
  u.uShadowA.value = st.shadowA;
  if (st.on && st.lens > 0.001) {
    const ctx = w.sky.getContext('2d')!;
    ctx.fillStyle = SPACE;
    ctx.fillRect(0, 0, W, H);
    drawStars(ctx, st.sky);
    w.tex.needsUpdate = true;
  }
  r.setClearColor(0x000000, 0);
  r.clear();
  r.render(w.scene, w.camera);
};
