/* ==========================================================================
   YOU ARE CURSED — world.js  (Three.js)
   One continuous 3D world, filmed by one camera on one path. Scrolling moves
   the camera along the path: there are no cuts between chapters.

   The thread: a line of cursed-energy residue (残穢) that runs through the
   whole journey. Sorcerers track residuals; here, the visitor does too.

     Shibuya ─ a city built from light and type: dark blocks with lit windows,
               neon words, a wet street that reflects them, a scramble
               crossing, rain that can stop in mid-air
     帳       ─ the Curtain pours down over the crossing (a dark dome)
     呪力     ─ the world dims; only the light around the pointer remains
     高専     ─ the path climbs out of the city into a cold dawn
     arcs     ─ the official key visuals hang in the air along the thread,
               one window per story arc
     領域     ─ a sphere that becomes Unlimited Void or Malevolent Shrine
     finale   ─ the camera pulls back and the whole thread is visible

   Everything is original geometry, light and typography; the only artwork
   used is the key visuals supplied by the site owner, shown as themselves.
   ========================================================================== */
(function () {
  'use strict';
  const YAC = window.YAC;
  const { env, perf, clamp, lerp } = YAC;

  /* ------------------------------------------------------------------ GLSL */
  const NOISE = /* glsl */`
    float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
      return mix(mix(hash12(i), hash12(i+vec2(1,0)), u.x), mix(hash12(i+vec2(0,1)), hash12(i+vec2(1,1)), u.x), u.y); }
    float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return v; }
  `;
  const FOG = /* glsl */`
    uniform vec3 uFogColor; uniform float uFogDensity;
    vec3 applyFog(vec3 col, float depth){ float f = 1.0 - exp(-uFogDensity * uFogDensity * depth * depth); return mix(col, uFogColor, clamp(f, 0.0, 1.0)); }
  `;

  const SKY_VERT = `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const SKY_FRAG = /* glsl */`
    varying vec3 vDir; uniform vec3 uTop, uHorizon, uInk; uniform float uTime, uInkAmt;
    ${NOISE}
    void main(){
      float h = vDir.y;
      vec3 col = mix(uHorizon, uTop, smoothstep(-0.05, 0.55, h));
      vec2 p = vec2(atan(vDir.z, vDir.x) * 2.0, h * 3.0);
      float n = fbm(p * 2.0 + vec2(uTime * 0.01, 0.0));
      col += uInk * smoothstep(0.45, 0.95, n) * uInkAmt * smoothstep(-0.1, 0.4, h);
      gl_FragColor = vec4(col, 1.0);
    }`;

  const GROUND_VERT = `varying vec3 vW; varying float vD; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }`;
  const GROUND_FRAG = /* glsl */`
    varying vec3 vW; varying float vD;
    uniform float uTime, uRain, uWet, uCross;
    ${NOISE}
    ${FOG}
    float stripes(float x, float w){ return step(0.5, fract(x / w)); }
    void main(){
      vec2 p = vW.xz;
      float n = fbm(p * 0.35);
      vec3 col = vec3(0.016, 0.017, 0.022) + n * 0.025;
      // scramble crossing around (0, -48)
      vec2 c = p - vec2(0.0, -48.0);
      float paint = 0.0;
      float wear = smoothstep(0.25, 0.7, fbm(p * 2.2));
      if (abs(c.x) < 9.0 && abs(abs(c.y) - 11.0) < 1.6) paint = stripes(c.x, 1.1);
      if (abs(c.y) < 9.0 && abs(abs(c.x) - 11.0) < 1.6) paint = max(paint, stripes(c.y, 1.1));
      vec2 d1 = mat2(0.7071, -0.7071, 0.7071, 0.7071) * c;
      if (length(c) < 9.0 && abs(d1.y) < 1.5) paint = max(paint, stripes(d1.x, 1.1));
      if (length(c) < 9.0 && abs(d1.x) < 1.5) paint = max(paint, stripes(d1.y, 1.1));
      col = mix(col, vec3(0.62, 0.6, 0.56), paint * (0.55 + 0.45 * wear) * uCross);
      // rain rings on the wet asphalt
      vec2 g = p * 1.6; vec2 id = floor(g); vec2 f = fract(g) - 0.5;
      float t = fract(uTime * 0.9 + hash12(id));
      float ring = smoothstep(0.03, 0.0, abs(length(f) - t * 0.45)) * (1.0 - t) * step(0.6, hash12(id + 7.0));
      col += vec3(0.5, 0.55, 0.7) * ring * 0.25 * uRain;
      col = applyFog(col, vD);
      gl_FragColor = vec4(col, mix(1.0, 0.62, uWet));
    }`;

  const CITY_VERT = /* glsl */`
    varying vec3 vW; varying vec3 vN; varying float vD; varying vec3 vTint; varying float vSeed;
    void main(){
      vec4 w = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        w = instanceMatrix * w;
        vSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
      #else
        vSeed = 0.0;
      #endif
      w = modelMatrix * w;
      vW = w.xyz; vN = normal;
      #ifdef USE_INSTANCING_COLOR
        vTint = instanceColor;
      #else
        vTint = vec3(1.0);
      #endif
      vec4 mv = viewMatrix * w; vD = -mv.z;
      gl_Position = projectionMatrix * mv;
    }`;
  const CITY_FRAG = /* glsl */`
    varying vec3 vW; varying vec3 vN; varying float vD; varying vec3 vTint; varying float vSeed;
    uniform float uTime, uMirror, uLights;
    ${NOISE}
    ${FOG}
    void main(){
      vec3 n = normalize(vN);
      float top = step(0.5, abs(n.y));
      vec2 f = abs(n.x) > 0.5 ? vec2(vW.z, abs(vW.y)) : vec2(vW.x, abs(vW.y));
      vec2 g = f / vec2(1.15, 1.5); vec2 id = floor(g); vec2 q = fract(g);
      float win = step(0.18, q.x) * step(q.x, 0.82) * step(0.22, q.y) * step(q.y, 0.78) * (1.0 - top);
      float h = hash12(id + vSeed * 91.0);
      float lit = step(0.52, h) * win;
      vec3 wc = mix(vec3(0.55, 0.62, 0.8), vec3(0.85, 0.72, 0.52), step(0.45, hash12(id * 1.7 + vSeed)));
      float flick = 1.0 - 0.6 * step(0.985, hash12(id + floor(uTime * 1.5)));
      vec3 col = vec3(0.03, 0.031, 0.04) * vTint;
      col += wc * lit * (0.3 + 0.7 * hash12(id + 3.3)) * uLights * flick;
      col += vec3(0.55, 0.42, 0.38) * smoothstep(4.0, 0.3, abs(vW.y)) * (1.0 - top) * 0.22 * uLights;
      col *= 1.0 - top * 0.6;
      col *= mix(1.0, 0.42, uMirror);
      col = applyFog(col, vD);
      gl_FragColor = vec4(col, 1.0);
    }`;
  const MOTE_VERT = /* glsl */`
    attribute vec4 aSeed; uniform float uTime, uSize; uniform vec3 uCam; varying float vA;
    void main(){
      vec3 box = vec3(30.0, 16.0, 34.0);
      vec3 p = aSeed.xyz * box + vec3(sin(uTime * 0.3 + aSeed.w * 20.0) * 0.8, uTime * (0.25 + aSeed.w * 0.5), cos(uTime * 0.23 + aSeed.w * 9.0) * 0.8);
      p = mod(p - uCam + box * 0.5, box) - box * 0.5 + uCam;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_PointSize = uSize * (0.5 + aSeed.w) * (60.0 / max(1.0, -mv.z));
      vA = (0.4 + 0.6 * sin(uTime * 2.0 + aSeed.w * 30.0) * 0.5 + 0.3) * smoothstep(1.0, 4.0, -mv.z);
      gl_Position = projectionMatrix * mv;
    }`;
  const MOTE_FRAG = `uniform vec3 uColor; uniform float uOpacity; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(uColor * a * vA * uOpacity, a * vA * uOpacity); }`;

  const RAIN_VERT = /* glsl */`
    attribute vec4 aSeed; attribute float aEnd;
    uniform float uTime, uLen, uWind; uniform vec3 uCam;
    varying float vA;
    void main(){
      vec3 box = vec3(26.0, 18.0, 30.0);
      vec3 base = aSeed.xyz * box;
      float speed = 11.0 + aSeed.w * 7.0;
      vec3 p = base - vec3(0.0, uTime * speed, 0.0);
      p = mod(p - uCam + box * 0.5, box) - box * 0.5 + uCam;
      p.x += (p.y - uCam.y) * uWind;
      p += aEnd * vec3(uWind, 1.0, 0.0) * uLen * (0.6 + aSeed.w * 0.6);
      vA = (0.25 + aSeed.w * 0.5) * (1.0 - aEnd * 0.9);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }`;
  const RAIN_FRAG = `uniform vec3 uColor; uniform float uOpacity; varying float vA; void main(){ gl_FragColor = vec4(uColor, vA * uOpacity); }`;

  // the residue thread: flowing pulses, colour shifts from purple to cursed red
  const THREAD_VERT = /* glsl */`
    varying vec2 vUv; varying float vD; varying vec3 vN; varying vec3 vV;
    uniform float uSwell;
    void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position + normal * uSwell, 1.0); vD = -mv.z; vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
  const THREAD_FRAG = /* glsl */`
    varying vec2 vUv; varying float vD; varying vec3 vN; varying vec3 vV;
    uniform float uTime, uReveal, uLead, uIntensity, uDanger, uHalo, uDistFade;
    uniform vec3 uColA, uColB;
    ${NOISE}
    void main(){
      float u = vUv.x;
      if (u > uReveal + uLead) discard;
      float head = smoothstep(uReveal + uLead, uReveal + uLead - 0.004, u);
      float pulse = pow(0.5 + 0.5 * sin(u * 900.0 - uTime * 5.0), 8.0);
      float flick = 0.75 + 0.25 * vnoise(vec2(u * 400.0, uTime * 2.0));
      float rim = pow(1.0 - abs(dot(vN, vV)), uHalo > 0.5 ? 1.2 : 0.4);
      vec3 col = mix(uColA, uColB, clamp(uDanger, 0.0, 1.0));
      float a = (uHalo > 0.5 ? rim * 0.35 : 0.65 + rim * 0.5) * flick * head * uIntensity;
      col = col * (1.0 + pulse * 1.6) + vec3(1.0) * pulse * 0.25;
      a *= mix(1.0, smoothstep(140.0, 30.0, vD) * 0.85 + 0.15, uDistFade);
      gl_FragColor = vec4(col * a, a);
    }`;

  const DOME_VERT = `varying vec3 vP; varying vec3 vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const DOME_FRAG = /* glsl */`
    varying vec3 vP; varying vec3 vN; uniform float uCurtain, uTime, uR;
    ${NOISE}
    void main(){
      float h = vP.y / uR;                       // 1 at the top, 0 at the horizon
      float drip = fbm(vec2(atan(vP.z, vP.x) * 6.0, uTime * 0.12)) * 0.25 + fbm(vec2(atan(vP.z, vP.x) * 40.0, 1.0)) * 0.05;
      float edge = 1.0 - uCurtain * 1.15 + drip;
      float cover = smoothstep(edge - 0.01, edge + 0.05, h);
      if (cover < 0.01) discard;
      float sheen = fbm(vec2(atan(vP.z, vP.x) * 3.0, h * 4.0 - uTime * 0.05));
      vec3 col = vec3(0.012, 0.006, 0.02) + vec3(0.12, 0.05, 0.2) * sheen * 0.35;
      col += vec3(0.55, 0.25, 0.85) * smoothstep(0.04, 0.0, abs(h - edge)) * 0.8;
      gl_FragColor = vec4(col, cover * 0.97);
    }`;

  const DOMAIN_VERT = `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const DOMAIN_FRAG = /* glsl */`
    varying vec3 vDir; uniform float uVoid, uShrine, uIdle, uTime, uOpacity;
    ${NOISE}
    void main(){
      vec3 d = normalize(vDir);
      float lon = atan(d.z, d.x), lat = asin(clamp(d.y, -1.0, 1.0));
      // idle: dark barrier with veins of energy
      float veins = smoothstep(0.03, 0.0, abs(fbm(vec2(lon, lat) * 4.0 + uTime * 0.05) - 0.5));
      vec3 idle = vec3(0.01, 0.008, 0.018) + vec3(0.45, 0.32, 0.75) * veins * 0.6;
      // Unlimited Void: blinding centre, information rushing past forever
      vec2 g = vec2(lon * 24.0, lat * 18.0 - uTime * 3.0);
      float h = hash12(floor(g));
      float streak = smoothstep(0.93, 1.0, h) * smoothstep(0.5, 0.0, abs(fract(g.x) - 0.5)) * (0.6 + 0.4 * sin(uTime * 9.0 + h * 50.0));
      vec3 vcol = mix(vec3(0.95, 0.98, 1.0), vec3(0.02, 0.05, 0.16), smoothstep(0.0, 1.2, abs(lat) + abs(sin(lon)) * 0.4));
      vcol += vec3(0.7, 0.85, 1.0) * streak;
      // Malevolent Shrine: blood sky, cut by endless lines
      float cuts = smoothstep(0.015, 0.0, abs(fract(lon * 3.0 + lat * 5.0 + floor(uTime * 6.0) * 0.37) - 0.5) - 0.48);
      vec3 scol = mix(vec3(0.05, 0.0, 0.01), vec3(0.6, 0.02, 0.06), smoothstep(-0.6, 0.6, lat)) + vec3(1.0, 0.85, 0.8) * cuts * 0.5;
      vec3 col = idle * uIdle;
      col = mix(col, vcol, uVoid);
      col = mix(col, scol, uShrine);
      gl_FragColor = vec4(col, uOpacity);
    }`;

  const POST_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  const POST_FRAG = /* glsl */`
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes, uShake, uRevealPos;
    uniform float uTime, uRGB, uGlitch, uSeed, uFlash, uSmash, uSlash, uSlashSeed, uVignette, uGrain, uFreeze, uExposure, uReveal, uSat, uPrint;
    ${NOISE}
    vec3 slashes(vec2 uv, float seed){
      vec3 acc = vec3(0.0); vec2 asp = vec2(uRes.x / uRes.y, 1.0);
      for (int i = 0; i < 7; i++){
        float fi = float(i);
        float h1 = hash12(vec2(seed, fi)), h2 = hash12(vec2(fi, seed + 3.1)), h3 = hash12(vec2(seed * 1.7, fi * 2.3));
        if (h3 > uSlash) continue;
        float ang = (h1 - 0.5) * 2.6; vec2 n = vec2(-sin(ang), cos(ang));
        vec2 c = vec2(0.5) + (vec2(h2, h3) - 0.5) * 0.7;
        float d = dot((uv - c) * asp, n);
        acc.x += smoothstep(0.0025, 0.0, abs(d)); acc.y += smoothstep(0.03, 0.0, abs(d)) * 0.5; acc.z += sign(d) * smoothstep(0.08, 0.0, abs(d));
      }
      return acc;
    }
    void main(){
      vec2 uv = vUv + uShake;
      float band = floor(uv.y * (10.0 + 40.0 * hash12(vec2(uSeed, 1.0))));
      float hb = hash12(vec2(band, uSeed));
      float g = step(1.0 - uGlitch * 0.55, hb);
      uv.x += g * (hash12(vec2(band, uSeed + 9.0)) - 0.5) * 0.12 * uGlitch;
      vec3 sl = vec3(0.0);
      if (uSlash > 0.0) { sl = slashes(uv, uSlashSeed); uv += vec2(0.004, -0.003) * sl.z * uSlash; }
      float ca = (uRGB + g * 0.6) * 0.006;
      vec3 col;
      col.r = texture2D(uTex, uv + vec2(ca, 0.0)).r;
      col.g = texture2D(uTex, uv).g;
      col.b = texture2D(uTex, uv - vec2(ca, 0.0)).b;
      if (g > 0.5 && hash12(vec2(band, uSeed + 4.0)) > 0.7) col = col.gbr * 1.2;
      col *= uExposure;
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(l), col, uSat);
      // seeing curses: only the light around the pointer remains
      if (uReveal > 0.0) {
        vec2 asp = vec2(uRes.x / uRes.y, 1.0);
        float d = length((vUv - uRevealPos) * asp);
        float lit = smoothstep(0.34, 0.05, d);
        float halo = smoothstep(0.36, 0.3, d) - smoothstep(0.3, 0.24, d);
        col = mix(col, col * (0.04 + 0.96 * lit) + vec3(0.55, 0.42, 0.85) * halo * 0.3, uReveal);
      }
      // time stopped: drained, cold
      float lf = dot(col, vec3(0.299, 0.587, 0.114));
      if (uPrint > 0.5) {
        // Screen-space ink dots stay sharp as the poster moves in perspective.
        vec2 grid = mat2(.866,.5,-.5,.866) * (uv*uRes) / max(4.0,uRes.y/165.0);
        float dotSize = length(fract(grid)-.5);
        float light = smoothstep(.035,.83,lf);
        float radius = .73 * sqrt(1.0-light);
        float coverage = smoothstep(radius-.1,radius+.1,dotSize);
        vec3 ink = mix(vec3(.032,.024,.051),vec3(1.0,.94,.81),.68*coverage+.32*light);
        float dist = length((uv-uRevealPos)*uRes)/min(uRes.x,uRes.y);
        float edge = 1.0-smoothstep(.002,.006,abs(dist-.132));
        col = mix(col,ink,smoothstep(.129,.135,dist));
        col = mix(col,vec3(1.,.08,.23),edge);
      } else {
        col = mix(col, vec3(lf) * vec3(0.85, 0.92, 1.08), uFreeze * 0.85);
      }
      col = col * (1.0 - 0.6 * clamp(sl.y, 0.0, 1.0) * uSlash) + vec3(1.0, 0.92, 0.9) * clamp(sl.x, 0.0, 1.0) * uSlash + vec3(0.89, 0.1, 0.2) * clamp(sl.y, 0.0, 1.0) * uSlash;
      if (uSmash > 0.0) { float ls = dot(col, vec3(0.333)); col = mix(col, mix(vec3(0.89, 0.1, 0.2), vec3(0.0), step(0.3, ls)), uSmash); }
      col += uFlash;
      vec2 q = vUv - 0.5;
      col *= 1.0 - uVignette * smoothstep(0.25, 0.85, length(q * vec2(1.0, 1.15)));
      col += (hash12(vUv * uRes + fract(uTime) * 91.0) - 0.5) * uGrain;
      gl_FragColor = vec4(col, 1.0);
    }`;

  /* ----------------------------------------------------------------- Path */
  // Camera path through the whole journey (x, y, z). Named stops are used by
  // scenes.js to map each chapter's scroll range onto the path.
  const STOPS = [
    ['heroStart', [0, 14, 40]],
    ['hero', [0, 7, 24]],
    ['street', [0, 1.8, 6]],
    ['avenue', [1.2, 1.7, -22]],
    ['crossing', [0, 1.75, -40]],
    ['curtain', [-1.5, 2.2, -58]],
    ['energy', [-4, 3, -82]],
    ['rise', [-2, 9, -112]],
    ['high', [3, 15, -142]],
    ['arcsIn', [9, 12, -172]],
    ['arcsOut', [9, 12, -262]],
    ['sorcerers', [2, 10, -292]],
    ['techniques', [-6, 8, -322]],
    ['domainIn', [0, 6, -350]],
    ['domain', [0, 6, -372]],
    ['domainDeep', [0, 4, -392]],
    ['finale', [190, 150, -185]],
  ];

  const rig = {
    // camera
    u: 0, look: 0.014, sway: 1, roll: 0, fov: 55,
    // look-at bias toward a point (e.g. a poster)
    focusX: 0, focusY: 0, focusZ: 0, focusAmt: 0,
    // atmosphere
    sky: [0.012, 0.014, 0.03], horizon: [0.03, 0.03, 0.05], skyInk: [0.12, 0.08, 0.2], skyInkAmt: 0.4,
    fog: [0.02, 0.02, 0.035], fogDensity: 0.03, exposure: 1, saturation: 1,
    city: 1, signs: 1, cross: 1, wet: 1,
    rain: 0, rainSpeed: 1, rainLen: 0.9, wind: 0.06,
    thread: 1, threadDanger: 0, threadLead: 0.025, threadReveal: 0, threadSwell: 0, motes: 0, moteColor: [0.62, 0.5, 0.9],
    curtain: 0, reveal: 0, freeze: 0,
    domain: 0, void: 0, shrine: 0,
    // post
    rgb: 0.15, glitch: 0, flash: 0, smash: 0, slash: 0, vignette: 0.6, grain: 0.05, shake: 0,
  };

  const state = {
    ready: false, time: 0, rainTime: 0, threadTime: 0, last: 0, camU: 0,
    mouse: { x: 0, y: 0, tx: 0, ty: 0, px: 0.5, py: 0.5, tpx: 0.5, tpy: 0.5 },
    glitchSeed: 0, slashSeed: 0, stopsU: {}, posters: [], signs: [], textures: {}, threadEnd: 1, focus: null, focusAmt: 0, lastTouch: 0,
  };

  let renderer, scene, camera, rt, post, postScene, postCam;
  let path, threadCurve, thread, threadHalo, rainMesh, moteMesh, ground, sky, dome, domainSphere, city, cityMirror, cityMat, mirrorMat;
  let fogU;
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpF = new THREE.Vector3();

  /* -------------------------------------------------------------- Helpers */
  const C = (arr) => new THREE.Color(arr[0], arr[1], arr[2]);
  function canvasTexture(draw, w, h) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d'); draw(ctx, w, h);
    const t = new THREE.CanvasTexture(cv);
    t.anisotropy = 4;
    return t;
  }
  // A plane of text in the world (vertical = Japanese written top to bottom)
  function textPlane(text, { font = '"Yuji Syuku", serif', size = 200, color = '#E8E3DA', glow = null, vertical = false, height = 10, opacity = 1, stroke = false } = {}) {
    const chars = Array.from(text);
    const pad = size * 0.35;
    const meas = document.createElement('canvas').getContext('2d');
    meas.font = `${size}px ${font}`;
    const w = vertical ? Math.ceil(size + pad * 2) : Math.ceil(meas.measureText(text).width + pad * 2);
    const h = vertical ? Math.ceil(chars.length * size * 1.02 + pad * 2) : Math.ceil(size * 1.3 + pad * 2);
    const tex = canvasTexture((ctx) => {
      ctx.font = `${size}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = size * 0.25; }
      const paint = (s, x, y) => { if (stroke) { ctx.lineWidth = Math.max(2, size * 0.02); ctx.strokeStyle = color; ctx.strokeText(s, x, y); } else { ctx.fillStyle = color; ctx.fillText(s, x, y); } };
      if (vertical) chars.forEach((ch, i) => paint(ch, w / 2, pad + size * (i + 0.55) * 1.02));
      else paint(text, w / 2, h / 2);
    }, w, h);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity, fog: true, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(height * (w / h), height), mat);
    return mesh;
  }

  /* --------------------------------------------------------------- Build */
  function buildPath() {
    const pts = STOPS.map((s) => new THREE.Vector3(s[1][0], s[1][1], s[1][2]));
    path = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
    // u (arc-length 0..1) of each named stop
    const samples = 3000;
    const sampled = [];
    for (let i = 0; i <= samples; i++) sampled.push(path.getPointAt(i / samples));
    STOPS.forEach(([name], k) => {
      let best = 0, bd = Infinity;
      sampled.forEach((p, i) => { const d = p.distanceToSquared(pts[k]); if (d < bd) { bd = d; best = i; } });
      state.stopsU[name] = best / samples;
    });
    // the thread runs beside the camera path: below-right, weaving
    const tpts = [];
    state.threadEnd = state.stopsU.domainDeep || 1;
    for (let i = 0; i <= 600; i++) {
      const u = (i / 600) * state.threadEnd;
      const p = path.getPointAt(u);
      const tng = path.getTangentAt(u);
      const side = new THREE.Vector3().crossVectors(tng, new THREE.Vector3(0, 1, 0)).normalize();
      const wob = Math.sin(u * 60) * 0.35;
      p.addScaledVector(side, 1.1 + wob).add(new THREE.Vector3(0, -0.75 + Math.cos(u * 45) * 0.25, 0));
      tpts.push(p);
    }
    threadCurve = new THREE.CatmullRomCurve3(tpts);
  }

  function threadMaterial(halo) {
    return new THREE.ShaderMaterial({
      vertexShader: THREAD_VERT, fragmentShader: THREAD_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 }, uReveal: { value: 0 }, uLead: { value: 0.025 }, uIntensity: { value: 1 }, uDanger: { value: 0 }, uHalo: { value: halo ? 1 : 0 }, uSwell: { value: 0 }, uDistFade: { value: 1 },
        uColA: { value: new THREE.Color('#9b82cf') }, uColB: { value: new THREE.Color('#E21B35') },
      },
    });
  }

  function buildThread() {
    const segs = perf.tier === 0 ? 900 : 1800;
    thread = new THREE.Mesh(new THREE.TubeGeometry(threadCurve, segs, 0.045, 6, false), threadMaterial(false));
    threadHalo = new THREE.Mesh(new THREE.TubeGeometry(threadCurve, Math.round(segs / 2), 0.22, 8, false), threadMaterial(true));
    thread.frustumCulled = threadHalo.frustumCulled = false;
    scene.add(threadHalo, thread);
  }

  function buildCity() {
    const count = perf.tier === 0 ? 70 : perf.tier === 1 ? 120 : 170;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    geo.translate(0, 0.5, 0);
    const mk = (mirror) => new THREE.ShaderMaterial({
      vertexShader: CITY_VERT, fragmentShader: CITY_FRAG, side: mirror ? THREE.DoubleSide : THREE.FrontSide,
      uniforms: Object.assign({ uTime: { value: 0 }, uMirror: { value: mirror ? 1 : 0 }, uLights: { value: 1 } }, fogU),
    });
    cityMat = mk(false); mirrorMat = mk(true);
    city = new THREE.InstancedMesh(geo, cityMat, count);
    cityMirror = new THREE.InstancedMesh(geo, mirrorMat, count);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    let i = 0;
    const put = (x, z, w, d, h) => {
      if (i >= count) return;
      p.set(x, 0, z); s.set(w, h, d); m.compose(p, q, s); city.setMatrixAt(i, m);
      p.set(x, 0, z); s.set(w, -h, d); m.compose(p, q, s); cityMirror.setMatrixAt(i, m);
      const tint = 0.5 + Math.random() * 0.6;
      city.setColorAt(i, new THREE.Color(tint, tint, tint * 1.05)); cityMirror.setColorAt(i, new THREE.Color(tint, tint, tint * 1.1));
      i++;
    };
    // avenue walls on both sides, then the four corners of the crossing
    for (let z = 16; z > -30; z -= 7 + Math.random() * 3) {
      const wl = 6 + Math.random() * 3, wr = 6 + Math.random() * 3;
      put(-7.6 - wl / 2, z, wl, 6.5, 10 + Math.random() * 26);
      put(7.6 + wr / 2, z, wr, 6.5, 10 + Math.random() * 26);
    }
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      for (let k = 0; k < 8; k++) put(sx * (16 + Math.random() * 14), -48 + sz * (16 + Math.random() * 16), 7 + Math.random() * 6, 7 + Math.random() * 6, 14 + Math.random() * 40);
    });
    // far skyline for depth
    while (i < count) {
      const side=Math.random()<.5?-1:1;
      // Keep the stairway and the poster walk clear of random towers.
      put(side*(25+Math.random()*85), -60-Math.random()*120, 8+Math.random()*10, 8+Math.random()*10, 20+Math.random()*70);
    }
    city.count = cityMirror.count = i;
    city.instanceMatrix.needsUpdate = cityMirror.instanceMatrix.needsUpdate = true;
    scene.add(city);
    if (perf.tier > 0) scene.add(cityMirror);
  }

  // The approach to Jujutsu High: a stair climbing into the fog, passing under gates
  function buildApproach() {
    const u0 = state.stopsU.rise, u1 = state.stopsU.arcsIn;
    const steps = 46, gates = 7;
    const stepMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.07, 0.065, 0.075), fog: true }), steps);
    const gateMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.03, 0.025, 0.03), fog: true }), gates * 4);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < steps; i++) {
      const u = u0 + (u1 - u0) * (i / (steps - 1));
      const pt = path.getPointAt(u), tg = path.getTangentAt(u);
      q.setFromUnitVectors(new THREE.Vector3(0, 0, -1), new THREE.Vector3(tg.x, 0, tg.z).normalize());
      p.set(pt.x, pt.y - 4.6, pt.z); sc.set(7, 0.35, 1.3);
      m.compose(p, q, sc); stepMesh.setMatrixAt(i, m);
    }
    let k = 0;
    for (let g = 0; g < gates; g++) {
      const u = u0 + (u1 - u0) * ((g + 0.5) / gates);
      const pt = path.getPointAt(u), tg = path.getTangentAt(u);
      q.setFromUnitVectors(new THREE.Vector3(0, 0, -1), new THREE.Vector3(tg.x, 0, tg.z).normalize());
      const base = new THREE.Vector3(pt.x, pt.y - 4.5, pt.z);
      const side = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
      const parts = [[-3, 3.7, 0.45, 7.4, 0.45], [3, 3.7, 0.45, 7.4, 0.45], [0, 7.5, 8.8, 0.45, 0.7], [0, 6.3, 7, 0.3, 0.3]];
      parts.forEach(([ox, oy, w, h, d]) => {
        p.copy(base).addScaledVector(side, ox).addScaledVector(up, oy); sc.set(w, h, d);
        m.compose(p, q, sc); gateMesh.setMatrixAt(k++, m);
      });
    }
    scene.add(stepMesh, gateMesh);
  }

  function buildMotes() {
    const count = perf.settings.dust * 2;
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < count * 4; i++) seeds[i] = Math.random();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
    moteMesh = new THREE.Points(g, new THREE.ShaderMaterial({
      vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uSize: { value: 3 * perf.dpr() }, uCam: { value: new THREE.Vector3() }, uColor: { value: new THREE.Color() }, uOpacity: { value: 0 } },
    }));
    moteMesh.frustumCulled = false; moteMesh.renderOrder = 7;
    scene.add(moteMesh);
  }

  // Neon words: original signage made of type (no real brands)
  const SIGNS = [
    ['渋谷', [-7.2, 9, 2], 'v', '#E8E3DA', 3.8], ['SHIBUYA', [7.3, 12, -6], 'v', '#9b82cf', 1.4], ['営業中', [-7.3, 5, -12], 'v', '#E21B35', 1.6],
    ['出口 EXIT', [7.2, 4.5, -18], 'h', '#cfe0ff', 1.1], ['10.31', [-7.2, 14, -24], 'h', '#E8E3DA', 2.2], ['HALLOWEEN', [7.1, 9, -28], 'v', '#E21B35', 1.2],
    ['薬', [-7.2, 3.5, 8], 'v', '#9fe0c8', 2], ['24H', [7.2, 3.2, 10], 'h', '#E8E3DA', 1.2], ['渋谷', [0, 26, -80], 'h', '#E8E3DA', 16],
  ];
  function buildSigns() {
    SIGNS.forEach(([text, pos, dir, color, h]) => {
      const vertical = dir === 'v' && /[^\x00-\x7F]/.test(text);
      const latinVertical = dir === 'v' && !vertical;
      const plane = textPlane(text, { font: /[^\x00-\x7F]/.test(text) ? '"Yuji Syuku", serif' : '"Anton", sans-serif', size: 160, color, glow: color, vertical, height: h * (vertical ? Math.max(1, Array.from(text).length) : 1) });
      plane.position.set(pos[0], pos[1], pos[2]);
      if (Math.abs(pos[0]) > 1) plane.rotation.y = pos[0] < 0 ? Math.PI / 2 : -Math.PI / 2;
      if (latinVertical) plane.rotation.z = Math.PI / 2;
      plane.material.blending = THREE.AdditiveBlending;
      plane.renderOrder = 6;
      scene.add(plane);
      // reflection in the wet street
      const mir = plane.clone(); mir.material = plane.material.clone(); mir.material.opacity = 0.28;
      mir.position.y = -pos[1]; mir.scale.y = -1; mir.renderOrder = 3;
      scene.add(mir);
      state.signs.push({ plane, mir, base: 1, phase: Math.random() * 10, flick: Math.random() < 0.35 });
    });
  }

  function buildGround() {
    const geo = new THREE.PlaneGeometry(260, 220, 1, 1);
    geo.rotateX(-Math.PI / 2);
    ground = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      vertexShader: GROUND_VERT, fragmentShader: GROUND_FRAG, transparent: true, depthWrite: false,
      uniforms: Object.assign({ uTime: { value: 0 }, uRain: { value: 0 }, uWet: { value: 1 }, uCross: { value: 1 } }, fogU),
    }));
    ground.position.set(0, 0, -40);
    ground.renderOrder = 2;
    scene.add(ground);
  }

  function buildRain() {
    const count = perf.settings.rain;
    const seeds = new Float32Array(count * 8), ends = new Float32Array(count * 2), pos = new Float32Array(count * 6);
    for (let i = 0; i < count; i++) {
      const s = [Math.random(), Math.random(), Math.random(), Math.random()];
      seeds.set(s, i * 8); seeds.set(s, i * 8 + 4); ends[i * 2] = 0; ends[i * 2 + 1] = 1;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
    g.setAttribute('aEnd', new THREE.BufferAttribute(ends, 1));
    rainMesh = new THREE.LineSegments(g, new THREE.ShaderMaterial({
      vertexShader: RAIN_VERT, fragmentShader: RAIN_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uLen: { value: 0.9 }, uWind: { value: 0.06 }, uCam: { value: new THREE.Vector3() }, uColor: { value: new THREE.Color(0.75, 0.8, 0.95) }, uOpacity: { value: 0 } },
    }));
    rainMesh.frustumCulled = false;
    rainMesh.renderOrder = 5;
    scene.add(rainMesh);
  }

  function buildSky() {
    sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.ShaderMaterial({
      vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false,
      uniforms: { uTop: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uInk: { value: new THREE.Color() }, uInkAmt: { value: 0.4 }, uTime: { value: 0 } },
    }));
    sky.renderOrder = -10;
    scene.add(sky);
  }

  function buildCurtain() {
    const R = 75;
    const geo = new THREE.SphereGeometry(R, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2);
    dome = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, side: THREE.BackSide, transparent: true, depthWrite: false,
      uniforms: { uCurtain: { value: 0 }, uTime: { value: 0 }, uR: { value: R } },
    }));
    dome.position.set(0, 0, -48);
    dome.renderOrder = 3;
    scene.add(dome);
    const kanji = textPlane('帳', { size: 260, color: '#c9b8f0', glow: '#9b82cf', height: 26, opacity: 0 });
    kanji.position.set(0, 34, -110);
    kanji.material.blending = THREE.AdditiveBlending;
    kanji.renderOrder = 6;
    scene.add(kanji);
    state.curtainKanji = kanji;
  }

  // Large words that mark each chapter of the thread
  function buildChapterType() {
    const add = (text, opts, pos, rotY = 0) => { const m = textPlane(text, opts); m.position.set(pos[0], pos[1], pos[2]); m.rotation.y = rotY; m.material.blending = THREE.AdditiveBlending; m.renderOrder = 6; scene.add(m); return m; };
    state.chapterType = {
      energy: add('呪力', { size: 220, color: '#9b82cf', glow: '#49365F', height: 9, vertical: true, opacity: 0.85 }, [-12, 6, -96], 0.5),
      residue: add('残穢', { size: 180, color: '#E8E3DA', height: 5, vertical: true, opacity: 0.5 }, [4, 4, -90], -0.4),
      high: add('高専', { size: 240, color: '#E8E3DA', glow: '#9b82cf', height: 12, vertical: true, opacity: 0.9 }, [-10, 16, -160], 0.5),
      highEn: add('TOKYO JUJUTSU HIGH', { font: '"Anton", sans-serif', size: 160, color: '#E8E3DA', height: 2.2, opacity: 0.8 }, [6, 9, -150], -0.3),
      sorcerers: add('術師', { size: 240, color: '#E8E3DA', height: 14, vertical: true, opacity: 0.35, stroke: true }, [-14, 10, -300], 0.6),
      techniques: add('術式', { size: 240, color: '#E21B35', height: 12, vertical: true, opacity: 0.3, stroke: true }, [10, 8, -330], -0.6),
      domain: add('領域展開', { size: 220, color: '#E8E3DA', glow: '#9b82cf', height: 3.2, opacity: 0.9 }, [0, 9.5, -386]),
    };
  }

  function buildDomain() {
    domainSphere = new THREE.Mesh(new THREE.SphereGeometry(26, 48, 24), new THREE.ShaderMaterial({
      vertexShader: DOMAIN_VERT, fragmentShader: DOMAIN_FRAG, side: THREE.BackSide, transparent: true, depthWrite: false,
      uniforms: { uVoid: { value: 0 }, uShrine: { value: 0 }, uIdle: { value: 1 }, uTime: { value: 0 }, uOpacity: { value: 0 } },
    }));
    domainSphere.position.set(0, 6, -378);
    domainSphere.renderOrder = 4;
    scene.add(domainSphere);
    // the unstable core
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.7, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color('#E8E3DA'), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending }));
    core.position.set(0, 6, -384);
    scene.add(core);
    state.core = core;
  }

  /* Posters: one window per story arc, hung along the thread */
  function arcPanelTexture(arc) {
    return canvasTexture((ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#151515'); g.addColorStop(1, '#080808');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(232,227,218,0.25)'; ctx.lineWidth = 4; ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.fillStyle = '#E8E3DA'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const chars = Array.from(arc.jp.replace(/\s/g, ''));
      const size = Math.min(150, (h - 260) / chars.length);
      ctx.font = `${size}px "Yuji Syuku", serif`;
      chars.forEach((ch, i) => ctx.fillText(ch, w / 2, 120 + size * (i + 0.5)));
      ctx.font = '600 34px "JetBrains Mono", monospace'; ctx.fillStyle = '#E21B35';
      ctx.fillText(arc.season.toUpperCase(), w / 2, h - 120);
      ctx.fillStyle = '#bdb7ad'; ctx.fillText(arc.range.toUpperCase(), w / 2, h - 72);
    }, 600, 848);
  }
  const gallery = { position: 0, target: 0 };
  function sealTexture() {
    return canvasTexture((ctx,w,h) => {
      const tau = Math.PI*2;
      ctx.translate(w/2,h/2);
      const haze = ctx.createRadialGradient(0,0,30,0,0,510);
      for (const [at,opacity] of [[0,.48],[.55,.26],[.74,.11],[1,0]]) haze.addColorStop(at,'rgba(255,255,255,'+opacity+')');
      ctx.fillStyle=haze; ctx.fillRect(-512,-512,1024,1024);
      ctx.strokeStyle=ctx.fillStyle='#fff';
      function circle(r,width,alpha) {
        ctx.globalAlpha=alpha; ctx.lineWidth=width; ctx.beginPath(); ctx.arc(0,0,r,0,tau); ctx.stroke();
      }
      circle(362,1.5,.58); circle(371,3,.65); circle(420,1,.55); circle(425,1,.35);
      for(let i=0;i<168;i++) {
        ctx.rotate(tau/168);
        ctx.globalAlpha=i%6===0 ? .86:.4;
        ctx.fillRect(-1,376,2,i%6===0?36:i%2?10:16);
        if (i%24===0) {
          ctx.save();ctx.translate(0,422);ctx.rotate(Math.PI/4);
          ctx.fillRect(-8,-8,16,16);ctx.restore();
        }
      }
      for(let j=0;j<2;j++){
        ctx.globalAlpha=.45;ctx.lineWidth=1.5;ctx.beginPath();
        for(let i=0;i<=7;i++){
          const a=(i*2+j*.5)*tau/7;
          ctx.lineTo(Math.cos(a)*360,Math.sin(a)*360);
        }
        ctx.stroke();
      }
      // Broken concentric brush marks.
      for(let i=0;i<70;i++){
        ctx.globalAlpha=.14+(i%5)*.04;ctx.lineWidth=i%3+1;
        const a=i*2.399;
        ctx.beginPath();ctx.arc(0,0,325+Math.sin(i)*17,a,a+.12+(i%9)*.07);ctx.stroke();
      }
    },1024,1024);
  }

  // Both rows are in the same world as the shrine. The traveller turns toward
  // alternate walls as the camera approaches each fixed print.
  const stride=14;
  function buildArcs() {
    gallery.camera=camera;
    gallery.section=document.getElementById('episodes');
    YAC.ARCS.forEach((arc,i)=>{
      const meta=YAC.ART.scenes[arc.poster];
      const w=4.2,h=w*meta.h/meta.w;
      const group=new THREE.Group(), side=i%2?1:-1;
      group.position.set(9+side*4.8,12,-181-stride*i);
      group.rotation.y=-side*.72;
      const frame=new THREE.Mesh(new THREE.PlaneGeometry(w+.11,h+.11),new THREE.MeshBasicMaterial({color:0xffedd7}));
      frame.position.z=-.022;
      const mat=new THREE.Mesh(new THREE.PlaneGeometry(w+.55,h+.55),new THREE.MeshBasicMaterial({color:0x1b1724}));
      mat.position.z=-.05;
      const art=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:arcPanelTexture(arc),fog:false}));
      art.userData.arc=arc.id;
      group.add(mat,frame,art);
      group.visible=false;
      scene.add(group);
      state.posters.push({arc,group,art,frame,h,loaded:false});
    });
  }

  function walkArcs(position){
    if(env.reducedMotion||Math.abs(position-gallery.position)>1.35)gallery.position=position;
    gallery.target=position;
  }

  function walkCamera(dt,rect){
    const G=gallery;
    const entering=clamp(rect.top/innerHeight,0,1);
    const presence=clamp(Math.min(1-entering,rect.bottom/innerHeight)*1.6,0,1);
    if(!presence){
      G.items.forEach(p=>p.group.visible=false);
      return false;
    }
    G.position=lerp(G.position,G.target,1-Math.exp(-15*dt));
    if(Math.abs(G.position-G.target)<.001)G.position=G.target;
    const compact=innerWidth<940||innerHeight<540;
    const unit=2*Math.tan(camera.fov*Math.PI/360);
    const fraction=compact?Math.min(.43,camera.aspect*.84):Math.min(.637,camera.aspect*.414);
    const distance=6/(unit*fraction);
    const side=-Math.cos(G.position*Math.PI);
    const offset=Math.min(distance*.36,3.1);
    const forward=Math.sqrt(distance*distance-offset*offset);
    const turn=env.reducedMotion ? 1 : clamp(1-entering*1.55,0,1);
    const sway=env.reducedMotion||rig.freeze>.5?0:.08;
    const z=-181-stride*G.position+forward+entering*11;
    const x=9+side*(4.8-offset)*turn;
    const y=12-(compact ? .075 : 0)*unit*distance;
    const mix=presence*presence*(3-2*presence);
    camera.position.lerp(tmpA.set(x+state.mouse.x*sway,y-state.mouse.y*sway,z),mix);
    const yaw=-Math.atan2(side*offset*turn,forward)-state.mouse.x*sway*.1;
    camera.rotation.set(lerp(camera.rotation.x,0,mix),lerp(camera.rotation.y,yaw,mix),lerp(camera.rotation.z,0,mix),'YXZ');
    G.items.forEach((p,i)=>{
      const gap=i-G.position;
      p.group.visible=gap>-.99;
      const light=clamp(1.05-.43*Math.abs(gap),.13,1)*presence;
      p.art.material.color.setScalar(light);
      p.frame.material.color.setRGB(light,.926*light,.84*light);
    });
    return true;
  }

  function loadPosterTextures() {
    if (location.protocol === 'file:' && !window.YAC_ARC_IMAGES) {
      if (!gallery.packing) {
        gallery.packing = true;
        const script=document.createElement('script');
        script.onload=()=>{if(window.YAC_ARC_IMAGES) loadPosterTextures();};
        script.onerror=()=>{gallery.packing=false;};
        script.src='js/arc-images.js';
        document.head.append(script);
      }
      return;
    }
    state.posters.forEach(p => {
      if(p.loaded||p.loading)return;
      const src = location.protocol==='file:' ? window.YAC_ARC_IMAGES[p.arc.poster] : YAC.sceneArt(p.arc.poster,true);
      if (!src) return;
      p.loading=true;
      const img = new Image();
      img.onload=()=>{
        const tex=new THREE.CanvasTexture(img);
        tex.anisotropy=4;
        const old=p.art.material.map;
        p.art.material.map=tex;
        p.art.material.needsUpdate=true;
        old.dispose();
        p.loaded=true; p.loading=false;
      };
      img.onerror=()=>{p.loading=false;};
      img.src=src;
    });
  }
  // Each character print uses the existing transparent portrait, local type and palette.
  const people = { scene:null, camera:null, position:0, target:0, top:2, items:[] };
  function portraitTexture(c,img) {
    return canvasTexture((ctx,w,h)=>{
      const accent=c.theme.primary, paper='#fae8cc';
      ctx.fillStyle='#100e17';ctx.fillRect(0,0,w,h);
      const wash=ctx.createLinearGradient(0,0,w*.4,h);
      wash.addColorStop(0,accent);wash.addColorStop(.8,'#1c1521');
      ctx.fillStyle=wash;ctx.globalAlpha=.39;ctx.fillRect(0,0,w,h);
      ctx.globalAlpha=1;
      ctx.fillStyle=accent;ctx.beginPath();ctx.arc(w*.46,h*.36,w*.49,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#170f1b';ctx.globalAlpha=.33;
      for(let y=0;y<h;y+=7)for(let x=0;x<w;x+=7)ctx.fillRect(x+(y%2)*3,y,2,2);
      ctx.save();ctx.translate(w*.52,h*.55);ctx.rotate(-.16);
      ctx.font='520px "Yuji Syuku", serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.globalAlpha=.26;ctx.fillStyle=paper;ctx.fillText(c.glyph,0,0);ctx.restore();
      ctx.globalAlpha=1;
      if(img){
        const ratio=Math.min((w*.98)/img.naturalWidth,(h*1.26)/img.naturalHeight);
        const iw=img.naturalWidth*ratio, ih=img.naturalHeight*ratio;
        const x=(w-iw)/2-8,y=Math.max(32,h-ih);
        ctx.save();
        ctx.shadowColor='#07050c88';ctx.shadowOffsetX=10;ctx.shadowOffsetY=14;ctx.shadowBlur=11;
        ctx.drawImage(img,x,y,iw,ih);
        ctx.restore();
      }
      const shade=ctx.createLinearGradient(0,h*.76,0,h);
      shade.addColorStop(0,'rgba(9,7,14,0)');shade.addColorStop(1,'rgba(9,7,14,.84)');
      ctx.fillStyle=shade;ctx.fillRect(0,h*.76,w,h*.24);
      const jp=Array.from(c.nameJP.replace(/\s+/g,''));
      ctx.fillStyle='#100c12';ctx.fillRect(w-77,21,56,31+jp.length*46);
      ctx.fillStyle=paper;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='39px "Yuji Syuku", serif';jp.forEach((ch,j)=>ctx.fillText(ch,w-49,58+j*46));
      ctx.fillStyle=accent;ctx.fillRect(w-77,52+jp.length*46,56,7);
      ctx.fillStyle=paper;ctx.textAlign='left';ctx.font='25px "JetBrains Mono",monospace';
      ctx.fillText('JJK  /  '+String(YAC.CHARACTERS.indexOf(c)+1).padStart(2,'0'),23,h-35);
      ctx.fillStyle=accent;ctx.fillRect(w-92,h-40,70,8);
    },560,800);
  }
  function buildPeople() {
    people.section=document.getElementById('sorcerers');
    people.scene=new THREE.Scene();
    people.scene.background=new THREE.Color('#0a090f');
    people.camera=new THREE.PerspectiveCamera(50,1,.1,160);
    people.seal=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
      map:sealTexture(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color:0xe12a43
    }));
    people.scene.add(people.seal);
    const plane=new THREE.PlaneGeometry(4.2,6),edge=new THREE.PlaneGeometry(4.272,6.072);
    for(const person of YAC.CHARACTERS){
      const group=new THREE.Group();
      const frame=new THREE.Mesh(edge,new THREE.MeshBasicMaterial({color:0xffedcd}));
      frame.position.z=-.012;
      const art=new THREE.Mesh(plane,new THREE.MeshBasicMaterial({color:person.theme.primary}));
      art.userData.arc=person.id;
      group.add(frame,art);people.scene.add(group);
      people.items.push({person,group,art,frame,h:6,color:new THREE.Color(person.theme.primary)});
    }
    new IntersectionObserver((entries,observer)=>{
      if(entries.some(e=>e.isIntersecting)){loadPeople();observer.disconnect();}
    },{rootMargin:'170% 0px'}).observe(people.section);
  }
  function loadPeople(){
    if(people.loading)return;
    people.loading=true;
    function populate(){
      for(const item of people.items){
        const img=new Image();
        const finish=source=>{
          item.art.material.map=portraitTexture(item.person,source);
          item.art.material.needsUpdate=true;
        };
        img.onload=()=>finish(img);
        img.onerror=()=>finish(null);
        const id=item.person.id;
        img.src=window.YAC_PORTRAITS?.[id]||YAC.characterArt(id).src+'.webp';
      }
    }
    if(location.protocol!=='file:'||window.YAC_PORTRAITS){populate();return;}
    const script=document.createElement('script');
    script.src='js/portrait-images.js';
    script.onload=populate;
    script.onerror=()=>people.section.classList.add('flat-only');
    document.head.append(script);
  }

  function choosePerson(index) {
    const G=people;
    const count=G.items.length;
    if(index-G.position>count/2)G.position+=count;
    if(index-G.position<-count/2)G.position-=count;
    G.target=index;
    if(env.reducedMotion || Math.abs(G.top)>=1) G.position=index;
  }
  function drawPeople(dt,rect) {
    const G=people;
    const top=rect.top/innerHeight;
    G.top=top;
    if(top>=1 || rect.bottom<=0) return false;
    loadPeople();
    const aspect=innerWidth/innerHeight, mobile=innerWidth<=760 && aspect<1;
    G.camera.aspect=aspect;
    G.camera.updateProjectionMatrix();
    G.position=lerp(G.position,G.target,env.reducedMotion?1:1-Math.exp(-11*dt));
    if(Math.abs(G.target-G.position)<.001) G.position=G.target;
    const active=G.items[G.target];
    const still=env.reducedMotion||rig.freeze>.5;
    const px=still?0:state.mouse.x, py=still?0:state.mouse.y;
    const unit=2*Math.tan(G.camera.fov*Math.PI/360);
    const lift=mobile ? .078:.065;
    const size=Math.min(mobile ? .435:.539,aspect*(mobile ? .84:.45));
    const shallow=innerHeight<=520;
    const height=shallow ? .42 : size;
    const center=shallow ? .045 : lift;
    const spacing=mobile ? .46:Math.max(.228,height/aspect*.625+.065);
    const n=G.items.length;
    G.seal.position.set(0,(center-top)*unit*45,-45);
    G.seal.rotation.z=(still?0:state.time*.035)+G.position*Math.PI*2/n;
    G.seal.scale.setScalar(unit*45*height*1.86);
    G.seal.material.color.lerp(active.color,still?1:1-Math.exp(-7*dt));
    G.items.forEach((p,i)=>{
      let d=i-G.position;
      if(d>n/2)d-=n;
      if(d<-n/2)d+=n;
      const gap=Math.abs(d);
      p.group.visible=gap<3.2;
      if(!p.group.visible)return;
      const away=Math.min(1,gap);
      const side=Math.sign(d);
      const distance=p.h/(unit*height)*(1+.37*gap+.11*gap*gap);
      const x=spacing*d/(1+Math.max(0,gap-1)*.28);
      const y=center-top-(gap*.007)+(still?0:.003*Math.sin(state.time*1.2+i));
      p.group.position.set(x*unit*aspect*distance,y*unit*distance,-distance);
      p.group.rotation.set(py*.045*(1-away),-side*away*.78+px*.11*(1-away),side*away*.038);
      const brightness=Math.max(.065,1-.54*away-.28*Math.max(0,gap-1));
      p.art.material.color.setScalar(brightness);
      p.frame.material.color.setRGB(brightness,brightness*.92,brightness*.79);
    });
    // The same viewport follows the section into and out of its pin.
    const start=Math.max(0,Math.round((1-rect.bottom/innerHeight)*rt.height));
    const end=Math.min(rt.height,Math.round((1-top)*rt.height));
    rt.scissor.set(0,start,rt.width,Math.max(0,end-start));
    rt.scissorTest=true;
    renderer.setRenderTarget(rt);
    renderer.render(G.scene,G.camera);
    rt.scissorTest=false;
    return true;
  }

  /* ---------------------------------------------------------------- Init */
  async function init(canvas) {
    if (!env.webgl || !window.THREE) return false;
    // colours in this file are written as display (sRGB) values and pass through untouched
    THREE.ColorManagement.enabled = false;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: perf.tier === 2, alpha: false, powerPreference: 'high-performance', stencil: false });
    } catch (e) { return false; }
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    fogU = { uFogColor: { value: new THREE.Color() }, uFogDensity: { value: 0.03 } };
    state.focus = new THREE.Vector3();
    renderer.setClearColor(0x080808, 1);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(rig.fov, window.innerWidth / window.innerHeight, 0.1, 1400);
    scene.fog = new THREE.FogExp2(0x050508, 0.03);

    // text needs the web fonts before it is painted into textures
    if (document.fonts && document.fonts.load) {
      await Promise.race([Promise.all([
        document.fonts.load('160px "Yuji Syuku"', '渋谷呪力高専術師式領域展開帳残穢'),
        document.fonts.load('160px "Anton"', 'SHIBUYA'),
        document.fonts.load('90px "JetBrains Mono"', 'Episodes'),
      ]), YAC.wait(2500)]);
    }

    buildPath();
    buildSky();
    buildGround();
    buildCity();
    buildApproach();
    buildSigns();
    buildCurtain();
    buildChapterType();
    buildArcs();
    gallery.items=state.posters;
    buildPeople();
    loadPosterTextures();
    buildDomain();
    buildThread();
    buildRain();
    buildMotes();

    postScene = new THREE.Scene();
    postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    post = new THREE.ShaderMaterial({
      vertexShader: POST_VERT, fragmentShader: POST_FRAG, depthWrite: false, depthTest: false,
      uniforms: {
        uTex: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uShake: { value: new THREE.Vector2() }, uRevealPos: { value: new THREE.Vector2(0.5, 0.5) },
        uTime: { value: 0 }, uRGB: { value: 0 }, uGlitch: { value: 0 }, uSeed: { value: 0 }, uFlash: { value: 0 }, uSmash: { value: 0 },
        uSlash: { value: 0 }, uSlashSeed: { value: 0 }, uVignette: { value: 0.6 }, uGrain: { value: 0.05 }, uFreeze: { value: 0 },
        uPrint: { value: 0 }, uExposure: { value: 1 }, uReveal: { value: 0 }, uSat: { value: 1 },
      },
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post);
    quad.frustumCulled = false;
    postScene.add(quad);

    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointer, { passive: true });
    if (env.touch && window.DeviceOrientationEvent) window.addEventListener('deviceorientation', onTilt, { passive: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { state.last = performance.now(); requestAnimationFrame(loop); } });
    perf.onChange(resize);

    state.ready = true;
    state.last = performance.now();
    requestAnimationFrame(loop);
    return true;
  }

  function resize() {
    if (!renderer) return;
    const w = window.innerWidth, h = window.innerHeight, dpr = perf.dpr();
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // portrait screens: widen the lens so the world still reads
    camera.fov = w / h < 0.8 ? 72 : rig.fov;
    camera.updateProjectionMatrix();
    post.uniforms.uRes.value.set(Math.floor(w * dpr), Math.floor(h * dpr));
    if (rt) rt.dispose();
    rt = new THREE.WebGLRenderTarget(Math.floor(w * dpr), Math.floor(h * dpr), { depthBuffer: true });
    if (rainMesh) rainMesh.geometry.setDrawRange(0, perf.settings.rain * 2);
    if (moteMesh) moteMesh.geometry.setDrawRange(0, perf.settings.dust * 2);
  }
  function onPointer(e) {
    const m = state.mouse;
    m.tx = (e.clientX / window.innerWidth) * 2 - 1;
    m.ty = (e.clientY / window.innerHeight) * 2 - 1;
    if (e.pointerType === 'touch') state.lastTouch = performance.now();
    m.tpx = e.clientX / window.innerWidth;
    m.tpy = 1 - e.clientY / window.innerHeight;
  }
  function onTilt(e) {
    if (e.gamma == null) return;
    state.mouse.tx = clamp(e.gamma / 30, -1, 1);
    state.mouse.ty = clamp((e.beta - 45) / 30, -1, 1);
  }

  /* ---------------------------------------------------------------- Frame */
  function loop(now) {
    if (!state.ready || document.hidden) return;
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - state.last) / 1000 || 0.016);
    state.last = now;
    // The opaque opening covers this canvas. Save the GPU for film decoding.
    if(document.documentElement.classList.contains('at-entrance'))return;
    const frozen = rig.freeze > 0.5;
    if (!frozen) { state.time += dt; state.threadTime += dt; }
    state.rainTime += dt * rig.rainSpeed;

    // pointer smoothing keeps working while time is stopped
    const m = state.mouse, k = 1 - Math.pow(0.002, dt);
    if (env.touch && !YAC.effects.frozen && now - state.lastTouch > 2000) { m.tpx = 0.5 + 0.2 * Math.sin(state.time * 0.45); m.tpy = 0.5 + 0.14 * Math.cos(state.time * 0.33); }
    m.x = lerp(m.x, m.tx, k); m.y = lerp(m.y, m.ty, k);
    m.px = lerp(m.px, m.tpx, k * 1.5); m.py = lerp(m.py, m.tpy, k * 1.5);

    // camera follows the scroll position along the path, with damping
    const target = clamp(rig.u, 0, 1);
    state.camU = frozen ? state.camU : lerp(state.camU, target, 1 - Math.pow(0.02, dt));
    const u = state.camU;
    path.getPointAt(u, tmpA);
    path.getPointAt(Math.min(1, u + rig.look), tmpB);
    if (u > 0.999) tmpB.copy(tmpA).add(path.getTangentAt(1));
    const fk = 1 - Math.pow(0.05, dt);
    tmpF.set(rig.focusX, rig.focusY, rig.focusZ);
    if (state.focusAmt < 0.01) state.focus.copy(tmpF); else state.focus.lerp(tmpF, fk);
    state.focusAmt = lerp(state.focusAmt, rig.focusAmt, fk);
    if (state.focusAmt > 0.001) tmpB.lerp(state.focus, clamp(state.focusAmt, 0, 1));
    const sway = env.reducedMotion ? 0 : rig.sway;
    camera.position.copy(tmpA);
    camera.position.x += m.x * 0.6 * sway;
    camera.position.y += -m.y * 0.35 * sway;
    camera.lookAt(tmpB.x + m.x * 1.2 * sway, tmpB.y - m.y * 0.6 * sway, tmpB.z);
    camera.rotateZ(rig.roll);
    if (rig.shake > 0 && !env.reducedMotion) { camera.position.x += (Math.random() - 0.5) * rig.shake * 0.25; camera.position.y += (Math.random() - 0.5) * rig.shake * 0.25; }

    const arcBox=gallery.section.getBoundingClientRect();
    const walking=walkCamera(dt,arcBox);
    // atmosphere
    scene.fog.color.setRGB(rig.fog[0], rig.fog[1], rig.fog[2]);
    scene.fog.density = rig.fogDensity;
    renderer.setClearColor(scene.fog.color, 1);
    const su = sky.material.uniforms;
    su.uTop.value.setRGB(rig.sky[0], rig.sky[1], rig.sky[2]); su.uHorizon.value.setRGB(rig.horizon[0], rig.horizon[1], rig.horizon[2]);
    su.uInk.value.setRGB(rig.skyInk[0], rig.skyInk[1], rig.skyInk[2]); su.uInkAmt.value = rig.skyInkAmt; su.uTime.value = state.time;
    sky.position.copy(camera.position);
    const gu = ground.material.uniforms;
    gu.uTime.value = state.time; gu.uRain.value = 0; gu.uWet.value = rig.wet; gu.uCross.value = rig.cross;
    fogU.uFogColor.value.copy(scene.fog.color); fogU.uFogDensity.value = rig.fogDensity;
    cityMat.uniforms.uTime.value = mirrorMat.uniforms.uTime.value = state.time;
    cityMat.uniforms.uLights.value = mirrorMat.uniforms.uLights.value = clamp(rig.city, 0, 1);
    cityMirror.visible = rig.wet > 0.1;

    // neon flicker (stops with time)
    state.signs.forEach((s, i) => {
      let o = rig.signs;
      if (s.flick && !frozen) o *= 0.75 + 0.25 * Math.sin(state.time * (7 + i) + s.phase) * (Math.random() < 0.03 ? 0 : 1);
      s.plane.material.opacity = o; s.mir.material.opacity = o * 0.3 * rig.wet;
      s.plane.visible = s.mir.visible = o > 0.01;
    });

    // rain around the camera
    const ru = rainMesh.material.uniforms;
    ru.uTime.value = state.rainTime; ru.uOpacity.value = rig.rain; ru.uLen.value = rig.rainLen; ru.uWind.value = rig.wind + m.x * 0.04;
    ru.uCam.value.copy(camera.position);
    rainMesh.visible = false;
    const mu = moteMesh.material.uniforms;
    mu.uTime.value = state.time; mu.uOpacity.value = rig.motes; mu.uCam.value.copy(camera.position);
    mu.uColor.value.setRGB(rig.moteColor[0], rig.moteColor[1], rig.moteColor[2]);
    moteMesh.visible = rig.motes > 0.01;

    // the thread is revealed just ahead of the camera
    const reveal = Math.max(rig.threadReveal, u / state.threadEnd);
    const walkMix=walking ? clamp(1-Math.abs(arcBox.top)/innerHeight,0,1) : 0;
    [thread, threadHalo].forEach((t, i) => {
      t.position.y=-3.45*walkMix;
      t.position.x=(-1.35-.66*Math.cos(Math.PI*gallery.position))*walkMix;
      const tu = t.material.uniforms;
      tu.uSwell.value = rig.threadSwell * (i ? 0.9 : 0.22); tu.uDistFade.value = 1 - clamp(rig.threadReveal, 0, 1);
      tu.uTime.value = state.threadTime; tu.uReveal.value = reveal; tu.uLead.value = rig.threadLead+.064*walkMix;
      tu.uIntensity.value = rig.thread; tu.uDanger.value = rig.threadDanger*(1-walkMix);
    });

    // Curtain
    const du = dome.material.uniforms;
    du.uCurtain.value = rig.curtain; du.uTime.value = state.time;
    dome.visible = rig.curtain > 0.001;
    state.curtainKanji.material.opacity = clamp((rig.curtain - 0.6) * 2.5, 0, 1) * 0.9;

    // Domain
    const dm = domainSphere.material.uniforms;
    dm.uTime.value = state.time; dm.uVoid.value = rig.void; dm.uShrine.value = rig.shrine; dm.uOpacity.value = rig.domain; dm.uIdle.value = 1;
    domainSphere.visible = rig.domain > 0.01;
    state.core.visible = rig.domain > 0.01 && rig.void + rig.shrine < 0.5;
    if (state.core.visible) state.core.scale.setScalar(1 + Math.sin(state.time * 9) * 0.08 + Math.random() * 0.04);

    // post
    const p = post.uniforms;
    p.uTime.value = state.time;
    if (!frozen && Math.random() < 0.5) state.glitchSeed = Math.random() * 100;
    if (rig.slash > 0 && Math.random() < 0.35) state.slashSeed = Math.random() * 50;
    p.uSeed.value = state.glitchSeed; p.uSlashSeed.value = state.slashSeed;
    p.uRGB.value = rig.rgb; p.uGlitch.value = rig.glitch; p.uFlash.value = rig.flash; p.uSmash.value = rig.smash; p.uSlash.value = rig.slash;
    p.uVignette.value = rig.vignette; p.uGrain.value = rig.grain; p.uFreeze.value = rig.freeze; p.uExposure.value = rig.exposure; p.uSat.value = rig.saturation;
    p.uReveal.value = rig.reveal; p.uRevealPos.value.set(m.px, m.py);
    p.uShake.value.set(0, 0);

    renderer.setRenderTarget(rt);
    const bounds=people.section.getBoundingClientRect();
    p.uPrint.value=0;
    if(Math.abs(bounds.top)>.5 || bounds.bottom<innerHeight-.5)renderer.render(scene,camera);
    if(drawPeople(dt,bounds)||walking){
      p.uPrint.value=YAC.effects.frozen ? 1 : 0;
      p.uRGB.value=.013; p.uReveal.value=0; p.uExposure.value=1.02; p.uSat.value=1;
    }
    renderer.setRenderTarget(null);
    p.uTex.value = rt.texture;
    renderer.render(postScene, postCam);
  }

  /* ------------------------------------------------------- Public helpers */
  function pulse(name) {
    if (!window.gsap) return;
    const rm = env.reducedMotion;
    if (name === 'glitch') gsap.fromTo(rig, { glitch: 1, rgb: 1.6 }, { glitch: 0, rgb: 0.15, duration: rm ? 0.2 : 0.55, ease: 'power2.out' });
    else if (name === 'smash') {
      if (rm) { gsap.fromTo(rig, { flash: 0.35 }, { flash: 0, duration: 0.4 }); return; }
      rig.smash = 1; rig.shake = 1;
      gsap.delayedCall(0.07, () => { rig.smash = 0; });
      gsap.to(rig, { shake: 0, duration: 0.5, ease: 'power3.out' });
    } else if (name === 'flash') gsap.fromTo(rig, { flash: 0.8 }, { flash: 0, duration: 0.6, ease: 'power2.out' });
    else if (name === 'shake' && !rm) gsap.fromTo(rig, { shake: 1 }, { shake: 0, duration: 0.6, ease: 'power3.out' });
  }

  const raycaster = { r: null };
  function pickArc(clientX, clientY,G=gallery) {
    if (!state.ready) return null;
    if (!raycaster.r) raycaster.r = new THREE.Raycaster();
    const v = new THREE.Vector2((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
    raycaster.r.setFromCamera(v, G.camera);
    const hits = raycaster.r.intersectObjects(G.items.filter(p=>p.group.visible).map((p) => p.art), false);
    return hits.length ? hits[0].object.userData.arc : null;
  }

  YAC.world = {
    init, pulse, rig, walkArcs, pickArc, loadPosterTextures, choosePerson,
    pickPerson: (x,y)=>pickArc(x,y,people),
    stopU: (name) => state.stopsU[name] ?? 0,
    pointAt: (u) => (path ? path.getPointAt(clamp(u, 0, 1)) : null),
    get ready() { return state.ready; },
    get camU() { return state.camU; },
    pointer: state.mouse,
  };
})();
