// Terrain, sea, sky, trees, grass and flowers. `progress` (0 to 1) moves the world from night to golden age.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/jsm/utils/BufferGeometryUtils.js';
import { H, BIOME, NX, NZ, HALF_X, HALF_Z, PLACES, HOME, buildHeights, heightAt, biomeAt, rng, clamp, lerp, smooth, fbm } from './geo.js';

const C = (h) => new THREE.Color(h);
const KEYS = [
  { p: 0.0, zen: C('#0b1238'), mid: C('#27306b'), hor: C('#6a5a8e'), sun: C('#aebeff'), si: 1.5, amb: C('#6f7fc4'), ai: 1.15, fog: C('#3d4076'), el: 34, star: 1, exp: 1.12 },
  { p: 0.35, zen: C('#1f3377'), mid: C('#6d5b9c'), hor: C('#ee9a7c'), sun: C('#ffb891'), si: 2.0, amb: C('#8d86c0'), ai: 1.15, fog: C('#a27b94'), el: 10, star: 0.55, exp: 1.05 },
  { p: 0.7, zen: C('#3a78c2'), mid: C('#8fb4d9'), hor: C('#ffd09a'), sun: C('#ffd2a0'), si: 2.7, amb: C('#a9b9d9'), ai: 1.15, fog: C('#dcc0a8'), el: 22, star: 0, exp: 1.0 },
  { p: 1.0, zen: C('#2f7fd0'), mid: C('#8fc3e6'), hor: C('#ffd27a'), sun: C('#ffd48a'), si: 3.5, amb: C('#b9c6e6'), ai: 1.1, fog: C('#f2c98a'), el: 26, star: 0, exp: 0.95 },
];

const NOISE_GLSL = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;

