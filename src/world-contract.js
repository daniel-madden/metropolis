/**
 * METROPOLIS (1927) — v4.0 WORLD CONTRACT (Step 1)
 *
 * Pure data module (ZERO DOM, ZERO WebGL).
 * Single source of truth for all metric coordinates, 5 vertical strata,
 * landmark/canyon footprints, 20 interior portal hooks, closed transit loops,
 * skybridges, vertical lift shafts, Golden Camera bookmarks (1.33:1),
 * and historical provenance dossiers.
 *
 * Coordinate System:
 *   1 world unit = 1 metre
 *   +X = East, -X = West
 *   +Z = South, -Z = North (New Tower of Babel at X=0, Z=-260)
 *   +Y = Up (Street datum = 0 m)
 */
(function (root) {
  "use strict";

  const SCALE = Object.freeze({
    unit: "metre",
    unitsPerMetre: 1.0,
    eyeHeightM: 1.65,
    humanHeightM: 1.75,
    roadMaxGradePct: 10.0,
    adhesionRailMaxGradePct: 4.5,
    minVehicularHeadroomM: 5.5,
    minPedestrianHeadroomM: 3.2,
    minParcelClearanceM: 2.0,
    academyAspect: 4 / 3,
    bounds: Object.freeze({
      minX: -280,
      maxX: 280,
      minZ: -490,
      maxZ: 250,
    }),
    // Metric verification blocks placed on the Grand Boulevard near GC-02.
    referenceBlocks: Object.freeze([
      {
        id: "ref_human",
        label: "Human Scale Reference (1.75 m)",
        x: -14.0,
        y: 0.0,
        z: 138.0,
        w: 0.55,
        h: 1.75,
        d: 0.35,
        color: [0.95, 0.42, 0.32],
      },
      {
        id: "ref_car",
        label: "1927 Motorcar Scale Reference (1.8 × 4.5 m)",
        x: -10.0,
        y: 0.0,
        z: 136.0,
        w: 1.8,
        h: 1.6,
        d: 4.5,
        color: [0.35, 0.68, 0.92],
      },
    ]),
  });

  // Five vertical social & architectural strata (reconciling antigravity-v3.3
  // 5-stratum discipline with codex-v3.3's 632 m Babel crown).
  const STRATA = Object.freeze([
    {
      id: "S5",
      roman: "V",
      name: "Pinnacle & Skyline",
      german: "Sternkrone & Hochhäuser",
      yMin: 160.0,
      yMax: 632.0,
      datumY: 340.0,
      minClearanceM: 12.0,
      color: "#e6c675",
      fill: "rgba(230, 198, 117, 0.16)",
      desc: "Babel's five-pointed star airfield (+340 m), three-drum crown (+632 m), roof lantern (+563.2 m), and Floor 100 GC-01 observation balcony (+320 m).",
    },
    {
      id: "S4",
      roman: "IV",
      name: "Upper City & Transit",
      german: "Oberstadt & Hochbahnen",
      yMin: 12.0,
      yMax: 160.0,
      datumY: 56.0,
      minClearanceM: 5.5,
      color: "#7eb6d9",
      fill: "rgba(126, 182, 217, 0.15)",
      desc: "Grand Canyon skyscraper walls, Hochbahn elevated viaducts, A-frame pier (+56 m), Steel Lattice-Truss Overpass, Club of the Sons, Eternal Gardens, and Yoshiwara.",
    },
    {
      id: "S3",
      roman: "III",
      name: "Historical Enclaves & Street Deck",
      german: "Altstadt & Verkehrsstraße",
      yMin: 0.0,
      yMax: 48.0,
      datumY: 0.0,
      minClearanceM: 4.5,
      color: "#c9a67c",
      fill: "rgba(201, 166, 124, 0.16)",
      desc: "Grand Boulevard street deck (0 m), depressed central rail trench, Babel Podium (+48 m) and annular ring road, Gothic Cathedral & Domplatz, and Rotwang's medieval cottage.",
    },
    {
      id: "S2",
      roman: "II",
      name: "Machine Halls & Lab",
      german: "Maschinenhallen & Labor",
      yMin: -52.0,
      yMax: -12.0,
      datumY: -44.0,
      minClearanceM: 8.0,
      color: "#d97b54",
      fill: "rgba(217, 123, 84, 0.18)",
      desc: "Shift Exchange Hall, M-Machine Hall (Moloch), Ten-Hour Clock, Original Heart Machine Gantry, Heart Machine directly beneath Babel (-48 m), and Rotwang's Pentagram Lab (-35 m).",
    },
    {
      id: "S1",
      roman: "I",
      name: "Workers' City",
      german: "Arbeiterstadt",
      yMin: -115.0,
      yMax: -72.0,
      datumY: -95.0,
      minClearanceM: 6.0,
      color: "#9484c4",
      fill: "rgba(148, 132, 196, 0.18)",
      desc: "Subterranean Workers' City brutalist tenement crypt (-95 m), massive S3 support piers, Shift-Change Plaza with Alarm Gong & 10-Hour Clock.",
    },
    {
      id: "S0",
      roman: "0",
      name: "The Catacombs",
      german: "Die Katakomben",
      yMin: -145.0,
      yMax: -120.0,
      datumY: -135.0,
      minClearanceM: 5.0,
      color: "#7f6ba8",
      fill: "rgba(127, 107, 168, 0.20)",
      desc: "Ancient vaulted stone ossuary tunnels (-135 m, r=180–480 m) beneath the Old Quarter leading to Maria's candlelit Chapel & flood spillway.",
    },
  ]);

  // Canonical parcel footprints (1 unit = 1 metre).
  // Every footprint is validated for zero pairwise overlap within its stratum.
  const PARCELS = Object.freeze([
    // --- HERO LANDMARK ---
    {
      id: "babel_tower",
      name: "New Tower of Babel",
      german: "Neuer Turm Babel",
      stratum: "S5",
      strataSpanned: ["S3", "S4", "S5"],
      category: "hero",
      shape: "star5",
      x: 0,
      z: -260,
      r: 145,
      starRadius: 118,
      baseY: 48,
      starDeckY: 340,
      lanternY: 563.2,
      roofY: 632,
      style: "babel",
      provenance: "verified",
      provLabel: "Film + Art Verified",
      designer: "Erich Kettelhut, Otto Hunte",
      technique: "Reworked 3-drum crown (+632 m), 5-pointed cantilevered star airfield (+340 m), terraced radial plinth (+48 m)",
      desc: "Monumental nerve center of Metropolis terminating the northern Grand Canyon axis. Combines codex-v3.3's 632 m deeply ribbed three-drum crown with Kettelhut's walkable five-pointed star airfield deck.",
      refs: ["GC-01", "R09", "R11", "R13"],
    },

    // --- GRAND CANYON WEST WALL (codex-v3.3 canyonPlan, GC-01 calibrated) ---
    {
      id: "west_fin",
      name: "West Fin Tower",
      german: "Westlicher Rippenbau",
      stratum: "S4",
      strataSpanned: ["S3", "S4", "S5"],
      category: "canyon",
      shape: "rect",
      x: -30,
      z: 141,
      w: 17,
      d: 19,
      baseY: 0,
      roofY: 319,
      style: "fin",
      provenance: "verified",
      provLabel: "GC-01 Reference",
      designer: "Otto Hunte, Erich Kettelhut",
      technique: "Dark foreground finned canyon mass anchoring the south latticed rail trestle",
      desc: "Foreground dark-ribbed masonry tower on the west side of the Grand Canyon, serving as the western abutment for the +124 m south rail trestle and +92 m motor crossing.",
      refs: ["GC-01", "R01"],
    },
    {
      id: "west_glass",
      name: "West Stepped Glass Tower",
      german: "Abgestuftes Glashaus West",
      stratum: "S4",
      strataSpanned: ["S3", "S4", "S5"],
      category: "canyon",
      shape: "rect",
      x: -28,
      z: 106,
      w: 24,
      d: 28,
      baseY: 0,
      roofY: 320,
      style: "glass",
      provenance: "verified",
      provLabel: "GC-01 Reference",
      designer: "Otto Hunte, Erich Kettelhut",
      technique: "Left-hand glazed stepped canyon building with deep mullions & setbacks",
      desc: "Iconic left-hand glazed stepped tower from the opening GC-01 vista, anchoring the western end of the +294 m oblique express skybridge.",
      refs: ["GC-01", "R01", "R12"],
    },
    {
      id: "west_bank",
      name: "West Bank & A-Frame Abutment",
      german: "Westliches Kontorhaus",
      stratum: "S4",
      strataSpanned: ["S3", "S4", "S5"],
      category: "canyon",
      shape: "rect",
      x: -32,
      z: 77,
      w: 21,
      d: 26,
      baseY: 0,
      roofY: 304,
      style: "bank",
      provenance: "verified",
      provLabel: "GC-01 Reference",
      designer: "Otto Hunte, Erich Kettelhut",
      technique: "Pale masonry commercial mass supporting +56 m A-frame crossing & +160 m gallery",
      desc: "Mid-canyon western masonry block receiving the +56 m A-frame motor viaduct, +160 m Floor 50 pedestrian gallery, and +278 m upper motor deck.",
      refs: ["GC-01", "R01"],
    },
    {
      id: "inner_west",
      name: "Inner West Canyon Block",
      german: "Innerer Westblock",
      stratum: "S4",
      strataSpanned: ["S3", "S4", "S5"],
      category: "canyon",
      shape: "rect",
      x: -25,
      z: 15,
      w: 16,
      d: 21,
      baseY: 6,
      roofY: 285,
      style: "bank",
      provenance: "inferred",
      provLabel: "GC-01 Massing",
      designer: "Reconstructed from GC-01",
      technique: "Intermediate stepped office massing occluding Babel's lower flanks",
      desc: "Intermediate canyon building framing the curved central interchange and providing layered depth in front of Babel.",
      refs: ["GC-01"],
    },
    {
      id: "north_steps",
      name: "North Stepped Glass Annex",
      german: "Nördlicher Stufenbau",
      stratum: "S4",
      strataSpanned: ["S3", "S4", "S5"],
      category: "canyon",
      shape: "rect",
      x: -23,
      z: -19,
      w: 18,
      d: 20,
      baseY: 20,
      roofY: 281,
      style: "glass",
      provenance: "inferred",
      provLabel: "GC-01 Massing",
      designer: "Reconstructed from GC-01",
      technique: "Glazed intermediate setback mass north of Central Station",
      desc: "Stepped glazed office tower narrowing the northern canyon approach toward Babel's podium.",
      refs: ["GC-01"],
    },
    {
      id: "west_drum",
      name: "West Podium Drum",
      german: "Westlicher Podiumsturm",
      stratum: "S4",
      strataSpanned: ["S3", "S4", "S5"],
      category: "canyon",
      shape: "rect",
      x: -29,
      z: -57,
      w: 23,
      d: 20,
      baseY: 48,
      roofY: 277,
      style: "grid",
      provenance: "inferred",
      provLabel: "GC-01 Massing",
      designer: "Reconstructed from GC-01",
      technique: "Elevated podium-flanking tower with open undercroft over ramp approach",
      desc: "Northernmost west canyon sentinel flanking the approach to the New Tower of Babel's +48 m podium.",
      refs: ["GC-01"],
    },

    // --- GRAND CANYON EAST WALL (codex-v3.3 canyonPlan, GC-01 calibrated) ---
    {
      id: "east_grid",
      name: "East Grid Monolith",
      german: "Östliches Rasterhochhaus",
      stratum: "S4",
      strataSpanned: ["S3", "S4", "S5"],
      category: "canyon",
      shape: "rect",
      x: 31,
      z: 136,
      w: 23,
      d: 26,
      baseY: 0,
      roofY: 397,
      style: "grid",
      provenance: "verified",
      provLabel: "GC-01 Reference",
      designer: "Otto Hunte, Erich Kettelhut",
      technique: "Tall gridded right-hand canyon wall anchoring south rail trestle",
      desc: "Tallest foreground canyon monolith on the east street wall (+397 m), receiving the eastern abutment of the +124 m south rail trestle.",
      refs: ["GC-01", "R01"],
    },
    {
      id: "east_sign",
      name: "East UTAMOH Commercial Block",
      german: "Geschäftshaus UTAMOH",
      stratum: "S4",
      strataSpanned: ["S3", "S4", "S5"],
      category: "canyon",
      shape: "rect",
      x: 27,
      z: 110,
      w: 17,
      d: 21,
      baseY: 0,
      roofY: 291,
      style: "shops",
      provenance: "verified",
      provLabel: "GC-01 Reference",
      designer: "Otto Hunte, Erich Kettelhut",
      technique: "Projecting commercial frontage with verified vertical UTAMOH signage",
      desc: "Right-hand commercial block carrying the film-verified vertical UTAMOH lettering and receiving the eastern end of the +294 m oblique express bridge.",
      refs: ["GC-01", "R01"],
    },
    {
      id: "east_court",
      name: "East Court Exchange",
      german: "Östlicher Börsenhof",
      stratum: "S4",
      strataSpanned: ["S3", "S4", "S5"],
      category: "canyon",
      shape: "rect",
      x: 33,
      z: 84,
      w: 26,
      d: 27,
      baseY: 0,
      roofY: 340,
      style: "court",
      provenance: "verified",
      provLabel: "GC-01 Reference",
      designer: "Otto Hunte, Erich Kettelhut",
      technique: "Unequal pale masonry frontage with deep shadow court",
      desc: "Broad eastern masonry building anchoring the +56 m A-frame motor deck, +160 m pedestrian gallery, and +278 m upper motor crossing.",
      refs: ["GC-01", "R01"],
    },
    {
      id: "east_ribs",
      name: "East Ribbed Tower",
      german: "Östlicher Pfeilerbau",
      stratum: "S4",
      strataSpanned: ["S3", "S4", "S5"],
      category: "canyon",
      shape: "rect",
      x: 26,
      z: 55,
      w: 14,
      d: 15,
      baseY: 0,
      roofY: 352,
      style: "fin",
      provenance: "inferred",
      provLabel: "GC-01 Massing",
      designer: "Reconstructed from GC-01",
      technique: "Slender vertical finned tower stepping the right-hand canyon wall",
      desc: "Vertical ribbed frontage maintaining the continuous, varied right-hand street wall north of East Court.",
      refs: ["GC-01"],
    },
    {
      id: "inner_east",
      name: "Central Arcade Tower",
      german: "Zentral-Arkade",
      stratum: "S4",
      strataSpanned: ["S3", "S4", "S5"],
      category: "canyon",
      shape: "rect",
      x: 27,
      z: 14,
      w: 18,
      d: 19,
      baseY: 6,
      roofY: 356,
      style: "court",
      provenance: "inferred",
      provLabel: "GC-01 Massing",
      designer: "Reconstructed from GC-01",
      technique: "High-rise interchange tower housing the Central Arcade express lift",
      desc: "Major eastern interchange tower linking street level, the Floor 50 gallery, and Floor 100 sky-decks.",
      refs: ["GC-01"],
    },
    {
      id: "north_press",
      name: "North Press Building",
      german: "Nord-Pressehaus",
      stratum: "S4",
      strataSpanned: ["S3", "S4", "S5"],
      category: "canyon",
      shape: "rect",
      x: 28,
      z: -20,
      w: 15,
      d: 17,
      baseY: 20,
      roofY: 316,
      style: "shops",
      provenance: "inferred",
      provLabel: "GC-01 Massing",
      designer: "Reconstructed from GC-01",
      technique: "Projecting commercial bays along the rising canyon approach",
      desc: "Commercial frontage stepping up with the boulevard grade north of Central Station.",
      refs: ["GC-01"],
    },
    {
      id: "east_drum",
      name: "East Podium Drum",
      german: "Östlicher Podiumsturm",
      stratum: "S4",
      strataSpanned: ["S3", "S4", "S5"],
      category: "canyon",
      shape: "rect",
      x: 30,
      z: -57,
      w: 25,
      d: 21,
      baseY: 48,
      roofY: 348,
      style: "bank",
      provenance: "inferred",
      provLabel: "GC-01 Massing",
      designer: "Reconstructed from GC-01",
      technique: "Northernmost eastern canyon tower flanking Babel's podium",
      desc: "Pairs with West Podium Drum to frame the final northern gateway onto Babel's +48 m radial plinth.",
      refs: ["GC-01"],
    },

    // --- SOUTH OBSERVATION EXCHANGE (GC-01 PHYSICAL SUPPORT) ---
    {
      id: "south_obs_exchange",
      name: "South Observation Exchange",
      german: "Südliche Aussichtsbörse",
      stratum: "S5",
      strataSpanned: ["S3", "S4", "S5"],
      category: "civic",
      shape: "rect",
      x: -22,
      z: 190,
      w: 20,
      d: 18,
      baseY: 0,
      roofY: 336,
      style: "grid",
      provenance: "inferred",
      provLabel: "GC-01 Camera Support",
      designer: "v3.3/v4.0 Civil Engineering",
      technique: "Express lift tower + cantilevered Floor 100 viewing deck (+320 m)",
      desc: "Provides physically accessible lift support for the Floor 100 south observation balcony where GC-01 is calibrated at (0, 321.68, 187.53).",
      refs: ["GC-01", "R12"],
    },

    // --- WEST PRECINCT: ELITE QUARTER (STRATUM IV) ---
    {
      id: "club_stadium",
      name: "Club of the Sons Stadium",
      german: "Stadion im Klub der Söhne",
      stratum: "S4",
      strataSpanned: ["S3", "S4"],
      category: "civic",
      shape: "rect",
      x: -158,
      z: 126,
      w: 76,
      d: 52,
      baseY: 22.4,
      roofY: 56,
      style: "classical",
      provenance: "verified",
      provLabel: "Film-Verified",
      designer: "Otto Hunte, Eugen Schüfftan",
      technique: "Classical-Weimar colonnade & cinder oval aligned on Schüfftan sightline to Babel",
      desc: "Open-air athletic oval where the elite sons of Metropolis race, framed by a fluted white colonnade looking northeast toward the New Tower of Babel.",
      refs: ["R16", "R20"],
    },
    {
      id: "eternal_gardens",
      name: "The Eternal Gardens",
      german: "Die Ewigen Gärten",
      stratum: "S4",
      strataSpanned: ["S3", "S4"],
      category: "civic",
      shape: "rect",
      x: -138,
      z: 42,
      w: 52,
      d: 44,
      baseY: 36.5,
      roofY: 74,
      style: "conservatory",
      provenance: "verified",
      provLabel: "Film + Art Verified",
      designer: "Otto Hunte, Erich Kettelhut",
      technique: "Ribbed glass conservatory dome over Kettelhut's stalactite-vaulted undercroft",
      desc: "Elevated pleasure conservatory with tiered Baroque-Expressionist fountain and sculpted cypress arbors where Maria brings the workers' children before Freder.",
      refs: ["R16", "R20"],
    },
    {
      id: "west_exchange",
      name: "West Exchange Tower",
      german: "Westbörse",
      stratum: "S4",
      strataSpanned: ["S3", "S4", "S5"],
      category: "civic",
      shape: "rect",
      x: -76,
      z: 118,
      w: 26,
      d: 26,
      baseY: 0,
      roofY: 352,
      style: "fin",
      provenance: "inferred",
      provLabel: "Urban Fabric",
      designer: "v3.3/v4.0 Urban Synthesis",
      technique: "West Hochbahn transfer tower & vertical office massing",
      desc: "Major western transit exchange linking the Club of the Sons terrace with the Hochbahn loop.",
      refs: ["R06", "R07"],
    },
    {
      id: "josaphat_apt",
      name: "Josaphat's Apartment",
      german: "Josaphats Wohnung",
      stratum: "S4",
      strataSpanned: ["S3", "S4"],
      category: "civic",
      shape: "rect",
      x: -88,
      z: 38,
      w: 26,
      d: 26,
      baseY: 0,
      roofY: 224,
      style: "bank",
      provenance: "verified",
      provLabel: "Film-Verified",
      designer: "Otto Hunte, Karl Vollbrecht",
      technique: "Upper-city residential tower housing Josaphat's flat",
      desc: "Upper-city apartment block where Joh Fredersen's dismissed assistant Josaphat is confronted by the Thin Man.",
      refs: ["R20"],
    },
    {
      id: "freder_res",
      name: "Freder's Residence",
      german: "Freders Wohnung",
      stratum: "S4",
      strataSpanned: ["S3", "S4"],
      category: "civic",
      shape: "rect",
      x: -88,
      z: -18,
      w: 28,
      d: 26,
      baseY: 0,
      roofY: 248,
      style: "court",
      provenance: "verified",
      provLabel: "Film-Verified",
      designer: "Otto Hunte, Karl Vollbrecht",
      technique: "Elite residence housing Freder's suite and portal to the Seven Deadly Sins vision",
      desc: "Freder's upper-city residence where he falls into a fever dream after witnessing the false Maria.",
      refs: ["R20"],
    },

    // --- EAST PRECINCT: ENTERTAINMENT & TRANSIT (STRATUM IV) ---
    {
      id: "yoshiwara",
      name: "Yoshiwara Quarter",
      german: "Vergnügungsviertel Yoshiwara",
      stratum: "S4",
      strataSpanned: ["S3", "S4"],
      category: "civic",
      shape: "rect",
      x: 136,
      z: 82,
      w: 44,
      d: 38,
      baseY: 18.0,
      roofY: 64,
      style: "yoshiwara",
      provenance: "prod-art",
      provLabel: "Film + Production Art",
      designer: "Otto Hunte, Karl Vollbrecht",
      technique: "Flared Orientalist-Expressionist eaves, lantern pylons & nocturnal vertical marquee",
      desc: "Nocturnal entertainment terrace where Georgy is diverted and the false Maria performs her ecstatic dance.",
      refs: ["R16", "R20"],
    },
    {
      id: "truss_overpass_station",
      name: "Steel Lattice-Truss Overpass",
      german: "Stahlfachwerk-Hochbahn",
      stratum: "S4",
      strataSpanned: ["S3", "S4"],
      category: "civic",
      shape: "rect",
      x: 126,
      z: 22,
      w: 36,
      d: 34,
      baseY: 36.0,
      roofY: 78,
      style: "truss",
      provenance: "verified",
      provLabel: "Film-Verified",
      designer: "Otto Hunte, Erich Kettelhut",
      technique: "Skeletal X-braced steel lattice A-towers crowned with ribbed bell insulator turrets",
      desc: "Direct architectural precinct for the skeletal X-braced steel viaduct spanning diagonally above the eastern concrete motorway.",
      refs: ["R09", "R15"],
    },
    {
      id: "east_aerodrome",
      name: "East Aerodrome & Transit Hub",
      german: "Ost-Flughafen",
      stratum: "S4",
      strataSpanned: ["S3", "S4", "S5"],
      category: "civic",
      shape: "rect",
      x: 84,
      z: 42,
      w: 28,
      d: 26,
      baseY: 0,
      roofY: 365,
      style: "grid",
      provenance: "inferred",
      provLabel: "Urban Fabric",
      designer: "v3.3/v4.0 Urban Synthesis",
      technique: "Eastern Hochbahn transfer tower & rooftop aircraft beacon",
      desc: "Eastern high-rise transit anchor connecting the Grand Canyon wall to Yoshiwara and the Steel Lattice-Truss Overpass.",
      refs: ["R06", "R07"],
    },

    // --- HISTORICAL ENCLAVES (STRATUM III) ---
    {
      id: "gothic_cathedral",
      name: "The Gothic Cathedral & Domplatz",
      german: "Der Dom & Domplatz",
      stratum: "S3",
      strataSpanned: ["S3", "S4"],
      category: "enclave",
      shape: "rect",
      x: 112,
      z: 148,
      w: 56,
      d: 44,
      baseY: 0.8,
      roofY: 102,
      style: "gothic",
      provenance: "verified",
      provLabel: "Film-Verified",
      designer: "Otto Hunte, Karl Vollbrecht",
      technique: "Full-scale Neubabelsberg sandstone triple portal, 12-spoke rose window, nave, roof & parvis pyre",
      desc: "Ancient Gothic cathedral hemmed in by modern skyscrapers. Encompasses Domplatz (parvis stake), the nave with the Seven Deadly Sins statues, and the pitched roof climax.",
      refs: ["R16", "R20"],
    },
    {
      id: "rotwang_house",
      name: "Rotwang's House",
      german: "Rotwangs Haus",
      stratum: "S3",
      strataSpanned: ["S3"],
      category: "enclave",
      shape: "rect",
      x: 92,
      z: -32,
      w: 26,
      d: 24,
      baseY: 1.0,
      roofY: 24,
      style: "medieval",
      provenance: "verified",
      provLabel: "Film-Verified",
      designer: "Otto Hunte, Karl Vollbrecht",
      technique: "Crooked half-timbered medieval cottage with secret vertical shaft to Pentagram Lab",
      desc: "Medieval house 'forgotten by the centuries', wedged between towering concrete walls and concealing the descent to Rotwang's subterranean laboratory.",
      refs: ["R16", "R20"],
    },

    // --- SUBTERRANEAN MACHINE HALLS & LAB (STRATUM II: -52 m to -12 m) ---
    {
      id: "shift_exchange",
      name: "Shift Exchange Hall",
      german: "Schichtwechsel-Halle",
      stratum: "S2",
      strataSpanned: ["S2"],
      category: "industrial",
      shape: "rect",
      x: 0,
      z: 96,
      w: 54,
      d: 34,
      baseY: -44,
      roofY: -20,
      style: "industrial",
      provenance: "verified",
      provLabel: "Film-Verified",
      designer: "Otto Hunte, Erich Kettelhut",
      technique: "Monumental concrete transfer concourse with synchronized iron shift-change lifts",
      desc: "Subterranean concourse where exhausted and fresh worker shifts pass in synchronized columns between the Workers' City lifts and the Machine Halls.",
      refs: ["R14", "R20"],
    },
    {
      id: "m_machine",
      name: "M-Machine Hall (Moloch)",
      german: "M-Maschine / Moloch",
      stratum: "S2",
      strataSpanned: ["S2"],
      category: "industrial",
      shape: "rect",
      x: -64,
      z: 12,
      w: 52,
      d: 48,
      baseY: -44,
      roofY: -14,
      style: "industrial",
      provenance: "verified",
      provLabel: "Film-Verified",
      designer: "Otto Hunte, Erich Kettelhut, Karl Vollbrecht",
      technique: "Staaken Zeppelin-hangar industrial hall, central Moloch furnace stair & pistons",
      desc: "Colossal power hall where Freder witnesses the steam explosion and hallucinates the furnace maw as the devouring idol Moloch.",
      refs: ["R14", "R20"],
    },
    {
      id: "clock_hall",
      name: "Ten-Hour Clock Machine Hall",
      german: "Zehn-Stunden-Uhr",
      stratum: "S2",
      strataSpanned: ["S2"],
      category: "industrial",
      shape: "rect",
      x: 0,
      z: -48,
      w: 44,
      d: 34,
      baseY: -44,
      roofY: -18,
      style: "industrial",
      provenance: "verified",
      provLabel: "Film-Verified",
      designer: "Otto Hunte, Karl Vollbrecht",
      technique: "Dial-faced synchronizing machine where Freder relieves Worker 11811 (Georgy)",
      desc: "Industrial dial chamber linking the M-Machine Hall with the northern Heart Machine corridor.",
      refs: ["R14", "R20"],
    },
    {
      id: "rotwang_lab",
      name: "Rotwang's Pentagram Lab",
      german: "Maschinenmensch-Labor",
      stratum: "S2",
      strataSpanned: ["S2"],
      category: "industrial",
      shape: "rect",
      x: 92,
      z: -32,
      w: 32,
      d: 32,
      baseY: -35,
      roofY: -16,
      style: "lab",
      provenance: "verified",
      provLabel: "Film-Verified",
      designer: "Otto Hunte, Walter Schulze-Mittendorff",
      technique: "Subterranean chamber directly under Rotwang's House; inverted pentagram & induction rings",
      desc: "Hidden laboratory directly beneath Rotwang's medieval cottage where the Machine-Man receives Maria's likeness.",
      refs: ["R16", "R20"],
    },
    {
      id: "heart_gantry",
      name: "Original Heart Machine Gantry",
      german: "Herzmaschinen-Laufsteg",
      stratum: "S2",
      strataSpanned: ["S2"],
      category: "industrial",
      shape: "rect",
      x: 0,
      z: -148,
      w: 34,
      d: 42,
      baseY: -46,
      roofY: -20,
      style: "industrial",
      provenance: "verified",
      provLabel: "Preserved Demo Heritage",
      designer: "Original 48 KB Metropolis Heritage Set",
      technique: "Preserved steel gantry and bridge approaching the Heart Machine dynamo",
      desc: "Canonical heritage chamber preserved from the original Metropolis build, bridging the Ten-Hour Clock corridor to the Heart Machine powerhouse.",
      refs: ["R14"],
    },
    {
      id: "heart_machine",
      name: "The Heart Machine",
      german: "Die Herzmaschine",
      stratum: "S2",
      strataSpanned: ["S2"],
      category: "industrial",
      shape: "circle",
      x: 0,
      z: -260,
      r: 36,
      baseY: -48,
      roofY: -14,
      style: "dynamo",
      provenance: "verified",
      provLabel: "Film-Verified",
      designer: "Otto Hunte, Karl Vollbrecht",
      technique: "Circular central dynamo chamber directly coaxial beneath the New Tower of Babel",
      desc: "Vital electrical powerhouse directly beneath Babel's foundations, guarded by Foreman Grot. Its destruction plunges Metropolis into blackout and floods the Workers' City.",
      refs: ["R14", "R20"],
    },

    // --- DEEPEST SUBTERRANEAN STRATUM (STRATUM I: -132 m to -72 m) ---
    {
      id: "workers_city",
      name: "The Workers' City",
      german: "Die Arbeiterstadt",
      stratum: "S1",
      strataSpanned: ["S1"],
      category: "subterranean",
      shape: "rect",
      x: 0,
      z: 40,
      w: 116,
      d: 104,
      baseY: -97.5,
      roofY: -74,
      style: "tenements",
      provenance: "verified",
      provLabel: "Film-Verified",
      designer: "Erich Kettelhut, Otto Hunte",
      technique: "Twelve uniform window-grid concrete tenement monoliths encircling the central Alarm Gong plaza",
      desc: "Deep underground residential precinct beneath the Machine Halls, centered on the bronze Alarm Gong and vulnerable to the reservoir flood.",
      refs: ["R14", "R20"],
    },
    {
      id: "escape_shaft_chamber",
      name: "Flood Escape Shaft",
      german: "Fluchtschacht",
      stratum: "S1",
      strataSpanned: ["S1", "S2"],
      category: "subterranean",
      shape: "rect",
      x: 82,
      z: 118,
      w: 22,
      d: 22,
      baseY: -97.5,
      roofY: -76,
      style: "shaft",
      provenance: "verified",
      provLabel: "Film-Verified",
      designer: "Otto Hunte, Karl Vollbrecht",
      technique: "Vertical air-and-service shaft rising from Workers' City to Cathedral Square",
      desc: "Vertical service passage through which Freder, Maria, and Josaphat rescue the workers' children from the flooding plaza.",
      refs: ["R14", "R20"],
    },
    {
      id: "catacombs",
      name: "The Catacombs",
      german: "Die Katakomben",
      stratum: "S1",
      strataSpanned: ["S1"],
      category: "subterranean",
      shape: "rect",
      x: 92,
      z: -24,
      w: 56,
      d: 48,
      baseY: -126,
      roofY: -104,
      style: "catacombs",
      provenance: "verified",
      provLabel: "Film-Verified",
      designer: "Otto Hunte, Karl Vollbrecht",
      technique: "Ancient rock-cut limestone vaults lit by wax candles around Maria's altar of crosses",
      desc: "Deepest stratum of Metropolis, linked vertically to Rotwang's House and horizontally to Workers' City, where Maria preaches the parable of Babel.",
      refs: ["R16", "R20"],
    },
  ]);

  // All 20 canonical film-environment interior portal hooks (preserving every codex-v3.3 room ID).
  const PORTALS = Object.freeze([
    { id: "garden",   name: "Eternal Gardens",                        parcelId: "eternal_gardens",      stratum: "S4", pos: [-114, 36.5, 42],  linksTo: ["stadium"] },
    { id: "stadium",  name: "Club of the Sons · Stadium",             parcelId: "club_stadium",         stratum: "S4", pos: [-122, 22.4, 126], linksTo: ["garden"] },
    { id: "babel",    name: "New Tower of Babel · Fredersen's Office",parcelId: "babel_tower",          stratum: "S5", pos: [0, 340.0, -142],  linksTo: [] },
    { id: "josaphat", name: "Josaphat's Apartment",                   parcelId: "josaphat_apt",         stratum: "S4", pos: [-75, 18.0, 38],   linksTo: [] },
    { id: "freder",   name: "Freder's Residence",                     parcelId: "freder_res",           stratum: "S4", pos: [-74, 18.0, -18],  linksTo: ["vision"] },
    { id: "night",    name: "Yoshiwara",                              parcelId: "yoshiwara",            stratum: "S4", pos: [114, 18.0, 82],   linksTo: [] },
    { id: "house",    name: "Rotwang's House",                        parcelId: "rotwang_house",        stratum: "S3", pos: [79, 1.0, -32],    linksTo: ["lab", "crypt"] },
    { id: "lab",      name: "Rotwang's Laboratory",                   parcelId: "rotwang_lab",          stratum: "S2", pos: [92, -35.0, -18],  linksTo: ["house"] },
    { id: "square",   name: "Cathedral Square (Domplatz)",            parcelId: "gothic_cathedral",     stratum: "S3", pos: [84, 0.8, 148],    linksTo: ["nave", "shaft"] },
    { id: "nave",     name: "Cathedral · Nave & Steps",               parcelId: "gothic_cathedral",     stratum: "S3", pos: [96, 2.0, 148],    linksTo: ["square", "roof"] },
    { id: "roof",     name: "Cathedral Roof",                         parcelId: "gothic_cathedral",     stratum: "S4", pos: [112, 68.0, 148],  linksTo: ["nave"] },
    { id: "workers",  name: "Shift Exchange Hall",                    parcelId: "shift_exchange",       stratum: "S2", pos: [0, -44.0, 112],   linksTo: ["machine"] },
    { id: "machine",  name: "M-Machine Hall (Moloch)",                parcelId: "m_machine",            stratum: "S2", pos: [-38, -44.0, 12],  linksTo: ["workers", "clock"] },
    { id: "clock",    name: "Ten-Hour Clock Machine",                 parcelId: "clock_hall",           stratum: "S2", pos: [0, -44.0, -32],   linksTo: ["machine", "heart"] },
    { id: "heart",    name: "Heart Machine",                          parcelId: "heart_machine",        stratum: "S2", pos: [0, -48.0, -224],  linksTo: ["clock", "gantry"] },
    { id: "homes",    name: "Workers' City",                          parcelId: "workers_city",         stratum: "S1", pos: [0, -97.5, 90],    linksTo: ["crypt", "shaft"] },
    { id: "crypt",    name: "Catacombs",                              parcelId: "catacombs",            stratum: "S1", pos: [64, -126.0, -24], linksTo: ["homes", "house"] },
    { id: "shaft",    name: "Escape Shaft",                           parcelId: "escape_shaft_chamber", stratum: "S1", pos: [82, -97.5, 118],  linksTo: ["homes", "square"] },
    { id: "gantry",   name: "Original Heart Machine Gantry",          parcelId: "heart_gantry",         stratum: "S2", pos: [0, -46.0, -128],  linksTo: ["heart"] },
    { id: "vision",   name: "Seven Deadly Sins · Vision",             parcelId: "freder_res",           stratum: "S4", pos: [-88, 18.0, -18],  linksTo: ["freder"], nonPhysical: true },
  ]);

  // Helper to generate closed ring points (pure math, deterministic).
  function makeRingPoints(cx, cz, radius, y, segments) {
    const pts = [];
    for (let i = 0; i <= segments; i++) {
      const a = (i % segments) * (Math.PI * 2 / segments);
      pts.push([
        Number((cx + Math.cos(a) * radius).toFixed(2)),
        y,
        Number((cz + Math.sin(a) * radius).toFixed(2)),
      ]);
    }
    return pts;
  }

  // Single-source-of-truth Babel ziggurat & S3 plaza clearance constants
  const BABEL_CLEARANCE = Object.freeze({
    BABEL_BASE_R: 165,
    BABEL_BUTTRESS_R: 215,
    BABEL_PLAZA_R: 220,
    INNER_SKYLINE_R: 235,
    BABEL_APEX_Y: 525,
  });

  // Three canonical concentric ring roads around Babel (0, -260)
  const RING_ROADS = Object.freeze([220, 520, 880]);

  // Explicit 2D Masterplan polar district zones (theta = 0 deg North (-Z), clockwise: 90 E (+X), 180 S (+Z), 270 W (-X))
  const DISTRICTS = Object.freeze([
    {
      id: "babel_plaza",
      name: "New Tower of Babel & Plaza Collar",
      shortName: "Babel Plaza",
      stratum: "S5",
      strata: ["S3", "S4", "S5"],
      rMin: 0,
      rMax: 220,
      aStartDeg: 0,
      aEndDeg: 360,
      color: "#e6c675",
      fill: "rgba(230, 198, 117, 0.14)",
      carveRing2: true,
    },
    {
      id: "grand_canyon",
      name: "Grand Canyon Spine (South)",
      shortName: "Grand Canyon",
      stratum: "S4",
      strata: ["S3", "S4"],
      rMin: 220,
      rMax: 1050,
      aStartDeg: 165,
      aEndDeg: 195,
      color: "#7eb6d9",
      fill: "rgba(126, 182, 217, 0.12)",
      carveRing2: true,
    },
    {
      id: "club_of_the_sons",
      name: "Club of the Sons · Stadium & Eternal Gardens (North)",
      shortName: "Club of the Sons · Eternal Gardens",
      stratum: "S4",
      strata: ["S3", "S4"],
      rMin: 280,
      rMax: 760,
      aStartDeg: 330,
      aEndDeg: 45, // wraps across 0 deg North
      terraceY: 45.0,
      color: "#7ec896",
      fill: "rgba(126, 200, 150, 0.16)",
      carveRing2: true,
    },
    {
      id: "old_quarter",
      name: "Old Quarter · Gothic Cathedral & Rotwang's House (West)",
      shortName: "Old Quarter · Cathedral",
      stratum: "S3",
      strata: ["S3"],
      rMin: 260,
      rMax: 680,
      aStartDeg: 230,
      aEndDeg: 305,
      color: "#d6a46c",
      fill: "rgba(214, 164, 108, 0.16)",
      carveRing2: true,
    },
    {
      id: "yoshiwara_quarter",
      name: "Yoshiwara Pleasure District (East)",
      shortName: "Yoshiwara Quarter",
      stratum: "S3",
      strata: ["S3", "S4"],
      rMin: 260,
      rMax: 640,
      aStartDeg: 65,
      aEndDeg: 130,
      color: "#d97b9b",
      fill: "rgba(217, 123, 155, 0.16)",
      carveRing2: true,
    },
    {
      id: "s2_machine_halls",
      name: "S2 Machine Halls · Heart Machine & 10-Hour Clock",
      shortName: "S2 Machine Halls",
      stratum: "S2",
      strata: ["S2"],
      rMin: 0,
      rMax: 360,
      aStartDeg: 0,
      aEndDeg: 360,
      datumY: -40.0,
      color: "#d97b54",
      fill: "rgba(217, 123, 84, 0.15)",
      carveRing2: false,
    },
    {
      id: "s1_workers_city",
      name: "S1 Workers' City Crypt & Shift Plaza",
      shortName: "S1 Workers' City",
      stratum: "S1",
      strata: ["S1"],
      rMin: 0,
      rMax: 420,
      aStartDeg: 0,
      aEndDeg: 360,
      datumY: -95.0,
      color: "#9484c4",
      fill: "rgba(148, 132, 196, 0.15)",
      carveRing2: false,
    },
    {
      id: "s0_catacombs",
      name: "S0 The Catacombs & Maria's Chapel",
      shortName: "S0 Catacombs",
      stratum: "S0",
      strata: ["S0"],
      rMin: 180,
      rMax: 480,
      aStartDeg: 220,
      aEndDeg: 315,
      datumY: -135.0,
      color: "#7f6ba8",
      fill: "rgba(127, 107, 168, 0.18)",
      carveRing2: false,
    },
  ]);

  function angleDegFromBabel(x, z) {
    const dx = x - 0;
    const dz = z - (-260);
    return ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
  }

  function angleInArcDeg(deg, startDeg, endDeg, padDeg = 0) {
    if (endDeg - startDeg >= 360) return true;
    const s = (startDeg - padDeg + 360) % 360;
    const e = (endDeg + padDeg + 360) % 360;
    if (s <= e) return deg >= s && deg <= e;
    return deg >= s || deg <= e; // wraps across 0 deg North
  }

  function isInCarvedDistrict(x, z, padM = 0) {
    const dx = x - 0;
    const dz = z - (-260);
    const r = Math.hypot(dx, dz);
    const deg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
    const padDeg = r > 20 ? (padM / r) * (180 / Math.PI) : 0;
    for (let i = 0; i < DISTRICTS.length; i++) {
      const d = DISTRICTS[i];
      if (!d.carveRing2) continue;
      if (r >= Math.max(0, d.rMin - padM) && r <= d.rMax + padM && angleInArcDeg(deg, d.aStartDeg, d.aEndDeg, padDeg)) {
        return d.id;
      }
    }
    return null;
  }

  // Closed transit loops & arterial corridors (all loops mathematically closed: pts[0] === pts[n-1]).
  // Adhesion rail grades strictly <= 4.5%; ordinary road grades strictly <= 10.0%.
  const TRANSIT_CORRIDORS = Object.freeze([
    {
      id: "babel_ring_road",
      name: "Babel Annular Plaza Ring Road (R=220 m)",
      kind: "road",
      stratum: "S3",
      widthM: 22,
      closed: true,
      points: makeRingPoints(0, -260, BABEL_CLEARANCE.BABEL_PLAZA_R, 0, 48),
    },
    {
      id: "grand_boulevard_loop",
      name: "Grand Boulevard & Precinct Motor Loop",
      kind: "road",
      stratum: "S3",
      widthM: 18,
      closed: true,
      points: [
        [-10, 0, 175],
        [-10, 0, 110],
        [-10, 5, 40],
        [-10, 10, -20],
        [-10, 13, -55],
        [-58, 11, -55],
        [-62, 6, 10],
        [-60, 2, 80],
        [-58, 0, 175],
        [-10, 0, 175],
      ],
    },
    {
      id: "east_boulevard_loop",
      name: "East Commercial & Cathedral Motor Loop",
      kind: "road",
      stratum: "S3",
      widthM: 18,
      closed: true,
      points: [
        [10, 0, 175],
        [10, 0, 110],
        [10, 5, 40],
        [10, 10, -20],
        [10, 13, -55],
        [58, 11, -55],
        [62, 6, 10],
        [62, 2, 80],
        [62, 0, 175],
        [10, 0, 175],
      ],
    },
    {
      id: "canyon_trench_rail_loop",
      name: "Central Canyon Depressed Adhesion Rail Loop",
      kind: "rail",
      railSystem: "adhesion",
      stratum: "S3",
      widthM: 7.5,
      closed: true,
      points: [
        [0, -4, 170],
        [0, -4, 90],
        [0, -4, 0],
        [0, -4, -65],
        [-48, -4, -65],
        [-48, -4, 45],
        [-48, -4, 170],
        [0, -4, 170],
      ],
    },
    {
      id: "hochbahn_sky_loop",
      name: "Hochbahn Elevated Sky-Rail Loop (+124 m)",
      kind: "rail",
      railSystem: "adhesion",
      stratum: "S4",
      widthM: 6.0,
      closed: true,
      points: [
        [-76, 124, 118],
        [-22, 124, 144],
        [20, 124, 136],
        [84, 124, 110],
        [84, 124, 42],
        [126, 124, 22],
        [84, 124, -40],
        [0, 124, -95],
        [-88, 124, -40],
        [-88, 124, 38],
        [-76, 124, 118],
      ],
    },
    {
      id: "machine_service_loop",
      name: "Machine Halls Subterranean Service Rail Loop (-44 m)",
      kind: "rail",
      railSystem: "adhesion",
      stratum: "S2",
      widthM: 5.0,
      closed: true,
      points: [
        [0, -44, 96],
        [-64, -44, 60],
        [-64, -44, 12],
        [-48, -44, -48],
        [0, -44, -48],
        [0, -44, -148],
        [0, -44, -220],
        [48, -44, -148],
        [48, -44, -48],
        [48, -44, 45],
        [0, -44, 96],
      ],
    },
    {
      id: "workers_ring_concourse",
      name: "Workers' City Perimeter Concourse Loop (-97.5 m)",
      kind: "pedestrian",
      stratum: "S1",
      widthM: 8.0,
      closed: true,
      points: [
        [-66, -97.5, 100],
        [66, -97.5, 100],
        [66, -97.5, -20],
        [-66, -97.5, -20],
        [-66, -97.5, 100],
      ],
    },
  ]);

  // Building-to-building skybridge crossings (anchored to explicit parcel IDs).
  const SKYBRIDGES = Object.freeze([
    {
      id: "gc01_viewing_balcony",
      name: "Floor 100 South Observation Balcony (GC-01)",
      kind: "viewing",
      stratum: "S5",
      fromParcel: "south_obs_exchange",
      toParcel: "south_obs_exchange",
      a: [-12, 320, 190],
      b: [10, 320, 190],
      widthM: 5.0,
    },
    {
      id: "canyon_express_294",
      name: "Upper Oblique Canyon Express (+294 m)",
      kind: "rail",
      stratum: "S5",
      fromParcel: "west_glass",
      toParcel: "east_sign",
      a: [-16, 294, 112],
      b: [18.5, 294, 104],
      widthM: 4.8,
    },
    {
      id: "canyon_motor_278",
      name: "Upper Canyon Motor Viaduct (+278 m)",
      kind: "motor",
      stratum: "S5",
      fromParcel: "west_bank",
      toParcel: "east_court",
      a: [-21.5, 278, 70],
      b: [20, 278, 82],
      widthM: 6.4,
    },
    {
      id: "canyon_exchange_160",
      name: "Floor 50 Pedestrian Sky-Gallery (+160 m)",
      kind: "gallery",
      stratum: "S4",
      fromParcel: "west_bank",
      toParcel: "east_court",
      a: [-21.5, 160, 86],
      b: [20, 160, 86],
      widthM: 5.2,
    },
    {
      id: "canyon_trestle_124",
      name: "South Latticed Rail Trestle (+124 m)",
      kind: "rail",
      stratum: "S4",
      fromParcel: "west_fin",
      toParcel: "east_grid",
      a: [-21.5, 124, 144],
      b: [19.5, 124, 136],
      widthM: 5.0,
    },
    {
      id: "canyon_motor_92",
      name: "Mid-Canyon Motor Crossing (+92 m)",
      kind: "motor",
      stratum: "S4",
      fromParcel: "west_fin",
      toParcel: "east_grid",
      a: [-21.5, 92, 134],
      b: [19.5, 92, 142],
      widthM: 6.8,
    },
    {
      id: "canyon_aframe_56",
      name: "A-Frame Pier Motor Crossing (+56 m)",
      kind: "motor",
      stratum: "S4",
      fromParcel: "west_bank",
      toParcel: "east_court",
      a: [-21.5, 56, 68],
      b: [20, 56, 80],
      widthM: 6.8,
    },
    {
      id: "truss_overpass_link",
      name: "Steel Lattice-Truss Overpass Span (+56 m)",
      kind: "rail",
      stratum: "S4",
      fromParcel: "east_aerodrome",
      toParcel: "truss_overpass_station",
      a: [98, 56, 36],
      b: [108, 56, 28],
      widthM: 5.5,
    },
    {
      id: "stadium_gardens_link",
      name: "Club of the Sons Terrace Skybridge (+36.5 m)",
      kind: "gallery",
      stratum: "S4",
      fromParcel: "club_stadium",
      toParcel: "eternal_gardens",
      a: [-150, 36.5, 100],
      b: [-142, 36.5, 64],
      widthM: 6.0,
    },
  ]);

  // Vertical lift shafts connecting the 5 strata continuously.
  const LIFT_SHAFTS = Object.freeze([
    {
      id: "babel_crown_lift",
      name: "Babel Roof Lantern Express Lift",
      x: 7,
      z: -120,
      yMin: 48,
      yMax: 524,
      stops: [48, 160, 340, 524],
      strata: ["S3", "S4", "S5"],
    },
    {
      id: "babel_core_express",
      name: "Babel Core ↔ Heart Machine Shaft",
      x: 0,
      z: -226,
      yMin: -48,
      yMax: 340,
      stops: [-48, 48, 160, 340],
      strata: ["S2", "S3", "S4", "S5"],
    },
    {
      id: "south_obs_lift",
      name: "South Observation Exchange Lift (GC-01)",
      x: -22,
      z: 190,
      yMin: 0,
      yMax: 320,
      stops: [0, 115.2, 160, 320],
      strata: ["S3", "S4", "S5"],
    },
    {
      id: "gc01_balcony_lift",
      name: "GC-01 Observation Deck Express Lift",
      x: 6,
      z: 190,
      yMin: 0,
      yMax: 320,
      stops: [0, 115.2, 160, 320],
      strata: ["S3", "S4", "S5"],
    },
    {
      id: "central_arcade_lift",
      name: "Central Arcade Express Lift",
      x: 27,
      z: 14,
      yMin: 0,
      yMax: 320,
      stops: [0, 64, 160, 320],
      strata: ["S3", "S4", "S5"],
    },
    {
      id: "workers_shift_lift_w",
      name: "Shift-Change Iron Lift (West)",
      x: -18,
      z: 96,
      yMin: -97.5,
      yMax: 0,
      stops: [-97.5, -44, 0],
      strata: ["S1", "S2", "S3"],
    },
    {
      id: "workers_shift_lift_e",
      name: "Shift-Change Iron Lift (East)",
      x: 18,
      z: 96,
      yMin: -97.5,
      yMax: 0,
      stops: [-97.5, -44, 0],
      strata: ["S1", "S2", "S3"],
    },
    {
      id: "rotwang_secret_shaft",
      name: "Rotwang Secret Vertical Shaft",
      x: 92,
      z: -32,
      yMin: -126,
      yMax: 1.0,
      stops: [-126, -35, 1.0],
      strata: ["S1", "S2", "S3"],
    },
    {
      id: "flood_escape_shaft",
      name: "Workers' City Flood Escape Shaft",
      x: 82,
      z: 118,
      yMin: -97.5,
      yMax: 0.8,
      stops: [-97.5, -44, 0.8],
      strata: ["S1", "S2", "S3"],
    },
    // 4 Continuous Masterplan Express Lift Shafts (LIFT_A -> LIFT_D)
    {
      id: "LIFT_A",
      label: "LIFT A",
      name: "LIFT A · Babel Core Express (S1 ↔ S2 ↔ S3 Plinth ↔ S5 Bunker)",
      x: 0,
      z: -218,
      yMin: -95,
      yMax: 380,
      stops: [-95, -40, 0, 78, 340, 380],
      strata: ["S1", "S2", "S3", "S5"],
    },
    {
      id: "LIFT_B",
      label: "LIFT B",
      name: "LIFT B · Club of the Sons Express (S4 Eternal Gardens ↔ S2 Machine Halls)",
      x: 36,
      z: -640,
      yMin: -40,
      yMax: 45,
      stops: [-40, 0, 45],
      strata: ["S2", "S3", "S4"],
    },
    {
      id: "LIFT_C",
      label: "LIFT C",
      name: "LIFT C · Cathedral / Workers' Escape (S0 Catacombs ↔ S1 Workers ↔ S3 Old Quarter)",
      x: -380,
      z: -240,
      yMin: -135,
      yMax: 0,
      stops: [-135, -95, 0],
      strata: ["S0", "S1", "S3"],
    },
    {
      id: "LIFT_D",
      label: "LIFT D",
      name: "LIFT D · Yoshiwara / Industrial Express (S2 East Dynamos ↔ S3 Yoshiwara)",
      x: 390,
      z: -225,
      yMin: -40,
      yMax: 0,
      stops: [-40, 0],
      strata: ["S2", "S3"],
    },
  ]);

  // Helper to compute horizontal FOV (deg) from vertical FOV (deg) and 1.33:1 aspect.
  function hFovFromVFov(vFovDeg, aspect) {
    const vRad = (vFovDeg * Math.PI) / 180;
    const hRad = 2 * Math.atan(Math.tan(vRad * 0.5) * aspect);
    return Number(((hRad * 180) / Math.PI).toFixed(2));
  }

  // Golden Camera bookmarks — all calibrated at 1.33:1 Academy ratio.
  const GOLDEN_CAMERAS = Object.freeze([
    {
      id: "GC-01",
      name: "Opening Grand Canyon / Babel Vista",
      stratum: "S5",
      eye: [0, 321.68, 187.53],
      target: [-14, 325.0, -260],
      vFovDeg: 72,
      hFovDeg: hFovFromVFov(72, SCALE.academyAspect),
      aspect: SCALE.academyAspect,
      rangeM: 460,
      provenance: "verified",
      note: "Primary opening anchor (RECONSTRUCTION.md §3 & world/CANYON.md). Calibrated at 72° vFOV from Floor 100 balcony looking north down the dense canyon toward Babel's ribbed +632 m crown.",
    },
    {
      id: "GC-02",
      name: "Grand Boulevard Promenade (Street Level)",
      stratum: "S3",
      eye: [-14, 1.65, 148],
      target: [-8, 12, 80],
      vFovDeg: 54,
      hFovDeg: hFovFromVFov(54, SCALE.academyAspect),
      aspect: SCALE.academyAspect,
      rangeM: 340,
      provenance: "verified",
      note: "Street-level pedestrian opening along the Grand Boulevard promenade (1.65 m eye height) framing the 1.75 m human and 1.8×4.5 m motorcar scale blocks beneath the canyon crossings.",
    },
    {
      id: "GC-03",
      name: "Babel Five-Pointed Star Airfield Deck",
      stratum: "S5",
      eye: [68, 341.68, -182],
      target: [0, 380, -260],
      vFovDeg: 56,
      hFovDeg: hFovFromVFov(56, SCALE.academyAspect),
      aspect: SCALE.academyAspect,
      rangeM: 220,
      provenance: "verified",
      note: "Kettelhut 1925 gouache vista across Babel's cantilevered five-pointed star airfield deck (+340 m) toward the concentric drum crown.",
    },
    {
      id: "GC-04",
      name: "A-Frame Pier & Hochbahn Crossing",
      stratum: "S4",
      eye: [-6, 62, 138],
      target: [0, 74, 48],
      vFovDeg: 54,
      hFovDeg: hFovFromVFov(54, SCALE.academyAspect),
      aspect: SCALE.academyAspect,
      rangeM: 150,
      provenance: "verified",
      note: "Mid-canyon transit vista framing the +56 m A-frame highway crossing, +92 m motor deck, and +124 m south latticed Hochbahn trestle.",
    },
    {
      id: "GC-05",
      name: "Club of the Sons Schüfftan Vista",
      stratum: "S4",
      eye: [-176, 24.08, 146],
      target: [0, 260, -260],
      vFovDeg: 52,
      hFovDeg: hFovFromVFov(52, SCALE.academyAspect),
      aspect: SCALE.academyAspect,
      rangeM: 440,
      provenance: "verified",
      note: "Looking northeast through the classical stadium colonnade across the Eternal Gardens toward the New Tower of Babel.",
    },
    {
      id: "GC-06",
      name: "Domplatz & Gothic Cathedral Parvis",
      stratum: "S3",
      eye: [62, 2.48, 152],
      target: [112, 38, 148],
      vFovDeg: 54,
      hFovDeg: hFovFromVFov(54, SCALE.academyAspect),
      aspect: SCALE.academyAspect,
      rangeM: 110,
      provenance: "verified",
      note: "Eye-level approach across Domplatz toward the recessed triple Gothic portal and 12-spoke rose window hemmed in by modern monoliths.",
    },
    {
      id: "GC-07",
      name: "Heart Machine Dynamo Axis",
      stratum: "S2",
      eye: [0, -46.32, -205],
      target: [0, -34, -260],
      vFovDeg: 56,
      hFovDeg: hFovFromVFov(56, SCALE.academyAspect),
      aspect: SCALE.academyAspect,
      rangeM: 110,
      provenance: "verified",
      note: "Subterranean axial view from Grot's control approach facing the colossal Heart Machine dynamo directly beneath Babel.",
    },
    {
      id: "GC-08",
      name: "Workers' City Central Plaza",
      stratum: "S1",
      eye: [16, -95.82, 82],
      target: [0, -88, 32],
      vFovDeg: 56,
      hFovDeg: hFovFromVFov(56, SCALE.academyAspect),
      aspect: SCALE.academyAspect,
      rangeM: 120,
      provenance: "verified",
      note: "Tenement canyon sightline across the subterranean plaza toward the central bronze Alarm Gong and twelve uniform concrete blocks.",
    },
  ]);

  // Historical Provenance Ledger ported from antigravity-v3.3 + RECONSTRUCTION.md.
  const PROVENANCE_LEDGER = Object.freeze({
    mission: "A historically grounded, spatially faithful, film-derived reconstruction of the city of Metropolis as depicted on screen and in surviving production art.",
    evidenceHierarchy: [
      "1. Finished 1927 film frames and sequences (Fritz Lang / UFA).",
      "2. Surviving production art, miniature photos, and drawings by Otto Hunte, Erich Kettelhut, and Karl Vollbrecht.",
      "3. Cross-view spatial inference reconciling perspectives, occlusions, and Schüfftan compositions.",
      "4. Contemporary 1920s metropolitan precedents (Berlin, New York) for unseen connective fabric.",
      "5. Disciplined engineering inference clearly labeled as reconstructed/inferred.",
    ],
    criticalAssessment: "UFA never drew a single contiguous masterplan for Metropolis. In v4.0, every documented film landmark and GC-01 canyon relationship is locked in metric coordinates inside src/world-contract.js, while connective street loops and subterranean alignments are explicitly tagged as inferred civil engineering.",
  });

  // ---------------------------------------------------------------------------
  // AUTOMATED SPATIAL CONTRACT VALIDATOR (Pure Math — Zero DOM)
  // ---------------------------------------------------------------------------
  function parcelSeparation(a, b) {
    const aCircle = a.shape === "circle" || a.shape === "star5";
    const bCircle = b.shape === "circle" || b.shape === "star5";
    if (aCircle && bCircle) {
      return Math.hypot(a.x - b.x, a.z - b.z) - (a.r + b.r);
    }
    if (!aCircle && !bCircle) {
      const dx = Math.abs(a.x - b.x) - (a.w * 0.5 + b.w * 0.5);
      const dz = Math.abs(a.z - b.z) - (a.d * 0.5 + b.d * 0.5);
      if (dx >= 0 && dz >= 0) return Math.hypot(dx, dz);
      return Math.max(dx, dz);
    }
    // Circle vs AABB
    const c = aCircle ? a : b;
    const r = aCircle ? b : a;
    const hw = r.w * 0.5;
    const hd = r.d * 0.5;
    const clampedX = Math.max(r.x - hw, Math.min(c.x, r.x + hw));
    const clampedZ = Math.max(r.z - hd, Math.min(c.z, r.z + hd));
    const dist = Math.hypot(c.x - clampedX, c.z - clampedZ);
    if (dist > 0) return dist - c.r;
    // Center inside AABB
    const penX = hw - Math.abs(c.x - r.x);
    const penZ = hd - Math.abs(c.z - r.z);
    return -(Math.min(penX, penZ) + c.r);
  }

  function validateContract() {
    const errors = [];
    const warnings = [];
    const parcelMap = new Map(PARCELS.map((p) => [p.id, p]));
    const stratumMap = new Map(STRATA.map((s) => [s.id, s]));

    // 1. Pairwise parcel overlap check (within shared primary stratum or overlapping Y-ranges)
    let overlapCount = 0;
    let tightClearanceCount = 0;
    for (let i = 0; i < PARCELS.length; i++) {
      for (let j = i + 1; j < PARCELS.length; j++) {
        const a = PARCELS[i];
        const b = PARCELS[j];
        const yOverlap = Math.min(a.roofY, b.roofY) > Math.max(a.baseY, b.baseY);
        if (!yOverlap) continue;
        const sep = parcelSeparation(a, b);
        if (sep < 0) {
          overlapCount++;
          errors.push(`Parcel overlap: ${a.id} & ${b.id} overlap by ${(-sep).toFixed(2)} m`);
        } else if (sep < SCALE.minParcelClearanceM) {
          tightClearanceCount++;
          warnings.push(`Tight parcel clearance: ${a.id} & ${b.id} gap is ${sep.toFixed(2)} m (< ${SCALE.minParcelClearanceM} m)`);
        }
      }
    }

    // 2. Transit loop closure & grade checks
    let openLoopCount = 0;
    let maxRoadGradePct = 0;
    let maxAdhesionRailGradePct = 0;
    for (const c of TRANSIT_CORRIDORS) {
      if (c.closed) {
        const first = c.points[0];
        const last = c.points[c.points.length - 1];
        const gap = Math.hypot(first[0] - last[0], first[1] - last[1], first[2] - last[2]);
        if (gap > 0.01) {
          openLoopCount++;
          errors.push(`Open transit loop: ${c.id} end-to-start gap is ${gap.toFixed(3)} m`);
        }
      }
      for (let i = 1; i < c.points.length; i++) {
        const p0 = c.points[i - 1];
        const p1 = c.points[i];
        const horiz = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
        if (horiz < 0.01) continue;
        const gradePct = (Math.abs(p1[1] - p0[1]) / horiz) * 100;
        if (c.kind === "road") {
          maxRoadGradePct = Math.max(maxRoadGradePct, gradePct);
          if (gradePct > SCALE.roadMaxGradePct + 1e-6) {
            errors.push(`Road grade violation: ${c.id} seg ${i} = ${gradePct.toFixed(2)}% (> ${SCALE.roadMaxGradePct}%)`);
          }
        } else if (c.kind === "rail" && c.railSystem === "adhesion") {
          maxAdhesionRailGradePct = Math.max(maxAdhesionRailGradePct, gradePct);
          if (gradePct > SCALE.adhesionRailMaxGradePct + 1e-6) {
            errors.push(`Adhesion rail grade violation: ${c.id} seg ${i} = ${gradePct.toFixed(2)}% (> ${SCALE.adhesionRailMaxGradePct}%)`);
          }
        }
      }
    }

    // 3. Portal hook referential integrity (all 20 film rooms)
    for (const p of PORTALS) {
      if (!parcelMap.has(p.parcelId)) {
        errors.push(`Portal ${p.id} references unknown parcel ${p.parcelId}`);
      }
      if (!stratumMap.has(p.stratum)) {
        errors.push(`Portal ${p.id} references unknown stratum ${p.stratum}`);
      }
    }

    // 4. Skybridge parcel anchor check
    for (const sb of SKYBRIDGES) {
      if (!parcelMap.has(sb.fromParcel) || !parcelMap.has(sb.toParcel)) {
        errors.push(`Skybridge ${sb.id} references unknown parcel`);
      }
    }

    // 5. Subterranean vertical clearance check (S1 roof vs S2 floor)
    const s1 = stratumMap.get("S1");
    const s2 = stratumMap.get("S2");
    const bedrockClearanceM = s2.yMin - s1.yMax;
    if (bedrockClearanceM < 12) {
      errors.push(`Insufficient bedrock clearance between S1 and S2: ${bedrockClearanceM.toFixed(1)} m`);
    }

    return {
      ok: errors.length === 0,
      parcelCount: PARCELS.length,
      portalCount: PORTALS.length,
      corridorCount: TRANSIT_CORRIDORS.length,
      closedLoopCount: TRANSIT_CORRIDORS.filter((c) => c.closed).length,
      skybridgeCount: SKYBRIDGES.length,
      liftCount: LIFT_SHAFTS.length,
      cameraCount: GOLDEN_CAMERAS.length,
      overlapCount,
      tightClearanceCount,
      openLoopCount,
      maxRoadGradePct: Number(maxRoadGradePct.toFixed(2)),
      maxAdhesionRailGradePct: Number(maxAdhesionRailGradePct.toFixed(2)),
      bedrockClearanceM: Number(bedrockClearanceM.toFixed(1)),
      errors,
      warnings,
    };
  }

  const METROPOLIS_CONTRACT = Object.freeze({
    version: "4.0.0-masterplan",
    scale: SCALE,
    babelClearance: BABEL_CLEARANCE,
    ringRoads: RING_ROADS,
    districts: DISTRICTS,
    angleDegFromBabel,
    isInCarvedDistrict,
    strata: STRATA,
    parcels: PARCELS,
    portals: PORTALS,
    transitCorridors: TRANSIT_CORRIDORS,
    skybridges: SKYBRIDGES,
    liftShafts: LIFT_SHAFTS,
    goldenCameras: GOLDEN_CAMERAS,
    provenanceLedger: PROVENANCE_LEDGER,
    validate: validateContract,
  });

  if (typeof module !== "undefined" && module.exports) {
    module.exports = METROPOLIS_CONTRACT;
  }
  root.METROPOLIS_CONTRACT = METROPOLIS_CONTRACT;
})(typeof globalThis !== "undefined" ? globalThis : window);
