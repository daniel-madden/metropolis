/**
 * METROPOLIS (1927) — v4.0 LOOK-DEV, PROCEDURAL SKY, SUN/MOON PHASES & WEATHER
 *
 * Completely decoupled from geometry generation (src/kits-3d.js, src/hero-babel.js).
 * Provides:
 *   - 100% procedural WebGL 2 sky dome with deep zenith-to-mist gradients,
 *     multi-octave FBM rolling cloud decks with directional rim-lighting,
 *     visible Sun disc + corona, and phased Moon disc + stars.
 *   - Zero-draw-call analytic Babel sundial shadow sweeping across the radial city.
 *   - German Expressionist chiaroscuro lighting, altitude-aware canyon haze,
 *     and stratum-specific subterranean light pools (S2 dynamo/furnace, S1 cold gloom).
 *   - Sweeping volumetric rooftop searchlights slicing across Babel & the Grand Canyon.
 *   - Time of Day (T: High Noon / Dawn / Dusk / Metropolis Night)
 *     and Live Weather (R/Y: Clear / Overcast / Rain / Snow) with slanted rain streaks,
 *     wet-asphalt reflections, drifting snow flurries, rooftop snow dusting,
 *     and automatic underground culling (S1/S2 stay 100% dry).
 *   - Four film-derived visual modes (G + worldAPI.setVisualMode):
 *     0: Tinted 1927 · 1: Nitrate B&W (default) · 2: Kettelhut Ink · 3: Stratigraphy
 *
 * Reads 100% of anchor positions from globalThis.METROPOLIS_CONTRACT.
 */
