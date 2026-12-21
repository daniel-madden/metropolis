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
      sunDir: [0.38, 0.82, 0.43],
      sunCol: [1.05, 1.0, 0.92],
      skyTop: [0.16, 0.22, 0.30],
      skyHor: [0.58, 0.62, 0.66],
      fogCol: [0.46, 0.50, 0.54],
      fogDensity: 0.00105,
      nightFactor: 0.0,
      searchlightAmt: 0.12,
    },
    {
      name: "Dawn",
      sunDir: [0.76, 0.28, -0.58],
      sunCol: [1.12, 0.76, 0.52],
      skyTop: [0.14, 0.14, 0.24],
      skyHor: [0.68, 0.48, 0.38],
      fogCol: [0.44, 0.36, 0.38],
      fogDensity: 0.00135,
      nightFactor: 0.28,
      searchlightAmt: 0.35,
    },
    {
      name: "Dusk",
      sunDir: [-0.74, 0.24, 0.62],
      sunCol: [1.08, 0.62, 0.40],
      skyTop: [0.09, 0.11, 0.20],
      skyHor: [0.52, 0.34, 0.32],
      fogCol: [0.28, 0.24, 0.30],
      fogDensity: 0.00145,
      nightFactor: 0.58,
      searchlightAmt: 0.68,
    },
    {
      name: "Metropolis Night",
      sunDir: [-0.35, 0.64, -0.68],
      sunCol: [0.38, 0.48, 0.68],
      skyTop: [0.02, 0.03, 0.06],
      skyHor: [0.08, 0.12, 0.19],
      fogCol: [0.06, 0.09, 0.14],
      fogDensity: 0.00155,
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
    visualModeIdx: 0, // Default: Tinted 1927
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
      { p: find("heart_machine"), dy: 14, rad: 95, col: [1.35, 0.72, 0.28], strength: 2.4 },
      { p: find("m_machine"),     dy: 12, rad: 85, col: [1.30, 0.46, 0.22], strength: 2.1 },
      { p: find("clock_hall"),    dy: 12, rad: 65, col: [1.05, 0.82, 0.48], strength: 1.6 },
      { p: find("rotwang_lab"),   dy: 10, rad: 60, col: [0.58, 0.88, 1.25], strength: 1.9 },
      // S1: Oppressive cold overhead gloom in Workers' City + warm candlelit Catacombs
      { p: find("workers_city"),  dy: 18, rad: 125, col: [0.54, 0.66, 0.88], strength: 1.65 },
      { p: find("catacombs"),     dy: 8,  rad: 70,  col: [1.18, 0.76, 0.36], strength: 1.65 },
    ];
    const posArr = new Float32Array(6 * 4);
    const colArr = new Float32Array(6 * 4);
    defs.forEach((d, i) => {
      if (!d.p) return;
      posArr[i * 4 + 0] = d.p.x;
      posArr[i * 4 + 1] = d.p.baseY + d.dy;
      posArr[i * 4 + 2] = d.p.z;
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
      // Sweeping beams radiating upward from Babel's 5-pointed star airfield deck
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
      // Filmic shoulder compression (preserves Expressionist highlights)
      col = col / (col + vec3(0.36)) * 1.28;

      if (mode == 0) {
        // 0: TINTED 1927 (Amber/sepia daylight, Prussian cyan night, warm underground furnace/candle)
        float lum = clamp(dot(col, vec3(0.28, 0.59, 0.13)), 0.0, 1.0);
        float above = smoothstep(-10.0, 2.0, worldPos.y);
        vec3 dayTint = vec3(1.06, 0.96, 0.80);
        vec3 nightTint = vec3(0.64, 0.80, 1.04);
        vec3 subTint = worldPos.y < -65.0 ? vec3(0.76, 0.82, 0.96) : vec3(1.10, 0.84, 0.62);
        vec3 grade = mix(subTint, mix(dayTint, nightTint, nightFactor), above);
        col = mix(col * 0.42, vec3(lum) * grade, 0.72);
        // Subtle silent-era nitrate halation + soft corner vignette
        float vig = 1.0 - dot(uv - 0.5, uv - 0.5) * 0.55;
        col *= clamp(vig, 0.62, 1.0);
      } else if (mode == 1) {
        // 1: NITRATE B&W (High-contrast silver-halide orthochromatic monochrome + subtle grain)
        float lum = clamp(dot(col, vec3(0.26, 0.62, 0.12)), 0.0, 1.0);
        lum = mix(lum, lum * lum * (3.0 - 2.0 * lum), 0.62);
        float grain = (hash21(gl_FragCoord.xy + fract(time * 24.0) * 197.0) - 0.5) * 0.045;
        float vig = 1.0 - dot(uv - 0.5, uv - 0.5) * 0.68;
        col = mix(vec3(0.025, 0.027, 0.032), vec3(0.96, 0.95, 0.92), clamp(lum + grain, 0.0, 1.0));
        col *= clamp(vig, 0.56, 1.0);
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
        col = mix(vec3(0.07, 0.065, 0.06), vec3(0.90, 0.85, 0.72), ink) * paper;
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
      vec3 col = mix(uSkyHor, uSkyTop, pow(h, 0.68));
      // Subterranean cameras see deep vault darkness instead of open sky
      float sub = smoothstep(-8.0, -28.0, uCamPos.y);
      col = mix(col, vec3(0.025, 0.028, 0.036), sub);
      if (uVisualMode == 2) {
        col = mix(vec3(0.84, 0.79, 0.66), vec3(0.72, 0.67, 0.56), h) * (1.0 - 0.65 * sub);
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
      gl_Position = uVP * vec4(worldPos, 1.0);
    }
  `;

  const ARCH_FS = `#version 300 es
    precision highp float;
    in vec3 vNorm;
    in vec3 vCol;
    in vec3 vWorldPos;
    in float vCavity;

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

    void main() {
      vec3 N = normalize(vNorm);
      vec3 V = normalize(uCamPos - vWorldPos);
      float dist = length(uCamPos - vWorldPos);
      float above = smoothstep(-10.0, 4.0, vWorldPos.y);

      // German Expressionist chiaroscuro key + crisp rim light
      vec3 L = normalize(uSunDir);
      float ndl = max(dot(N, L), 0.0);
      float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * (0.28 + 0.35 * uNightFactor) * above;
      float hemi = N.y * 0.5 + 0.5;
      vec3 skyAmb = mix(vec3(0.08, 0.09, 0.12), vec3(0.28, 0.31, 0.36), hemi) * mix(1.0, 0.42, uNightFactor);

      // Canyon depth darkening at street level
      float canyonAO = mix(0.68, 1.04, smoothstep(-4.0, 120.0, vWorldPos.y));
      vec3 lit = vCol * vCavity * uDarken * (
        skyAmb * (0.35 + 0.65 * above) +
        uSunCol * ndl * (0.85 * above + 0.08) +
        uSunCol * rim
      ) * mix(1.0, canyonAO, above);

      // Stratum-specific subterranean light pools (S2 dynamo/furnace + S1 cold overhead gloom)
      for (int i = 0; i < 6; i++) {
        vec3 lv = uSubPos[i].xyz - vWorldPos;
        float ld = length(lv);
        float rad = uSubPos[i].w;
        if (ld < rad && uSubCol[i].w > 0.01) {
          vec3 ldir = lv / max(ld, 0.001);
          float att = pow(1.0 - ld / rad, 1.6) * uSubCol[i].w;
          float ldot = max(dot(N, ldir), 0.22);
          lit += vCol * ldot * uSubCol[i].rgb * att;
        }
      }

      // Subtle nocturnal illuminated window glints on recessed glass bays (vCavity < 0.66)
      vec3 emissive = vec3(0.0);
      if (uNightFactor > 0.15 && vCavity < 0.66 && above > 0.5 && abs(N.y) < 0.5) {
        vec2 cell = floor(vec2((abs(N.x) > 0.5 ? vWorldPos.z : vWorldPos.x) * 0.22, vWorldPos.y * 0.18));
        float rnd = hash21(cell + floor(vWorldPos.z * 0.03));
        float litWin = step(0.58, rnd) * smoothstep(0.15, 0.85, uNightFactor);
        emissive += vec3(1.0, 0.875, 0.659) * litWin * 0.92;
      }
      // Dynamic emissive surfaces (headlights, train windows, Heart Machine plasma rings: vCavity > 1.5)
      if (vCavity > 1.5) {
        emissive += vCol * (vCavity - 1.5) * 1.45;
      }

      // Altitude-aware aerial perspective & canyon haze
      float heightFactor = exp(-max(vWorldPos.y - 20.0, 0.0) * 0.0020);
      float fogAmt = 1.0 - exp(-max(dist - 48.0, 0.0) * uFogDensity * (0.55 + 0.65 * heightFactor));
      fogAmt = clamp(fogAmt, 0.0, 0.74) * mix(0.42, 1.0, above);
      vec3 fogC = mix(vec3(0.03, 0.035, 0.05), uFogCol, above);
      vec3 col = mix(lit, fogC, fogAmt);

      vec2 uv = (gl_FragCoord.xy - uViewport.xy) / max(uViewport.zw, vec2(1.0));
      col = applyFilmMode(col, vWorldPos, N, V, uNightFactor, uVisualMode, uv, uTime);

      // Add warm incandescent emissive AFTER cool night grading so windows glow #ffdfa8
      if (uVisualMode == 0) {
        col = clamp(col + emissive * (1.0 - fogAmt * 0.45), 0.0, 1.0);
      } else if (uVisualMode == 1) {
        float elum = dot(emissive, vec3(0.3, 0.59, 0.11));
        col = clamp(col + vec3(elum) * (1.0 - fogAmt * 0.45), 0.0, 1.0);
      } else if (uVisualMode == 2) {
        float elum = dot(emissive, vec3(0.3, 0.59, 0.11));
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
