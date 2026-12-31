import * as THREE from 'three';
import { MATS, NORMALS } from '../model/materials';

/** Irradiance is stored as (v / RANGE) ^ (1 / GAMMA) in 8 bits. Must match tools/pack.py. */
export const RANGE = 6, GAMMA = 3;
export const shared = {
  night: { value: 0 }, cut: { value: 0 }, lmDay: { value: null as THREE.Texture | null }, lmNight: { value: null as THREE.Texture | null },
};
type Light = 'map' | 'vertex' | 'flat';
const loader = new THREE.TextureLoader();
const cache = new Map<string, THREE.Texture>();
function tex(name: string, color: boolean, scale: number) {
  let t = cache.get(name);
  if (!t) { t = loader.load(`./textures/${name}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; cache.set(name, t); }
  void scale; return t;
}

const FLAT = { day: [1.25, 1.2, 1.12], night: [0.022, 0.026, 0.042] };

/** Standard PBR material whose diffuse light comes only from the Cycles bake. */
export function bakedMaterial(name: string, light: Light): THREE.Material {
  const m = MATS[name];
  if (m.kind === 'glow') { const b = new THREE.MeshBasicMaterial({ color: new THREE.Color(m.c).multiplyScalar(name === 'lamp' ? 3.2 : 2.2) }); return b; }
  if (m.kind === 'glass') return glass();
  const leaf = m.kind === 'leaf', sheer = m.kind === 'sheer';
  const mat = new THREE.MeshStandardMaterial({ color: m.c ?? '#ffffff', roughness: m.r, metalness: m.kind === 'mirror' ? 1 : m.m ?? 0, side: leaf || sheer ? THREE.DoubleSide : THREE.FrontSide, transparent: sheer, opacity: sheer ? 0.55 : 1, depthWrite: !sheer });
  if (m.kind === 'water') { mat.color.set('#0c2422'); mat.roughness = 0.04; }
  if (m.tex) mat.map = tex(m.tex, true, 1);
  const n = NORMALS[name]; if (n) { mat.normalMap = tex(n, false, 1); mat.normalScale.setScalar(m.n ?? 0.5); }
  mat.userData.leaf = leaf || sheer;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uNight: shared.night, uCut: shared.cut, uDay: shared.lmDay, uNit: shared.lmNight, uFlatD: { value: new THREE.Vector3(...FLAT.day) }, uFlatN: { value: new THREE.Vector3(...FLAT.night) } });
    const vary = light === 'map' ? 'varying vec2 vLm;' : light === 'vertex' ? 'varying vec3 vD; varying vec3 vN2;' : '';
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${light === 'map' ? 'attribute vec2 uv1;' : light === 'vertex' ? 'attribute vec3 irrD; attribute vec3 irrN;' : ''}\n${vary}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${light === 'map' ? 'vLm = uv1;' : light === 'vertex' ? 'vD = irrD; vN2 = irrN;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${vary} uniform float uNight; uniform float uCut; uniform sampler2D uDay; uniform sampler2D uNit; uniform vec3 uFlatD; uniform vec3 uFlatN;
      vec3 dec(vec3 e){ return e*e*e*${RANGE.toFixed(1)}; }`)
      .replace('#include <lights_fragment_maps>', `
        vec3 baked = ${light === 'map' ? 'mix(dec(texture2D(uDay, vLm).rgb), dec(texture2D(uNit, vLm).rgb), uNight)' : light === 'vertex' ? 'mix(dec(vD), dec(vN2), uNight)' : 'mix(uFlatD, uFlatN, uNight)'};
        float relief = 1.0;
        #ifdef USE_NORMALMAP
          relief = clamp(1.0 + dot(normal - nonPerturbedNormal, normalize((viewMatrix * vec4(-0.45, 0.6, 0.66, 0.0)).xyz)) * 0.8, 0.45, 1.6);
        #endif
        irradiance = baked * relief * PI;
        iblIrradiance = vec3(0.0);
        float seen = clamp(dot(baked, vec3(0.33)) * ${name === 'mirror' ? '2.0' : /screen|black/.test(name) ? '0.35' : '1.3'}, 0.02, 1.0);
        radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * mix(seen, seen * 1.4, uNight);`)
      .replace('#include <opaque_fragment>', `outgoingLight = clamp(outgoingLight, vec3(0.0), vec3(5.0)); if (!(outgoingLight.x >= 0.0)) outgoingLight = vec3(0.0);\n#include <opaque_fragment>\n if (uCut > 0.5 && !gl_FrontFacing${leaf || sheer ? ' && false' : ''}) gl_FragColor = vec4(0.021, 0.018, 0.016, 1.0);`);
  };
  mat.customProgramCacheKey = () => `${light}${leaf || sheer}${name === 'mirror'}${/screen|black/.test(name)}`;
  return mat;
}
function glass() {
  const g = new THREE.MeshStandardMaterial({ color: '#dfeae6', roughness: 0.03, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.FrontSide });
  g.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      float fr = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 4.0);
      outgoingLight = clamp(totalSpecular, vec3(0.0), vec3(3.0)) + diffuseColor.rgb * 0.02; diffuseColor.a = mix(0.07, 0.62, fr);
      #include <opaque_fragment>`);
  };
  g.customProgramCacheKey = () => 'glass'; return g;
}

/** Sky dome shared by the background and the reflections. */
export function skyMaterial(night: { value: number }) {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uNight: night }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 d; uniform float uNight; void main(){ vec3 v = normalize(d); float h = v.y;
      vec3 day = mix(vec3(0.80,0.88,0.96), vec3(0.13,0.34,0.72), pow(clamp(h,0.0,1.0),0.5)); day = mix(day, vec3(0.42,0.45,0.38), smoothstep(0.0,-0.06,h));
      vec3 s = normalize(vec3(-0.40,0.66,0.64)); day += vec3(1.0,0.86,0.66) * (pow(max(dot(v,s),0.0),350.0)*14.0 + pow(max(dot(v,s),0.0),8.0)*0.22);
      vec3 nit = mix(vec3(0.105,0.085,0.10), vec3(0.008,0.017,0.05), pow(clamp(h*1.6,0.0,1.0),0.5)); nit = mix(nit, vec3(0.012,0.012,0.014), smoothstep(0.0,-0.05,h));
      gl_FragColor = vec4(mix(day, nit, uNight), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
}
export function makeEnv(gl: THREE.WebGLRenderer, night: number) {
  const p = new THREE.PMREMGenerator(gl), s = new THREE.Scene(); const m = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), skyMaterial({ value: night })); m.material.toneMapped = false; s.add(m); const t = p.fromScene(s, 0, 0.1, 100).texture; p.dispose(); return t;
}