(function (root) {
  "use strict";

  const C = root.METROPOLIS_CONTRACT;
  if (!C) {
    throw new Error("METROPOLIS_CONTRACT is required before lookdev.js");
  }

  // ---------------------------------------------------------------------------
  // PRESET TABLES (Visual Modes, Time of Day, Weather)
  // ---------------------------------------------------------------------------
  const VISUAL_MODES = Object.freeze([
    "Tinted 1927",
    "Nitrate B&W",
    "Kettelhut Ink",
    "Stratigraphy",
  ]);

  const TIME_PRESETS = Object.freeze([
    {
      name: "High Noon",
      // Sun positioned upper-left of Babel crown in GC-01 so crisp solar disc + corona + clouds frame the skyline
      sunDir: [-0.34, 0.31, -0.89],
      moonDir: [0.36, 0.48, -0.80],
      sunCol: [1.28, 1.22, 1.10],
      skyTop: [0.11, 0.15, 0.24],
      skyHor: [0.64, 0.62, 0.58],
      fogCol: [0.66, 0.64, 0.60],
      fogDensity: 0.00095,
      nightFactor: 0.0,
      searchlightAmt: 0.06,
    },
    {
      name: "Dawn",
      sunDir: [0.76, 0.24, -0.60],
      moonDir: [-0.45, 0.38, -0.81],
      sunCol: [1.26, 0.84, 0.58],
      skyTop: [0.12, 0.15, 0.26],
      skyHor: [0.84, 0.64, 0.50],
      fogCol: [0.70, 0.56, 0.48],
      fogDensity: 0.00125,
      nightFactor: 0.22,
      searchlightAmt: 0.35,
    },
    {
      name: "Dusk",
      // Low raking sun from SW casting a monumental dark Babel sundial shadow across the sunlit NE radial avenues
      sunDir: [-0.76, 0.24, 0.60],
      moonDir: [0.55, 0.36, -0.75],
      sunCol: [1.48, 0.90, 0.56],
      skyTop: [0.09, 0.12, 0.22],
      skyHor: [0.72, 0.48, 0.38],
      fogCol: [0.48, 0.38, 0.36],
      fogDensity: 0.00098,
      nightFactor: 0.22,
      searchlightAmt: 0.58,
    },
    {
      name: "Metropolis Night",
      // Phased Moon cleanly visible upper-right of Babel crown with silver-rimmed clouds & searchlights
      sunDir: [0.35, 0.47, -0.81],
      moonDir: [0.35, 0.47, -0.81],
      sunCol: [0.40, 0.50, 0.70],
      skyTop: [0.014, 0.020, 0.042],
      skyHor: [0.064, 0.092, 0.148],
      fogCol: [0.046, 0.068, 0.110],
      fogDensity: 0.00138,
      nightFactor: 1.0,
      searchlightAmt: 1.0,
    },
  ]);

  const WEATHER_PRESETS = Object.freeze([
    { name: "Clear",    fogMul: 1.0,  precipKind: 0, darken: 1.0,  cloudCover: 0.50, cloudDensity: 0.92, wetness: 0.0,  snowAmt: 0.0, shadowSoften: 0.0 },
    { name: "Overcast", fogMul: 1.70, precipKind: 0, darken: 0.74, cloudCover: 0.88, cloudDensity: 1.25, wetness: 0.18, snowAmt: 0.0, shadowSoften: 0.72 },
    { name: "Rain",     fogMul: 1.48, precipKind: 1, darken: 0.70, cloudCover: 0.84, cloudDensity: 1.15, wetness: 1.0,  snowAmt: 0.0, shadowSoften: 0.65 },
    { name: "Snow",     fogMul: 1.55, precipKind: 2, darken: 0.90, cloudCover: 0.78, cloudDensity: 1.05, wetness: 0.0,  snowAmt: 1.0, shadowSoften: 0.55 },
  ]);

  const state = {
    visualModeIdx: 1, // Default: Nitrate B&W (1927 silver-gelatin monochrome)
    timeIdx: 0,       // Default: High Noon
    weatherIdx: 0,    // Default: Clear
    moonPhase: 0.34,  // Crisp waxing gibbous/crescent lunar phase [0..1]
    animTime: 0,
    extraDrawCalls: 0,
    precipActive: false,
  };

  // ---------------------------------------------------------------------------
  // DERIVE BABEL ANCHOR, SUBTERRANEAN LIGHT POOLS & SEARCHLIGHTS FROM CONTRACT
  // ---------------------------------------------------------------------------
  const babelParcel = C.parcels.find((p) => p.id === "babel_tower");
  const babelAnchor = new Float32Array([
    babelParcel ? babelParcel.x : 0,
    babelParcel ? babelParcel.baseY : 0,
    babelParcel ? babelParcel.z : -260,
  ]);
  const babelDims = new Float32Array([
    babelParcel ? (babelParcel.baseRadius || 86) : 86,
    babelParcel ? (babelParcel.roofY - babelParcel.baseY) : 632,
    babelParcel ? (babelParcel.starDeckY || 340) : 340,
    babelParcel ? (babelParcel.starRadius || 118) : 118,
  ]);

  function buildSubterraneanLights() {
    const find = (id) => C.parcels.find((p) => p.id === id);
    const defs = [
      // S2: Glowing industrial furnace & dynamo pools
      { p: find("heart_machine"), dy: 14, rad: 105, col: [1.45, 0.78, 0.32], strength: 2.65 },
      { p: find("m_machine"),     dy: 12, rad: 85,  col: [1.30, 0.46, 0.22], strength: 2.1 },
      { p: find("clock_hall"),    dy: 12, rad: 65,  col: [1.05, 0.82, 0.48], strength: 1.6 },
      { p: find("rotwang_lab"),   dy: 10, rad: 60,  col: [0.58, 0.88, 1.25], strength: 1.9 },
      // S1: Harsh cold damp slate-blue overhead cone in Workers' City + S0 Maria's Chapel warm candlelight
      { p: find("workers_city"),  dy: 17, dz: 0,   rad: 66,  col: [0.34, 0.48, 0.74], strength: 1.65 },
      { pos: [-328, -129, -240],                   rad: 76,  col: [1.55, 0.92, 0.42], strength: 2.85 },
    ];
    const posArr = new Float32Array(6 * 4);
    const colArr = new Float32Array(6 * 4);
    defs.forEach((d, i) => {
      if (d.pos) {
        posArr[i * 4 + 0] = d.pos[0];
        posArr[i * 4 + 1] = d.pos[1];
        posArr[i * 4 + 2] = d.pos[2];
      } else if (d.p) {
        posArr[i * 4 + 0] = d.p.x;
        posArr[i * 4 + 1] = d.p.baseY + d.dy;
        posArr[i * 4 + 2] = d.p.z + (d.dz || 0);
      } else {
        return;
      }
      posArr[i * 4 + 3] = d.rad;
      colArr[i * 4 + 0] = d.col[0];
      colArr[i * 4 + 1] = d.col[1];
      colArr[i * 4 + 2] = d.col[2];
      colArr[i * 4 + 3] = d.strength;
    });
    return { posArr, colArr };
  }

  function buildSearchlightAnchors() {
    const anchors = [];
    const babel = babelParcel;
    const canyonIds = ["west_glass", "east_grid", "west_bank", "east_court", "west_drum", "east_drum"];
    canyonIds.forEach((id, i) => {
      const p = C.parcels.find((x) => x.id === id);
      if (!p || !babel) return;
      anchors.push({
        base: [p.x, p.roofY, p.z],
        target: [babel.x, babel.starDeckY + (i % 2 ? 120 : -20), babel.z],
        phase: i * 1.15,
        speed: 0.28 + (i % 3) * 0.08,
        length: 520,
        radius: 19,
      });
    });
    if (babel) {
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + 0.4;
        const bx = babel.x + Math.cos(a) * (babel.starRadius * 0.85);
        const bz = babel.z + Math.sin(a) * (babel.starRadius * 0.85);
        anchors.push({
          base: [bx, babel.starDeckY, bz],
          target: [babel.x - Math.cos(a) * 140, babel.roofY + 260, babel.z - Math.sin(a) * 140],
          phase: k * 1.57 + 0.5,
          speed: 0.22 + k * 0.05,
          length: 460,
          radius: 16,
        });
      }
    }
    return anchors;
  }

  const subLights = buildSubterraneanLights();
  const searchlights = buildSearchlightAnchors();

  // Zero-GC 4x4 matrix inversion for exact world-space sky dome rays
  const invVP = new Float32Array(16);
  function invertMat4(out, m) {
    const a00 = m[0],  a01 = m[1],  a02 = m[2],  a03 = m[3];
    const a10 = m[4],  a11 = m[5],  a12 = m[6],  a13 = m[7];
    const a20 = m[8],  a21 = m[9],  a22 = m[10], a23 = m[11];
    const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];

    const b00 = a00 * a11 - a01 * a10;
    const b01 = a00 * a12 - a02 * a10;
    const b02 = a00 * a13 - a03 * a10;
    const b03 = a01 * a12 - a02 * a11;
    const b04 = a01 * a13 - a03 * a11;
    const b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30;
    const b07 = a20 * a32 - a22 * a30;
    const b08 = a20 * a33 - a23 * a30;
    const b09 = a21 * a32 - a22 * a31;
    const b10 = a21 * a33 - a23 * a31;
    const b11 = a22 * a33 - a23 * a32;

    let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (Math.abs(det) < 1e-12) {
      out.fill(0);
      out[0] = out[5] = out[10] = out[15] = 1;
      return out;
    }
    det = 1.0 / det;

    out[0]  = (a11 * b11 - a12 * b10 + a13 * b09) * det;
    out[1]  = (a02 * b10 - a01 * b11 - a03 * b09) * det;
    out[2]  = (a31 * b05 - a32 * b04 + a33 * b03) * det;
    out[3]  = (a22 * b04 - a21 * b05 - a23 * b03) * det;
    out[4]  = (a12 * b08 - a10 * b11 - a13 * b07) * det;
    out[5]  = (a00 * b11 - a02 * b08 + a03 * b07) * det;
    out[6]  = (a32 * b02 - a30 * b05 - a33 * b01) * det;
    out[7]  = (a20 * b05 - a22 * b02 + a23 * b01) * det;
    out[8]  = (a10 * b10 - a11 * b08 + a13 * b06) * det;
    out[9]  = (a01 * b08 - a00 * b10 - a03 * b06) * det;
    out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
    out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
    out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
    out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
    out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
    out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
    return out;
  }

  // ---------------------------------------------------------------------------
  // GLSL ES 3.00 SHADERS (Procedural Sky Dome, Expressionist Arch, Searchlights, Weather)
  // ---------------------------------------------------------------------------
  const COMMON_FILM_GLSL = `
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
    }

    float fbm5(vec2 p) {
      float v = 0.0;
      float amp = 0.5;
      mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
      for (int i = 0; i < 5; i++) {
        v += amp * vnoise(p);
        p = rot * p * 2.04 + vec2(17.1, 31.7);
        amp *= 0.5;
      }
      return v;
    }

    vec3 applyFilmMode(vec3 col, vec3 worldPos, vec3 N, vec3 V, float nightFactor, int mode, vec2 uv, float time) {
      // Filmic shoulder compression (preserves rich tonal separation in clouds & dark foregrounds)
      col = col / (col + vec3(0.36)) * 1.32;

      if (mode == 0) {
        // 0: TINTED 1927 (Luminous cream-amber daylight, Prussian blue-charcoal night, warm subterranean pools)
        float lum = clamp(dot(col, vec3(0.28, 0.59, 0.13)), 0.0, 1.0);
        float above = smoothstep(-10.0, 2.0, worldPos.y);
        vec3 dayShadow = vec3(0.96, 0.86, 0.70);
        vec3 dayHigh   = vec3(1.06, 1.01, 0.90);
        vec3 dayTint   = mix(dayShadow, dayHigh, smoothstep(0.35, 0.92, lum));
        vec3 nightTint = vec3(0.62, 0.78, 1.04);
        vec3 subTint   = worldPos.y < -65.0 ? vec3(0.76, 0.82, 0.96) : vec3(1.12, 0.84, 0.60);
        vec3 grade = mix(subTint, mix(dayTint, nightTint, nightFactor), above);
        col = mix(col * 0.36, vec3(lum) * grade, 0.78);
        float vig = 1.0 - dot(uv - 0.5, uv - 0.5) * 0.48;
        col *= clamp(vig, 0.66, 1.0);
      } else if (mode == 1) {
        // 1: NITRATE B&W (High-contrast 1927 UFA silver-gelatin monochrome: ink blacks, luminous silver highlights, fine grain)
        float lum = clamp(dot(col, vec3(0.26, 0.62, 0.12)), 0.0, 1.0);
        float sCurve = lum * lum * (3.0 - 2.0 * lum);
        lum = mix(lum, sCurve, 0.68);
        lum = pow(clamp(lum * 1.04 - 0.015, 0.0, 1.0), 1.04);
        float grain = (hash21(gl_FragCoord.xy + fract(time * 24.0) * 197.0) - 0.5) * 0.034;
        float vig = 1.0 - dot(uv - 0.5, uv - 0.5) * 0.58;
        col = mix(vec3(0.018, 0.020, 0.024), vec3(0.985, 0.980, 0.965), clamp(lum + grain, 0.0, 1.0));
        col *= clamp(vig, 0.60, 1.0);
      } else if (mode == 2) {
        // 2: KETTELHUT INK (Architectural charcoal edge detection + archival paper crosshatch)
        float lum = pow(clamp(dot(col, vec3(0.30, 0.58, 0.12)), 0.0, 1.0), 1.12);
        vec3 dNx = dFdx(N);
        vec3 dNy = dFdy(N);
        float edge = clamp((length(dNx) + length(dNy)) * 1.45, 0.0, 1.0);
        float fres = pow(1.0 - abs(dot(N, V)), 2.5) * 0.35;
        float hatch = step(0.45, fract((gl_FragCoord.x + gl_FragCoord.y) * 0.16)) * (1.0 - smoothstep(0.18, 0.52, lum)) * 0.22;
        float ink = clamp(lum - edge * 0.85 - hatch + fres * 0.12, 0.0, 1.0);
        float paper = 0.94 + 0.06 * hash21(gl_FragCoord.xy * 0.42);
        col = mix(vec3(0.07, 0.065, 0.06), vec3(0.92, 0.87, 0.75), ink) * paper;
      } else {
        // 3: STRATIGRAPHY (Clean color-coded vertical stratum diagnostic view)
        vec3 sCol =
          worldPos.y > 160.0 ? vec3(0.90, 0.78, 0.46) :
          worldPos.y > 48.0  ? vec3(0.49, 0.71, 0.85) :
          worldPos.y >= -10.0 ? vec3(0.79, 0.65, 0.49) :
          worldPos.y >= -65.0 ? vec3(0.85, 0.48, 0.33) :
                                vec3(0.58, 0.52, 0.77);
        float lum = clamp(dot(col, vec3(0.3, 0.59, 0.11)), 0.22, 1.05);
        col = sCol * (0.35 + 0.75 * lum);
      }
      return clamp(col, 0.0, 1.0);
    }
  `;

  // Full-Screen Procedural 3D Sky Dome Shader
  const SKY_VS = `#version 300 es
    precision highp float;
    const vec2 VERTS[6] = vec2[6](
      vec2(-1.0, -1.0), vec2(1.0, -1.0), vec2(1.0, 1.0),
      vec2(-1.0, -1.0), vec2(1.0, 1.0), vec2(-1.0, 1.0)
    );
    out vec2 vUV;
    out vec2 vNDC;
    void main() {
      vec2 p = VERTS[gl_VertexID];
      vNDC = p;
      vUV = p * 0.5 + 0.5;
      gl_Position = vec4(p, 0.999, 1.0);
    }
  `;

  const SKY_FS = `#version 300 es
    precision highp float;
    in vec2 vUV;
    in vec2 vNDC;

    uniform mat4 uInvVP;
    uniform vec3 uSkyTop;
    uniform vec3 uSkyHor;
    uniform vec3 uFogCol;
    uniform vec3 uSunDir;
    uniform vec3 uMoonDir;
    uniform vec3 uSunCol;
    uniform vec3 uCamPos;
    uniform float uNightFactor;
    uniform float uMoonPhase;
    uniform float uCloudCover;
    uniform float uCloudDensity;
    uniform float uDarken;
    uniform float uTime;
    uniform int uVisualMode;

    out vec4 fragColor;
    ${COMMON_FILM_GLSL}

    void main() {
      // Reconstruct exact 3D world-space ray direction for every sky pixel
      vec4 farP = uInvVP * vec4(vNDC, 1.0, 1.0);
      vec3 rayDir = normalize(farP.xyz / max(abs(farP.w), 1e-5) * sign(farP.w) - uCamPos);
      float elev = clamp(rayDir.y, 0.0, 1.0);

      vec3 sunL = normalize(uSunDir);
      vec3 moonL = normalize(uMoonDir);
      vec3 activeL = normalize(mix(sunL, moonL, step(0.55, uNightFactor)));

      // 1. Rich zenith-to-horizon atmospheric gradient (never clipped solid white)
      float horMix = pow(1.0 - elev, 2.35);
      vec3 skyCol = mix(uSkyTop, uSkyHor, horMix) * mix(1.0, 0.72, max(uCloudCover - 0.5, 0.0));

      // Subtle horizon mist glow around the sun azimuth
      float sunAzGlow = pow(max(dot(rayDir, sunL), 0.0), 6.0) * (1.0 - uNightFactor) * (1.0 - uCloudCover * 0.55);
      skyCol += uSunCol * sunAzGlow * 0.24;

      // 2. High-altitude stars (visible in clear sky breaks at Metropolis Night)
      float starMask = smoothstep(0.55, 0.95, uNightFactor) * smoothstep(0.06, 0.34, rayDir.y);
      if (starMask > 0.01) {
        vec2 starSphere = vec2(atan(rayDir.x, rayDir.z) * 44.0, asin(clamp(rayDir.y, -1.0, 1.0)) * 44.0);
        vec2 cell = floor(starSphere);
        vec2 f = fract(starSphere) - 0.5;
        float sh = hash21(cell);
        if (sh > 0.968) {
          float dStar = length(f);
          float twinkle = 0.75 + 0.25 * sin(uTime * 2.2 + sh * 120.0);
          float pt = smoothstep(0.16, 0.02, dStar) * twinkle * ((sh - 0.968) / 0.032);
          skyCol += vec3(0.88, 0.92, 1.0) * pt * starMask * 1.1;
        }
      }

      // 3. Visible Sun Disc + Atmospheric Corona (Dawn, High Noon, Dusk)
      float dayVis = 1.0 - smoothstep(0.55, 0.92, uNightFactor);
      float sunDot = max(dot(rayDir, sunL), 0.0);
      vec3 celestialAdd = vec3(0.0);
      if (dayVis > 0.01 && rayDir.y > -0.05) {
        float sunDisc = smoothstep(0.99925, 0.99968, sunDot);
        float sunCorona = pow(sunDot, 140.0) * 0.95 + pow(sunDot, 22.0) * 0.34;
        float cloudAtten = 1.0 - smoothstep(0.65, 0.92, uCloudCover) * 0.85;
        celestialAdd += uSunCol * (sunDisc * 2.6 + sunCorona) * dayVis * cloudAtten;
      }

      // 4. Visible Phased Moon Disc + Lunar Maria + Soft Halo (Metropolis Night)
      float nightVis = smoothstep(0.45, 0.85, uNightFactor);
      float moonDot = max(dot(rayDir, moonL), 0.0);
      if (nightVis > 0.01 && rayDir.y > -0.05) {
        vec3 mUpRef = abs(moonL.y) > 0.92 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
        vec3 mRight = normalize(cross(mUpRef, moonL));
        vec3 mUp = cross(moonL, mRight);
        float moonAngR = 0.046; // Cinema-scale visible lunar disc
        vec2 mp = vec2(dot(rayDir, mRight), dot(rayDir, mUp)) / moonAngR;
        float mr2 = dot(mp, mp);
        float moonHalo = pow(moonDot, 55.0) * 0.42 + pow(moonDot, 10.0) * 0.12;
        celestialAdd += vec3(0.76, 0.84, 0.98) * moonHalo * nightVis * (1.0 - uCloudCover * 0.5);

        if (mr2 < 1.0 && moonDot > 0.0) {
          vec3 sphereN = vec3(mp.x, mp.y, sqrt(max(0.0, 1.0 - mr2)));
          // Lunar phase terminator driven by uMoonPhase [0..1]
          float phaseAng = (uMoonPhase - 0.5) * 6.2831853;
          vec3 phaseDir = normalize(vec3(sin(phaseAng), 0.18, cos(phaseAng)));
          float litPhase = smoothstep(-0.08, 0.12, dot(sphereN, phaseDir));
          // Subtle lunar maria shading
          float maria = 0.78 + 0.22 * fbm5(mp * 2.6 + vec2(3.4, 7.1));
          float limb = smoothstep(1.0, 0.86, mr2);
          // Earthshine on dark side + bright silver sunlit crescent/gibbous
          vec3 moonCol = mix(vec3(0.06, 0.08, 0.12), vec3(1.55, 1.52, 1.45) * maria, litPhase);
          skyCol = mix(skyCol, moonCol, limb * nightVis);
        }
      }

      // 5. Procedural Multi-Octave FBM Rolling Cloud Decks with Directional Rim-Lighting
      if (rayDir.y > 0.002) {
        // Curved atmospheric cloud dome projection
        float tCloud = 1.0 / (rayDir.y + 0.18);
        vec2 cUV = rayDir.xz * tCloud * 0.58 + vec2(uTime * 0.0085, uTime * 0.0042);
        // Domain warp for billowing 1927 cumulus/stratus silhouettes
        vec2 warp = vec2(
          fbm5(cUV * 0.95 + vec2(1.7, 9.2)),
          fbm5(cUV * 0.95 + vec2(8.3, 2.8))
        );
        float n = fbm5(cUV + (warp - 0.5) * 0.72);

        // Second tap toward sun/moon for self-shadowing & silver-lined rims
        vec2 lightStep = activeL.xz * 0.15;
        float nLight = fbm5(cUV + lightStep + (warp - 0.5) * 0.72);

        float thresh = 1.0 - uCloudCover;
        float rawCloud = smoothstep(thresh - 0.14, thresh + 0.24, n);
        float horizonFade = smoothstep(0.002, 0.11, rayDir.y);
        float cloudAlpha = clamp(rawCloud * uCloudDensity * horizonFade, 0.0, 0.96);

        // Expressionist cloud lighting: dark moody bellies + luminous silver-lined sunlit rims
        float selfShadow = clamp((n - nLight) * 3.4 + 0.44, 0.0, 1.0);
        float mieRim = pow(max(dot(rayDir, activeL), 0.0), 7.0) * (1.0 - rawCloud * 0.42);

        vec3 dayCloudDark  = mix(vec3(0.14, 0.16, 0.20), vec3(0.08, 0.10, 0.14), smoothstep(0.55, 0.90, uCloudCover));
        vec3 dayCloudLight = mix(vec3(1.48, 1.42, 1.32), vec3(0.72, 0.72, 0.74), smoothstep(0.65, 0.92, uCloudCover));
        vec3 nightCloudDark  = vec3(0.016, 0.024, 0.042);
        vec3 nightCloudLight = vec3(0.26, 0.32, 0.46);

        vec3 cDark  = mix(dayCloudDark, nightCloudDark, uNightFactor);
        vec3 cLight = mix(dayCloudLight, nightCloudLight, uNightFactor);
        vec3 cloudCol = mix(cDark, cLight, selfShadow) + uSunCol * mieRim * mix(0.72, 0.30, uNightFactor);

        // Blend clouds over sky + attenuate celestial corona through thick clouds
        skyCol += celestialAdd * (1.0 - cloudAlpha * 0.72);
        skyCol = mix(skyCol, cloudCol, cloudAlpha);
      } else {
        skyCol += celestialAdd;
        // Below horizon: smooth blend into atmospheric fog
        skyCol = mix(uFogCol * uDarken, skyCol, smoothstep(-0.08, 0.02, rayDir.y));
      }

      // Subterranean darkening when camera is inside S1/S2
      float sub = smoothstep(-8.0, -28.0, uCamPos.y);
      skyCol = mix(skyCol, vec3(0.022, 0.026, 0.034), sub);

      vec3 col = skyCol;
      if (uVisualMode == 2) {
        // Kettelhut Ink: preserve cloud ink washes on parchment sky
        float klum = clamp(dot(col, vec3(0.30, 0.58, 0.12)), 0.0, 1.0);
        col = mix(vec3(0.28, 0.26, 0.23), vec3(0.92, 0.87, 0.75), smoothstep(0.05, 0.85, klum)) * (1.0 - 0.65 * sub);
      } else if (uVisualMode == 3) {
        col = mix(vec3(0.09, 0.11, 0.14), vec3(0.05, 0.06, 0.08), elev);
      } else {
        col = applyFilmMode(col, vec3(0.0, max(uCamPos.y, 20.0), 0.0), vec3(0.0, 1.0, 0.0), -rayDir, uNightFactor, uVisualMode, vUV, uTime);
      }
      fragColor = vec4(col, 1.0);
    }
  `;

  const ARCH_VS = `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNorm;
    layout(location = 2) in vec3 aInstPos;
    layout(location = 3) in vec3 aInstScale;
    layout(location = 4) in vec2 aInstRot;
    layout(location = 5) in vec4 aInstCol;

    uniform mat4 uVP;
    out vec3 vNorm;
    out vec3 vCol;
    out vec3 vWorldPos;
    out float vCavity;
    flat out vec3 vInstMeta; // (instTopY, seedX, seedZ)

    void main() {
      vec3 p = aPos * aInstScale;
      vec3 n = aNorm / max(aInstScale, vec3(0.0001));

      float cp = cos(aInstRot.y), sp = sin(aInstRot.y);
      p = vec3(p.x, p.y * cp - p.z * sp, p.y * sp + p.z * cp);
      n = vec3(n.x, n.y * cp - n.z * sp, n.y * sp + n.z * cp);

      float cy = cos(aInstRot.x), sy = sin(aInstRot.x);
      p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
      n = vec3(n.x * cy + n.z * sy, n.y, -n.x * sy + n.z * cy);

      vec3 worldPos = p + aInstPos;
      vWorldPos = worldPos;
      vNorm = normalize(n);
      vCol = aInstCol.rgb;
      vCavity = aInstCol.a;
      vInstMeta = vec3(aInstPos.y + aInstScale.y * 0.5, floor(aInstPos.x * 0.25) + 0.317, floor(aInstPos.z * 0.25) + 0.713);
      gl_Position = uVP * vec4(worldPos, 1.0);
    }
  `;

  const ARCH_FS = `#version 300 es
    precision highp float;
    in vec3 vNorm;
    in vec3 vCol;
    in vec3 vWorldPos;
    in float vCavity;
    flat in vec3 vInstMeta;

    uniform vec3 uCamPos;
    uniform vec3 uSunDir;
    uniform vec3 uSunCol;
    uniform vec3 uFogCol;
    uniform float uFogDensity;
    uniform float uNightFactor;
    uniform float uDarken;
    uniform float uWetness;
    uniform float uSnowAmt;
    uniform float uShadowSoften;
    uniform vec3 uBabelPos;
    uniform vec4 uBabelDims; // (baseRadius, height, starDeckY, starRadius)
    uniform float uTime;
    uniform int uVisualMode;
    uniform vec4 uViewport;
    uniform vec4 uSubPos[6];
    uniform vec4 uSubCol[6];

    out vec4 fragColor;
    ${COMMON_FILM_GLSL}

    // Evaluate whether architectural office pane (bayIdx, floorIdx) is illuminated (~24% occupancy)
    float evalWindowLit(float bayIdx, float floorIdx, vec2 bldgSeed, float nightMask) {
      float suiteIdx = floor(bayIdx * 0.25);
      float suiteHash = hash21(vec2(suiteIdx * 1.373, floorIdx * 2.117) + bldgSeed);
      float paneHash  = hash21(vec2(bayIdx * 3.719, floorIdx * 1.931) + bldgSeed * 1.73);
      float winLit = step(0.52, suiteHash) * step(0.50, paneHash);
      return winLit * nightMask;
    }

    // Zero-draw-call analytic sundial shadow cast by the New Tower of Babel (+632 m)
    float evalBabelShadow(vec3 wp, vec3 L) {
      if (wp.y < -4.0 || wp.y > uBabelDims.y + 8.0 || L.y < 0.04) return 0.0;
      vec2 relXZ = wp.xz - uBabelPos.xz;
      vec2 lXZ = L.xz;
      float lXZ2 = dot(lXZ, lXZ);
      if (lXZ2 < 1e-4) return 0.0;
      float tAxis = -dot(relXZ, lXZ) / lXZ2;
      if (tAxis <= 18.0) return 0.0; // Don't self-shadow Babel's own sunlit face
      float yHit = wp.y + tAxis * L.y;
      if (yHit < -8.0 || yHit > uBabelDims.y + 24.0) return 0.0;
      vec2 hitXZ = relXZ + tAxis * lXZ;
      float dAxis = length(hitXZ);
      float hFrac = clamp(yHit / max(uBabelDims.y, 1.0), 0.0, 1.0);
      // Tapered Babel silhouette + star-deck flare at +340 m
      float rAtY = mix(uBabelDims.x * 1.02, 24.0, hFrac);
      rAtY += (uBabelDims.w - rAtY) * 0.72 * exp(-pow((yHit - uBabelDims.z) / 32.0, 2.0));
      float edgeSoft = 10.0 + tAxis * 0.018;
      float radial = 1.0 - smoothstep(rAtY - edgeSoft, rAtY + edgeSoft, dAxis);
      float topFade = 1.0 - smoothstep(uBabelDims.y - 18.0, uBabelDims.y + 16.0, yHit);
      float distFade = 1.0 - smoothstep(1400.0, 2400.0, tAxis);
      return radial * topFade * distFade;
    }

    void main() {
      vec3 N = normalize(vNorm);
      vec3 V = normalize(uCamPos - vWorldPos);
      float dist = length(uCamPos - vWorldPos);
      float above = smoothstep(-10.0, 4.0, vWorldPos.y);

      // True world-space architectural metric window grid (4.2 m floor pitch x 3.2 m bay pitch)
      bool isFacadeZone = (vCavity < 0.66) && (abs(N.y) <= 0.35) && (vWorldPos.y >= 8.0) && (vWorldPos.y <= vInstMeta.x - 3.6);
      vec2 wallTan = normalize(vec2(-N.z, N.x) + vec2(1e-5, 0.0));
      float wallU = dot(vWorldPos.xz, wallTan);
      float bx = wallU / 3.2;
      float fy = vWorldPos.y / 4.2;
      float fracX = fract(bx);
      float fracY = fract(fy);
      float paneMask =
        smoothstep(0.165, 0.195, fracX) * (1.0 - smoothstep(0.805, 0.835, fracX)) *
        smoothstep(0.215, 0.245, fracY) * (1.0 - smoothstep(0.755, 0.785, fracY));

      vec3 baseAlbedo = vCol;
      if (isFacadeZone) {
        baseAlbedo = mix(vCol * 1.48, vCol * 0.72, paneMask);
      }

      // Procedural Snow Dusting on upward-facing exterior surfaces (normal.y > 0.78, y >= 0)
      float snowCoat = 0.0;
      if (uSnowAmt > 0.01 && N.y > 0.78 && vWorldPos.y >= -0.2) {
        float sNoise = vnoise(vWorldPos.xz * 0.14) * 0.55 + vnoise(vWorldPos.xz * 0.55) * 0.45;
        snowCoat = smoothstep(0.78, 0.94, N.y) * smoothstep(0.26, 0.78, sNoise + 0.18) * uSnowAmt;
        baseAlbedo = mix(baseAlbedo, vec3(0.92, 0.94, 0.98), snowCoat * 0.82);
      }

      // Wet-Asphalt darkening on S3 roads & sidewalks during Rain
      float isStreetSurface = smoothstep(0.84, 0.96, N.y) * smoothstep(-1.5, -0.1, vWorldPos.y) * (1.0 - smoothstep(1.2, 3.5, vWorldPos.y));
      float puddleMask = 0.0;
      if (uWetness > 0.01 && isStreetSurface > 0.01) {
        float pNoise = vnoise(vWorldPos.xz * 0.18) * 0.65 + vnoise(vWorldPos.xz * 0.62) * 0.35;
        puddleMask = isStreetSurface * uWetness * smoothstep(0.22, 0.72, pNoise);
        baseAlbedo *= mix(1.0, 0.54, puddleMask);
      }

      // German Expressionist chiaroscuro key + Analytic Babel Sundial Shadow + rim light
      vec3 L = normalize(uSunDir);
      vec3 fillL = normalize(vec3(0.45, 0.35, 0.82));
      float ndl = max(dot(N, L), 0.0);
      float fillNdl = max(dot(N, fillL), 0.0) * 0.24 * (1.0 - uNightFactor * 0.6);
      float rim = pow(1.0 - max(dot(N, V), 0.0), 2.6) * (0.34 + 0.30 * uNightFactor) * above;
      float hemi = N.y * 0.5 + 0.5;
      vec3 skyAmb = mix(vec3(0.07, 0.08, 0.10), vec3(0.26, 0.28, 0.32), hemi) * mix(1.0, 0.38, uNightFactor);

      // Analytic Babel Sundial Shadow (zero extra draw calls)
      float babelShad = evalBabelShadow(vWorldPos, L) * (1.0 - uShadowSoften * 0.75);
      float sunVis = mix(1.0, 0.06, babelShad);

      // Foreground canyon contrast darkening near street level & strip flat warehouse fill in S1 (y < -68 m)
      float isS1 = 1.0 - smoothstep(-70.0, -64.0, vWorldPos.y);
      float canyonAO = mix(0.58, 1.04, smoothstep(-4.0, 150.0, vWorldPos.y));
      float subAmbScale = mix(0.35 + 0.65 * above, 0.045, isS1);
      float subSunScale = mix(0.92 * above + 0.06, 0.015, isS1);
      vec3 lit = baseAlbedo * min(vCavity, 1.25) * uDarken * (
        skyAmb * subAmbScale * mix(1.0, 0.42, babelShad) +
        uSunCol * (ndl * subSunScale * sunVis + fillNdl * above * mix(1.0, 0.30, babelShad)) +
        uSunCol * rim * sunVis
      ) * mix(1.0, canyonAO, above);

      // Wet-Asphalt Specular Reflections (Rain on S3 streets & sidewalks)
      vec3 wetReflection = vec3(0.0);
      if (puddleMask > 0.01) {
        vec3 R = reflect(-V, N);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);
        // Sky/moon/sun sheen on wet asphalt
        float specSun = pow(max(dot(R, L), 0.0), 42.0) * sunVis;
        wetReflection += (uFogCol * 0.38 + uSunCol * specSun * 1.4) * fresnel * puddleMask;

        // Nighttime glistening streetlamp & tower window reflection streaks on wet S3 pavement
        if (uNightFactor > 0.18) {
          float nMask = smoothstep(0.18, 0.80, uNightFactor);
          // Periodic 22 m streetlamp reflection bands stretched along the view vector
          float alongZ = fract((vWorldPos.z + 11.0) / 22.0) - 0.5;
          float curblane = exp(-pow(abs(abs(vWorldPos.x) - 12.0) * 0.16, 2.0));
          float lampPool = exp(-pow(alongZ * 3.8, 2.0)) * curblane;
          float ripple = 0.72 + 0.28 * sin(vWorldPos.x * 3.5 + vWorldPos.z * 2.1 + uTime * 3.2);
          // Stretched vertical window shimmer in wet puddles
          float winShimmer = smoothstep(0.45, 0.85, vnoise(vec2(vWorldPos.x * 0.55, vWorldPos.z * 0.14))) * fresnel;
          wetReflection += vec3(1.0, 0.84, 0.56) * (lampPool * 1.25 + winShimmer * 0.55) * ripple * puddleMask * nMask;
        }
        lit += wetReflection * 0.65;
      }

      // Stratum-specific subterranean light pools (S2 dynamo/furnace + S1 harsh cold glare & Catacombs candlelight)
      vec3 subHalation = vec3(0.0);
      for (int i = 0; i < 6; i++) {
        vec3 lv = uSubPos[i].xyz - vWorldPos;
        float ld = length(lv);
        float rad = uSubPos[i].w;
        if (ld < rad && uSubCol[i].w > 0.01) {
          vec3 ldir = lv / max(ld, 0.001);
          float fallExp = isS1 > 0.5 ? 2.15 : 1.55;
          float att = pow(1.0 - ld / rad, fallExp) * uSubCol[i].w;
          float ldot = max(dot(N, ldir), isS1 > 0.5 ? 0.12 : 0.24);
          float flicker = vWorldPos.y < -105.0 ? (0.94 + 0.06 * sin(uTime * 6.5 + vWorldPos.x * 0.4)) : 1.0;
          lit += baseAlbedo * ldot * uSubCol[i].rgb * att * flicker;
          subHalation += uSubCol[i].rgb * pow(1.0 - ld / rad, 2.8) * 0.11 * uSubCol[i].w * flicker;
        }
      }

      // Metric Architectural Night Windows + Soft Nitrate Halation / Bloom Bleed
      vec3 emissive = vec3(0.0);
      vec3 halation = subHalation + wetReflection * 0.35 * smoothstep(0.18, 0.80, uNightFactor);
      if (uNightFactor > 0.15 && isFacadeZone && above > 0.5) {
        float nightMask = smoothstep(0.15, 0.85, uNightFactor);
        float bayIdx = floor(bx);
        float floorIdx = floor(fy);
        vec2 bldgSeed = vInstMeta.yz;

        float centerLit = evalWindowLit(bayIdx, floorIdx, bldgSeed, nightMask);
        float toneH = hash21(vec2(bayIdx * 5.13, floorIdx * 7.31) + bldgSeed);
        float intH  = hash21(vec2(bayIdx * 2.77, floorIdx * 4.19) + bldgSeed);
        vec3 lampCol = mix(vec3(1.0, 0.816, 0.541), vec3(1.0, 0.945, 0.816), toneH);
        float lampGain = 0.72 + 0.42 * intH;

        emissive += lampCol * (centerLit * paneMask * lampGain);

        float softSelf = smoothstep(0.02, 0.36, fracX) * (1.0 - smoothstep(0.64, 0.98, fracX)) *
                         smoothstep(0.04, 0.40, fracY) * (1.0 - smoothstep(0.60, 0.96, fracY));
        float nL = evalWindowLit(bayIdx - 1.0, floorIdx, bldgSeed, nightMask) * (1.0 - smoothstep(0.0, 0.38, fracX));
        float nR = evalWindowLit(bayIdx + 1.0, floorIdx, bldgSeed, nightMask) * smoothstep(0.62, 1.0, fracX);
        float nD = evalWindowLit(bayIdx, floorIdx - 1.0, bldgSeed, nightMask) * (1.0 - smoothstep(0.0, 0.42, fracY));
        float nU = evalWindowLit(bayIdx, floorIdx + 1.0, bldgSeed, nightMask) * smoothstep(0.58, 1.0, fracY);
        float haloSum = centerLit * softSelf * 0.42 + (nL + nR + nD + nU) * 0.18;
        halation += vec3(1.0, 0.80, 0.48) * haloSum;
      }

      // Dynamic & Architectural Emissive Surfaces:
      //   1.5 < vCavity < 3.0 -> Always-on (headlights, traffic lenses, trains, Heart Machine rings, S1 work-lamps, candles)
      //   vCavity >= 3.0      -> Dusk/Night-activated streetlamp globes & ground-floor storefront glow
      if (vCavity >= 3.0) {
        float streetNight = smoothstep(0.15, 0.75, uNightFactor);
        vec3 stEm = vCol * (vCavity - 3.0) * 1.35 * streetNight;
        emissive += stEm;
        halation += stEm * 0.42;
      } else if (vCavity > 1.5) {
        vec3 dynEm = vCol * (vCavity - 1.5) * 1.45;
        emissive += dynEm;
        halation += dynEm * 0.35;
      }

      // Luminous Aerial Perspective (Surface) + Thick Damp Subterranean Haze (S1)
      float heightFactor = exp(-max(vWorldPos.y - 20.0, 0.0) * 0.0017);
      float fogStart = mix(28.0, 48.0, uNightFactor);
      float fogAmt = 1.0 - exp(-max(dist - fogStart, 0.0) * uFogDensity * (0.58 + 0.62 * heightFactor));
      float maxFog = mix(0.86, 0.74, uNightFactor);
      fogAmt = clamp(fogAmt, 0.0, maxFog) * mix(0.42, 1.0, above);

      // Thick, oppressive low-lying subterranean damp haze in S1 Workers' City & Catacombs
      float s1DampHaze = clamp(1.0 - exp(-max(dist - 8.0, 0.0) * 0.0155), 0.0, 0.86) * isS1;
      float finalFogAmt = max(fogAmt, s1DampHaze);
      vec3 s1FogCol = vWorldPos.y < -105.0 ? vec3(0.045, 0.032, 0.022) : vec3(0.032, 0.040, 0.058);
      vec3 fogC = mix(mix(vec3(0.03, 0.035, 0.05), s1FogCol, isS1), uFogCol * uDarken, above);
      vec3 col = mix(lit, fogC, finalFogAmt);

      vec2 uv = (gl_FragCoord.xy - uViewport.xy) / max(uViewport.zw, vec2(1.0));
      col = applyFilmMode(col, vWorldPos, N, V, uNightFactor, uVisualMode, uv, uTime);

      // Composite warm incandescent panes + soft nitrate halation bloom AFTER cool night grading
      vec3 totalGlow = (emissive + halation) * (1.0 - finalFogAmt * 0.45);
      if (uVisualMode == 0) {
        col = clamp(col + totalGlow, 0.0, 1.0);
      } else if (uVisualMode == 1) {
        float elum = dot(totalGlow, vec3(0.3, 0.59, 0.11));
        col = clamp(col + vec3(elum), 0.0, 1.0);
      } else if (uVisualMode == 2) {
        float elum = dot(totalGlow, vec3(0.3, 0.59, 0.11));
        col = clamp(col + vec3(0.95, 0.88, 0.70) * elum * 0.55, 0.0, 1.0);
      }
      fragColor = vec4(col, 1.0);
    }
  `;

  // Volumetric Searchlight Cone Shader (1 instanced additive draw call)
  const SEARCH_VS = `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNorm;
    layout(location = 2) in vec3 aBase;
    layout(location = 3) in vec3 aDir;
    layout(location = 4) in vec2 aSize;

    uniform mat4 uVP;
    out vec3 vWorldPos;
    out vec3 vNorm;
    out float vAlong;

    void main() {
      vec3 fwd = normalize(aDir);
      vec3 upRef = abs(fwd.y) > 0.92 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
      vec3 right = normalize(cross(upRef, fwd));
      vec3 up = cross(fwd, right);

      float r = aSize.x;
      float len = aSize.y;
      vec3 worldPos = aBase + right * (aPos.x * r) + up * (aPos.y * r) + fwd * (aPos.z * len);
      vWorldPos = worldPos;
      vNorm = normalize(right * aNorm.x + up * aNorm.y + fwd * aNorm.z);
      vAlong = aPos.z;
      gl_Position = uVP * vec4(worldPos, 1.0);
    }
  `;

  const SEARCH_FS = `#version 300 es
    precision highp float;
    in vec3 vWorldPos;
    in vec3 vNorm;
    in float vAlong;

    uniform vec3 uCamPos;
    uniform float uIntensity;
    uniform int uVisualMode;
    out vec4 fragColor;

    void main() {
      vec3 V = normalize(uCamPos - vWorldPos);
      float fres = pow(abs(dot(normalize(vNorm), V)), 1.15);
      float fade = (1.0 - vAlong) * smoothstep(0.0, 0.06, vAlong);
      float alpha = fres * fade * 0.48 * uIntensity;
      vec3 beamCol = uVisualMode == 1
        ? vec3(0.95, 0.96, 1.0)
        : uVisualMode == 2
          ? vec3(0.92, 0.88, 0.76)
          : vec3(0.76, 0.88, 1.0);
      fragColor = vec4(beamCol * alpha, alpha);
    }
  `;

  // Instanced Slanted Rain-Streak & Drifting Snowflake Particle Shader (1 Draw Call, Zero GC)
  const WEATHER_VS = `#version 300 es
    precision highp float;
    precision highp int;
    layout(location = 0) in vec2 aCorner; // [-0.5..0.5]^2 quad corner
    layout(location = 1) in vec3 aSeed;   // [0..1]^3 per-instance seed

    uniform mat4 uVP;
    uniform vec3 uCamPos;
    uniform float uTime;
    uniform int uKind; // 1 = rain streaks, 2 = drifting snow flurries

    out vec2 vLocal;
    out float vAlpha;

    void main() {
      float box = uKind == 1 ? 68.0 : 76.0;
      vec3 rel = aSeed * box;
      if (uKind == 1) {
        // Slanted wind-driven rain velocity
        rel.y = mod(rel.y - uTime * 34.0, box);
        rel.x = mod(rel.x - uTime * 4.8, box);
        rel.z = mod(rel.z - uTime * 2.2, box);
      } else {
        // Gentle drifting snow flurries
        rel.y = mod(rel.y - uTime * 4.2, box);
        rel.x = mod(rel.x + sin(uTime * 1.2 + aSeed.z * 6.2831) * 3.8 - uTime * 2.4, box);
        rel.z = mod(rel.z + cos(uTime * 0.9 + aSeed.x * 6.2831) * 2.6, box);
      }
      vec3 worldBase = floor(uCamPos / box) * box + rel - vec3(box * 0.5);
      vec3 diff = mod(worldBase - uCamPos + box * 0.5, box) - box * 0.5;
      vec3 center = uCamPos + diff;

      // Orient billboarded quad: slanted streak for Rain, soft disc for Snow
      vec3 toCam = normalize(uCamPos - center + vec3(1e-4, 0.0, 0.0));
      vec3 axisUp = uKind == 1 ? normalize(vec3(0.14, 1.0, 0.06)) : vec3(0.0, 1.0, 0.0);
      vec3 axisRight = normalize(cross(axisUp, toCam));
      if (uKind == 2) {
        axisUp = normalize(cross(toCam, axisRight));
      }

      float w = uKind == 1 ? 0.055 : (0.14 + 0.12 * aSeed.x);
      float h = uKind == 1 ? (1.75 + 1.15 * aSeed.y) : w;
      vec3 finalPos = center + axisRight * (aCorner.x * w) + axisUp * (aCorner.y * h);

      float dist = length(diff);
      // Strictly cull below ground (S1/S2 stay 100% dry)
      float aboveGround = smoothstep(-0.5, 2.0, center.y);
      float distFade = smoothstep(2.0, 6.0, dist) * (1.0 - smoothstep(14.0, box * 0.48, dist));
      vAlpha = distFade * aboveGround;
      vLocal = aCorner * 2.0;
      gl_Position = uVP * vec4(finalPos, 1.0);
    }
  `;

  const WEATHER_FS = `#version 300 es
    precision highp float;
    precision highp int;
    in vec2 vLocal;
    in float vAlpha;
    uniform int uKind;
    uniform int uVisualMode;
    uniform float uNightFactor;
    out vec4 fragColor;
    void main() {
      if (vAlpha <= 0.01) discard;
      float shape = 1.0;
      if (uKind == 1) {
        // Tapered rain streak
        float edgeX = 1.0 - smoothstep(0.15, 1.0, abs(vLocal.x));
        float edgeY = 1.0 - smoothstep(0.10, 1.0, abs(vLocal.y));
        shape = edgeX * edgeY;
      } else {
        // Soft luminous circular snowflake (non-premultiplied to avoid dark edge halo)
        shape = 1.0 - smoothstep(0.20, 1.0, length(vLocal));
      }
      if (shape <= 0.02) discard;
      float gain = uKind == 1 ? mix(0.75, 0.95, uNightFactor) : 0.92;
      vec3 c = uVisualMode == 1
        ? (uKind == 1 ? vec3(0.92, 0.94, 0.96) : vec3(0.99, 0.99, 0.99))
        : (uKind == 1 ? vec3(0.80, 0.88, 0.98) : vec3(0.98, 0.99, 1.0));
      float a = clamp(vAlpha * shape * gain, 0.0, 0.92);
      fragColor = vec4(c, a);
    }
  `;

  // ---------------------------------------------------------------------------
  // GPU RESOURCES (Compiled Once, Zero Per-Frame Allocations)
  // ---------------------------------------------------------------------------
  let ready = false;
  let skyProg, archProg, searchProg, weatherProg;
  let skyVao, searchVao, searchInstBuf, weatherVao;
  let searchConeVerts = 0;
  const searchInstData = new Float32Array(Math.max(1, searchlights.length) * 8);
  const WEATHER_COUNT = 2600;

  let locSky = {}, locArch = {}, locSearch = {}, locWeather = {};

  function compileProgram(gl, vsSrc, fsSrc) {
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(s) || "Look-dev shader compile failed");
      }
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(p) || "Look-dev program link failed");
    }
    return p;
  }

  function makeUnitCone(segs) {
    const arr = [];
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      const p0 = [c0 * 0.12, s0 * 0.12, 0.0];
      const p1 = [c1 * 0.12, s1 * 0.12, 0.0];
      const p2 = [c1 * 1.0, s1 * 1.0, 1.0];
      const p3 = [c0 * 1.0, s0 * 1.0, 1.0];
      const n0 = [c0, s0, -0.2];
      const n1 = [c1, s1, -0.2];
      arr.push(
        ...p0, ...n0, ...p1, ...n1, ...p2, ...n1,
        ...p0, ...n0, ...p2, ...n1, ...p3, ...n0
      );
    }
    return new Float32Array(arr);
  }

  function initGL(gl) {
    if (ready) return;

    skyProg = compileProgram(gl, SKY_VS, SKY_FS);
    archProg = compileProgram(gl, ARCH_VS, ARCH_FS);
    searchProg = compileProgram(gl, SEARCH_VS, SEARCH_FS);
    weatherProg = compileProgram(gl, WEATHER_VS, WEATHER_FS);

    locSky = {
      uInvVP: gl.getUniformLocation(skyProg, "uInvVP"),
      uSkyTop: gl.getUniformLocation(skyProg, "uSkyTop"),
      uSkyHor: gl.getUniformLocation(skyProg, "uSkyHor"),
      uFogCol: gl.getUniformLocation(skyProg, "uFogCol"),
      uSunDir: gl.getUniformLocation(skyProg, "uSunDir"),
      uMoonDir: gl.getUniformLocation(skyProg, "uMoonDir"),
      uSunCol: gl.getUniformLocation(skyProg, "uSunCol"),
      uCamPos: gl.getUniformLocation(skyProg, "uCamPos"),
      uNightFactor: gl.getUniformLocation(skyProg, "uNightFactor"),
      uMoonPhase: gl.getUniformLocation(skyProg, "uMoonPhase"),
      uCloudCover: gl.getUniformLocation(skyProg, "uCloudCover"),
      uCloudDensity: gl.getUniformLocation(skyProg, "uCloudDensity"),
      uDarken: gl.getUniformLocation(skyProg, "uDarken"),
      uTime: gl.getUniformLocation(skyProg, "uTime"),
      uVisualMode: gl.getUniformLocation(skyProg, "uVisualMode"),
    };

    locArch = {
      uVP: gl.getUniformLocation(archProg, "uVP"),
      uCamPos: gl.getUniformLocation(archProg, "uCamPos"),
      uSunDir: gl.getUniformLocation(archProg, "uSunDir"),
      uSunCol: gl.getUniformLocation(archProg, "uSunCol"),
      uFogCol: gl.getUniformLocation(archProg, "uFogCol"),
      uFogDensity: gl.getUniformLocation(archProg, "uFogDensity"),
      uNightFactor: gl.getUniformLocation(archProg, "uNightFactor"),
      uDarken: gl.getUniformLocation(archProg, "uDarken"),
      uWetness: gl.getUniformLocation(archProg, "uWetness"),
      uSnowAmt: gl.getUniformLocation(archProg, "uSnowAmt"),
      uShadowSoften: gl.getUniformLocation(archProg, "uShadowSoften"),
      uBabelPos: gl.getUniformLocation(archProg, "uBabelPos"),
      uBabelDims: gl.getUniformLocation(archProg, "uBabelDims"),
      uTime: gl.getUniformLocation(archProg, "uTime"),
      uVisualMode: gl.getUniformLocation(archProg, "uVisualMode"),
      uViewport: gl.getUniformLocation(archProg, "uViewport"),
      uSubPos: gl.getUniformLocation(archProg, "uSubPos"),
      uSubCol: gl.getUniformLocation(archProg, "uSubCol"),
    };

    locSearch = {
      uVP: gl.getUniformLocation(searchProg, "uVP"),
      uCamPos: gl.getUniformLocation(searchProg, "uCamPos"),
      uIntensity: gl.getUniformLocation(searchProg, "uIntensity"),
      uVisualMode: gl.getUniformLocation(searchProg, "uVisualMode"),
    };

    locWeather = {
      uVP: gl.getUniformLocation(weatherProg, "uVP"),
      uCamPos: gl.getUniformLocation(weatherProg, "uCamPos"),
      uTime: gl.getUniformLocation(weatherProg, "uTime"),
      uKind: gl.getUniformLocation(weatherProg, "uKind"),
      uVisualMode: gl.getUniformLocation(weatherProg, "uVisualMode"),
      uNightFactor: gl.getUniformLocation(weatherProg, "uNightFactor"),
    };

    // Sky VAO
    skyVao = gl.createVertexArray();

    // Searchlight cone VAO + dynamic instance buffer
    const cone = makeUnitCone(14);
    searchConeVerts = cone.length / 6;
    searchVao = gl.createVertexArray();
    gl.bindVertexArray(searchVao);
    const coneBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, coneBuf);
    gl.bufferData(gl.ARRAY_BUFFER, cone, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);

    searchInstBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, searchInstBuf);
    gl.bufferData(gl.ARRAY_BUFFER, searchInstData.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 32, 0);
    gl.vertexAttribDivisor(2, 1);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 32, 12);
    gl.vertexAttribDivisor(3, 1);
    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 2, gl.FLOAT, false, 32, 24);
    gl.vertexAttribDivisor(4, 1);

    // Instanced quad VAO for slanted Rain streaks & drifting Snowflakes
    const quadCorners = new Float32Array([
      -0.5, -0.5,  0.5, -0.5,  0.5,  0.5,
      -0.5, -0.5,  0.5,  0.5, -0.5,  0.5,
    ]);
    const seeds = new Float32Array(WEATHER_COUNT * 3);
    let s = 19270110;
    const nextR = () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = 0; i < seeds.length; i++) seeds[i] = nextR();

    weatherVao = gl.createVertexArray();
    gl.bindVertexArray(weatherVao);
    const qBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, qBuf);
    gl.bufferData(gl.ARRAY_BUFFER, quadCorners, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);

    const wBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, wBuf);
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 12, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.bindVertexArray(null);

    ready = true;
  }

  // ---------------------------------------------------------------------------
  // RENDER ORCHESTRATION (Called by greybox.js each frame)
  // ---------------------------------------------------------------------------
  function renderScene(gl, vp, eye, viewportArr, dt) {
    if (!ready) initGL(gl);
    state.animTime += dt;

    const tod = TIME_PRESETS[state.timeIdx];
    const wx = WEATHER_PRESETS[state.weatherIdx];
    const vMode = state.visualModeIdx;
    let extraDC = 0;

    invertMat4(invVP, vp);

    // Pass 1: Procedural 3D Sky Dome + Rolling Clouds + Sun/Phased Moon (1 draw call)
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(skyProg);
    gl.uniformMatrix4fv(locSky.uInvVP, false, invVP);
    gl.uniform3fv(locSky.uSkyTop, tod.skyTop);
    gl.uniform3fv(locSky.uSkyHor, tod.skyHor);
    gl.uniform3fv(locSky.uFogCol, tod.fogCol);
    gl.uniform3fv(locSky.uSunDir, tod.sunDir);
    gl.uniform3fv(locSky.uMoonDir, tod.moonDir);
    gl.uniform3fv(locSky.uSunCol, tod.sunCol);
    gl.uniform3fv(locSky.uCamPos, eye);
    gl.uniform1f(locSky.uNightFactor, tod.nightFactor);
    gl.uniform1f(locSky.uMoonPhase, state.moonPhase);
    gl.uniform1f(locSky.uCloudCover, wx.cloudCover);
    gl.uniform1f(locSky.uCloudDensity, wx.cloudDensity);
    gl.uniform1f(locSky.uDarken, wx.darken);
    gl.uniform1f(locSky.uTime, state.animTime);
    gl.uniform1i(locSky.uVisualMode, vMode);
    gl.bindVertexArray(skyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    extraDC++;

    // Pass 2: Instanced 3D Architecture + Analytic Babel Shadow + Wet/Snow Surfaces (5 base draw calls)
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.useProgram(archProg);
    gl.uniform3fv(locArch.uCamPos, eye);
    gl.uniform3fv(locArch.uSunDir, tod.sunDir);
    gl.uniform3fv(locArch.uSunCol, tod.sunCol);
    gl.uniform3fv(locArch.uFogCol, tod.fogCol);
    gl.uniform1f(locArch.uFogDensity, tod.fogDensity * wx.fogMul);
    gl.uniform1f(locArch.uNightFactor, tod.nightFactor);
    gl.uniform1f(locArch.uDarken, wx.darken);
    gl.uniform1f(locArch.uWetness, wx.wetness);
    gl.uniform1f(locArch.uSnowAmt, wx.snowAmt);
    gl.uniform1f(locArch.uShadowSoften, wx.shadowSoften);
    gl.uniform3fv(locArch.uBabelPos, babelAnchor);
    gl.uniform4fv(locArch.uBabelDims, babelDims);
    gl.uniform1f(locArch.uTime, state.animTime);
    gl.uniform1i(locArch.uVisualMode, vMode);
    gl.uniform4fv(locArch.uViewport, viewportArr);
    gl.uniform4fv(locArch.uSubPos, subLights.posArr);
    gl.uniform4fv(locArch.uSubCol, subLights.colArr);

    root.METROPOLIS_KITS.drawWithProgram(gl, archProg, locArch.uVP, vp);
    if (root.METROPOLIS_SIM) {
      extraDC += root.METROPOLIS_SIM.draw(gl, archProg, locArch.uVP, vp);
    }

    // Pass 3: Sweeping Volumetric Searchlights (1 instanced additive draw call when visible)
    if (tod.searchlightAmt > 0.05 && vMode !== 3 && eye[1] > -12.0 && searchlights.length > 0) {
      for (let i = 0; i < searchlights.length; i++) {
        const sl = searchlights[i];
        const sweep = Math.sin(state.animTime * sl.speed + sl.phase) * 95.0;
        const dx = sl.target[0] + sweep - sl.base[0];
        const dy = sl.target[1] - sl.base[1];
        const dz = sl.target[2] - sl.base[2];
        const len = Math.hypot(dx, dy, dz) || 1;
        const o = i * 8;
        searchInstData[o + 0] = sl.base[0];
        searchInstData[o + 1] = sl.base[1];
        searchInstData[o + 2] = sl.base[2];
        searchInstData[o + 3] = dx / len;
        searchInstData[o + 4] = dy / len;
        searchInstData[o + 5] = dz / len;
        searchInstData[o + 6] = sl.radius;
        searchInstData[o + 7] = sl.length;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, searchInstBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, searchInstData);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.depthMask(false);
      gl.disable(gl.CULL_FACE);

      gl.useProgram(searchProg);
      gl.uniformMatrix4fv(locSearch.uVP, false, vp);
      gl.uniform3fv(locSearch.uCamPos, eye);
      gl.uniform1f(locSearch.uIntensity, tod.searchlightAmt);
      gl.uniform1i(locSearch.uVisualMode, vMode);
      gl.bindVertexArray(searchVao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, searchConeVerts, searchlights.length);
      extraDC++;

      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.enable(gl.CULL_FACE);
    }

    // Pass 4: Instanced Rain Streaks / Drifting Snow Flurries (Strictly culled underground S1/S2)
    const shouldPrecip = wx.precipKind > 0 && eye[1] > -6.0;
    state.precipActive = shouldPrecip;
    if (shouldPrecip) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(weatherProg);
      gl.uniformMatrix4fv(locWeather.uVP, false, vp);
      gl.uniform3fv(locWeather.uCamPos, eye);
      gl.uniform1f(locWeather.uTime, state.animTime);
      gl.uniform1i(locWeather.uKind, wx.precipKind);
      gl.uniform1i(locWeather.uVisualMode, vMode);
      gl.uniform1f(locWeather.uNightFactor, tod.nightFactor);
      gl.bindVertexArray(weatherVao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, WEATHER_COUNT);
      extraDC++;
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.enable(gl.CULL_FACE);
    }

    gl.bindVertexArray(null);
    state.extraDrawCalls = extraDC;
  }

  // ---------------------------------------------------------------------------
  // PUBLIC CONTROLS & worldAPI HOOKS (Keyboard G/T/R/Y + UI Shell)
  // ---------------------------------------------------------------------------
  function setVisualMode(mode) {
    if (typeof mode === "number") {
      state.visualModeIdx = ((mode % VISUAL_MODES.length) + VISUAL_MODES.length) % VISUAL_MODES.length;
      return VISUAL_MODES[state.visualModeIdx];
    }
    const key = String(mode).toLowerCase();
    const idx = VISUAL_MODES.findIndex((m) => m.toLowerCase().includes(key));
    if (idx >= 0) state.visualModeIdx = idx;
    return VISUAL_MODES[state.visualModeIdx];
  }

  function setTimeOfDay(preset) {
    if (typeof preset === "number") {
      state.timeIdx = ((preset % TIME_PRESETS.length) + TIME_PRESETS.length) % TIME_PRESETS.length;
      return TIME_PRESETS[state.timeIdx].name;
    }
    const key = String(preset).toLowerCase();
    const idx = TIME_PRESETS.findIndex((t) => t.name.toLowerCase().includes(key));
    if (idx >= 0) state.timeIdx = idx;
    return TIME_PRESETS[state.timeIdx].name;
  }

  function setWeather(mode) {
    if (typeof mode === "number") {
      state.weatherIdx = ((mode % WEATHER_PRESETS.length) + WEATHER_PRESETS.length) % WEATHER_PRESETS.length;
      return WEATHER_PRESETS[state.weatherIdx].name;
    }
    const key = String(mode).toLowerCase();
    if (key.includes("fog") || key.includes("overcast")) {
      state.weatherIdx = 1;
      return WEATHER_PRESETS[1].name;
    }
    const idx = WEATHER_PRESETS.findIndex((w) => w.name.toLowerCase().includes(key));
    if (idx >= 0) state.weatherIdx = idx;
    return WEATHER_PRESETS[state.weatherIdx].name;
  }

  function setMoonPhase(phase) {
    const p = Number(phase);
    if (Number.isFinite(p)) state.moonPhase = ((p % 1) + 1) % 1;
    return state.moonPhase;
  }

  function getLookDevState() {
    return {
      visualMode: VISUAL_MODES[state.visualModeIdx],
      visualModeIdx: state.visualModeIdx,
      timeOfDay: TIME_PRESETS[state.timeIdx].name,
      weather: WEATHER_PRESETS[state.weatherIdx].name,
      moonPhase: state.moonPhase,
      precipActive: state.precipActive,
      extraDrawCalls: state.extraDrawCalls,
      searchlightCount: searchlights.length,
    };
  }

  const lookDevApi = {
    VISUAL_MODES,
    TIME_PRESETS: TIME_PRESETS.map((t) => t.name),
    WEATHER_PRESETS: WEATHER_PRESETS.map((w) => w.name),
    renderScene,
    setVisualMode,
    cycleVisualMode: () => setVisualMode(state.visualModeIdx + 1),
    setTimeOfDay,
    cycleTimeOfDay: () => setTimeOfDay(state.timeIdx + 1),
    setWeather,
    cycleWeather: () => setWeather(state.weatherIdx + 1),
    setMoonPhase,
    getLookDevState,
  };

  root.METROPOLIS_LOOKDEV = lookDevApi;
  root.worldAPI = Object.assign(root.worldAPI || {}, {
    setVisualMode,
    setTimeOfDay,
    setWeather,
    setMoonPhase,
    getLookDevState,
  });
})(typeof globalThis !== "undefined" ? globalThis : window);
