/**
 * METROPOLIS (1927) — v4.0 LOOK-DEV, LIGHTING & FILM EMULATION (Step 5)
 *
 * Completely decoupled from geometry generation (src/kits-3d.js, src/hero-babel.js).
 * Provides:
 *   - German Expressionist chiaroscuro lighting, altitude-aware canyon haze,
 *     and stratum-specific subterranean light pools (S2 dynamo/furnace, S1 cold gloom).
 *   - Sweeping volumetric rooftop searchlights slicing across Babel & the Grand Canyon.
 *   - Time of Day (T: Dawn / High Noon / Dusk / Metropolis Night)
 *     and Weather (Y: Clear / Heavy Fog / Rain / Snow).
 *   - Four film-derived visual modes (G + worldAPI.setVisualMode):
 *     0: Tinted 1927 · 1: Nitrate B&W · 2: Kettelhut Ink · 3: Stratigraphy
 *
 * Reads 100% of anchor positions from globalThis.METROPOLIS_CONTRACT.
 * Zero hardcoded world coordinates. Zero vehicles/audio/full UI.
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
      // Backlit from behind Babel so distant spires glow in luminous cream-white mist while foreground canyon towers stay crisp & high-contrast
      sunDir: [-0.30, 0.74, -0.60],
      sunCol: [1.18, 1.10, 0.96],
      skyTop: [1.28, 1.22, 1.08],
      skyHor: [1.85, 1.76, 1.56],
      fogCol: [1.56, 1.48, 1.32],
      fogDensity: 0.00112,
      nightFactor: 0.0,
      searchlightAmt: 0.08,
    },
    {
      name: "Dawn",
      sunDir: [0.76, 0.28, -0.58],
      sunCol: [1.18, 0.80, 0.55],
      skyTop: [0.36, 0.34, 0.44],
      skyHor: [1.25, 0.92, 0.72],
      fogCol: [0.95, 0.76, 0.66],
      fogDensity: 0.00148,
      nightFactor: 0.28,
      searchlightAmt: 0.35,
    },
    {
      name: "Dusk",
      sunDir: [-0.74, 0.24, 0.62],
      sunCol: [1.12, 0.66, 0.42],
      skyTop: [0.14, 0.16, 0.26],
      skyHor: [0.78, 0.52, 0.46],
      fogCol: [0.46, 0.36, 0.40],
      fogDensity: 0.00152,
      nightFactor: 0.58,
      searchlightAmt: 0.68,
    },
    {
      name: "Metropolis Night",
      sunDir: [-0.35, 0.64, -0.68],
      sunCol: [0.36, 0.46, 0.66],
      skyTop: [0.018, 0.026, 0.052],
      skyHor: [0.075, 0.115, 0.185],
      fogCol: [0.055, 0.085, 0.135],
      fogDensity: 0.00150,
      nightFactor: 1.0,
      searchlightAmt: 1.0,
    },
  ]);

  const WEATHER_PRESETS = Object.freeze([
    { name: "Clear",     fogMul: 1.0,  precipKind: 0, darken: 1.0 },
    { name: "Heavy Fog", fogMul: 2.35, precipKind: 0, darken: 0.88 },
    { name: "Rain",      fogMul: 1.65, precipKind: 1, darken: 0.78 },
    { name: "Snow",      fogMul: 1.75, precipKind: 2, darken: 0.94 },
  ]);

  const state = {
    visualModeIdx: 1, // Default: Nitrate B&W (1927 silver-gelatin monochrome)
    timeIdx: 0,       // Default: High Noon
    weatherIdx: 0,    // Default: Clear
    animTime: 0,
    extraDrawCalls: 0,
  };

  // ---------------------------------------------------------------------------
  // DERIVE SUBTERRANEAN LIGHT POOLS & SEARCHLIGHT ANCHORS FROM WORLD CONTRACT
  // ---------------------------------------------------------------------------
  function buildSubterraneanLights() {
    const find = (id) => C.parcels.find((p) => p.id === id);
    const defs = [
      // S2: Glowing industrial furnace & dynamo pools
      { p: find("heart_machine"), dy: 14, rad: 105, col: [1.45, 0.78, 0.32], strength: 2.65 },
      { p: find("m_machine"),     dy: 12, rad: 85,  col: [1.30, 0.46, 0.22], strength: 2.1 },
      { p: find("clock_hall"),    dy: 12, rad: 65,  col: [1.05, 0.82, 0.48], strength: 1.6 },
      { p: find("rotwang_lab"),   dy: 10, rad: 60,  col: [0.58, 0.88, 1.25], strength: 1.9 },
      // S1: Harsh cold damp slate-blue overhead cone in Workers' City + tight warm candlelit Catacombs altar
      { p: find("workers_city"),  dy: 17, dz: 0,   rad: 66,  col: [0.34, 0.48, 0.74], strength: 1.65 },
      { p: find("catacombs"),     dy: 6,  dz: -14, rad: 44,  col: [1.35, 0.78, 0.30], strength: 2.25 },
    ];
    const posArr = new Float32Array(6 * 4);
    const colArr = new Float32Array(6 * 4);
    defs.forEach((d, i) => {
      if (!d.p) return;
      posArr[i * 4 + 0] = d.p.x;
      posArr[i * 4 + 1] = d.p.baseY + d.dy;
      posArr[i * 4 + 2] = d.p.z + (d.dz || 0);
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
    const babel = C.parcels.find((p) => p.id === "babel_tower");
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

  // ---------------------------------------------------------------------------
  // GLSL ES 3.00 SHADERS (Sky Dome, Expressionist Arch, Searchlights, Weather)
  // ---------------------------------------------------------------------------
  const COMMON_FILM_GLSL = `
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    vec3 applyFilmMode(vec3 col, vec3 worldPos, vec3 N, vec3 V, float nightFactor, int mode, vec2 uv, float time) {
      // Filmic shoulder compression (preserves bright orthochromatic cream sky while keeping dark foreground crisp)
      col = col / (col + vec3(0.34)) * 1.30;

      if (mode == 0) {
        // 0: TINTED 1927 (Luminous cream-amber daylight, Prussian blue-charcoal night, warm subterranean pools)
        float lum = clamp(dot(col, vec3(0.28, 0.59, 0.13)), 0.0, 1.0);
        float above = smoothstep(-10.0, 2.0, worldPos.y);
        // Highlight lift toward warm 1927 cream-white (#f7eed8) in bright backlit sky/mist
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
        // Silver-gelatin toe & shoulder S-curve for rich ink shadows and crisp silver highlights
        float sCurve = lum * lum * (3.0 - 2.0 * lum);
        lum = mix(lum, sCurve, 0.68);
        lum = pow(clamp(lum * 1.04 - 0.015, 0.0, 1.0), 1.04);
        float grain = (hash21(gl_FragCoord.xy + fract(time * 24.0) * 197.0) - 0.5) * 0.036;
        float vig = 1.0 - dot(uv - 0.5, uv - 0.5) * 0.62;
        col = mix(vec3(0.018, 0.020, 0.024), vec3(0.985, 0.980, 0.965), clamp(lum + grain, 0.0, 1.0));
        col *= clamp(vig, 0.58, 1.0);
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

  const SKY_VS = `#version 300 es
    precision highp float;
    const vec2 VERTS[6] = vec2[6](
      vec2(-1.0, -1.0), vec2(1.0, -1.0), vec2(1.0, 1.0),
      vec2(-1.0, -1.0), vec2(1.0, 1.0), vec2(-1.0, 1.0)
    );
    out vec2 vUV;
    void main() {
      vec2 p = VERTS[gl_VertexID];
      vUV = p * 0.5 + 0.5;
      gl_Position = vec4(p, 0.999, 1.0);
    }
  `;

  const SKY_FS = `#version 300 es
    precision highp float;
    in vec2 vUV;
    uniform vec3 uSkyTop;
    uniform vec3 uSkyHor;
    uniform vec3 uCamPos;
    uniform float uNightFactor;
    uniform float uTime;
    uniform int uVisualMode;
    out vec4 fragColor;
    ${COMMON_FILM_GLSL}
    void main() {
      float h = clamp(vUV.y, 0.0, 1.0);
      // Orthochromatic 1927 backlit glow near horizon & central Babel axis
      float centerGlow = exp(-pow((vUV.x - 0.5) * 2.1, 2.0)) * (1.0 - uNightFactor) * 0.32;
      vec3 col = mix(uSkyHor * (1.0 + centerGlow), uSkyTop, pow(h, 0.78));
      float sub = smoothstep(-8.0, -28.0, uCamPos.y);
      col = mix(col, vec3(0.025, 0.028, 0.036), sub);
      if (uVisualMode == 2) {
        col = mix(vec3(0.88, 0.83, 0.70), vec3(0.76, 0.71, 0.60), h) * (1.0 - 0.65 * sub);
      } else if (uVisualMode == 3) {
        col = mix(vec3(0.09, 0.11, 0.14), vec3(0.05, 0.06, 0.08), h);
      } else {
        col = applyFilmMode(col, vec3(0.0, max(uCamPos.y, 20.0), 0.0), vec3(0.0, 1.0, 0.0), vec3(0.0, 0.0, 1.0), uNightFactor, uVisualMode, vUV, uTime);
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
      // 0.48 suite probability * 0.50 pane probability = ~24% realistic office occupancy
      float winLit = step(0.52, suiteHash) * step(0.50, paneHash);
      return winLit * nightMask;
    }

    void main() {
      vec3 N = normalize(vNorm);
      vec3 V = normalize(uCamPos - vWorldPos);
      float dist = length(uCamPos - vWorldPos);
      float above = smoothstep(-10.0, 4.0, vWorldPos.y);

      // True world-space architectural metric window grid (4.2 m floor pitch x 3.2 m bay pitch)
      // Strict masking: vertical walls only (abs(N.y) <= 0.35), above 8 m plinth, below top mechanical band
      bool isFacadeZone = (vCavity < 0.66) && (abs(N.y) <= 0.35) && (vWorldPos.y >= 8.0) && (vWorldPos.y <= vInstMeta.x - 3.6);
      vec2 wallTan = normalize(vec2(-N.z, N.x) + vec2(1e-5, 0.0));
      float wallU = dot(vWorldPos.xz, wallTan);
      float bx = wallU / 3.2;
      float fy = vWorldPos.y / 4.2;
      float fracX = fract(bx);
      float fracY = fract(fy);
      // Carve 35% dark vertical mullions (opening 0.175..0.825) & 45% dark horizontal spandrels (opening 0.225..0.775)
      float paneMask =
        smoothstep(0.165, 0.195, fracX) * (1.0 - smoothstep(0.805, 0.835, fracX)) *
        smoothstep(0.215, 0.245, fracY) * (1.0 - smoothstep(0.755, 0.785, fracY));

      vec3 baseAlbedo = vCol;
      if (isFacadeZone) {
        // Modeled spandrel/mullion framing reads subtly lighter than deep recessed glass even in daylight
        baseAlbedo = mix(vCol * 1.48, vCol * 0.72, paneMask);
      }

      // German Expressionist chiaroscuro key + crisp fill + silver backlit rim light
      vec3 L = normalize(uSunDir);
      vec3 fillL = normalize(vec3(0.45, 0.35, 0.82));
      float ndl = max(dot(N, L), 0.0);
      float fillNdl = max(dot(N, fillL), 0.0) * 0.26 * (1.0 - uNightFactor * 0.6);
      float rim = pow(1.0 - max(dot(N, V), 0.0), 2.6) * (0.36 + 0.32 * uNightFactor) * above;
      float hemi = N.y * 0.5 + 0.5;
      vec3 skyAmb = mix(vec3(0.07, 0.08, 0.10), vec3(0.26, 0.28, 0.32), hemi) * mix(1.0, 0.40, uNightFactor);

      // Foreground canyon contrast darkening near street level & strip flat warehouse fill in S1 (y < -68 m)
      float isS1 = 1.0 - smoothstep(-70.0, -64.0, vWorldPos.y);
      float canyonAO = mix(0.58, 1.04, smoothstep(-4.0, 150.0, vWorldPos.y));
      float subAmbScale = mix(0.35 + 0.65 * above, 0.045, isS1);
      float subSunScale = mix(0.85 * above + 0.08, 0.015, isS1);
      vec3 lit = baseAlbedo * min(vCavity, 1.25) * uDarken * (
        skyAmb * subAmbScale +
        uSunCol * (ndl * subSunScale + fillNdl * above) +
        uSunCol * rim
      ) * mix(1.0, canyonAO, above);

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
          // Subtle warm candle flicker in Catacombs (y < -105 m)
          float flicker = vWorldPos.y < -105.0 ? (0.94 + 0.06 * sin(uTime * 6.5 + vWorldPos.x * 0.4)) : 1.0;
          lit += baseAlbedo * ldot * uSubCol[i].rgb * att * flicker;
          subHalation += uSubCol[i].rgb * pow(1.0 - ld / rad, 2.8) * 0.11 * uSubCol[i].w * flicker;
        }
      }

      // Metric Architectural Night Windows + Soft Nitrate Halation / Bloom Bleed
      vec3 emissive = vec3(0.0);
      vec3 halation = subHalation;
      if (uNightFactor > 0.15 && isFacadeZone && above > 0.5) {
        float nightMask = smoothstep(0.15, 0.85, uNightFactor);
        float bayIdx = floor(bx);
        float floorIdx = floor(fy);
        vec2 bldgSeed = vInstMeta.yz;

        float centerLit = evalWindowLit(bayIdx, floorIdx, bldgSeed, nightMask);
        float toneH = hash21(vec2(bayIdx * 5.13, floorIdx * 7.31) + bldgSeed);
        float intH  = hash21(vec2(bayIdx * 2.77, floorIdx * 4.19) + bldgSeed);
        // Warm incandescent range: #ffd08a (1.0, 0.816, 0.541) to #fff1d0 (1.0, 0.945, 0.816)
        vec3 lampCol = mix(vec3(1.0, 0.816, 0.541), vec3(1.0, 0.945, 0.816), toneH);
        float lampGain = 0.72 + 0.42 * intH;

        emissive += lampCol * (centerLit * paneMask * lampGain);

        // Soft 5-tap Nitrate Halation bleed across dark mullions & spandrels around lit panes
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

      // Luminous Backlit Aerial Perspective (Surface) + Thick Damp Subterranean Haze (S1)
      float heightFactor = exp(-max(vWorldPos.y - 20.0, 0.0) * 0.0017);
      float fogStart = mix(28.0, 48.0, uNightFactor);
      float fogAmt = 1.0 - exp(-max(dist - fogStart, 0.0) * uFogDensity * (0.58 + 0.62 * heightFactor));
      float maxFog = mix(0.88, 0.74, uNightFactor);
      fogAmt = clamp(fogAmt, 0.0, maxFog) * mix(0.42, 1.0, above);

      // Thick, oppressive low-lying subterranean damp haze in S1 Workers' City & Catacombs
      float s1DampHaze = clamp(1.0 - exp(-max(dist - 8.0, 0.0) * 0.0155), 0.0, 0.86) * isS1;
      float finalFogAmt = max(fogAmt, s1DampHaze);
      vec3 s1FogCol = vWorldPos.y < -105.0 ? vec3(0.045, 0.032, 0.022) : vec3(0.032, 0.040, 0.058);
      vec3 fogC = mix(mix(vec3(0.03, 0.035, 0.05), s1FogCol, isS1), uFogCol, above);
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
    layout(location = 0) in vec3 aPos;  // unit cone: tip at (0,0,0), wide base at z=1
    layout(location = 1) in vec3 aNorm;
    layout(location = 2) in vec3 aBase;
    layout(location = 3) in vec3 aDir;  // normalized beam direction
    layout(location = 4) in vec2 aSize; // (radius, length)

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

  // Lightweight Zero-GC Weather Particle Shader (GPU wrapped around camera)
  const WEATHER_VS = `#version 300 es
    precision highp float;
    precision highp int;
    layout(location = 0) in vec3 aSeed; // [0..1]^3
    uniform mat4 uVP;
    uniform vec3 uCamPos;
    uniform float uTime;
    uniform int uKind; // 1 = rain, 2 = snow
    out float vAlpha;

    void main() {
      float box = 90.0;
      float fallSpeed = uKind == 1 ? 36.0 : 5.5;
      vec3 rel = aSeed * box;
      rel.y = mod(rel.y - uTime * fallSpeed, box);
      if (uKind == 2) {
        rel.x = mod(rel.x + sin(uTime * 1.1 + aSeed.z * 6.28) * 3.5, box);
      }
      vec3 worldPos = floor(uCamPos / box) * box + rel - vec3(box * 0.5);
      // Wrap cleanly into [-box/2, box/2] around camera
      vec3 diff = mod(worldPos - uCamPos + box * 0.5, box) - box * 0.5;
      vec3 finalPos = uCamPos + diff;
      float dist = length(diff);
      vAlpha = (1.0 - smoothstep(10.0, box * 0.5, dist)) * smoothstep(-6.0, 4.0, finalPos.y);
      gl_Position = uVP * vec4(finalPos, 1.0);
      gl_PointSize = uKind == 1 ? 2.4 : 3.6;
    }
  `;

  const WEATHER_FS = `#version 300 es
    precision highp float;
    precision highp int;
    in float vAlpha;
    uniform int uKind;
    out vec4 fragColor;
    void main() {
      if (vAlpha <= 0.01) discard;
      vec3 c = uKind == 1 ? vec3(0.72, 0.80, 0.90) : vec3(0.95, 0.96, 0.98);
      fragColor = vec4(c * vAlpha * 0.65, vAlpha * 0.65);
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
  const WEATHER_COUNT = 900;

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
      // Tapered cone from narrow tip (r=0.12 at z=0) to wide end (r=1.0 at z=1)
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
      uSkyTop: gl.getUniformLocation(skyProg, "uSkyTop"),
      uSkyHor: gl.getUniformLocation(skyProg, "uSkyHor"),
      uCamPos: gl.getUniformLocation(skyProg, "uCamPos"),
      uNightFactor: gl.getUniformLocation(skyProg, "uNightFactor"),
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

    // Deterministic weather particle seed buffer
    const seeds = new Float32Array(WEATHER_COUNT * 3);
    let s = 19270110;
    const nextR = () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = 0; i < seeds.length; i++) seeds[i] = nextR();
    weatherVao = gl.createVertexArray();
    gl.bindVertexArray(weatherVao);
    const wBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, wBuf);
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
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

    // Pass 1: Atmospheric Sky Dome (1 draw call)
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(skyProg);
    gl.uniform3fv(locSky.uSkyTop, tod.skyTop);
    gl.uniform3fv(locSky.uSkyHor, tod.skyHor);
    gl.uniform3fv(locSky.uCamPos, eye);
    gl.uniform1f(locSky.uNightFactor, tod.nightFactor);
    gl.uniform1f(locSky.uTime, state.animTime);
    gl.uniform1i(locSky.uVisualMode, vMode);
    gl.bindVertexArray(skyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    extraDC++;

    // Pass 2: Instanced 3D Architecture with Expressionist Look-Dev (5 base draw calls)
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

    // Pass 4: Lightweight Rain / Snow Particles (1 draw call only when Rain/Snow active)
    if (wx.precipKind > 0 && eye[1] > -12.0) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.useProgram(weatherProg);
      gl.uniformMatrix4fv(locWeather.uVP, false, vp);
      gl.uniform3fv(locWeather.uCamPos, eye);
      gl.uniform1f(locWeather.uTime, state.animTime);
      gl.uniform1i(locWeather.uKind, wx.precipKind);
      gl.bindVertexArray(weatherVao);
      gl.drawArrays(gl.POINTS, 0, WEATHER_COUNT);
      extraDC++;
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }

    gl.bindVertexArray(null);
    state.extraDrawCalls = extraDC;
  }

  // ---------------------------------------------------------------------------
  // PUBLIC CONTROLS & worldAPI HOOKS (For Keyboard G/T/Y + Future Step 7 UI)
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
    const idx = WEATHER_PRESETS.findIndex((w) => w.name.toLowerCase().includes(key));
    if (idx >= 0) state.weatherIdx = idx;
    return WEATHER_PRESETS[state.weatherIdx].name;
  }

  function getLookDevState() {
    return {
      visualMode: VISUAL_MODES[state.visualModeIdx],
      visualModeIdx: state.visualModeIdx,
      timeOfDay: TIME_PRESETS[state.timeIdx].name,
      weather: WEATHER_PRESETS[state.weatherIdx].name,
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
    getLookDevState,
  };

  root.METROPOLIS_LOOKDEV = lookDevApi;
  root.worldAPI = Object.assign(root.worldAPI || {}, {
    setVisualMode,
    setTimeOfDay,
    setWeather,
    getLookDevState,
  });
})(typeof globalThis !== "undefined" ? globalThis : window);