export class World {
  constructor(scene, quality) {
    this.scene = scene; this.q = quality; this.progress = 0; this.shown = -1; this.time = 0;
    this.lit = PLACES.map(() => 0); // animated 0..1 light around each shrine
    buildHeights();
    this.u = {
      uTime: { value: 0 }, uProg: { value: 0 }, uLit: { value: PLACES.map((p) => new THREE.Vector3(p.x, p.z, 0)) },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: C('#fff') }, uFogCol: { value: C('#888') }, uFogD: { value: 0.0042 },
      uZen: { value: C('#000') }, uMid: { value: C('#000') }, uHor: { value: C('#000') }, uStar: { value: 1 }, uPlayer: { value: new THREE.Vector3() },
    };
    this.#textures(); this.#lights(); this.#sky(); this.#terrain(); this.#water(); this.#trees(); this.#flowers(); if (quality.grass) this.#grass(); this.#birds();
    this.setProgress(0, true);
  }

  #textures() {
    const half = new Uint16Array(NX * NZ); for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(H[i]);
    const t = this.hTex = new THREE.DataTexture(half, NX, NZ, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    const b = this.bTex = new THREE.DataTexture(BIOME, NX, NZ, THREE.RGBAFormat); b.minFilter = b.magFilter = THREE.LinearFilter; b.needsUpdate = true;
  }

  #lights() {
    this.sun = new THREE.DirectionalLight('#fff', 2); this.sun.castShadow = this.q.shadow > 0;
    if (this.q.shadow) { const s = this.sun.shadow; s.mapSize.set(this.q.shadow, this.q.shadow); s.camera.left = s.camera.bottom = -46; s.camera.right = s.camera.top = 46; s.camera.near = 10; s.camera.far = 260; s.bias = -0.0006; s.normalBias = 0.06; }
    this.hemi = new THREE.HemisphereLight('#fff', '#5d5340', 1);
    this.scene.add(this.sun, this.sun.target, this.hemi);
    this.scene.fog = new THREE.FogExp2('#445', 0.0042);
  }

  #sky() {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u,
      vertexShader: 'varying vec3 vD;void main(){vD=normalize(position);vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `varying vec3 vD;uniform vec3 uZen,uMid,uHor,uSunDir,uSunCol,uFogCol;uniform float uTime,uStar,uProg;${NOISE_GLSL}
      void main(){vec3 d=normalize(vD);float y=max(d.y,0.);
        vec3 c=mix(uHor,uMid,smoothstep(0.,.28,y));c=mix(c,uZen,smoothstep(.18,.85,y));
        float s=max(dot(d,uSunDir),0.);
        c+=uSunCol*(pow(s,900.)*3.+pow(s,60.)*.35+pow(s,7.)*.22);
        if(uStar>.01&&d.y>0.){vec2 g=d.xz/(d.y+.35)*70.;vec2 id=floor(g);float r=h21(id);vec2 o=fract(g)-.5-vec2(h21(id+3.)-.5,h21(id+9.)-.5)*.6;
          float tw=.6+.4*sin(uTime*(1.+r*3.)+r*40.);c+=uStar*tw*step(.86,r)*smoothstep(.12,0.,length(o))*vec3(1.,.95,.85)*(.4+r)*smoothstep(0.,.2,d.y);}
        if(d.y>.02){vec2 p=d.xz/(d.y+.12)*1.5+vec2(uTime*.006,0.);float f=fb(p+fb(p*1.7)*.7);float cl=smoothstep(.48,.86,f)*smoothstep(.02,.22,d.y);
          vec3 cc=mix(uMid*1.15,uSunCol,.35+.5*pow(s,3.));c=mix(c,cc,cl*mix(.35,.72,uProg));}
        c=mix(uFogCol,c,smoothstep(-.02,.13,d.y));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), m); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.scene.add(this.sky);
  }

  #terrain() {
    const step = this.q.terrain, cells = 64; // chunk size in height samples
    const mat = this.groundMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 });
    const u = this.u;
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uLit: u.uLit, uProg: u.uProg });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying float vBl;uniform vec3 uLit[18];uniform float uProg;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;float b=0.;for(int i=0;i<18;i++){b=max(b,uLit[i].z*smoothstep(130.,24.,distance(position.xz,uLit[i].xy)));}vBl=max(b,uProg);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;varying float vBl;${NOISE_GLSL}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float n1=fb(vW.xz*.35),n2=vn(vW.xz*2.6),n3=fb(vW.xz*.045);
          diffuseColor.rgb*=.68+n1*.42+n2*.16+n3*.16;
          float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11));
          vec3 tired=mix(vec3(lum),diffuseColor.rgb,.5)*vec3(1.05,.97,.95);
          vec3 fresh=diffuseColor.rgb*vec3(1.06,1.1,.98);
          diffuseColor.rgb=mix(tired,fresh,smoothstep(0.,1.,vBl));`);
    };
    const cGrass = C('#6f8f3e'), cDry = C('#a8945a'), cLush = C('#4f7d38'), cSand = C('#dcc08a'), cSnow = C('#f2f6fb'), cRock = C('#7d7468'), cEarth = C('#9a7a52'), c = new THREE.Color();
    for (let cj = 0; cj < NZ - 1; cj += cells) for (let ci = 0; ci < NX - 1; ci += cells) {
      const w = Math.min(cells, NX - 1 - ci), h = Math.min(cells, NZ - 1 - cj);
      const xs = []; for (let i = 0; i < w; i += step) xs.push(i); xs.push(w);
      const zs = []; for (let j = 0; j < h; j += step) zs.push(j); zs.push(h);
      const pos = [], col = [], nor = [], idx = []; let maxH = -99;
      for (const j of zs) for (const i of xs) {
        const gi = ci + i, gj = cj + j, k = gj * NX + gi, y = H[k];
        const x = -HALF_X + gi * (2 * HALF_X) / (NX - 1), z = -HALF_Z + gj * (2 * HALF_Z) / (NZ - 1);
        const hx = H[gj * NX + Math.min(NX - 1, gi + 1)] - H[gj * NX + Math.max(0, gi - 1)], hz = H[Math.min(NZ - 1, gj + 1) * NX + gi] - H[Math.max(0, gj - 1) * NX + gi];
        const n = new THREE.Vector3(-hx / 5, 1, -hz / 5).normalize(); nor.push(n.x, n.y, n.z);
        pos.push(x, y, z); maxH = Math.max(maxH, y);
        const g = BIOME[k * 4] / 255, sn = BIOME[k * 4 + 1] / 255, sa = BIOME[k * 4 + 2] / 255;
        c.copy(cDry).lerp(cGrass, smooth(0.15, 0.5, g)).lerp(cLush, smooth(0.5, 0.95, g));
        c.lerp(cEarth, smooth(0.35, 0.0, g) * (1 - sa) * (1 - sn) * 0.6).lerp(cSand, sa);
        c.lerp(cRock, smooth(0.86, 0.68, n.y)).lerp(cSnow, sn * smooth(0.45, 0.75, n.y + 0.12));
        if (y < 0) c.multiplyScalar(lerp(1, 0.45, clamp(-y / 5)));
        col.push(c.r, c.g, c.b);
      }
      if (maxH < -8) continue;
      const W = xs.length;
      for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
      const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; this.scene.add(mesh);
    }
  }

  #water() {
    const m = new THREE.ShaderMaterial({
      transparent: true, uniforms: { ...this.u, tH: { value: this.hTex } },
      vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `varying vec3 vW;uniform sampler2D tH;uniform float uTime,uProg,uFogD;uniform vec3 uSunDir,uSunCol,uFogCol,uMid,uHor,uZen;${NOISE_GLSL}
      float w(vec2 p){return fb(p*.16+uTime*vec2(.05,.03))+.5*fb(p*.47-uTime*vec2(.06,.09));}
      void main(){vec2 uv=vec2((vW.x+${HALF_X}.)/${2 * HALF_X}.,(vW.z+${HALF_Z}.)/${2 * HALF_Z}.);
        float dep=-1.*texture2D(tH,uv).r;if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)dep=9.;
        vec3 V=normalize(cameraPosition-vW);float dist=length(cameraPosition-vW);
        float e=.35,a=w(vW.xz),bx=w(vW.xz+vec2(e,0.)),bz=w(vW.xz+vec2(0.,e));
        float k=1.6/(1.+dist*.012);vec3 N=normalize(vec3((a-bx)*k,e*1.6,(a-bz)*k));
        float f=.04+.96*pow(clamp(1.-dot(N,V),0.,1.),4.);
        vec3 R=reflect(-V,N);vec3 sky=mix(uHor,uMid,smoothstep(0.,.35,R.y));sky=mix(sky,uZen,smoothstep(.3,.9,R.y));
        vec3 deep=mix(vec3(.02,.06,.16),vec3(.02,.23,.34),uProg),shal=mix(vec3(.08,.2,.3),vec3(.16,.55,.55),uProg);
        vec3 c=mix(shal,deep,smoothstep(.2,5.,dep));c=mix(c,sky,clamp(f,0.,.9));
        c+=uSunCol*pow(max(dot(R,uSunDir),0.),160.)*1.6;
        float foam=smoothstep(.55,.0,dep+.35*sin(uTime*.9+vW.x*.2+vW.z*.16)*.5)*smoothstep(.35,.7,fb(vW.xz*.8+uTime*.2));
        c=mix(c,vec3(.95),foam*.55);
        float al=mix(.62,.96,smoothstep(0.,3.,dep));
        float fg=1.-exp(-uFogD*uFogD*dist*dist);c=mix(c,uFogCol,fg);
        gl_FragColor=vec4(c,max(al,fg));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    });
    const g = new THREE.PlaneGeometry(3200, 3200); g.rotateX(-Math.PI / 2);
    this.water = new THREE.Mesh(g, m); this.water.renderOrder = 1; this.scene.add(this.water);
  }

  #trees() {
    const paint = (g, hex, dark = 0.6) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3), c = C(hex); g.computeBoundingBox(); const b = g.boundingBox; for (let i = 0; i < n; i++) { const t = lerp(dark, 1.12, clamp((g.attributes.position.getY(i) - b.min.y) / (b.max.y - b.min.y || 1))); a[i * 3] = c.r * t; a[i * 3 + 1] = c.g * t; a[i * 3 + 2] = c.b * t; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const lump = (r, d, sx, sy, sz, x, y, z, seed) => { const g = new THREE.IcosahedronGeometry(r, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.82 + 0.36 * fbm(p.getX(i) * 1.3 + seed, p.getY(i) * 1.3 + p.getZ(i), 2); p.setXYZ(i, p.getX(i) * k * sx, p.getY(i) * k * sy, p.getZ(i) * k * sz); } g.translate(x, y, z); g.computeVertexNormals(); return g; };
    const trunk = (r0, r1, h, x = 0, z = 0, hex = '#6b4d35') => paint(new THREE.CylinderGeometry(r1, r0, h, 6).translate(x, h / 2, z), hex);
    const broad = mergeGeometries([trunk(0.34, 0.2, 3), paint(lump(1.9, 1, 1.15, 0.85, 1.15, 0, 4.2, 0, 1), '#5c8a3c', 0.45), paint(lump(1.3, 1, 1, 0.8, 1, 1.4, 3.5, 0.5, 5), '#6a9a44', 0.5), paint(lump(1.25, 1, 1, 0.8, 1, -1.2, 3.7, -0.7, 9), '#527f37', 0.5)]);
    const pineParts = [trunk(0.26, 0.12, 2.2, 0, 0, '#5a4231')]; for (let i = 0; i < 5; i++) pineParts.push(paint(new THREE.ConeGeometry(1.75 - i * 0.31, 2.0, 8).rotateY(i * 0.7).translate(0, 2.1 + i * 1.15, 0), i % 2 ? '#37603f' : '#2f5539', 0.55));
    const pine = mergeGeometries(pineParts);
    const palmParts = []; for (let i = 0; i < 5; i++) palmParts.push(paint(new THREE.CylinderGeometry(0.17 - i * 0.012, 0.2 - i * 0.012, 1.3, 6).translate(i * i * 0.05, 0.6 + i * 1.22, 0), '#8a6d4c', 0.8));
    for (let i = 0; i < 9; i++) { const g = new THREE.PlaneGeometry(3, 0.62, 5, 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const t = (p.getX(k) + 1.5) / 3; p.setXYZ(k, t * 2.9, Math.sin(t * 2.2) * 0.75 - t * t * 1.5, p.getY(k) * (1 - t * 0.75)); } g.computeVertexNormals(); g.rotateY((i / 9) * Math.PI * 2 + (i % 2) * 0.2); g.translate(1.0, 6.2, 0); palmParts.push(paint(g, i % 2 ? '#5f8f3c' : '#4b7a33', 0.8)); }
    const palm = mergeGeometries(palmParts);
    const rockG = paint(lump(1, 1, 1.2, 0.75, 1, 0, 0.2, 0, 3), '#8d8374', 0.6);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, flatShading: true });
    const u = this.u;
    mat.onBeforeCompile = (s) => { s.uniforms.uTime = u.uTime; s.uniforms.uProg = u.uProg; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3][0]*.3+instanceMatrix[3][2]*.2;transformed.x+=sin(uTime*1.1+ph)*.018*position.y*position.y*.35;transformed.z+=cos(uTime*.9+ph)*.012*position.y*position.y*.35;\n#endif'); };
    const kinds = { broad, pine, palm, rock: rockG };
    const R = rng(18), buckets = new Map(), size = 160;
    const want = this.q.trees; let made = 0, tries = 0;
    while (made < want && tries++ < want * 14) {
      const x = (R() * 2 - 1) * (HALF_X - 12), z = (R() * 2 - 1) * (HALF_Z - 12), y = heightAt(x, z);
      if (y < 1.2) continue;
      if (Math.hypot(x - HOME.x, z - HOME.z) < 46 || PLACES.some((p) => Math.hypot(x - p.x, z - p.z) < 25)) continue;
      const b = biomeAt(x, z), slope = Math.abs(heightAt(x + 2, z) - y) + Math.abs(heightAt(x, z + 2) - y);
      if (slope > 2.1 || b.snow > 0.6) continue;
      let k; const r = R();
      if (r < 0.1) k = 'rock';
      else if (y > 20) k = R() < 0.9 ? 'pine' : 'broad';
      else if (b.sand > 0.5) { if (R() < 0.65) continue; k = 'palm'; } else { if (R() > b.grass * 1.1 + 0.08) continue; k = y < 5 && z > -60 && R() < 0.45 ? 'palm' : 'broad'; }
      this.#bucket(buckets, k, x, z, size).push([x, y - 0.12 - slope * 0.12, z, R() * 6.28, (k === 'rock' ? 0.5 + R() * 1.6 : 0.85 + R() * 0.75)]); made++;
    }
    // Small groves near every shrine so arrival always feels sheltered.
    for (const p of [...PLACES, HOME]) for (let i = 0; i < 22; i++) {
      const a = R() * 6.28, d = p.r + 11 + R() * 26, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, y = heightAt(x, z);
      if (y < 1.6 || (Math.abs(Math.atan2(Math.sin(a - 1.57), Math.cos(a - 1.57))) < 0.5)) continue;
      const k = y > 20 ? 'pine' : biomeAt(x, z).sand > 0.4 || p.z > 60 ? (R() < 0.5 ? 'palm' : 'broad') : 'broad';
      this.#bucket(buckets, k, x, z, size).push([x, y - 0.12, z, R() * 6.28, 0.9 + R() * 0.6]);
    }
    this.cells = [];
    const o = new THREE.Object3D(), tint = new THREE.Color();
    for (const [key, list] of buckets) {
      const [k, cx, cz] = key.split('|'); const im = new THREE.InstancedMesh(kinds[k], mat, list.length);
      list.forEach((t, i) => { o.position.set(t[0], t[1], t[2]); o.rotation.set(0, t[3], 0); o.scale.setScalar(t[4]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); const v = 0.82 + ((i * 37) % 20) / 55; im.setColorAt(i, tint.setRGB(v * (1 + ((i * 13) % 10) / 60), v, v * 0.95)); });
      im.computeBoundingSphere(); im.castShadow = this.q.shadow > 0; im.receiveShadow = false; this.scene.add(im); this.cells.push({ im, x: (+cx + 0.5) * size, z: (+cz + 0.5) * size });
    }
  }
  #bucket(map, k, x, z, size) { const key = `${k}|${Math.floor(x / size)}|${Math.floor(z / size)}`; if (!map.has(key)) map.set(key, []); return map.get(key); }

  #flowers() {
    // Petals that open around a shrine when its light is awakened.
    const petals = []; for (let i = 0; i < 6; i++) { const g = new THREE.CircleGeometry(0.16, 6); g.scale(1, 0.55, 1); g.translate(0.15, 0, 0); g.rotateX(-1.1); g.rotateY((i / 6) * 6.283); g.translate(0, 0.52, 0); petals.push(g.toNonIndexed()); }
    const stem = new THREE.CylinderGeometry(0.015, 0.02, 0.5, 4).translate(0, 0.25, 0).toNonIndexed();
    const col = (g, r, gg, b) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([r, gg, b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    petals.forEach((g) => col(g, 1, 1, 1)); col(stem, 0.25, 0.5, 0.2);
    const geo = mergeGeometries([...petals, stem]);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.7 });
    mat.onBeforeCompile = (s) => { s.uniforms.uTime = this.u.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\ntransformed.x+=sin(uTime*1.7+instanceMatrix[3][0])*.08*position.y;\n#endif'); };
    const pal = ['#ff8fb1', '#ffd35c', '#ffffff', '#ff9c4a', '#c79bff', '#ff6b6b'].map(C), R = rng(77), o = new THREE.Object3D();
    this.flowers = [...PLACES, HOME].map((p) => {
      const n = this.q.flowers, im = new THREE.InstancedMesh(geo, mat, n); let c = 0;
      for (let i = 0; i < n * 2 && c < n; i++) { const a = R() * 6.283, d = p.r + 1 + Math.pow(R(), 1.4) * 44, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, y = heightAt(x, z); if (y < 1) continue; o.position.set(x, y - 0.03, z); o.rotation.set(0, R() * 6, 0); o.scale.setScalar(0.9 + R() * 1.1); o.updateMatrix(); im.setMatrixAt(c, o.matrix); im.setColorAt(c, pal[(R() * pal.length) | 0]); c++; }
      im.userData.max = c; im.count = p === HOME ? c : 0; im.visible = p === HOME; im.computeBoundingSphere(); im.userData.x = p.x; im.userData.z = p.z; this.scene.add(im); return im;
    });
  }

  #grass() {
    const n = this.q.grass, R = 46, geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.05, 0, 0, 0.05, 0, 0, -0.032, 0.5, 0, 0.032, 0.5, 0, 0, 1, 0], 3)); geo.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
    const off = new Float32Array(n * 4), r = rng(5); for (let i = 0; i < n; i++) off.set([r() * 2 * R, r() * 2 * R, r() * 6.283, 0.55 + r() * 0.75], i * 4);
    geo.setAttribute('aO', new THREE.InstancedBufferAttribute(off, 4)); geo.instanceCount = n;
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { ...this.u, tH: { value: this.hTex }, tB: { value: this.bTex } },
      vertexShader: `attribute vec4 aO;uniform sampler2D tH,tB;uniform vec3 uPlayer;uniform float uTime;varying float vY,vF,vL;varying vec3 vW;uniform vec3 uLit[18];uniform float uProg;
      void main(){vec2 c=uPlayer.xz-${R}.;vec2 p=c+mod(aO.xy-c,${2 * R}.);
        vec2 uv=vec2((p.x+${HALF_X}.)/${2 * HALF_X}.*${(NX - 1) / NX}+${0.5 / NX},(p.y+${HALF_Z}.)/${2 * HALF_Z}.*${(NZ - 1) / NZ}+${0.5 / NZ});
        float h=texture2D(tH,uv).r;vec4 b=texture2D(tB,uv);float d=distance(p,uPlayer.xz);
        float s=aO.w*smoothstep(.12,.55,b.r)*smoothstep(${R}.,${R - 16}.,d)*step(.9,h);
        float cs=cos(aO.z),sn=sin(aO.z);vec3 q=vec3(position.x*cs*1.5,position.y*s*.95,position.x*sn*1.5);
        float w=sin(uTime*1.6+p.x*.35+p.y*.22)+.5*sin(uTime*3.1+p.x*1.1);float y2=position.y*position.y;
        q.x+=w*.13*y2*s+cs*.16*y2;q.z+=w*.07*y2*s+sn*.16*y2;
        vec2 aw=p-uPlayer.xz;float push=smoothstep(1.3,.2,d);q.xz+=normalize(aw+.001)*push*.5*position.y;q.y*=1.-push*.5;
        if(s<.05)q=vec3(0.,-50.,0.);
        vec3 wp=vec3(p.x,h-.04,p.y)+q;vW=wp;vY=position.y;vF=fract(aO.z*7.);
        float bl=0.;for(int i=0;i<18;i++)bl=max(bl,uLit[i].z*smoothstep(130.,24.,distance(p,uLit[i].xy)));vL=max(bl,uProg);
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `varying float vY,vF,vL;varying vec3 vW;uniform vec3 uSunCol,uFogCol,uMid;uniform float uFogD,uProg;
      void main(){vec3 dry=mix(vec3(.30,.27,.12),vec3(.62,.55,.27),vY),fr=mix(vec3(.10,.19,.05),vec3(.40,.58,.17),vY);
        vec3 c=mix(dry,fr,clamp(.35+vL*.65+vF*.2-.1,0.,1.));c*=uSunCol*mix(.52,.98,uProg)+uMid*.42;
        float d=length(cameraPosition-vW);c=mix(c,uFogCol,1.-exp(-uFogD*uFogD*d*d));gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    });
    const m = this.grass = new THREE.Mesh(geo, mat); m.frustumCulled = false; this.scene.add(m);
  }

  #birds() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.35, 0, 0, -0.35, 1, 0.1, -0.15, 0, 0, 0.35, -1, 0.1, -0.15, 0, 0, -0.35], 3));
    const m = new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide, fog: true });
    m.onBeforeCompile = (s) => { s.uniforms.uTime = this.u.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y+=abs(position.x)*sin(uTime*7.+instanceMatrix[3][0]*2.)*.6;'); };
    this.birds = new THREE.InstancedMesh(g, m, 14); this.birds.frustumCulled = false; this.scene.add(this.birds); this.bo = new THREE.Object3D();
  }

  setProgress(p, now) { this.target = p; if (now) this.progress = p; }

  #applySky(p) {
    const lite = Math.max(0.0, p); let a = KEYS[0], b = KEYS[1]; for (let i = 0; i < KEYS.length - 1; i++) if (lite >= KEYS[i].p) { a = KEYS[i]; b = KEYS[i + 1]; }
    const t = clamp((lite - a.p) / (b.p - a.p)), u = this.u, mix = (k, o) => o.copy(a[k]).lerp(b[k], t);
    mix('zen', u.uZen.value); mix('mid', u.uMid.value); mix('hor', u.uHor.value); mix('sun', u.uSunCol.value); mix('fog', u.uFogCol.value);
    u.uFogD.value = this.scene.fog.density = lerp(0.0042, 0.0024, p); u.uStar.value = lerp(a.star, b.star, t); u.uProg.value = p; this.exposure = lerp(a.exp, b.exp, t);
    const el = (lerp(a.el, b.el, t) * Math.PI) / 180, az = 0.9; u.uSunDir.value.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).normalize();
    this.sun.color.copy(u.uSunCol.value); this.sun.intensity = lerp(a.si, b.si, t); mix('amb', this.hemi.color); this.hemi.intensity = lerp(a.ai, b.ai, t); this.scene.fog.color.copy(u.uFogCol.value);
  }

  update(dt, focus, camPos) {
    this.time += dt; const u = this.u; u.uTime.value = this.time; u.uPlayer.value.copy(focus);
    this.progress += clamp(this.target - this.progress, -dt * 0.05, dt * 0.05);
    if (Math.abs(this.progress - this.shown) > 0.0005) { this.#applySky(this.progress); this.shown = this.progress; }
    this.sky.position.copy(camPos); this.water.position.set(Math.round(camPos.x / 50) * 50, 0, Math.round(camPos.z / 50) * 50);
    const s = this.u.uSunDir.value, snap = 0.5, fx = Math.round(focus.x / snap) * snap, fz = Math.round(focus.z / snap) * snap;
    this.sun.target.position.set(fx, focus.y, fz); this.sun.position.set(fx + s.x * 120, focus.y + Math.max(s.y, 0.35) * 120, fz + s.z * 120);
    const far = 560; for (const c of this.cells) c.im.visible = Math.hypot(c.x - camPos.x, c.z - camPos.z) < far;
    this.flowers.forEach((f, i) => { const l = i < 18 ? this.lit[i] : 1; f.count = Math.round(f.userData.max * l); f.visible = f.count > 0 && Math.hypot(f.userData.x - camPos.x, f.userData.z - camPos.z) < 320; });
    this.lit.forEach((l, i) => { u.uLit.value[i].z = l; });
    const o = this.bo; for (let i = 0; i < 14; i++) { const a = this.time * 0.12 + i * 0.09 + (i % 2) * 0.05, r = 38 + (i % 5) * 2.4; o.position.set(focus.x + Math.cos(a) * r, focus.y + 25 + Math.sin(this.time * 0.4 + i) * 1.5 + (i % 4), focus.z + Math.sin(a) * r); o.rotation.set(0, -a, 0); o.scale.setScalar(this.progress > 0.25 ? 0.75 : 0.0001); o.updateMatrix(); this.birds.setMatrixAt(i, o.matrix); } this.birds.instanceMatrix.needsUpdate = true;
  }
}
