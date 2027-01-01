(() => {
  "use strict";

  const SCENE_CATALOG = [
    {
      id: "lilies",
      name: "Glowing Lilies",
      subtitle: "Stargazer lilies, peonies & hearts",
      icon: "lily",
      eyebrow: "A very important & scientific question",
      defaultQuestion: "Wait\u2026 {name}, do you promise to smile if I show you something pretty?",
      okayLabel: "Okay, show me",
      noLines: [
        "(Nice try, that button is just for decoration)",
        "(Still no? The lilies are waiting for you)",
        "(Okay I'm moving it, click the glowing button)",
        "(I know you want to click okay)",
      ],
      words: ["mist", "stem", "peonylightsilk", "light", "smoke", "love", "*+\u00b7"],
      smokeA: [218 / 255, 110 / 255, 132 / 255],
      smokeB: [240 / 255, 136 / 255, 182 / 255],
      smokeCrest: [255 / 255, 214 / 255, 232 / 255],
      neonGlow: [255, 105, 170],
      cornerStyle: 0,
      cornerHue: 0.0,
      ribbonTypes: ["heart"],
      ribbonHue: 0.0,
      swayAmpDeg: 16.0,
    },
    {
      id: "love-rose",
      name: "143-Lang Rose",
      subtitle: "Bloom & zoom 'I love you' rose",
      icon: "rose",
      eyebrow: "I love you in 143 languages",
      defaultQuestion: "{name}\u2026 I coded a glowing 3D rose that whispers \"I love you\" in 143 languages\u2014watch it bloom and zoom in?",
      okayLabel: "Let it bloom",
      noLines: [
        "(143 languages all say yes\u2014no button disabled!)",
        "(Even the stars are waiting for you to click pink)",
        "(Click 'Let it bloom' to watch the rose open)",
        "(Zooming into the rose takes just one click)",
      ],
      words: ["love", "rose", "iloveyou", "heart", "dream", "you", "*+\u00b7"],
      smokeA: [210 / 255, 58 / 255, 108 / 255],
      smokeB: [248 / 255, 102 / 255, 162 / 255],
      smokeCrest: [255 / 255, 224 / 255, 240 / 255],
      neonGlow: [255, 86, 152],
      cornerStyle: 1,
      cornerHue: 0.2,
      ribbonTypes: ["heart"],
      ribbonHue: 0.2,
      swayAmpDeg: 12.0,
    },
    {
      id: "grand-bouquet",
      name: "Royal Bouquet",
      subtitle: "Wrapped roses, lilies, tulips & bow",
      icon: "bouquet",
      eyebrow: "A royal bouquet wrapped for you",
      defaultQuestion: "{name}, someone wrapped a whole glowing bouquet just for you\u2026 ready to untie the ribbon?",
      okayLabel: "Untie the bouquet",
      noLines: [
        "(Careful, the flowers took hours to arrange!)",
        "(That button doesn't unwrap bouquets)",
        "(The roses and lilies insist you click pink)",
        "(Go on, take your bouquet!)",
      ],
      words: ["bouquet", "stem", "rosesilkribbon", "bloom", "flora", "love", "*+\u00b7"],
      smokeA: [224 / 255, 102 / 255, 138 / 255],
      smokeB: [246 / 255, 142 / 255, 190 / 255],
      smokeCrest: [255 / 255, 222 / 255, 238 / 255],
      neonGlow: [255, 112, 176],
      cornerStyle: 1,
      cornerHue: 0.12,
      ribbonTypes: ["heart", "sakura"],
      ribbonHue: 0.08,
      swayAmpDeg: 13.0,
    },
    {
      id: "roses",
      name: "Velvet Roses",
      subtitle: "Spiral crimson roses & silk hearts",
      icon: "rose",
      eyebrow: "A confession in crimson & light",
      defaultQuestion: "{name}\u2026 if every glowing petal is one reason you're special, may I show you all of them?",
      okayLabel: "Show me the roses",
      noLines: [
        "(Watch out, the No button has thorns!)",
        "(Crimson roses don't take no for an answer)",
        "(Click the ruby button, they're about to bloom)",
        "(Just one click, I promise)",
      ],
      words: ["velvet", "stem", "crimsonrosesilk", "petal", "passion", "love", "*+\u00b7"],
      smokeA: [210 / 255, 58 / 255, 86 / 255],
      smokeB: [245 / 255, 88 / 255, 122 / 255],
      smokeCrest: [255 / 255, 198 / 255, 212 / 255],
      neonGlow: [255, 68, 108],
      cornerStyle: 1,
      cornerHue: 0.38,
      ribbonTypes: ["heart"],
      ribbonHue: 0.38,
      swayAmpDeg: 14.5,
    },
    {
      id: "tulips",
      name: "Spring Tulips",
      subtitle: "Dutch goblet tulips & butterflies",
      icon: "tulip",
      eyebrow: "A little breath of spring",
      defaultQuestion: "Hey {name}\u2026 do you have ten seconds for spring tulips and glowing butterflies?",
      okayLabel: "Let spring bloom",
      noLines: [
        "(The butterflies voted against that button)",
        "(You'll scare the butterflies away!)",
        "(Spring only starts on the glowing button)",
        "(Click okay and watch them open)",
      ],
      words: ["tulip", "stem", "springbutterfly", "petal", "breeze", "sweet", "*+\u00b7"],
      smokeA: [228 / 255, 108 / 255, 128 / 255],
      smokeB: [250 / 255, 152 / 255, 168 / 255],
      smokeCrest: [255 / 255, 224 / 255, 228 / 255],
      neonGlow: [255, 118, 156],
      cornerStyle: 4,
      cornerHue: 0.22,
      ribbonTypes: ["butterfly"],
      ribbonHue: 0.16,
      swayAmpDeg: 15.0,
    },
    {
      id: "sunflowers",
      name: "Golden Sunflowers",
      subtitle: "Fibonacci sunflowers & dahlias",
      icon: "sunflower",
      eyebrow: "A pocket full of sunshine",
      defaultQuestion: "{name}, even on cloudy days you glow brighter than the sun\u2026 ready for your sunshine?",
      okayLabel: "Bring the sunshine",
      noLines: [
        "(You can't turn off the sun!)",
        "(Sunflowers always turn toward your smile)",
        "(Click the golden side, trust me)",
        "(Sunshine incoming\u2014just click okay!)",
      ],
      words: ["sunlight", "stem", "goldensunflower", "warmth", "amber", "joy", "*+\u00b7"],
      smokeA: [218 / 255, 138 / 255, 48 / 255],
      smokeB: [248 / 255, 186 / 255, 76 / 255],
      smokeCrest: [255 / 255, 238 / 255, 186 / 255],
      neonGlow: [255, 182, 68],
      cornerStyle: 3,
      cornerHue: 0.96,
      ribbonTypes: ["star", "butterfly"],
      ribbonHue: 0.96,
      swayAmpDeg: 13.5,
    },
    {
      id: "sakura",
      name: "Sakura Branch",
      subtitle: "Cherry blossom bough & drifting petals",
      icon: "sakura",
      eyebrow: "Under the cherry blossom sky",
      defaultQuestion: "{name}, make a quiet wish before the sakura petals start drifting in the night breeze?",
      okayLabel: "Let the petals fall",
      noLines: [
        "(The night breeze blew that button away)",
        "(Sakura season is too fleeting to say no!)",
        "(Tap the blossom button instead)",
        "(The cherry blossoms are ready for you)",
      ],
      words: ["sakura", "bough", "cherryblossom", "petal", "breeze", "dream", "*+\u00b7"],
      smokeA: [222 / 255, 126 / 255, 158 / 255],
      smokeB: [248 / 255, 166 / 255, 202 / 255],
      smokeCrest: [255 / 255, 232 / 255, 244 / 255],
      neonGlow: [255, 138, 192],
      cornerStyle: 4,
      cornerHue: -0.06,
      ribbonTypes: ["sakura"],
      ribbonHue: -0.05,
      swayAmpDeg: 10.5,
    },
    {
      id: "lotus",
      name: "Sacred Lotus",
      subtitle: "Water lotus, glowing ripples & stars",
      icon: "lotus",
      eyebrow: "Still waters & luminous petals",
      defaultQuestion: "Take a slow breath, {name}\u2026 shall we watch the midnight lotus bloom across the water?",
      okayLabel: "Watch it bloom",
      noLines: [
        "(Only calm ripples allowed tonight)",
        "(That button sank beneath the lily pads)",
        "(Step onto the glowing water instead)",
        "(The lotus opens when you say yes)",
      ],
      words: ["lotus", "ripple", "sacredblossom", "water", "peace", "pure", "*+\u00b7"],
      smokeA: [188 / 255, 112 / 255, 168 / 255],
      smokeB: [236 / 255, 148 / 255, 206 / 255],
      smokeCrest: [255 / 255, 226 / 255, 248 / 255],
      neonGlow: [244, 126, 204],
      cornerStyle: 2,
      cornerHue: -0.18,
      ribbonTypes: ["sakura", "star"],
      ribbonHue: -0.22,
      swayAmpDeg: 11.0,
    },
    {
      id: "orchids",
      name: "Moonlight Orchids",
      subtitle: "Cascading moth orchids & butterflies",
      icon: "orchid",
      eyebrow: "Rare & luminous, just like you",
      defaultQuestion: "{name}, rare flowers only bloom under moonlight for someone extraordinary\u2026 ready?",
      okayLabel: "Reveal the orchids",
      noLines: [
        "(Moonlight orchids refuse to stay hidden)",
        "(Nice try, that button is an illusion)",
        "(Click the glowing orchid button)",
        "(They only bloom for you\u2014go ahead!)",
      ],
      words: ["orchid", "stem", "moonlightsilk", "velvet", "grace", "rare", "*+\u00b7"],
      smokeA: [176 / 255, 98 / 255, 212 / 255],
      smokeB: [218 / 255, 132 / 255, 246 / 255],
      smokeCrest: [246 / 255, 216 / 255, 255 / 255],
      neonGlow: [204, 112, 255],
      cornerStyle: 4,
      cornerHue: -0.58,
      ribbonTypes: ["butterfly"],
      ribbonHue: -0.58,
      swayAmpDeg: 13.0,
    },
    {
      id: "daisies",
      name: "Daisy Meadow",
      subtitle: "Wild daisies, lavender & butterflies",
      icon: "daisy",
      eyebrow: "A secret midnight meadow",
      defaultQuestion: "{name}, forget-me-nots, lavender, and glowing daisies\u2026 come walk through your meadow?",
      okayLabel: "Step into the meadow",
      noLines: [
        "(She loves me, she loves me\u2026 definitely yes!)",
        "(No picking 'No' on a daisy petal!)",
        "(The lavender breeze is pointing left)",
        "(Come see your glowing meadow!)",
      ],
      words: ["daisy", "stem", "lavendermeadow", "breeze", "sweet", "smile", "*+\u00b7"],
      smokeA: [196 / 255, 118 / 255, 188 / 255],
      smokeB: [236 / 255, 156 / 255, 218 / 255],
      smokeCrest: [255 / 255, 232 / 255, 248 / 255],
      neonGlow: [236, 132, 214],
      cornerStyle: 3,
      cornerHue: -0.32,
      ribbonTypes: ["butterfly", "heart"],
      ribbonHue: -0.32,
      swayAmpDeg: 15.0,
    },
    {
      id: "teddy",
      name: "Teddy Bear Hug",
      subtitle: "3D plush bear holding a bouquet",
      icon: "teddy",
      eyebrow: "A very fluffy special delivery",
      defaultQuestion: "{name}, a little glowing teddy bear walked all this way holding flowers for you\u2026 give him a hug?",
      okayLabel: "Accept the hug",
      noLines: [
        "(Don't make the teddy bear pout!)",
        "(He held this bouquet in his tiny paws all day!)",
        "(Zero chance you're saying no to that little face)",
        "(Click okay and give him a hug!)",
      ],
      words: ["cuddle", "stem", "teddybearhug", "plush", "warm", "love", "*+\u00b7"],
      smokeA: [224 / 255, 124 / 255, 126 / 255],
      smokeB: [246 / 255, 152 / 255, 174 / 255],
      smokeCrest: [255 / 255, 224 / 255, 218 / 255],
      neonGlow: [255, 126, 162],
      cornerStyle: 0,
      cornerHue: 0.08,
      ribbonTypes: ["heart"],
      ribbonHue: 0.05,
      swayAmpDeg: 12.5,
    },
    {
      id: "birthday",
      name: "Happy Birthday",
      subtitle: "Floral tier cake, candles & balloons",
      icon: "birthday",
      eyebrow: "Happy Birthday celebration",
      defaultQuestion: "Happy Birthday, {name}! Close your eyes, make a wish, and light up your surprise?",
      okayLabel: "Make a wish",
      noLines: [
        "(Hey! You can't skip your own birthday wish!)",
        "(The candles are already flickering for you!)",
        "(Balloons & cake require clicking the pink button)",
        "(Make your wish and click okay!)",
      ],
      words: ["birthday", "stem", "happybirthday", "wish", "shine", "joy", "*+\u00b7"],
      smokeA: [232 / 255, 118 / 255, 148 / 255],
      smokeB: [252 / 255, 164 / 255, 182 / 255],
      smokeCrest: [255 / 255, 232 / 255, 214 / 255],
      neonGlow: [255, 128, 168],
      cornerStyle: 3,
      cornerHue: 0.18,
      ribbonTypes: ["balloon", "star"],
      ribbonHue: 0.14,
      swayAmpDeg: 11.5,
    },
    {
      id: "marriage",
      name: "Marriage & Vows",
      subtitle: "Interlocking diamond rings & bridal bouquet",
      icon: "marriage",
      eyebrow: "Today, tomorrow & every anniversary",
      defaultQuestion: "{name}\u2026 to every heartbeat, every vow, and forever together\u2014shall we open our moment?",
      okayLabel: "Forever, show me",
      noLines: [
        "(Too late, 'forever' has no cancel button!)",
        "(Nice try, 'I do' is the only working button)",
        "(The diamond rings only sparkle when you say yes)",
        "(Click forever\u2014you already know the answer)",
      ],
      words: ["forever", "stem", "eternalmarriage", "vows", "always", "one", "*+\u00b7"],
      smokeA: [226 / 255, 148 / 255, 142 / 255],
      smokeB: [248 / 255, 182 / 255, 192 / 255],
      smokeCrest: [255 / 255, 240 / 255, 232 / 255],
      neonGlow: [255, 164, 178],
      cornerStyle: 1,
      cornerHue: 0.24,
      ribbonTypes: ["ring", "heart"],
      ribbonHue: 0.56,
      swayAmpDeg: 12.0,
    },
  ];

  function getSceneMeta(id) {
    return SCENE_CATALOG.find((s) => s.id === id) || SCENE_CATALOG[0];
  }

  function concatF32(list) {
    let len = 0;
    for (let i = 0; i < list.length; i++) len += list[i].length;
    const out = new Float32Array(len);
    let off = 0;
    for (let i = 0; i < list.length; i++) {
      out.set(list[i], off);
      off += list[i].length;
    }
    return out;
  }

  function concatU8(list) {
    let len = 0;
    for (let i = 0; i < list.length; i++) len += list[i].length;
    const out = new Uint8Array(len);
    let off = 0;
    for (let i = 0; i < list.length; i++) {
      out.set(list[i], off);
      off += list[i].length;
    }
    return out;
  }

  // Evaluates arbitrary profile curves for a custom flower into curvesData at rowBase
  function computeFlowerCurves(bloom, profiles, curveSteps, outArr, rowBase) {
    const knots = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
    const stride = curveSteps + 1;
    for (let pIdx = 0; pIdx < profiles.length; pIdx++) {
      const prof = profiles[pIdx];
      const closed = prof.closed;
      const opened = prof.open;
      const lenScale = prof.len || 1.0;
      const stepLen = lenScale / curveSteps;
      let rAcc = prof.r0 !== undefined ? prof.r0 : 0.05;
      let hAcc = (prof.h0 !== undefined ? prof.h0 : 0.0) + (prof.h0Close !== undefined ? prof.h0Close : -0.08) * (1.0 - bloom);
      const offset = (rowBase + pIdx) * stride * 4;

      for (let i = 0; i <= curveSteps; i++) {
        const s = i / curveSteps;
        let degClose = closed[5];
        let degOpen = opened[5];
        for (let k = 0; k < 5; k++) {
          if (s <= knots[k + 1]) {
            const t = (s - knots[k]) / (knots[k + 1] - knots[k]);
            degClose = closed[k] + (closed[k + 1] - closed[k]) * t;
            degOpen = opened[k] + (opened[k + 1] - opened[k]) * t;
            break;
          }
        }
        const th = ((degClose + (degOpen - degClose) * bloom) * Math.PI) / 180;
        const sn = Math.sin(th);
        const cs = Math.cos(th);
        rAcc += sn * stepLen;
        hAcc += cs * stepLen;
        const q = offset + i * 4;
        outArr[q] = sn;
        outArr[q + 1] = cs;
        outArr[q + 2] = rAcc;
        outArr[q + 3] = hAcc;
      }
    }
  }

  // Generalized 3D Blooming Flower Builder supporting 8 botanical species
  function buildCustomFlower(D, spec, curveRowBase, rng) {
    const species = spec.species || "lily";
    const center = spec.worldCenter || D.world(spec.x, spec.y, spec.z || 0);
    const frame = D.flowerFrame(spec.axis || [0, 0.7, 0.7], ((spec.spin || 0) * Math.PI) / 180);
    const lean = rng.uniform(0, D.TAU);
    const nodMat = D.rotation([Math.cos(lean), 0, Math.sin(lean)], ((spec.nod || -1.2) * Math.PI) / 180);
    const size = spec.size || 0.45;
    const shine = spec.shine || 1.0;
    const glow = spec.glow || 1.0;
    const delay = spec.delay || 0.0;
    const stride = D.CURVE_STEPS + 1;

    let profiles = [];
    let petals = [];
    let steps0 = 110;
    let steps1 = 36;

    const pal = spec.palette || {};
    const cMain = pal.main || [242, 98, 162];
    const cDeep = pal.deep || [198, 38, 112];
    const cRim = pal.rim || [255, 228, 242];
    const cThroat = pal.throat || [255, 232, 212];
    const cMid = pal.mid || [255, 192, 216];
    const lightBase = pal.light || 0.54;
    const rimLight = pal.rimLight !== undefined ? pal.rimLight : 0.98;

    if (species === "rose") {
      steps0 = 64;
      steps1 = 28;
      profiles = [
        { closed: [6, 0, -8, -14, -18, -12], open: [12, 16, 20, 22, 18, 28], len: 0.52, r0: 0.025, h0Close: -0.04 },
        { closed: [10, 4, -4, -10, -14, -8], open: [18, 26, 34, 40, 48, 68], len: 0.68, r0: 0.055, h0Close: -0.05 },
        { closed: [14, 8, 0, -6, -10, -6], open: [26, 38, 50, 60, 74, 96], len: 0.84, r0: 0.085, h0Close: -0.06 },
        { closed: [18, 12, 4, -2, -6, -4], open: [36, 50, 64, 78, 94, 118], len: 0.98, r0: 0.115, h0Close: -0.07 },
        { closed: [22, 16, 8, 2, -2, 0], open: [46, 62, 78, 92, 110, 134], len: 1.08, r0: 0.145, h0Close: -0.08 },
      ];
      const counts = [4, 5, 6, 6, 7];
      let accPhi = rng.uniform(0, D.TAU);
      for (let w = 0; w < 5; w++) {
        for (let p = 0; p < counts[w]; p++) {
          const phi = accPhi + (p * D.TAU) / counts[w] + rng.uniform(-0.08, 0.08);
          petals.push({ kind: w, phi, width: 0.44 + 0.04 * w, cup: 0.30 - 0.03 * w, ruffle: 0.045, cleft: 0.03, roundTip: true });
        }
        accPhi += 0.68;
      }
    } else if (species === "tulip") {
      steps0 = 112;
      steps1 = 38;
      profiles = [
        { closed: [18, 12, 6, 0, -7, -14], open: [34, 28, 22, 15, 8, 2], len: 0.96, r0: 0.055, h0Close: -0.05 },
        { closed: [22, 15, 8, 2, -5, -12], open: [40, 34, 27, 19, 12, 6], len: 1.00, r0: 0.070, h0Close: -0.05 },
      ];
      for (let k = 0; k < 6; k++) {
        const kind = k % 2;
        petals.push({
          kind,
          phi: (D.TAU * k) / 6 + rng.uniform(-0.04, 0.04),
          width: kind ? 0.46 : 0.42,
          cup: 0.28,
          ruffle: 0.022,
          cleft: 0.0,
          roundTip: true,
        });
      }
    } else if (species === "sunflower") {
      steps0 = 84;
      steps1 = 22;
      profiles = [
        { closed: [24, 16, 8, 0, -6, -12], open: [78, 84, 88, 92, 96, 104], len: 0.78, r0: 0.33, h0: 0.06, h0Close: -0.02 },
        { closed: [28, 20, 12, 4, -2, -8], open: [72, 78, 83, 87, 92, 98], len: 0.74, r0: 0.34, h0: 0.04, h0Close: -0.02 },
      ];
      for (let k = 0; k < 26; k++) {
        const kind = k % 2;
        petals.push({
          kind,
          phi: (D.TAU * k) / 26 + rng.uniform(-0.025, 0.025),
          width: 0.145,
          cup: 0.09,
          ruffle: 0.018,
          cleft: 0.0,
          roundTip: false,
        });
      }
    } else if (species === "sakura") {
      steps0 = 96;
      steps1 = 38;
      profiles = [
        { closed: [22, 14, 6, -2, -8, -14], open: [58, 68, 76, 82, 86, 88], len: 0.92, r0: 0.055, h0Close: -0.05 },
      ];
      for (let k = 0; k < 5; k++) {
        petals.push({
          kind: 0,
          phi: (D.TAU * k) / 5 + rng.uniform(-0.04, 0.04),
          width: 0.50,
          cup: 0.14,
          ruffle: 0.025,
          cleft: 0.19,
          roundTip: true,
        });
      }
    } else if (species === "lotus") {
      steps0 = 76;
      steps1 = 26;
      profiles = [
        { closed: [14, 8, 2, -4, -8, -12], open: [22, 28, 32, 34, 30, 24], len: 0.74, r0: 0.10, h0Close: -0.04 },
        { closed: [18, 12, 6, 0, -4, -8], open: [38, 48, 56, 60, 58, 52], len: 0.92, r0: 0.13, h0Close: -0.05 },
        { closed: [24, 16, 10, 4, 0, -4], open: [56, 68, 76, 82, 84, 80], len: 1.04, r0: 0.16, h0Close: -0.06 },
      ];
      const counts = [6, 7, 8];
      for (let tier = 0; tier < 3; tier++) {
        for (let p = 0; p < counts[tier]; p++) {
          petals.push({
            kind: tier,
            phi: (D.TAU * (p + 0.5 * tier)) / counts[tier] + rng.uniform(-0.03, 0.03),
            width: 0.34 + 0.03 * tier,
            cup: 0.24,
            ruffle: 0.015,
            cleft: 0.0,
            roundTip: false,
          });
        }
      }
    } else if (species === "orchid") {
      steps0 = 96;
      steps1 = 36;
      profiles = [
        { closed: [20, 12, 4, -2, -8, -12], open: [66, 74, 80, 84, 86, 82], len: 0.92, r0: 0.05, h0Close: -0.04 },
        { closed: [22, 14, 6, 0, -6, -10], open: [72, 80, 86, 88, 86, 80], len: 1.04, r0: 0.06, h0Close: -0.04 },
        { closed: [24, 16, 8, 2, -4, -8], open: [74, 82, 88, 92, 94, 90], len: 0.88, r0: 0.05, h0Close: -0.04 },
      ];
      // Dorsal sepal (top), 2 broad lateral wing petals, 2 lower lateral sepals
      petals.push({ kind: 0, phi: Math.PI * 0.5, width: 0.40, cup: 0.14, ruffle: 0.03, cleft: 0.0, roundTip: true });
      petals.push({ kind: 1, phi: 0.12, width: 0.64, cup: 0.16, ruffle: 0.045, cleft: 0.0, roundTip: true });
      petals.push({ kind: 1, phi: Math.PI - 0.12, width: 0.64, cup: 0.16, ruffle: 0.045, cleft: 0.0, roundTip: true });
      petals.push({ kind: 2, phi: -Math.PI * 0.32, width: 0.30, cup: 0.12, ruffle: 0.025, cleft: 0.0, roundTip: false });
      petals.push({ kind: 2, phi: -Math.PI * 0.68, width: 0.30, cup: 0.12, ruffle: 0.025, cleft: 0.0, roundTip: false });
    } else if (species === "daisy") {
      steps0 = 78;
      steps1 = 20;
      profiles = [
        { closed: [26, 18, 10, 4, -2, -6], open: [76, 82, 86, 89, 92, 95], len: 0.80, r0: 0.21, h0: 0.04, h0Close: -0.02 },
        { closed: [30, 22, 14, 8, 2, -2], open: [70, 76, 81, 85, 88, 92], len: 0.75, r0: 0.22, h0: 0.03, h0Close: -0.02 },
      ];
      for (let k = 0; k < 24; k++) {
        petals.push({
          kind: k % 2,
          phi: (D.TAU * k) / 24 + rng.uniform(-0.025, 0.025),
          width: 0.13,
          cup: 0.07,
          ruffle: 0.012,
          cleft: 0.04,
          roundTip: true,
        });
      }
    } else {
      // Classic Lily
      steps0 = 132;
      steps1 = 40;
      profiles = [
        { closed: [24, 14, 4, -4, -10, -15], open: [24.0, 42.87, 61.74, 80.69, 101.64, 126.47], len: 1.0, r0: 0.05, h0Close: -0.10 },
        { closed: [24, 14, 4, -4, -10, -15], open: [27.85, 48.65, 67.52, 88.39, 111.26, 136.1], len: 1.0, r0: 0.05, h0Close: -0.10 },
      ];
      for (let k = 0; k < 6; k++) {
        const kind = k % 2;
        petals.push({
          kind,
          phi: (D.TAU * k) / 6 + rng.uniform(-0.06, 0.06),
          width: kind ? 0.23 : 0.31,
          cup: 0.17,
          ruffle: 0.05,
          cleft: 0.0,
          roundTip: false,
        });
      }
    }

    const refCurves = new Float32Array(profiles.length * stride * 4);
    computeFlowerCurves(1.0, profiles, D.CURVE_STEPS, refCurves, 0);

    const perPetal = steps0 * steps1;
    const totalPts = petals.length * perPetal;
    const pAttr0 = new Float32Array(totalPts * 4);
    const pAttr1 = new Float32Array(totalPts * 4);
    const pColor = new Float32Array(totalPts * 3);
    const pKind = new Uint8Array(totalPts);
    const pStep = new Uint16Array(totalPts);
    const pCosPhi = new Float32Array(totalPts);
    const pSinPhi = new Float32Array(totalPts);
    const pAcross = new Float32Array(totalPts);
    const pLift = new Float32Array(totalPts);
    const pArea = new Float32Array(totalPts);

    for (let k = 0; k < petals.length; k++) {
      const pet = petals[k];
      const waveShift = rng.uniform(0, D.TAU);
      const cPhi = Math.cos(pet.phi);
      const sPhi = Math.sin(pet.phi);
      const refGrid = new Float32Array(perPetal * 3);

      for (let i = 0; i < steps0; i++) {
        const sRaw = steps0 > 1 ? i / (steps0 - 1) : 0;
        for (let j = 0; j < steps1; j++) {
          const v = steps1 > 1 ? -1 + (2 * j) / (steps1 - 1) : 0;
          const av = Math.abs(v);
          let sEff = sRaw;
          if (pet.cleft > 0.001) {
            const notch = Math.exp(-((av / 0.27) ** 2)) * D.smoothstep(0.70, 1.0, sRaw);
            sEff = sRaw * (1.0 - pet.cleft * notch);
          }
          const stepIdx = Math.min(D.CURVE_STEPS, Math.max(0, Math.round(sEff * D.CURVE_STEPS)));
          const key = (pet.kind * stride + stepIdx) * 4;
          const sn = refCurves[key];
          const cs = refCurves[key + 1];
          const radBase = refCurves[key + 2];
          const hBase = refCurves[key + 3];

          let shape;
          if (pet.roundTip) {
            const baseGrow = 0.18 + 0.82 * Math.pow(Math.sin(Math.PI * 0.5 * Math.min(1, sRaw / 0.58)), 0.85);
            const tipRound = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, sRaw - 0.58) / 0.42, 2.0)));
            shape = sRaw < 0.58 ? baseGrow : tipRound;
          } else {
            shape = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(0.07 + 0.93 * sRaw, 0.95)), 0), 0.78);
          }

          const across = v * shape * pet.width * 0.983;
          const sgn = v > 0 ? 1 : v < 0 ? -1 : 0;
          const wave = 15.0 * sRaw + waveShift + 1.2 * sgn;
          let lift = ((pet.cup * v * v - 0.045 * Math.exp(-((v / 0.16) ** 2))) * shape * pet.width) / 0.29;
          lift += pet.ruffle * Math.sin(wave) * Math.pow(av, 2.4) * shape;

          const shimmer = D.fbm(sRaw * 5 + 3.1 * k, v * 2.2 + 7 * k, 3, 50 + (k % 17));
          const deep = Math.exp(-(((av - 0.45) / 0.28) ** 2)) * D.smoothstep(0.10, 0.48, sRaw) * D.smoothstep(1.0, 0.62, sRaw);
          let col = D.mixRgb(cMain, cDeep, 0.78 * deep);
          const midrib = Math.exp(-((v / 0.08) ** 2)) * D.smoothstep(0.95, 0.25, sRaw);
          const throat = D.smoothstep(0.32, 0.03, sRaw);
          let rim = Math.max(D.smoothstep(0.91, 1.0, av), D.smoothstep(0.95, 1.0, sRaw));
          if (pet.cleft > 0.001 && sRaw > 0.74 && av < 0.30) {
            rim = Math.max(rim, D.smoothstep(0.86, 0.99, sRaw) * Math.exp(-((av / 0.24) ** 2)));
          }
          const vein = D.spike(0.5 + 0.5 * Math.cos(Math.PI * 7 * v + 2.4 * sRaw * sgn), 12)
            * D.smoothstep(0.08, 0.30, sRaw) * D.smoothstep(0.98, 0.68, sRaw);

          col = D.mixRgb(col, cMid, Math.max(0.55 * midrib, 0.65 * vein));
          col = D.mixRgb(col, cThroat, throat);
          col = D.mixRgb(col, cRim, rim);

          let bodyMul = 1.0;
          let rimMul = 1.0;
          if (species === "rose") {
            bodyMul = 0.24 * (0.72 + 0.11 * (4 - pet.kind));
            rimMul = 1.08;
          } else if (species === "lotus") {
            bodyMul = 0.34;
            rimMul = 1.05;
          } else if (species === "tulip") {
            bodyMul = 0.54;
            rimMul = 1.05;
          } else if (species === "sakura") {
            bodyMul = 0.68;
            rimMul = 1.05;
          } else if (species === "daisy") {
            bodyMul = 0.42;
            rimMul = 1.08;
          }
          let lMul = bodyMul * (lightBase * (0.75 + 0.52 * D.smoothstep(0.2, 0.9, av))
            + 0.42 * midrib + 0.28 * throat + 0.38 * vein)
            + rimLight * rimMul * rim;

          const pIdx = i * steps1 + j;
          const gIdx = k * perPetal + pIdx;
          pKind[gIdx] = pet.kind;
          pStep[gIdx] = stepIdx;
          pCosPhi[gIdx] = cPhi;
          pSinPhi[gIdx] = sPhi;
          pAcross[gIdx] = across;
          pLift[gIdx] = lift;

          pAttr0[gIdx * 4] = pet.kind;
          pAttr0[gIdx * 4 + 1] = stepIdx;
          pAttr0[gIdx * 4 + 2] = cPhi;
          pAttr0[gIdx * 4 + 3] = sPhi;

          pAttr1[gIdx * 4] = across;
          pAttr1[gIdx * 4 + 1] = lift;
          pAttr1[gIdx * 4 + 2] = shimmer;

          pColor[gIdx * 3] = col[0] * lMul * shine;
          pColor[gIdx * 3 + 1] = col[1] * lMul * shine;
          pColor[gIdx * 3 + 2] = col[2] * lMul * shine;

          const radial = radBase - lift * cs;
          const height = hBase + lift * sn;
          refGrid[pIdx * 3] = (radial * cPhi - across * sPhi) * size;
          refGrid[pIdx * 3 + 1] = height * size;
          refGrid[pIdx * 3 + 2] = (radial * sPhi + across * cPhi) * size;
        }
      }
      const areaSlice = D.sheetArea(refGrid, steps0, steps1);
      for (let m = 0; m < perPetal; m++) {
        const gIdx = k * perPetal + m;
        pAttr1[gIdx * 4 + 3] = areaSlice[m];
        pArea[gIdx] = areaSlice[m];
      }
    }

    // Build species-specific 3D floral center (stamens / Fibonacci disc / lotus pod / orchid lip)
    const linePosList = [];
    const lineColorList = [];
    const antherPosList = [];
    const antherNrmList = [];
    const antherKindList = [];
    const antherDark = pal.antherDark || [124, 34, 58];
    const antherBright = pal.antherBright || [236, 152, 86];

    if (species === "sunflower" || species === "daisy") {
      // 3D Convex Fibonacci Phyllotaxis Seed/Pollen Disc (local +Y is flower axis)
      const discR = species === "sunflower" ? 0.34 : 0.22;
      const domeH = species === "sunflower" ? 0.14 : 0.11;
      const nFlorets = species === "sunflower" ? 440 : 240;
      const goldenAng = 2.39996323;
      const ptsPerFloret = 9;
      const dPos = new Float32Array(nFlorets * ptsPerFloret * 3);
      const dCol = new Float32Array(nFlorets * ptsPerFloret * 3);
      const floretArea = (Math.PI * discR * discR * size * size) / (nFlorets * ptsPerFloret);

      for (let f = 0; f < nFlorets; f++) {
        const u = (f + 0.5) / nFlorets;
        const r = discR * Math.sqrt(u);
        const th = f * goldenAng;
        const cx = r * Math.cos(th);
        const cz = r * Math.sin(th);
        const cy = 0.04 + domeH * (1 - u * 0.82);
        // Pollen ring glow around u in [0.58..0.92]
        const pollenRing = Math.exp(-(((u - 0.76) / 0.16) ** 2));
        const coreCol = species === "sunflower"
          ? D.mixRgb([96, 42, 16], [255, 198, 56], 0.25 * u + 0.85 * pollenRing)
          : D.mixRgb([214, 138, 26], [255, 226, 98], 0.35 + 0.65 * (1 - u * 0.5));
        const flLight = (species === "sunflower" ? 1.55 : 1.85) * (0.65 + 0.85 * pollenRing) * floretArea * glow;

        for (let q = 0; q < ptsPerFloret; q++) {
          const qa = (q / ptsPerFloret) * D.TAU;
          const qr = q === 0 ? 0 : 0.011;
          const idx = (f * ptsPerFloret + q) * 3;
          dPos[idx] = cx + qr * Math.cos(qa);
          dPos[idx + 1] = cy + (q === 0 ? 0.008 : 0);
          dPos[idx + 2] = cz + qr * Math.sin(qa);
          dCol[idx] = coreCol[0] * flLight;
          dCol[idx + 1] = coreCol[1] * flLight;
          dCol[idx + 2] = coreCol[2] * flLight;
        }
      }
      linePosList.push(dPos);
      lineColorList.push(dCol);
    } else if (species === "orchid") {
      // 3D Sculpted Ruffled Trilobed Labellum Lip + Column at center
      const lipR = 32, lipC = 28;
      const lipGrid = new Float32Array(lipR * lipC * 3);
      const lipRawCol = new Float32Array(lipR * lipC * 3);
      for (let r = 0; r < lipR; r++) {
        const u = r / (lipR - 1);
        for (let c = 0; c < lipC; c++) {
          const v = -1 + (2 * c) / (lipC - 1);
          const av = Math.abs(v);
          const w = 0.24 * (0.35 + 0.85 * Math.sin(Math.PI * Math.pow(u, 0.75))) * (1 + 0.28 * Math.cos(Math.PI * 2.0 * v));
          const curl = 0.14 * Math.pow(av, 1.8) * (1 - 0.35 * u) + 0.05 * Math.sin(u * 9 + v * 4) * u;
          const idx = (r * lipC + c) * 3;
          lipGrid[idx] = v * w;
          lipGrid[idx + 1] = 0.06 + curl + 0.10 * u;
          lipGrid[idx + 2] = -0.05 - 0.36 * u; // projects forward/down (-Z / -local)
          const spot = Math.pow(0.5 + 0.5 * Math.cos(u * 26) * Math.cos(v * 18), 6) * D.smoothstep(0.65, 0.15, u);
          const rim = Math.max(D.smoothstep(0.84, 1.0, av), D.smoothstep(0.88, 1.0, u));
          let lc = D.mixRgb([238, 72, 158], [255, 214, 102], D.smoothstep(0.55, 0.08, u));
          lc = D.mixRgb(lc, [120, 18, 78], 0.75 * spot);
          lc = D.mixRgb(lc, [255, 236, 248], rim);
          const ll = 1.45 + 1.2 * rim;
          lipRawCol[idx] = lc[0] * ll;
          lipRawCol[idx + 1] = lc[1] * ll;
          lipRawCol[idx + 2] = lc[2] * ll;
        }
      }
      const lipArea = D.sheetArea(lipGrid, lipR, lipC);
      const lipCol = new Float32Array(lipR * lipC * 3);
      for (let i = 0; i < lipArea.length; i++) {
        const w = lipArea[i] * size * size * glow;
        lipCol[i * 3] = lipRawCol[i * 3] * w;
        lipCol[i * 3 + 1] = lipRawCol[i * 3 + 1] * w;
        lipCol[i * 3 + 2] = lipRawCol[i * 3 + 2] * w;
      }
      linePosList.push(lipGrid);
      lineColorList.push(lipCol);
    } else {
      // Stamens & Pistil / Pod (Lily, Rose, Tulip, Sakura, Lotus)
      const nStamens = species === "sakura" ? 18 : (species === "lotus" ? 20 : (species === "rose" ? 14 : 6));
      const reachBase = species === "lily" ? 0.70 : (species === "sakura" ? 0.42 : (species === "tulip" ? 0.36 : 0.24));
      const spreadBase = species === "lily" ? 0.24 : (species === "sakura" ? 0.26 : (species === "lotus" ? 0.22 : 0.14));

      for (let k = 0; k <= nStamens; k++) {
        const isPistil = k === nStamens;
        if (isPistil && (species === "rose" || species === "sakura")) continue;
        const ang = (D.TAU * (k + 0.5)) / nStamens + rng.uniform(-0.1, 0.1);
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const reach = isPistil ? reachBase * 1.18 : reachBase * rng.uniform(0.88, 1.08);
        const spread = isPistil ? 0.04 : spreadBase * rng.uniform(0.85, 1.15);
        const rStart = species === "lotus" && !isPistil ? 0.10 : 0.015;
        const p0 = [ca * rStart, 0.04, sa * rStart];
        const p1 = [ca * (rStart + spread * 0.25), 0.04 + reach * 0.4, sa * (rStart + spread * 0.25)];
        const p2 = [ca * (rStart + spread * 0.65), 0.04 + reach * 0.8, sa * (rStart + spread * 0.65)];
        const p3 = [ca * (rStart + spread), 0.04 + reach, sa * (rStart + spread)];

        const nP = species === "lily" ? 36 : 18;
        const path = D.bezier([p0, p1, p2, p3], nP);
        const rad = isPistil ? (species === "lotus" ? 0.055 : 0.016) : (species === "lily" ? 0.010 : 0.0065);
        const tb = D.buildTube(path, nP, rad, 8);
        const fCol = isPistil || species === "lotus" || species === "rose" ? [255, 224, 152] : [255, 232, 224];
        const lCol = new Float32Array(tb.pos.length);
        for (let i = 0; i < tb.area.length; i++) {
          const w = 2.2 * tb.area[i] * size * size * glow;
          lCol[i * 3] = fCol[0] * w;
          lCol[i * 3 + 1] = fCol[1] * w;
          lCol[i * 3 + 2] = fCol[2] * w;
        }
        linePosList.push(tb.pos);
        lineColorList.push(lCol);

        // Anther tip cap
        const tipX = p3[0], tipY = p3[1], tipZ = p3[2];
        const nDots = species === "lily" ? 96 : 24;
        const aPos = new Float32Array(nDots * 3);
        const aNrm = new Float32Array(nDots * 3);
        const aKind = new Uint8Array(nDots);
        aKind.fill(isPistil ? 5 : 4);
        const tipR = species === "lily" ? 0.036 : 0.018;
        for (let d = 0; d < nDots; d++) {
          const [nx, ny, nz] = D.normalize3(rng.normal(0, 1), rng.normal(0, 1), rng.normal(0, 1));
          aNrm[d * 3] = nx;
          aNrm[d * 3 + 1] = ny;
          aNrm[d * 3 + 2] = nz;
          aPos[d * 3] = tipX + nx * tipR;
          aPos[d * 3 + 1] = tipY + ny * tipR * 0.7;
          aPos[d * 3 + 2] = tipZ + nz * tipR;
        }
        antherPosList.push(aPos);
        antherNrmList.push(aNrm);
        antherKindList.push(aKind);
      }
    }

    const antherKindU8 = concatU8(antherKindList);
    const antherKindF32 = new Float32Array(antherKindU8.length);
    for (let i = 0; i < antherKindU8.length; i++) antherKindF32[i] = antherKindU8[i];

    return {
      species,
      profiles,
      profileCount: profiles.length,
      curveRowBase,
      delay,
      center,
      frame,
      nodMatT: D.transpose3(nodMat),
      size,
      shine,
      glow,
      antherDark,
      antherBright,
      count: totalPts,
      pAttr0,
      pAttr1,
      pColor,
      pKind,
      pStep,
      pCosPhi,
      pSinPhi,
      pAcross,
      pLift,
      pArea,
      linePos: concatF32(linePosList),
      lineColor: concatF32(lineColorList),
      antherPos: concatF32(antherPosList),
      antherNrm: concatF32(antherNrmList),
      antherKind: antherKindF32,
    };
  }

  // --- 3D Parametric Surface Helpers (Area-Weighted Physical Light Splats) ---

  function buildEllipsoidSurface(D, opts) {
    const {
      center = [0, 0, 0],
      radii = [0.2, 0.2, 0.2],
      rotMat = [1, 0, 0, 0, 1, 0, 0, 0, 1],
      rows = 56,
      cols = 64,
      deform = null,
      colorFn,
      sway = 0.0,
      furCount = 0,
      furLen = 0.022,
      furCol = [245, 195, 145],
      rng = null,
    } = opts;

    const total = rows * cols;
    const grid = new Float32Array(total * 3);
    const rawCol = new Float32Array(total * 3);
    const swArr = new Float32Array(total);
    const lightDir = D.normalize3(-0.32, 0.58, 0.75);

    for (let r = 0; r < rows; r++) {
      const u = r / (rows - 1);
      const theta = Math.PI * u;
      const st = Math.sin(theta);
      const ct = Math.cos(theta);
      for (let c = 0; c < cols; c++) {
        const v = c / (cols - 1);
        const phi = D.TAU * v;
        const ux = st * Math.cos(phi);
        const uy = ct;
        const uz = st * Math.sin(phi);

        let lx = ux * radii[0];
        let ly = uy * radii[1];
        let lz = uz * radii[2];
        if (deform) {
          const d = deform(u, v, ux, uy, uz, lx, ly, lz);
          lx = d[0];
          ly = d[1];
          lz = d[2];
        }

        const wp = D.matMulColVec(rotMat, [lx, ly, lz]);
        const wn = D.normalize3(
          rotMat[0] * (ux / radii[0]) + rotMat[1] * (uy / radii[1]) + rotMat[2] * (uz / radii[2]),
          rotMat[3] * (ux / radii[0]) + rotMat[4] * (uy / radii[1]) + rotMat[5] * (uz / radii[2]),
          rotMat[6] * (ux / radii[0]) + rotMat[7] * (uy / radii[1]) + rotMat[8] * (uz / radii[2])
        );

        const idx = r * cols + c;
        grid[idx * 3] = center[0] + wp[0];
        grid[idx * 3 + 1] = center[1] + wp[1];
        grid[idx * 3 + 2] = center[2] + wp[2];

        const ndl = Math.max(0, wn[0] * lightDir[0] + wn[1] * lightDir[1] + wn[2] * lightDir[2]);
        const rim = Math.pow(1 - Math.min(1, Math.abs(wn[2])), 2.1);
        const rgb = colorFn(u, v, ux, uy, uz, ndl, rim, wn);
        rawCol[idx * 3] = rgb[0];
        rawCol[idx * 3 + 1] = rgb[1];
        rawCol[idx * 3 + 2] = rgb[2];
        swArr[idx] = sway;
      }
    }

    const area = D.sheetArea(grid, rows, cols);
    const paint = new Float32Array(total * 3);
    for (let i = 0; i < total; i++) {
      paint[i * 3] = rawCol[i * 3] * area[i];
      paint[i * 3 + 1] = rawCol[i * 3 + 1] * area[i];
      paint[i * 3 + 2] = rawCol[i * 3 + 2] * area[i];
    }

    if (furCount > 0 && rng) {
      const stepsPerFur = 5;
      const fPos = new Float32Array(furCount * stepsPerFur * 3);
      const fPaint = new Float32Array(furCount * stepsPerFur * 3);
      const fSway = new Float32Array(furCount * stepsPerFur);
      let cursor = 0;
      for (let f = 0; f < furCount; f++) {
        const pick = rng.int(0, total);
        const px = grid[pick * 3], py = grid[pick * 3 + 1], pz = grid[pick * 3 + 2];
        const dx = px - center[0], dy = py - center[1], dz = pz - center[2];
        const [nx, ny, nz] = D.normalize3(dx, dy, dz);
        // Emphasize silhouette edge wisps
        const sil = 0.4 + 0.9 * Math.pow(1 - Math.min(1, Math.abs(nz)), 1.5);
        const tx = -ny * 0.35 + rng.normal(0, 0.25);
        const ty = nx * 0.35 - 0.25 + rng.normal(0, 0.25);
        const w = 0.000042 * sil;
        for (let s = 0; s < stepsPerFur; s++) {
          const t = (s + 1) / stepsPerFur;
          fPos[cursor * 3] = px + (nx * 0.75 + tx * 0.4) * furLen * t;
          fPos[cursor * 3 + 1] = py + (ny * 0.75 + ty * 0.4) * furLen * t;
          fPos[cursor * 3 + 2] = pz + nz * furLen * 0.5 * t;
          const fade = (1 - t * 0.65) * w;
          fPaint[cursor * 3] = furCol[0] * fade;
          fPaint[cursor * 3 + 1] = furCol[1] * fade;
          fPaint[cursor * 3 + 2] = furCol[2] * fade;
          fSway[cursor] = sway + 0.12 * t;
          cursor++;
        }
      }
      return {
        pos: concatF32([grid, fPos]),
        paint: concatF32([paint, fPaint]),
        sway: concatF32([swArr, fSway]),
      };
    }

    return { pos: grid, paint, sway: swArr };
  }

  function buildStemAndLeafBundle(D, stems, leaves, rootXY, worldSpanY, rng, opts = {}) {
    const posList = [];
    const paintList = [];
    const swayList = [];
    const stemCol = opts.stemColor || [182, 226, 156];
    const stemLight = opts.stemLight || 0.48;
    const leafCol = opts.leafColor || [154, 212, 142];
    const leafRim = opts.leafRim || [234, 255, 220];
    const leafLight = opts.leafLight || 0.58;
    const thorns = !!opts.thorns;

    const allStems = stems.map(([pts, r]) => [pts.slice(), r]);
    if (worldSpanY > 1.90 && opts.extendPortrait !== false) {
      const bottomY = D.ORIGIN_Y + worldSpanY * 0.5 + 0.08;
      if (bottomY > 1.88) {
        for (const [pts, r] of stems) {
          const last = pts[pts.length - 1];
          if (last[1] < 1.65) continue;
          const extPts = [
            [last[0], last[1] - 0.02],
            [last[0] + (last[0] - rootXY[0]) * 0.1, last[1] + (bottomY - last[1]) * 0.33],
            [rootXY[0] + (last[0] - rootXY[0]) * 0.55, last[1] + (bottomY - last[1]) * 0.67],
            [rootXY[0] + (last[0] - rootXY[0]) * 0.4, bottomY],
          ];
          allStems.push([extPts, r]);
        }
      }
    }

    for (const [pts, radius] of allStems) {
      const isExt = pts[0][1] > 1.72;
      const n = isExt ? 140 : 180;
      const around = 18;
      const path = D.bezier(pts.map((p) => D.world(p[0], p[1], p[2] !== undefined ? p[2] : -0.04)), n);
      const tb = D.buildTube(path, n, radius, around);
      const count = tb.area.length;
      const paint = new Float32Array(count * 3);
      const sw = new Float32Array(count);
      for (let i = 0; i < n; i++) {
        const u = 1 - i / (n - 1);
        for (let j = 0; j < around; j++) {
          const idx = i * around + j;
          const sc = tb.area[idx] * stemLight;
          paint[idx * 3] = stemCol[0] * sc;
          paint[idx * 3 + 1] = stemCol[1] * sc;
          paint[idx * 3 + 2] = stemCol[2] * sc;
          sw[idx] = isExt ? 0.02 * u : 0.22 * u;
        }
      }
      posList.push(tb.pos);
      paintList.push(paint);
      swayList.push(sw);

      if (thorns && !isExt) {
        for (let th = 0; th < 5; th++) {
          const ti = Math.floor(((th + 0.6) / 6) * (n - 1));
          const sideSign = th % 2 === 0 ? 1 : -1;
          const bx = path[ti * 3], by = path[ti * 3 + 1], bz = path[ti * 3 + 2];
          const tPath = D.bezier([
            [bx, by, bz],
            [bx + sideSign * 0.012, by + 0.004, bz],
            [bx + sideSign * 0.022, by + 0.008, bz],
            [bx + sideSign * 0.028, by + 0.014, bz],
          ], 10);
          const rArr = new Float32Array(10);
          for (let k = 0; k < 10; k++) rArr[k] = radius * 0.7 * (1 - k / 10);
          const tTb = D.buildTube(tPath, 10, rArr, 8);
          const tPaint = new Float32Array(tTb.area.length * 3);
          const tSw = new Float32Array(tTb.area.length);
          for (let k = 0; k < tTb.area.length; k++) {
            const sc = tTb.area[k] * stemLight * 1.3;
            tPaint[k * 3] = 220 * sc;
            tPaint[k * 3 + 1] = 180 * sc;
            tPaint[k * 3 + 2] = 150 * sc;
            tSw[k] = 0.12;
          }
          posList.push(tTb.pos);
          paintList.push(tPaint);
          swayList.push(tSw);
        }
      }
    }

    for (const [pts, width, twist, depth] of leaves) {
      const n = 110;
      const m = 14;
      const path = D.bezier(pts.map(([x, y]) => D.world(x, y, depth || 0.02)), n);
      const grad = D.gradientPath(path, n);
      const grid = new Float32Array(n * m * 3);
      const col = new Float32Array(n * m * 3);
      const sw = new Float32Array(n * m);
      for (let i = 0; i < n; i++) {
        const s = i / (n - 1);
        const [tx, ty, tz] = D.normalize3(grad[i * 3], grad[i * 3 + 1], grad[i * 3 + 2]);
        const s0c = D.cross3([tx, ty, tz], [0, 0, 1]);
        const side0 = D.normalize3(s0c[0], s0c[1], s0c[2]);
        const norm0 = D.cross3([tx, ty, tz], side0);
        const turn = ((twist * Math.PI) / 180) * s;
        const ct = Math.cos(turn), st = Math.sin(turn);
        const side = [ct * side0[0] + st * norm0[0], ct * side0[1] + st * norm0[1], ct * side0[2] + st * norm0[2]];
        const normal = [ct * norm0[0] - st * side0[0], ct * norm0[1] - st * side0[1], ct * norm0[2] - st * side0[2]];
        const serrate = thorns ? 1 + 0.08 * Math.sin(s * 38) : 1;
        const half = width * serrate * Math.pow(Math.max(Math.sin(Math.PI * Math.pow(s, 0.78)), 0), 0.7);
        for (let j = 0; j < m; j++) {
          const v = -1 + (2 * j) / (m - 1);
          const across = v * half;
          const fold = (opts.leafFold || 0.25) * Math.abs(across);
          const idx = i * m + j;
          grid[idx * 3] = path[i * 3] + across * side[0] + fold * normal[0];
          grid[idx * 3 + 1] = path[i * 3 + 1] + across * side[1] + fold * normal[1];
          grid[idx * 3 + 2] = path[i * 3 + 2] + across * side[2] + fold * normal[2];
          const rim = D.smoothstep(0.70, 1.0, Math.abs(v));
          const mid = Math.exp(-((v / 0.12) ** 2));
          const lc = D.mixRgb(leafCol, leafRim, rim);
          const ll = leafLight * (1 + 1.55 * rim + 0.55 * mid);
          col[idx * 3] = lc[0] * ll;
          col[idx * 3 + 1] = lc[1] * ll;
          col[idx * 3 + 2] = lc[2] * ll;
          sw[idx] = s * 0.55;
        }
      }
      const area = D.sheetArea(grid, n, m);
      const paint = new Float32Array(n * m * 3);
      for (let i = 0; i < area.length; i++) {
        paint[i * 3] = col[i * 3] * area[i];
        paint[i * 3 + 1] = col[i * 3 + 1] * area[i];
        paint[i * 3 + 2] = col[i * 3 + 2] * area[i];
      }
      posList.push(grid);
      paintList.push(paint);
      swayList.push(sw);
    }

    // Luminous silk aura fibers rising from root toward blooms
    const nFibers = opts.fibers !== undefined ? opts.fibers : 85;
    const targets = opts.fiberTargets || [[0.52, 0.68], [0.34, 1.05], [0.70, 1.05], [0.22, 0.85], [0.82, 0.85]];
    const fCols = opts.fiberColors || [[214, 240, 180], [255, 236, 202], [255, 196, 216]];
    for (let f = 0; f < nFibers; f++) {
      const n = 160;
      const tb = targets[f % targets.length];
      const tgt = [tb[0] + rng.normal(0, 0.045), tb[1] + rng.normal(0, 0.045)];
      const rt = [rootXY[0] + rng.normal(0, 0.02), rootXY[1]];
      const dep = rng.uniform(-0.06, 0.06);
      const path = D.bezier([
        D.world(rt[0], rt[1], dep),
        D.world(rt[0] + rng.normal(0, 0.05), rt[1] - rng.uniform(0.22, 0.45), dep),
        D.world(tgt[0] + rng.normal(0, 0.09), tgt[1] + rng.uniform(0.08, 0.28), dep),
        D.world(tgt[0], tgt[1], dep),
      ], n);
      const grad = D.gradientPath(path, n);
      const amp = rng.uniform(0.008, 0.03);
      const freq = rng.uniform(1.0, 2.4);
      const ph = rng.uniform(0, D.TAU);
      for (let j = 0; j < n; j++) {
        const u = j / (n - 1);
        const [tx, ty] = D.normalize3(grad[j * 3], grad[j * 3 + 1], grad[j * 3 + 2]);
        const w = amp * Math.sin(D.TAU * freq * u + ph) * Math.sin(Math.PI * u);
        path[j * 3] += -ty * w;
        path[j * 3 + 1] += tx * w;
      }
      const grad2 = D.gradientPath(path, n);
      const paint = new Float32Array(n * 3);
      const sw = new Float32Array(n);
      const str = 1.05 * Math.pow(rng.uniform(0.18, 1.0), 1.6);
      const fc = fCols[f % fCols.length];
      for (let j = 0; j < n; j++) {
        const u = j / (n - 1);
        const seg = Math.hypot(grad2[j * 3], grad2[j * 3 + 1], grad2[j * 3 + 2]) * 0.0045;
        const w = str * D.smoothstep(1, 0.72, u) * D.smoothstep(0, 0.1, u) * seg;
        paint[j * 3] = fc[0] * w;
        paint[j * 3 + 1] = fc[1] * w;
        paint[j * 3 + 2] = fc[2] * w;
        sw[j] = u * 0.75;
      }
      posList.push(path);
      paintList.push(paint);
      swayList.push(sw);
    }

    const pos = concatF32(posList);
    const paint = concatF32(paintList);
    const sway = concatF32(swayList);
    return { pos, paint, sway, count: sway.length };
  }

  // Sculpted 3D Double-Looped Silk Ribbon Bow & Tails
  function buildSilkBow3D(D, center, scale, colMain, colRim) {
    const posList = [], paintList = [], swayList = [];

    function addRibbonSheet(ctrlPts, width, rows, cols, swayAmt) {
      const path = D.bezier(ctrlPts, rows);
      const grad = D.gradientPath(path, rows);
      const grid = new Float32Array(rows * cols * 3);
      const raw = new Float32Array(rows * cols * 3);
      const sw = new Float32Array(rows * cols);
      for (let i = 0; i < rows; i++) {
        const u = i / (rows - 1);
        const [tx, ty, tz] = D.normalize3(grad[i * 3], grad[i * 3 + 1], grad[i * 3 + 2]);
        const sc = D.cross3([tx, ty, tz], [0, 0, 1]);
        let side = D.normalize3(sc[0], sc[1], sc[2]);
        if (Math.hypot(side[0], side[1], side[2]) < 0.1) side = [1, 0, 0];
        const nrm = D.cross3([tx, ty, tz], side);
        const pinch = 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, u * 1.15));
        for (let j = 0; j < cols; j++) {
          const v = -1 + (2 * j) / (cols - 1);
          const w = width * scale * pinch;
          const arch = 0.22 * w * (1 - v * v);
          const idx = i * cols + j;
          grid[idx * 3] = path[i * 3] + side[0] * v * w + nrm[0] * arch;
          grid[idx * 3 + 1] = path[i * 3 + 1] + side[1] * v * w + nrm[1] * arch;
          grid[idx * 3 + 2] = path[i * 3 + 2] + side[2] * v * w + nrm[2] * arch;
          const rim = D.smoothstep(0.72, 1.0, Math.abs(v));
          const sheen = Math.exp(-(((u - 0.48) / 0.22) ** 2));
          const c = D.mixRgb(colMain, colRim, Math.max(rim, 0.55 * sheen));
          const l = 0.72 + 1.15 * rim + 0.65 * sheen;
          raw[idx * 3] = c[0] * l;
          raw[idx * 3 + 1] = c[1] * l;
          raw[idx * 3 + 2] = c[2] * l;
          sw[idx] = swayAmt * u;
        }
      }
      const area = D.sheetArea(grid, rows, cols);
      const paint = new Float32Array(rows * cols * 3);
      for (let i = 0; i < area.length; i++) {
        paint[i * 3] = raw[i * 3] * area[i];
        paint[i * 3 + 1] = raw[i * 3 + 1] * area[i];
        paint[i * 3 + 2] = raw[i * 3 + 2] * area[i];
      }
      posList.push(grid);
      paintList.push(paint);
      swayList.push(sw);
    }

    const [cx, cy, cz] = center;
    const s = scale;
    // Left & right bow loops
    addRibbonSheet([
      [cx, cy, cz],
      [cx - 0.16 * s, cy + 0.11 * s, cz + 0.05 * s],
      [cx - 0.18 * s, cy - 0.09 * s, cz + 0.04 * s],
      [cx - 0.01 * s, cy - 0.01 * s, cz + 0.01 * s],
    ], 0.052, 68, 16, 0.12);
    addRibbonSheet([
      [cx, cy, cz],
      [cx + 0.16 * s, cy + 0.11 * s, cz + 0.05 * s],
      [cx + 0.18 * s, cy - 0.09 * s, cz + 0.04 * s],
      [cx + 0.01 * s, cy - 0.01 * s, cz + 0.01 * s],
    ], 0.052, 68, 16, 0.12);
    // Flowing left & right tails
    addRibbonSheet([
      [cx - 0.01 * s, cy - 0.01 * s, cz + 0.02 * s],
      [cx - 0.09 * s, cy - 0.12 * s, cz + 0.05 * s],
      [cx - 0.15 * s, cy - 0.25 * s, cz + 0.02 * s],
      [cx - 0.11 * s, cy - 0.38 * s, cz + 0.04 * s],
    ], 0.040, 72, 14, 0.45);
    addRibbonSheet([
      [cx + 0.01 * s, cy - 0.01 * s, cz + 0.02 * s],
      [cx + 0.09 * s, cy - 0.12 * s, cz + 0.05 * s],
      [cx + 0.16 * s, cy - 0.24 * s, cz + 0.02 * s],
      [cx + 0.13 * s, cy - 0.37 * s, cz + 0.04 * s],
    ], 0.040, 72, 14, 0.45);

    // Center knot pillow
    const knot = buildEllipsoidSurface(D, {
      center: [cx, cy, cz + 0.03 * s],
      radii: [0.032 * s, 0.028 * s, 0.026 * s],
      rows: 20,
      cols: 24,
      colorFn: (u, v, ux, uy, uz, ndl, rim) => {
        const c = D.mixRgb(colMain, colRim, 0.35 + 0.65 * rim);
        const l = 0.85 + 0.95 * ndl + 0.9 * rim;
        return [c[0] * l, c[1] * l, c[2] * l];
      },
    });
    posList.push(knot.pos);
    paintList.push(knot.paint);
    swayList.push(knot.sway);

    const sway = concatF32(swayList);
    return { pos: concatF32(posList), paint: concatF32(paintList), sway, count: sway.length };
  }

  // Starry Baby's Breath (Gypsophila) Floret Sprays
  function buildBabysBreath(D, centers, countPerCluster, rng, col = [255, 240, 248]) {
    const posList = [], paintList = [], swayList = [];
    for (const c of centers) {
      const cw = D.world(c[0], c[1], c[2] || 0);
      for (let i = 0; i < countPerCluster; i++) {
        const fx = cw[0] + rng.normal(0, 0.065);
        const fy = cw[1] + rng.normal(0, 0.055);
        const fz = cw[2] + rng.normal(0, 0.055);
        // Tiny 5-dot starry floret
        const pts = 10;
        const p = new Float32Array(pts * 3);
        const pa = new Float32Array(pts * 3);
        const sw = new Float32Array(pts);
        for (let k = 0; k < pts; k++) {
          const a = (k / pts) * D.TAU;
          const r = k % 2 === 0 ? 0.013 : 0.005;
          p[k * 3] = fx + r * Math.cos(a);
          p[k * 3 + 1] = fy + r * Math.sin(a);
          p[k * 3 + 2] = fz;
          const w = 0.000095;
          pa[k * 3] = col[0] * w;
          pa[k * 3 + 1] = col[1] * w;
          pa[k * 3 + 2] = col[2] * w;
          sw[k] = 0.35;
        }
        posList.push(p);
        paintList.push(pa);
        swayList.push(sw);
      }
    }
    const sway = concatF32(swayList);
    return { pos: concatF32(posList), paint: concatF32(paintList), sway, count: sway.length };
  }

  // Computes smooth 2D aura density texture from arbitrary flowers + staticParts + corner peonies
  function buildSceneAura(D, flowers, staticParts, peonyScene, worldSpanX, worldSpanY) {
    const aRows = 120;
    const aCols = Math.max(80, Math.round(aRows * (worldSpanX / worldSpanY)));
    const grid = new Float32Array(aRows * aCols);
    const tmp = new Float32Array(aRows * aCols);
    const halfX = worldSpanX * 0.5;
    const halfY = worldSpanY * 0.5;
    const stride = D.CURVE_STEPS + 1;

    for (const fl of flowers) {
      const ref = new Float32Array(fl.profileCount * stride * 4);
      computeFlowerCurves(1.0, fl.profiles, D.CURVE_STEPS, ref, 0);
      const f = fl.frame;
      for (let i = 0; i < fl.count; i += 6) {
        const key = (fl.pKind[i] * stride + fl.pStep[i]) * 4;
        const sn = ref[key], cs = ref[key + 1], rad = ref[key + 2], h = ref[key + 3];
        const radial = rad - fl.pLift[i] * cs;
        const height = h + fl.pLift[i] * sn;
        const lx = (radial * fl.pCosPhi[i] - fl.pAcross[i] * fl.pSinPhi[i]) * fl.size;
        const ly = height * fl.size;
        const lz = (radial * fl.pSinPhi[i] + fl.pAcross[i] * fl.pCosPhi[i]) * fl.size;
        const wx = lx * f[0] + ly * f[3] + lz * f[6] + fl.center[0];
        const wy = lx * f[1] + ly * f[4] + lz * f[7] + fl.center[1];
        const col = Math.floor(((wx + halfX) / worldSpanX) * aCols);
        const row = Math.floor(((wy + halfY) / worldSpanY) * aRows);
        if (col >= 0 && col < aCols && row >= 0 && row < aRows) {
          grid[row * aCols + col] += fl.pArea[i] * 6.0;
        }
      }
    }

    for (const sp of staticParts) {
      if (sp.skipAura) continue;
      const ox = sp.base ? sp.base[0] : 0;
      const oy = sp.base ? sp.base[1] : 0;
      const step = Math.max(4, Math.floor(sp.count / 6000));
      for (let i = 0; i < sp.count; i += step) {
        const wx = sp.pos[i * 3] + ox;
        const wy = sp.pos[i * 3 + 1] + oy;
        const col = Math.floor(((wx + halfX) / worldSpanX) * aCols);
        const row = Math.floor(((wy + halfY) / worldSpanY) * aRows);
        if (col >= 0 && col < aCols && row >= 0 && row < aRows) {
          grid[row * aCols + col] += 0.00025 * step;
        }
      }
    }

    if (peonyScene && peonyScene.peonies) {
      for (const pe of peonyScene.peonies) {
        const col = Math.floor(((pe.center[0] + halfX) / worldSpanX) * aCols);
        const row = Math.floor(((pe.center[1] + halfY) / worldSpanY) * aRows);
        if (col >= 0 && col < aCols && row >= 0 && row < aRows) {
          grid[row * aCols + col] += 0.085;
        }
      }
    }

    const reach = Math.max(2, Math.round((0.13 / worldSpanX) * aCols));
    D.cpuBoxBlur(grid, tmp, aRows, aCols, reach);
    D.cpuBoxBlur(grid, tmp, aRows, aCols, reach);

    const sorted = Float32Array.from(grid).sort();
    const p995 = Math.max(1e-6, sorted[Math.floor(sorted.length * 0.995)]);
    const out = new Uint8Array(aRows * aCols * 4);
    for (let i = 0; i < grid.length; i++) {
      const val = Math.round(Math.sqrt(D.clamp(grid[i] / p995, 0, 1)) * 255);
      out[i * 4] = val;
      out[i * 4 + 1] = val;
      out[i * 4 + 2] = val;
      out[i * 4 + 3] = 255;
    }
    return { width: aCols, height: aRows, data: out };
  }

  // --- Individual Scene Builders ---

  function buildSceneGeometry(sceneId, worldSpanY) {
    const D = window.LiliesData;
    const meta = getSceneMeta(sceneId);
    const rng = D.makeRng(D.SEED + 101);
    const flowers = [];
    const staticParts = [];
    let curveRows = 0;
    let pivot = D.world(0.54, 1.82, 0);
    const extraFloatingSparkles = [];

    function addFlower(spec) {
      const fl = buildCustomFlower(D, spec, curveRows, rng);
      curveRows += fl.profileCount;
      flowers.push(fl);
      return fl;
    }

    if (sceneId === "grand-bouquet") {
      pivot = D.world(0.51, 1.84, 0);
      // 7-flower wrapped dome bouquet (Roses + Lilies + Tulips)
      const rosePal = { main: [246, 72, 136], deep: [178, 18, 78], rim: [255, 226, 238], throat: [255, 198, 178], light: 0.54 };
      const tulipPal = { main: [252, 118, 166], deep: [204, 44, 112], rim: [255, 236, 244], throat: [255, 224, 168], light: 0.52 };
      addFlower({ species: "lily", x: 0.50, y: 0.54, z: 0.04, axis: [0.02, 0.65, 0.76], size: 0.33, spin: 10, delay: 0.0, shine: 0.78 });
      addFlower({ species: "rose", x: 0.35, y: 0.78, z: 0.10, axis: [-0.34, 0.52, 0.78], size: 0.25, spin: 20, delay: 0.25, palette: rosePal });
      addFlower({ species: "rose", x: 0.65, y: 0.80, z: 0.10, axis: [0.34, 0.52, 0.78], size: 0.25, spin: -18, delay: 0.35, palette: rosePal });
      addFlower({ species: "lily", x: 0.45, y: 0.96, z: 0.14, axis: [-0.14, 0.44, 0.88], size: 0.30, spin: 28, delay: 0.45, shine: 0.76 });
      addFlower({ species: "tulip", x: 0.24, y: 0.98, z: 0.05, axis: [-0.52, 0.58, 0.62], size: 0.23, spin: 14, delay: 0.55, palette: tulipPal });
      addFlower({ species: "tulip", x: 0.73, y: 1.00, z: 0.05, axis: [0.52, 0.58, 0.62], size: 0.23, spin: -12, delay: 0.65, palette: tulipPal });
      addFlower({ species: "rose", x: 0.58, y: 1.06, z: 0.16, axis: [0.22, 0.42, 0.88], size: 0.23, spin: 40, delay: 0.50, palette: rosePal });

      // Pleated translucent florist wrapping paper cone & upper collar
      const wRows = 76, wCols = 84;
      const wGrid = new Float32Array(wRows * wCols * 3);
      const wRaw = new Float32Array(wRows * wCols * 3);
      const wSw = new Float32Array(wRows * wCols);
      for (let r = 0; r < wRows; r++) {
        const u = r / (wRows - 1); // 0 = waist/base, 1 = wide upper paper collar
        const wy = -0.76 + u * 0.92;
        const rad = 0.050 + 0.34 * Math.pow(u, 0.88);
        for (let c = 0; c < wCols; c++) {
          const v = c / (wCols - 1);
          const ang = D.TAU * v;
          // Layered pleated florist paper folds + front V-cut opening
          const frontCut = Math.exp(-(((Math.sin(ang) - 0.85) / 0.48) ** 2));
          const pleat = 0.022 * Math.sin(ang * 9 + u * 2.2) * u;
          const localY = wy - 0.22 * frontCut * u + 0.032 * Math.cos(ang * 5) * u;
          const rr = rad + pleat;
          const idx = r * wCols + c;
          wGrid[idx * 3] = rr * Math.cos(ang) - 0.02;
          wGrid[idx * 3 + 1] = localY;
          wGrid[idx * 3 + 2] = rr * Math.sin(ang) * 0.72 - 0.02;
          const topEdge = D.smoothstep(0.90, 1.0, u);
          const foldCrease = Math.pow(0.5 + 0.5 * Math.cos(ang * 9 + u * 2.2), 8) * u;
          const pc = D.mixRgb([184, 68, 122], [255, 220, 236], Math.max(topEdge, 0.6 * foldCrease));
          const pl = 0.15 + 0.78 * topEdge + 0.36 * foldCrease;
          wRaw[idx * 3] = pc[0] * pl;
          wRaw[idx * 3 + 1] = pc[1] * pl;
          wRaw[idx * 3 + 2] = pc[2] * pl;
          wSw[idx] = 0.14 * u;
        }
      }
      const wArea = D.sheetArea(wGrid, wRows, wCols);
      const wPaint = new Float32Array(wRows * wCols * 3);
      for (let i = 0; i < wArea.length; i++) {
        wPaint[i * 3] = wRaw[i * 3] * wArea[i];
        wPaint[i * 3 + 1] = wRaw[i * 3 + 1] * wArea[i];
        wPaint[i * 3 + 2] = wRaw[i * 3 + 2] * wArea[i];
      }
      staticParts.push({ pos: wGrid, paint: wPaint, sway: wSw, count: wArea.length, groupIdx: 1.0, swayAmp: 0.01 });

      // Silk bow at bouquet waist + stems peeking below + baby's breath
      const bow = buildSilkBow3D(D, [0.0, -0.44, 0.12], 1.15, [246, 96, 162], [255, 232, 244]);
      staticParts.push({ ...bow, groupIdx: 1.0, swayAmp: 0.014 });

      const bb = buildBabysBreath(D, [[0.38, 0.60, 0.06], [0.66, 0.60, 0.06], [0.24, 0.84, 0.08], [0.80, 0.84, 0.08], [0.52, 0.72, 0.16]], 14, rng);
      staticParts.push({ ...bb, groupIdx: 3.0, swayAmp: 0.018 });

      const stems = [
        [[[0.52, 0.56], [0.52, 1.05], [0.52, 1.48], [0.52, 1.84]], 0.010],
        [[[0.36, 0.82], [0.44, 1.18], [0.49, 1.52], [0.50, 1.84]], 0.009],
        [[[0.68, 0.82], [0.60, 1.18], [0.55, 1.52], [0.54, 1.84]], 0.009],
      ];
      const leaves = [
        [[[0.32, 0.88], [0.20, 0.76], [0.12, 0.66], [0.06, 0.58]], 0.032, 42, -0.02],
        [[[0.72, 0.88], [0.84, 0.76], [0.92, 0.66], [0.98, 0.58]], 0.032, -42, -0.02],
      ];
      const gr = buildStemAndLeafBundle(D, stems, leaves, [0.52, 1.84], worldSpanY, rng, { fibers: 65 });
      staticParts.push({ ...gr, groupIdx: 2.0, swayAmp: 0.012 });

    } else if (sceneId === "roses") {
      pivot = D.world(0.52, 1.84, 0);
      const palA = { main: [236, 38, 82], deep: [148, 10, 42], rim: [255, 198, 214], throat: [255, 150, 128], mid: [252, 112, 146], light: 0.58, rimLight: 1.08 };
      const palB = { main: [244, 54, 98], deep: [164, 14, 52], rim: [255, 210, 224], throat: [255, 168, 142], mid: [255, 128, 160], light: 0.56, rimLight: 1.05 };
      addFlower({ species: "rose", x: 0.51, y: 0.58, z: 0.04, axis: [0.04, 0.68, 0.73], size: 0.35, spin: 12, delay: 0.0, palette: palA });
      addFlower({ species: "rose", x: 0.30, y: 0.98, z: 0.08, axis: [-0.42, 0.56, 0.71], size: 0.31, spin: 34, delay: 0.45, palette: palB });
      addFlower({ species: "rose", x: 0.68, y: 1.08, z: 0.06, axis: [0.38, 0.58, 0.72], size: 0.28, spin: -24, delay: 0.75, palette: palA });

      // Two tight spiral rosebuds
      for (const [bx, by, ax, ay] of [[0.69, 0.68, 0.32, 0.92], [0.34, 1.32, -0.35, 0.90]]) {
        const bRot = D.flowerFrame([ax, ay, 0.22], 0);
        const bud = buildEllipsoidSurface(D, {
          center: D.world(bx, by, 0.02),
          radii: [0.058, 0.115, 0.058],
          rotMat: D.transpose3(bRot),
          rows: 38,
          cols: 40,
          deform: (u, v, ux, uy, uz, lx, ly, lz) => {
            const taper = u < 0.5 ? Math.pow(Math.sin(Math.PI * u), 0.65) : 1;
            const spiral = 1 + 0.08 * Math.cos(D.TAU * 3 * v + u * 8);
            return [lx * taper * spiral, ly, lz * taper * spiral];
          },
          colorFn: (u, v, ux, uy, uz, ndl, rim) => {
            const seam = Math.pow(0.5 + 0.5 * Math.cos(D.TAU * 3 * v + u * 7), 10);
            const isCalyx = u > 0.76;
            const base = isCalyx ? [142, 206, 126] : D.mixRgb([172, 18, 56], [255, 196, 212], Math.max(rim, 0.7 * seam));
            const l = 0.55 + 0.75 * ndl + 0.95 * rim + 0.65 * seam;
            return [base[0] * l, base[1] * l, base[2] * l];
          },
          sway: 0.22,
        });
        staticParts.push({ ...bud, groupIdx: 1.0, swayAmp: 0.015 });
      }

      const stems = [
        [[[0.53, 0.64], [0.55, 1.02], [0.55, 1.44], [0.54, 1.84]], 0.010],
        [[[0.31, 1.04], [0.40, 1.32], [0.49, 1.58], [0.52, 1.84]], 0.009],
        [[[0.73, 1.13], [0.66, 1.38], [0.59, 1.62], [0.56, 1.84]], 0.009],
        [[[0.71, 0.74], [0.65, 1.05], [0.58, 1.42], [0.55, 1.84]], 0.007],
        [[[0.35, 1.36], [0.43, 1.52], [0.49, 1.68], [0.53, 1.84]], 0.007],
      ];
      const leaves = [
        [[[0.54, 0.90], [0.68, 0.82], [0.80, 0.76], [0.90, 0.70]], 0.036, 45, -0.02],
        [[[0.42, 1.22], [0.28, 1.14], [0.18, 1.06], [0.10, 0.98]], 0.034, -40, 0.02],
        [[[0.63, 1.36], [0.76, 1.28], [0.86, 1.20], [0.94, 1.12]], 0.032, 35, 0.02],
        [[[0.50, 1.52], [0.36, 1.46], [0.24, 1.40], [0.16, 1.32]], 0.028, -32, 0.03],
      ];
      const gr = buildStemAndLeafBundle(D, stems, leaves, [0.54, 1.84], worldSpanY, rng, { thorns: true });
      staticParts.push({ ...gr, groupIdx: 2.0, swayAmp: 0.015 });

    } else if (sceneId === "tulips") {
      pivot = D.world(0.52, 1.84, 0);
      const tPal1 = { main: [250, 96, 152], deep: [204, 34, 96], rim: [255, 228, 238], throat: [255, 218, 136], light: 0.56 };
      const tPal2 = { main: [255, 132, 146], deep: [218, 56, 98], rim: [255, 238, 232], throat: [255, 226, 148], light: 0.56 };
      addFlower({ species: "tulip", x: 0.52, y: 0.54, z: 0.03, axis: [0.02, 0.88, 0.48], size: 0.36, spin: 8, delay: 0.0, palette: tPal1 });
      addFlower({ species: "tulip", x: 0.33, y: 0.78, z: 0.06, axis: [-0.28, 0.84, 0.46], size: 0.34, spin: 24, delay: 0.3, palette: tPal2 });
      addFlower({ species: "tulip", x: 0.71, y: 0.82, z: 0.05, axis: [0.28, 0.84, 0.46], size: 0.34, spin: -18, delay: 0.45, palette: tPal1 });
      addFlower({ species: "tulip", x: 0.21, y: 1.08, z: 0.02, axis: [-0.46, 0.76, 0.45], size: 0.31, spin: 35, delay: 0.65, palette: tPal1 });
      addFlower({ species: "tulip", x: 0.81, y: 1.12, z: 0.02, axis: [0.44, 0.76, 0.46], size: 0.31, spin: -30, delay: 0.80, palette: tPal2 });

      const stems = [
        [[[0.52, 0.60], [0.52, 1.02], [0.52, 1.44], [0.52, 1.84]], 0.011],
        [[[0.34, 0.84], [0.40, 1.18], [0.47, 1.52], [0.50, 1.84]], 0.010],
        [[[0.70, 0.88], [0.64, 1.20], [0.57, 1.52], [0.54, 1.84]], 0.010],
        [[[0.23, 1.14], [0.34, 1.38], [0.44, 1.62], [0.49, 1.84]], 0.009],
        [[[0.79, 1.18], [0.68, 1.40], [0.59, 1.62], [0.55, 1.84]], 0.009],
      ];
      // Broad sweeping trough-folded tulip leaves rising from base
      const leaves = [
        [[[0.50, 1.78], [0.36, 1.42], [0.24, 1.10], [0.16, 0.82]], 0.048, 22, 0.03],
        [[[0.54, 1.78], [0.68, 1.42], [0.80, 1.10], [0.88, 0.84]], 0.048, -22, 0.03],
        [[[0.51, 1.72], [0.44, 1.36], [0.40, 1.04], [0.42, 0.78]], 0.042, 15, -0.03],
        [[[0.53, 1.72], [0.60, 1.38], [0.64, 1.08], [0.62, 0.84]], 0.042, -15, 0.04],
      ];
      const gr = buildStemAndLeafBundle(D, stems, leaves, [0.52, 1.84], worldSpanY, rng, { leafFold: 0.42 });
      staticParts.push({ ...gr, groupIdx: 2.0, swayAmp: 0.016 });

    } else if (sceneId === "sunflowers") {
      pivot = D.world(0.54, 1.84, 0);
      const sfPal = {
        main: [255, 194, 42],
        deep: [228, 118, 14],
        rim: [255, 244, 172],
        throat: [212, 96, 12],
        mid: [255, 220, 96],
        light: 0.62,
        rimLight: 1.05,
      };
      addFlower({ species: "sunflower", x: 0.54, y: 0.60, z: 0.04, axis: [0.03, 0.36, 0.93], size: 0.48, spin: 6, delay: 0.0, palette: sfPal });
      addFlower({ species: "sunflower", x: 0.28, y: 1.08, z: 0.07, axis: [-0.36, 0.34, 0.87], size: 0.41, spin: 22, delay: 0.45, palette: sfPal });
      addFlower({ species: "sunflower", x: 0.76, y: 1.18, z: 0.05, axis: [0.38, 0.38, 0.84], size: 0.34, spin: -18, delay: 0.75, palette: sfPal });

      const stems = [
        [[[0.54, 0.68], [0.55, 1.06], [0.55, 1.46], [0.54, 1.84]], 0.014],
        [[[0.29, 1.14], [0.39, 1.38], [0.48, 1.62], [0.52, 1.84]], 0.012],
        [[[0.75, 1.24], [0.67, 1.46], [0.60, 1.66], [0.56, 1.84]], 0.011],
      ];
      const leaves = [
        [[[0.55, 0.96], [0.72, 0.88], [0.85, 0.82], [0.95, 0.78]], 0.052, 35, -0.02],
        [[[0.44, 1.34], [0.28, 1.28], [0.16, 1.22], [0.08, 1.16]], 0.048, -35, 0.02],
        [[[0.62, 1.48], [0.76, 1.42], [0.86, 1.38], [0.94, 1.34]], 0.044, 28, 0.02],
      ];
      const gr = buildStemAndLeafBundle(D, stems, leaves, [0.54, 1.84], worldSpanY, rng, {
        fiberColors: [[255, 224, 132], [224, 242, 168], [255, 198, 96]],
      });
      staticParts.push({ ...gr, groupIdx: 2.0, swayAmp: 0.014 });

    } else if (sceneId === "sakura") {
      pivot = D.world(0.18, 1.52, 0);
      const skPal = {
        main: [255, 166, 204],
        deep: [232, 92, 148],
        rim: [255, 244, 250],
        throat: [216, 48, 108],
        mid: [255, 212, 232],
        light: 0.56,
        rimLight: 1.05,
        antherDark: [158, 28, 74],
        antherBright: [255, 168, 196],
      };

      // Gnarled 3D glowing woody Sakura bough & forking twigs
      const branches = [
        [[[0.06, 1.62, -0.04], [0.28, 1.24, -0.02], [0.52, 0.86, 0.0], [0.82, 0.48, 0.02]], [0.028, 0.008]],
        [[[0.34, 1.16, -0.02], [0.48, 1.12, 0.02], [0.64, 1.08, 0.04], [0.78, 1.02, 0.04]], [0.016, 0.006]],
        [[[0.44, 0.96, 0.0], [0.34, 0.78, 0.03], [0.26, 0.62, 0.04], [0.20, 0.48, 0.04]], [0.015, 0.006]],
        [[[0.60, 0.74, 0.01], [0.68, 0.68, 0.03], [0.78, 0.66, 0.04], [0.88, 0.68, 0.04]], [0.012, 0.005]],
      ];
      const bPos = [], bPaint = [], bSway = [];
      for (const [pts, [r0, r1]] of branches) {
        const n = 130;
        const path = D.bezier(pts.map((p) => D.world(p[0], p[1], p[2])), n);
        const rArr = new Float32Array(n);
        for (let i = 0; i < n; i++) {
          const u = i / (n - 1);
          rArr[i] = (r0 + (r1 - r0) * u) * (1 + 0.14 * Math.sin(u * 19));
        }
        const tb = D.buildTube(path, n, rArr, 18);
        const pa = new Float32Array(tb.area.length * 3);
        const sw = new Float32Array(tb.area.length);
        for (let i = 0; i < n; i++) {
          const u = i / (n - 1);
          for (let j = 0; j < 18; j++) {
            const idx = i * 18 + j;
            const bark = 0.55 + 0.45 * Math.sin(j * 2.1 + u * 18);
            const rim = Math.pow(1 - Math.abs(tb.nrm[idx * 3 + 2]), 1.8);
            const c = D.mixRgb([118, 64, 76], [238, 174, 192], 0.35 * bark + 0.65 * rim);
            const w = tb.area[idx] * (0.62 + 0.85 * rim);
            pa[idx * 3] = c[0] * w;
            pa[idx * 3 + 1] = c[1] * w;
            pa[idx * 3 + 2] = c[2] * w;
            sw[idx] = 0.18 * u;
          }
        }
        bPos.push(tb.pos);
        bPaint.push(pa);
        bSway.push(sw);
      }
      const bSwAll = concatF32(bSway);
      staticParts.push({ pos: concatF32(bPos), paint: concatF32(bPaint), sway: bSwAll, count: bSwAll.length, groupIdx: 2.0, swayAmp: 0.01 });

      // 7 Blooming 5-Petal Cleft Cherry Blossoms along the branches
      addFlower({ species: "sakura", x: 0.50, y: 0.84, z: 0.08, axis: [0.08, 0.32, 0.94], size: 0.30, spin: 12, delay: 0.0, palette: skPal });
      addFlower({ species: "sakura", x: 0.66, y: 0.64, z: 0.08, axis: [0.22, 0.36, 0.90], size: 0.27, spin: 42, delay: 0.25, palette: skPal });
      addFlower({ species: "sakura", x: 0.32, y: 1.12, z: 0.06, axis: [-0.26, 0.30, 0.92], size: 0.28, spin: -18, delay: 0.40, palette: skPal });
      addFlower({ species: "sakura", x: 0.26, y: 0.60, z: 0.08, axis: [-0.30, 0.44, 0.85], size: 0.25, spin: 26, delay: 0.55, palette: skPal });
      addFlower({ species: "sakura", x: 0.72, y: 1.04, z: 0.08, axis: [0.34, 0.28, 0.90], size: 0.25, spin: -32, delay: 0.70, palette: skPal });
      addFlower({ species: "sakura", x: 0.80, y: 0.50, z: 0.06, axis: [0.28, 0.48, 0.83], size: 0.22, spin: 15, delay: 0.85, palette: skPal });
      addFlower({ species: "sakura", x: 0.54, y: 1.10, z: 0.07, axis: [0.12, 0.24, 0.96], size: 0.23, spin: 55, delay: 0.50, palette: skPal });

      // Drifting sakura petals floating in mid-air
      const dpPos = [], dpPaint = [], dpSway = [];
      for (let p = 0; p < 28; p++) {
        const px = rng.uniform(0.10, 0.94);
        const py = rng.uniform(0.32, 1.56);
        const pz = rng.uniform(-0.12, 0.16);
        const rot = D.rotation(D.normalize3(rng.normal(0, 1), rng.normal(0, 1), rng.normal(0, 1)), rng.uniform(0, D.TAU));
        const pet = buildEllipsoidSurface(D, {
          center: D.world(px, py, pz),
          radii: [0.028, 0.042, 0.008],
          rotMat: rot,
          rows: 10,
          cols: 12,
          colorFn: (u, v, ux, uy, uz, ndl, rim) => {
            const c = D.mixRgb([250, 148, 192], [255, 240, 248], rim);
            const l = 0.85 + 1.1 * rim;
            return [c[0] * l, c[1] * l, c[2] * l];
          },
          sway: 1.4 + rng.uniform(0, 0.8),
        });
        dpPos.push(pet.pos);
        dpPaint.push(pet.paint);
        dpSway.push(pet.sway);
      }
      const dpSwAll = concatF32(dpSway);
      staticParts.push({ pos: concatF32(dpPos), paint: concatF32(dpPaint), sway: dpSwAll, count: dpSwAll.length, groupIdx: 1.0, swayAmp: 0.035, skipAura: true });

    } else if (sceneId === "lotus") {
      pivot = D.world(0.52, 1.52, 0);
      const ltPal = {
        main: [248, 142, 198],
        deep: [198, 56, 138],
        rim: [255, 244, 252],
        throat: [255, 234, 178],
        mid: [255, 206, 232],
        light: 0.56,
        rimLight: 1.08,
      };
      addFlower({ species: "lotus", x: 0.52, y: 0.72, z: 0.06, axis: [0.0, 0.90, 0.44], size: 0.46, spin: 0, delay: 0.0, palette: ltPal });
      addFlower({ species: "lotus", x: 0.25, y: 1.04, z: 0.04, axis: [-0.24, 0.88, 0.41], size: 0.34, spin: 22, delay: 0.45, palette: ltPal });
      addFlower({ species: "lotus", x: 0.79, y: 1.06, z: 0.04, axis: [0.24, 0.88, 0.41], size: 0.34, spin: -22, delay: 0.60, palette: ltPal });

      // Concentric glowing water ripples & notched lily pads on the pond surface
      const rPos = [], rPaint = [], rSway = [];
      for (const [cx, cy, maxR, rings] of [[0.52, 1.50, 0.62, 5], [0.25, 1.56, 0.34, 3], [0.79, 1.56, 0.34, 3]]) {
        const cw = D.world(cx, cy, 0);
        for (let k = 1; k <= rings; k++) {
          const rad = (maxR * k) / rings;
          const nPts = 120;
          const path = new Float32Array(nPts * 3);
          for (let i = 0; i < nPts; i++) {
            const a = (i / (nPts - 1)) * D.TAU;
            path[i * 3] = cw[0] + rad * Math.cos(a);
            path[i * 3 + 1] = cw[1] + rad * 0.24 * Math.sin(a);
            path[i * 3 + 2] = Math.sin(a) * rad * 0.4;
          }
          const tb = D.buildTube(path, nPts, 0.0045 * (1.2 - 0.14 * k), 8);
          const pa = new Float32Array(tb.area.length * 3);
          const sw = new Float32Array(tb.area.length);
          const fade = 1.35 * (1 - (k - 1) / (rings + 1));
          for (let i = 0; i < tb.area.length; i++) {
            const w = tb.area[i] * fade;
            pa[i * 3] = 212 * w;
            pa[i * 3 + 1] = 198 * w;
            pa[i * 3 + 2] = 248 * w;
            sw[i] = 0.25;
          }
          rPos.push(tb.pos);
          rPaint.push(pa);
          rSway.push(sw);
        }
      }
      // Two 3D notched floating Lily Pads
      for (const [px, py, rad, notchAng] of [[0.36, 1.44, 0.24, 0.6], [0.68, 1.46, 0.22, 2.5]]) {
        const cw = D.world(px, py, 0);
        const rows = 26, cols = 56;
        const grid = new Float32Array(rows * cols * 3);
        const raw = new Float32Array(rows * cols * 3);
        const sw = new Float32Array(rows * cols);
        for (let r = 0; r < rows; r++) {
          const u = r / (rows - 1);
          for (let c = 0; c < cols; c++) {
            const a = notchAng + 0.28 + (c / (cols - 1)) * (D.TAU - 0.56);
            const rr = rad * u;
            const idx = r * cols + c;
            grid[idx * 3] = cw[0] + rr * Math.cos(a);
            grid[idx * 3 + 1] = cw[1] + rr * 0.26 * Math.sin(a) + 0.012 * Math.pow(u, 3);
            grid[idx * 3 + 2] = rr * 0.5 * Math.sin(a);
            const rim = Math.max(D.smoothstep(0.84, 1.0, u), Math.min(c, cols - 1 - c) < 2 ? 0.85 : 0);
            const vein = Math.pow(0.5 + 0.5 * Math.cos(a * 12), 10) * u;
            const lc = D.mixRgb([112, 192, 146], [224, 255, 228], Math.max(rim, 0.5 * vein));
            const ll = 0.45 + 0.95 * rim + 0.35 * vein;
            raw[idx * 3] = lc[0] * ll;
            raw[idx * 3 + 1] = lc[1] * ll;
            raw[idx * 3 + 2] = lc[2] * ll;
            sw[idx] = 0.08;
          }
        }
        const area = D.sheetArea(grid, rows, cols);
        const pa = new Float32Array(area.length * 3);
        for (let i = 0; i < area.length; i++) {
          pa[i * 3] = raw[i * 3] * area[i];
          pa[i * 3 + 1] = raw[i * 3 + 1] * area[i];
          pa[i * 3 + 2] = raw[i * 3 + 2] * area[i];
        }
        rPos.push(grid);
        rPaint.push(pa);
        rSway.push(sw);
      }

      const stems = [
        [[[0.52, 0.78], [0.52, 1.05], [0.52, 1.30], [0.52, 1.52]], 0.011],
        [[[0.25, 1.10], [0.27, 1.26], [0.29, 1.42], [0.30, 1.56]], 0.009],
        [[[0.79, 1.12], [0.77, 1.28], [0.75, 1.42], [0.74, 1.56]], 0.009],
      ];
      const gr = buildStemAndLeafBundle(D, stems, [], [0.52, 1.54], 1.82, rng, { extendPortrait: false, fibers: 55 });
      rPos.push(gr.pos);
      rPaint.push(gr.paint);
      rSway.push(gr.sway);
      const rSwAll = concatF32(rSway);
      staticParts.push({ pos: concatF32(rPos), paint: concatF32(rPaint), sway: rSwAll, count: rSwAll.length, groupIdx: 2.0, swayAmp: 0.012 });

    } else if (sceneId === "orchids") {
      pivot = D.world(0.46, 1.84, 0);
      const orPal = {
        main: [228, 132, 250],
        deep: [164, 52, 206],
        rim: [252, 232, 255],
        throat: [255, 220, 146],
        mid: [244, 188, 255],
        light: 0.56,
        rimLight: 1.05,
      };
      // Cascading arched Phalaenopsis orchid spike with 5 moth orchids
      addFlower({ species: "orchid", x: 0.44, y: 0.50, z: 0.05, axis: [-0.08, 0.25, 0.96], size: 0.30, spin: -6, delay: 0.0, palette: orPal });
      addFlower({ species: "orchid", x: 0.58, y: 0.68, z: 0.07, axis: [0.16, 0.22, 0.96], size: 0.29, spin: 10, delay: 0.25, palette: orPal });
      addFlower({ species: "orchid", x: 0.46, y: 0.92, z: 0.08, axis: [-0.14, 0.18, 0.97], size: 0.28, spin: -10, delay: 0.45, palette: orPal });
      addFlower({ species: "orchid", x: 0.64, y: 1.12, z: 0.06, axis: [0.24, 0.16, 0.96], size: 0.25, spin: 16, delay: 0.65, palette: orPal });
      addFlower({ species: "orchid", x: 0.74, y: 1.32, z: 0.04, axis: [0.34, 0.12, 0.93], size: 0.21, spin: 24, delay: 0.85, palette: orPal });

      const stems = [
        [[[0.44, 1.84], [0.34, 1.18], [0.38, 0.52], [0.56, 0.66]], 0.010],
        [[[0.54, 0.64], [0.56, 0.88], [0.64, 1.12], [0.76, 1.36]], 0.008],
      ];
      const leaves = [
        [[[0.44, 1.76], [0.28, 1.66], [0.16, 1.58], [0.08, 1.54]], 0.056, 18, 0.02],
        [[[0.46, 1.78], [0.62, 1.68], [0.76, 1.62], [0.86, 1.60]], 0.054, -18, 0.02],
        [[[0.43, 1.82], [0.30, 1.78], [0.20, 1.76], [0.12, 1.76]], 0.046, 12, -0.02],
      ];
      const gr = buildStemAndLeafBundle(D, stems, leaves, [0.44, 1.84], worldSpanY, rng, {
        fiberColors: [[228, 192, 255], [198, 238, 186], [255, 212, 242]],
      });
      staticParts.push({ ...gr, groupIdx: 2.0, swayAmp: 0.014 });

    } else if (sceneId === "daisies") {
      pivot = D.world(0.51, 1.84, 0);
      const dyPal1 = { main: [248, 224, 246], deep: [212, 136, 198], rim: [255, 252, 255], throat: [255, 218, 122], mid: [255, 242, 250], light: 0.54 };
      const dyPal2 = { main: [248, 166, 218], deep: [198, 78, 158], rim: [255, 244, 252], throat: [255, 218, 122], mid: [255, 214, 236], light: 0.52 };
      addFlower({ species: "daisy", x: 0.50, y: 0.58, z: 0.05, axis: [0.02, 0.42, 0.90], size: 0.28, spin: 8, delay: 0.0, palette: dyPal1 });
      addFlower({ species: "daisy", x: 0.30, y: 0.88, z: 0.07, axis: [-0.32, 0.40, 0.86], size: 0.25, spin: 24, delay: 0.30, palette: dyPal2 });
      addFlower({ species: "daisy", x: 0.67, y: 0.92, z: 0.06, axis: [0.32, 0.40, 0.86], size: 0.25, spin: -20, delay: 0.45, palette: dyPal1 });
      addFlower({ species: "daisy", x: 0.38, y: 1.20, z: 0.08, axis: [-0.18, 0.36, 0.91], size: 0.23, spin: 36, delay: 0.60, palette: dyPal1 });
      addFlower({ species: "daisy", x: 0.62, y: 1.24, z: 0.07, axis: [0.22, 0.38, 0.90], size: 0.22, spin: -28, delay: 0.75, palette: dyPal2 });

      // 6 Tall 3D Whorled Violet-Lavender Spikes interwoven through the daisies
      const lvPos = [], lvPaint = [], lvSway = [];
      const lavSpecs = [
        [[0.40, 0.46], [0.48, 1.84]],
        [[0.64, 0.48], [0.56, 1.84]],
        [[0.20, 0.72], [0.46, 1.84]],
        [[0.84, 0.74], [0.58, 1.84]],
        [[0.16, 1.04], [0.45, 1.84]],
        [[0.88, 1.06], [0.59, 1.84]],
      ];
      const lavStems = [];
      for (const [top, bot] of lavSpecs) {
        const mid1 = [bot[0] + (top[0] - bot[0]) * 0.35, bot[1] + (top[1] - bot[1]) * 0.35];
        const mid2 = [bot[0] + (top[0] - bot[0]) * 0.72, bot[1] + (top[1] - bot[1]) * 0.72];
        lavStems.push([[top, mid2, mid1, bot], 0.0065]);
        // Whorled lavender florets along top 32% of spike
        for (let w = 0; w < 9; w++) {
          const t = (w / 9) * 0.28;
          const wx = top[0] + (bot[0] - top[0]) * t;
          const wy = top[1] + (bot[1] - top[1]) * t;
          const nFlorets = 5;
          for (let k = 0; k < nFlorets; k++) {
            const a = (k / nFlorets) * D.TAU + w * 0.7;
            const rad = 0.014 + 0.006 * Math.sin(Math.PI * (w / 8));
            const fl = buildEllipsoidSurface(D, {
              center: D.world(wx + Math.cos(a) * rad, wy, Math.sin(a) * rad - 0.01),
              radii: [0.012, 0.018, 0.012],
              rows: 8,
              cols: 10,
              colorFn: (u, v, ux, uy, uz, ndl, rim) => {
                const c = D.mixRgb([168, 96, 246], [238, 206, 255], rim);
                const l = 0.95 + 1.15 * rim;
                return [c[0] * l, c[1] * l, c[2] * l];
              },
              sway: 0.48,
            });
            lvPos.push(fl.pos);
            lvPaint.push(fl.paint);
            lvSway.push(fl.sway);
          }
        }
      }
      const lvSwAll = concatF32(lvSway);
      staticParts.push({ pos: concatF32(lvPos), paint: concatF32(lvPaint), sway: lvSwAll, count: lvSwAll.length, groupIdx: 1.0, swayAmp: 0.022 });

      const stems = [
        [[[0.52, 0.68], [0.52, 1.08], [0.52, 1.48], [0.52, 1.84]], 0.009],
        [[[0.33, 0.96], [0.41, 1.28], [0.47, 1.56], [0.50, 1.84]], 0.008],
        [[[0.71, 1.00], [0.63, 1.30], [0.57, 1.58], [0.54, 1.84]], 0.008],
        [[[0.43, 1.26], [0.46, 1.48], [0.49, 1.66], [0.51, 1.84]], 0.008],
        [[[0.65, 1.30], [0.60, 1.50], [0.56, 1.68], [0.53, 1.84]], 0.008],
        ...lavStems,
      ];
      const leaves = [
        [[[0.50, 1.68], [0.34, 1.50], [0.22, 1.36], [0.14, 1.24]], 0.028, 30, 0.02],
        [[[0.54, 1.68], [0.70, 1.50], [0.82, 1.36], [0.90, 1.24]], 0.028, -30, 0.02],
      ];
      const gr = buildStemAndLeafBundle(D, stems, leaves, [0.52, 1.84], worldSpanY, rng);
      staticParts.push({ ...gr, groupIdx: 2.0, swayAmp: 0.016 });

    } else if (sceneId === "teddy") {
      // 3D Luminous Plush Fur Teddy Bear hugging a blooming Rose & Lily Bouquet!
      pivot = [0.0, -0.58, 0.0];
      const bearParts = [];
      const furBase = [226, 152, 98];
      const furDeep = [148, 82, 44];
      const furRim = [255, 224, 186];
      const creamBase = [250, 218, 184];
      const creamRim = [255, 246, 234];

      const plushColor = (seedOff) => (u, v, ux, uy, uz, ndl, rim) => {
        const tuft = D.fbm(u * 14 + seedOff, v * 18 + seedOff, 3, 71);
        let c = D.mixRgb(furDeep, furBase, 0.35 + 0.65 * ndl);
        c = D.mixRgb(c, furRim, Math.min(1, 0.78 * rim + 0.25 * D.smoothstep(0.6, 0.95, tuft)));
        const l = (0.48 + 0.62 * ndl + 1.05 * rim) * (0.78 + 0.48 * tuft);
        return [c[0] * l, c[1] * l, c[2] * l];
      };
      const creamColor = (u, v, ux, uy, uz, ndl, rim) => {
        const c = D.mixRgb(creamBase, creamRim, 0.3 + 0.7 * rim);
        const l = 0.62 + 0.65 * ndl + 0.9 * rim;
        return [c[0] * l, c[1] * l, c[2] * l];
      };

      // Head (plump with cute soft cheeks)
      bearParts.push(buildEllipsoidSurface(D, {
        center: [0.0, 0.36, 0.0],
        radii: [0.245, 0.225, 0.215],
        rows: 58,
        cols: 68,
        deform: (u, v, ux, uy, uz, lx, ly, lz) => {
          const cheek = 1 + 0.10 * Math.exp(-(((uy + 0.22) / 0.38) ** 2)) * Math.max(0, uz + 0.2);
          return [lx * cheek, ly, lz * (1 + 0.05 * Math.max(0, -uy))];
        },
        colorFn: plushColor(1.3),
        sway: 0.14,
        furCount: 750,
        furLen: 0.022,
        rng,
      }));

      // Left & Right Round Ears + Glowing Blush-Cream Inner Ear Cups
      for (const sx of [-1, 1]) {
        bearParts.push(buildEllipsoidSurface(D, {
          center: [sx * 0.195, 0.545, -0.02],
          radii: [0.088, 0.088, 0.048],
          rotMat: D.rotation([0, 0, 1], sx * -0.35),
          rows: 28,
          cols: 32,
          colorFn: plushColor(sx > 0 ? 4.1 : 7.2),
          sway: 0.18,
          furCount: 160,
          furLen: 0.016,
          rng,
        }));
        bearParts.push(buildEllipsoidSurface(D, {
          center: [sx * 0.192, 0.540, 0.016],
          radii: [0.052, 0.052, 0.020],
          rotMat: D.rotation([0, 0, 1], sx * -0.35),
          rows: 18,
          cols: 22,
          colorFn: (u, v, ux, uy, uz, ndl, rim) => {
            const c = D.mixRgb([246, 168, 178], [255, 232, 236], rim);
            const l = 0.68 + 0.8 * rim;
            return [c[0] * l, c[1] * l, c[2] * l];
          },
          sway: 0.18,
        }));
      }

      // Cream Muzzle Snout + Heart Nose + Smile + Sparkling Eyes with Catchlights
      bearParts.push(buildEllipsoidSurface(D, {
        center: [0.0, 0.305, 0.175],
        radii: [0.098, 0.074, 0.072],
        rows: 28,
        cols: 34,
        colorFn: creamColor,
        sway: 0.14,
      }));
      // Cute heart-oval nose
      bearParts.push(buildEllipsoidSurface(D, {
        center: [0.0, 0.332, 0.242],
        radii: [0.034, 0.024, 0.022],
        rows: 16,
        cols: 20,
        colorFn: (u, v, ux, uy, uz, ndl, rim) => {
          const spec = Math.pow(Math.max(0, uy * 0.6 + uz * 0.8), 10);
          const c = D.mixRgb([92, 42, 48], [255, 224, 232], Math.min(1, 0.45 * rim + 0.9 * spec));
          const l = 0.75 + 1.5 * spec + 0.8 * rim;
          return [c[0] * l, c[1] * l, c[2] * l];
        },
        sway: 0.14,
      }));
      // Warm eyes + bright specular catchlight dots + rosy blush cheeks
      for (const sx of [-1, 1]) {
        bearParts.push(buildEllipsoidSurface(D, {
          center: [sx * 0.092, 0.395, 0.195],
          radii: [0.023, 0.025, 0.016],
          rows: 14,
          cols: 16,
          colorFn: (u, v, ux, uy, uz) => {
            const catchlight = Math.exp(-(((ux - 0.32) ** 2 + (uy - 0.36) ** 2) / 0.09));
            const c = D.mixRgb([72, 36, 42], [255, 248, 252], catchlight);
            const l = 0.45 + 3.2 * catchlight;
            return [c[0] * l, c[1] * l, c[2] * l];
          },
          sway: 0.14,
        }));
        // Soft rosy cheek glow
        bearParts.push(buildEllipsoidSurface(D, {
          center: [sx * 0.145, 0.325, 0.168],
          radii: [0.038, 0.024, 0.015],
          rows: 12,
          cols: 14,
          colorFn: () => [255 * 0.85, 118 * 0.85, 162 * 0.85],
          sway: 0.14,
        }));
      }

      // Chubby Pear-Shaped Torso + Shaded Belly Pocket behind the Bouquet so Flowers Pop!
      bearParts.push(buildEllipsoidSurface(D, {
        center: [0.0, -0.14, -0.02],
        radii: [0.275, 0.315, 0.235],
        rows: 62,
        cols: 72,
        deform: (u, v, ux, uy, uz, lx, ly, lz) => {
          const pear = 1 - 0.14 * uy;
          return [lx * pear, ly, lz * pear];
        },
        colorFn: (u, v, ux, uy, uz, ndl, rim) => {
          const base = plushColor(9.4)(u, v, ux, uy, uz, ndl, rim);
          const behindBouquet = Math.exp(-((ux * ux) / 0.35 + ((uy - 0.20) ** 2) / 0.38)) * Math.max(0, uz);
          const occ = 1.0 - 0.68 * behindBouquet;
          return [base[0] * occ, base[1] * occ, base[2] * occ];
        },
        sway: 0.08,
        furCount: 850,
        furLen: 0.024,
        rng,
      }));
      bearParts.push(buildEllipsoidSurface(D, {
        center: [0.0, -0.22, 0.155],
        radii: [0.150, 0.155, 0.075],
        rows: 28,
        cols: 32,
        colorFn: (u, v, ux, uy, uz, ndl, rim) => {
          const c = creamColor(u, v, ux, uy, uz, ndl, rim);
          const shade = 0.42 + 0.35 * Math.max(0, -uy);
          return [c[0] * shade, c[1] * shade, c[2] * shade];
        },
        sway: 0.08,
      }));

      // Seated Chubby Legs, Upturned Oval Feet & Glowing Paw Pads!
      for (const sx of [-1, 1]) {
        bearParts.push(buildEllipsoidSurface(D, {
          center: [sx * 0.185, -0.44, 0.09],
          radii: [0.115, 0.115, 0.155],
          rotMat: D.rotation([0, 1, 0], sx * 0.22),
          rows: 32,
          cols: 36,
          colorFn: plushColor(sx > 0 ? 12.1 : 15.3),
          sway: 0.03,
          furCount: 200,
          furLen: 0.018,
          rng,
        }));
        // Foot sole oval facing viewer
        const fx = sx * 0.215, fy = -0.45, fz = 0.225;
        bearParts.push(buildEllipsoidSurface(D, {
          center: [fx, fy, fz],
          radii: [0.096, 0.118, 0.048],
          rotMat: D.rotation([0, 0, 1], sx * -0.18),
          rows: 28,
          cols: 32,
          colorFn: creamColor,
          sway: 0.02,
        }));
        // Main paw cushion + 3 little toe pads
        bearParts.push(buildEllipsoidSurface(D, {
          center: [fx, fy - 0.025, fz + 0.042],
          radii: [0.044, 0.038, 0.016],
          rows: 14,
          cols: 16,
          colorFn: () => [248 * 0.95, 146 * 0.95, 168 * 0.95],
          sway: 0.02,
        }));
        for (let t = -1; t <= 1; t++) {
          bearParts.push(buildEllipsoidSurface(D, {
            center: [fx + t * 0.034, fy + 0.048 - Math.abs(t) * 0.01, fz + 0.042],
            radii: [0.016, 0.020, 0.012],
            rows: 10,
            cols: 12,
            colorFn: () => [248 * 0.95, 146 * 0.95, 168 * 0.95],
            sway: 0.02,
          }));
        }

        // Curved Plush Arms Hugging the Bouquet Inward!
        const armRot = D.mulMat3(
          D.rotation([0, 0, 1], sx * 0.65),
          D.rotation([1, 0, 0], -0.55)
        );
        bearParts.push(buildEllipsoidSurface(D, {
          center: [sx * 0.215, -0.04, 0.125],
          radii: [0.082, 0.175, 0.085],
          rotMat: armRot,
          rows: 32,
          cols: 36,
          colorFn: plushColor(sx > 0 ? 18.2 : 21.7),
          sway: 0.11,
          furCount: 180,
          furLen: 0.018,
          rng,
        }));
      }

      const bPos = bearParts.map((p) => p.pos);
      const bPaint = bearParts.map((p) => p.paint);
      const bSw = concatF32(bearParts.map((p) => p.sway));
      staticParts.push({ pos: concatF32(bPos), paint: concatF32(bPaint), sway: bSw, count: bSw.length, groupIdx: 1.0, swayAmp: 0.008 });

      // Blooming 3-Flower Ruby-Rose & Lily Bouquet + Silk Bow held right in the Teddy Bear's paws!
      const rPal = { main: [242, 42, 96], deep: [158, 12, 52], rim: [255, 218, 232], throat: [255, 198, 162], light: 0.56 };
      const tLilyPal = { main: [248, 72, 146], deep: [188, 24, 96], rim: [255, 228, 242], throat: [255, 226, 186], light: 0.44 };
      addFlower({ species: "lily", worldCenter: [0.0, 0.03, 0.26], axis: [0.0, 0.42, 0.91], size: 0.21, spin: 8, delay: 0.15, shine: 0.68, palette: tLilyPal });
      addFlower({ species: "rose", worldCenter: [-0.115, -0.04, 0.25], axis: [-0.32, 0.35, 0.88], size: 0.17, spin: 22, delay: 0.40, palette: rPal });
      addFlower({ species: "rose", worldCenter: [0.115, -0.04, 0.25], axis: [0.32, 0.35, 0.88], size: 0.17, spin: -18, delay: 0.55, palette: rPal });

      const bow = buildSilkBow3D(D, [0.0, -0.18, 0.25], 0.62, [238, 56, 126], [255, 224, 238]);
      staticParts.push({ ...bow, groupIdx: 3.0, swayAmp: 0.012, scalePaint: 0.65 });

      const miniStems = [
        [[[0.52, 0.94, 0.22], [0.52, 1.06, 0.21], [0.52, 1.18, 0.20], [0.52, 1.28, 0.19]], 0.007],
        [[[0.41, 1.00, 0.22], [0.46, 1.10, 0.21], [0.50, 1.20, 0.20], [0.51, 1.28, 0.19]], 0.006],
        [[[0.63, 1.00, 0.22], [0.58, 1.10, 0.21], [0.54, 1.20, 0.20], [0.53, 1.28, 0.19]], 0.006],
      ];
      const miniLeaves = [
        [[[0.42, 0.98], [0.34, 0.92], [0.28, 0.88], [0.23, 0.86]], 0.022, 30, 0.22],
        [[[0.62, 0.98], [0.70, 0.92], [0.76, 0.88], [0.81, 0.86]], 0.022, -30, 0.22],
      ];
      const mgr = buildStemAndLeafBundle(D, miniStems, miniLeaves, [0.52, 1.28], 1.82, rng, { extendPortrait: false, fibers: 28 });
      staticParts.push({ ...mgr, groupIdx: 2.0, swayAmp: 0.01 });

    } else if (sceneId === "birthday") {
      // 3D Two-Tier Luminous Lace & Floral Birthday Cake + Flickering Candles!
      pivot = [0.0, -0.62, 0.0];
      const cPos = [], cPaint = [], cSway = [];
      const tiltX = 0.22; // Slight forward 3D perspective tilt so tier tops & candles show clearly!
      const cakeRot = D.rotation([1, 0, 0], tiltX);

      function addCakeCylinder(yBot, yTop, rad, seedOff, withDrips) {
        const rows = 36, cols = 88;
        // Side wall
        const grid = new Float32Array(rows * cols * 3);
        const raw = new Float32Array(rows * cols * 3);
        const sw = new Float32Array(rows * cols);
        for (let r = 0; r < rows; r++) {
          const u = r / (rows - 1);
          const ly = yBot + (yTop - yBot) * u;
          for (let c = 0; c < cols; c++) {
            const v = c / (cols - 1);
            const ang = D.TAU * v;
            const flute = 1 + 0.012 * Math.cos(ang * 24);
            const wp = D.matMulColVec(cakeRot, [rad * flute * Math.cos(ang), ly, rad * flute * Math.sin(ang)]);
            const idx = r * cols + c;
            grid[idx * 3] = wp[0];
            grid[idx * 3 + 1] = wp[1];
            grid[idx * 3 + 2] = wp[2];

            const dripLine = 0.68 + 0.15 * Math.sin(ang * 11 + seedOff) + 0.06 * Math.cos(ang * 19);
            const isGlaze = withDrips && u > dripLine;
            const glazeEdge = withDrips ? Math.exp(-(((u - dripLine) / 0.035) ** 2)) : 0;
            const pearlBot = Math.exp(-((u / 0.055) ** 2)) * (0.5 + 0.5 * Math.cos(ang * 30));
            const rim = Math.pow(1 - Math.abs(Math.sin(ang)), 1.6);
            let col = isGlaze ? [255, 198, 224] : [218, 72, 134];
            col = D.mixRgb(col, [255, 228, 152], Math.min(1, pearlBot * 0.95));
            col = D.mixRgb(col, [255, 242, 250], Math.max(0.45 * rim, glazeEdge));
            const l = 0.34 + 0.46 * rim + 0.95 * glazeEdge + 0.88 * pearlBot;
            raw[idx * 3] = col[0] * l;
            raw[idx * 3 + 1] = col[1] * l;
            raw[idx * 3 + 2] = col[2] * l;
            sw[idx] = 0.04;
          }
        }
        const area = D.sheetArea(grid, rows, cols);
        const pa = new Float32Array(area.length * 3);
        for (let i = 0; i < area.length; i++) {
          pa[i * 3] = raw[i * 3] * area[i];
          pa[i * 3 + 1] = raw[i * 3 + 1] * area[i];
          pa[i * 3 + 2] = raw[i * 3 + 2] * area[i];
        }
        cPos.push(grid);
        cPaint.push(pa);
        cSway.push(sw);

        // Top disc cap
        const dRows = 18, dCols = 72;
        const dGrid = new Float32Array(dRows * dCols * 3);
        const dRaw = new Float32Array(dRows * dCols * 3);
        const dSw = new Float32Array(dRows * dCols);
        for (let r = 0; r < dRows; r++) {
          const u = r / (dRows - 1);
          for (let c = 0; c < dCols; c++) {
            const ang = (c / (dCols - 1)) * D.TAU;
            const wp = D.matMulColVec(cakeRot, [rad * u * Math.cos(ang), yTop, rad * u * Math.sin(ang)]);
            const idx = r * dCols + c;
            dGrid[idx * 3] = wp[0];
            dGrid[idx * 3 + 1] = wp[1];
            dGrid[idx * 3 + 2] = wp[2];
            const border = D.smoothstep(0.84, 1.0, u);
            const col = D.mixRgb([246, 138, 186], [255, 242, 248], border);
            const l = 0.36 + 0.88 * border;
            dRaw[idx * 3] = col[0] * l;
            dRaw[idx * 3 + 1] = col[1] * l;
            dRaw[idx * 3 + 2] = col[2] * l;
            dSw[idx] = 0.04;
          }
        }
        const dArea = D.sheetArea(dGrid, dRows, dCols);
        const dPa = new Float32Array(dArea.length * 3);
        for (let i = 0; i < dArea.length; i++) {
          dPa[i * 3] = dRaw[i * 3] * dArea[i];
          dPa[i * 3 + 1] = dRaw[i * 3 + 1] * dArea[i];
          dPa[i * 3 + 2] = dRaw[i * 3 + 2] * dArea[i];
        }
        cPos.push(dGrid);
        cPaint.push(dPa);
        cSway.push(dSw);
      }

      // Pedestal plate + Bottom Tier + Top Tier
      addCakeCylinder(-0.50, -0.45, 0.44, 0.5, false);
      addCakeCylinder(-0.45, -0.11, 0.36, 1.2, true);
      addCakeCylinder(-0.11, 0.20, 0.24, 3.4, true);

      // 5 Striped Birthday Candles on Top Tier + Animated Flickering Flames!
      const flamePos = [], flamePaint = [], flameSway = [];
      const candleCount = 5;
      for (let k = 0; k < candleCount; k++) {
        const ang = -Math.PI * 0.15 + (k / (candleCount - 1)) * Math.PI * 1.3;
        const cr = k === 2 ? 0.02 : 0.145;
        const cx = cr * Math.cos(ang);
        const cz = cr * Math.sin(ang);
        const cBot = 0.20, cTop = 0.41;
        const cPath = D.bezier([
          D.matMulColVec(cakeRot, [cx, cBot, cz]),
          D.matMulColVec(cakeRot, [cx, cBot + 0.07, cz]),
          D.matMulColVec(cakeRot, [cx, cBot + 0.14, cz]),
          D.matMulColVec(cakeRot, [cx, cTop, cz]),
        ], 26);
        const tb = D.buildTube(cPath, 26, 0.015, 12);
        const pa = new Float32Array(tb.area.length * 3);
        const sw = new Float32Array(tb.area.length);
        for (let i = 0; i < 26; i++) {
          const u = i / 25;
          for (let j = 0; j < 12; j++) {
            const idx = i * 12 + j;
            const stripe = 0.5 + 0.5 * Math.sin(u * 22 + (j / 12) * D.TAU);
            const col = D.mixRgb([248, 108, 168], [255, 244, 232], stripe);
            const w = tb.area[idx] * 0.92;
            pa[idx * 3] = col[0] * w;
            pa[idx * 3 + 1] = col[1] * w;
            pa[idx * 3 + 2] = col[2] * w;
            sw[idx] = 0.06;
          }
        }
        cPos.push(tb.pos);
        cPaint.push(pa);
        cSway.push(sw);

        // Teardrop 3D Candle Flame
        const flameCenter = D.matMulColVec(cakeRot, [cx, cTop + 0.052, cz]);
        const fl = buildEllipsoidSurface(D, {
          center: flameCenter,
          radii: [0.024, 0.048, 0.024],
          rows: 18,
          cols: 20,
          deform: (u, v, ux, uy, uz, lx, ly, lz) => {
            const tear = uy > 0 ? Math.pow(1 - uy, 0.55) : 1.05;
            return [lx * tear, ly, lz * tear];
          },
          colorFn: (u, v, ux, uy) => {
            const hot = D.smoothstep(0.6, -0.5, uy);
            const col = D.mixRgb([255, 148, 52], [255, 250, 214], hot);
            const l = 2.6 + 1.8 * hot;
            return [col[0] * l, col[1] * l, col[2] * l];
          },
          sway: 1.0,
        });
        flamePos.push(fl.pos);
        flamePaint.push(fl.paint);
        flameSway.push(fl.sway);
        extraFloatingSparkles.push({ x: flameCenter[0], y: flameCenter[1] + 0.03, z: flameCenter[2], phase: k * 1.3, speed: 3.4 });
      }

      const cSwAll = concatF32(cSway);
      staticParts.push({ pos: concatF32(cPos), paint: concatF32(cPaint), sway: cSwAll, count: cSwAll.length, groupIdx: 1.0, swayAmp: 0.006 });

      const fSwAll = concatF32(flameSway);
      staticParts.push({ pos: concatF32(flamePos), paint: concatF32(flamePaint), sway: fSwAll, count: fSwAll.length, groupIdx: 3.0, swayAmp: 0.022, isFlame: true });

      // Blooming Birthday Roses & Lily adorning the cake base!
      const bdPal = { main: [248, 68, 138], deep: [186, 18, 82], rim: [255, 232, 242], throat: [255, 218, 168], light: 0.54 };
      addFlower({ species: "rose", worldCenter: [-0.28, -0.43, 0.28], axis: [-0.36, 0.36, 0.86], size: 0.20, spin: 18, delay: 0.2, palette: bdPal });
      addFlower({ species: "rose", worldCenter: [0.28, -0.43, 0.28], axis: [0.36, 0.36, 0.86], size: 0.20, spin: -18, delay: 0.35, palette: bdPal });
      addFlower({ species: "lily", worldCenter: [0.0, -0.49, 0.34], axis: [0.0, 0.34, 0.94], size: 0.22, spin: 6, delay: 0.5, shine: 0.72 });

    } else if (sceneId === "marriage") {
      // Two Interlocking 3D Gold & Diamond Solitaire Wedding Rings + Bridal Rose & Lily Bouquet!
      pivot = [0.0, -0.75, 0.0];
      const rPos = [], rPaint = [], rSway = [];

      function buildTorusBand(center, majorR, minorR, rotMat, colDark, colBright) {
        const uS = 84, vS = 28;
        const grid = new Float32Array(uS * vS * 3);
        const raw = new Float32Array(uS * vS * 3);
        const sw = new Float32Array(uS * vS);
        const lightDir = D.normalize3(-0.35, 0.65, 0.68);
        for (let i = 0; i < uS; i++) {
          const u = (i / (uS - 1)) * D.TAU;
          const cu = Math.cos(u), su = Math.sin(u);
          for (let j = 0; j < vS; j++) {
            const v = (j / (vS - 1)) * D.TAU;
            const cv = Math.cos(v), sv = Math.sin(v);
            const lx = (majorR + minorR * cv) * cu;
            const ly = (majorR + minorR * cv) * su;
            const lz = minorR * sv;
            const nx = cv * cu, ny = cv * su, nz = sv;
            const wp = D.matMulColVec(rotMat, [lx, ly, lz]);
            const wn = D.normalize3(
              rotMat[0] * nx + rotMat[1] * ny + rotMat[2] * nz,
              rotMat[3] * nx + rotMat[4] * ny + rotMat[5] * nz,
              rotMat[6] * nx + rotMat[7] * ny + rotMat[8] * nz
            );
            const idx = i * vS + j;
            grid[idx * 3] = center[0] + wp[0];
            grid[idx * 3 + 1] = center[1] + wp[1];
            grid[idx * 3 + 2] = center[2] + wp[2];

            const ndl = Math.max(0, wn[0] * lightDir[0] + wn[1] * lightDir[1] + wn[2] * lightDir[2]);
            const spec = Math.pow(ndl, 8);
            const rim = Math.pow(1 - Math.min(1, Math.abs(wn[2])), 1.8);
            const aniso = Math.pow(0.5 + 0.5 * Math.cos(u * 2 - 0.8), 6);
            let col = D.mixRgb(colDark, colBright, Math.min(1, 0.45 * ndl + 0.55 * aniso));
            col = D.mixRgb(col, [255, 250, 238], Math.min(1, 0.85 * spec + 0.45 * rim));
            const l = 0.72 + 1.45 * spec + 0.85 * rim + 0.45 * aniso;
            raw[idx * 3] = col[0] * l;
            raw[idx * 3 + 1] = col[1] * l;
            raw[idx * 3 + 2] = col[2] * l;
            sw[idx] = 0.14;
          }
        }
        const area = D.sheetArea(grid, uS, vS);
        const pa = new Float32Array(area.length * 3);
        for (let i = 0; i < area.length; i++) {
          pa[i * 3] = raw[i * 3] * area[i];
          pa[i * 3 + 1] = raw[i * 3 + 1] * area[i];
          pa[i * 3 + 2] = raw[i * 3 + 2] * area[i];
        }
        rPos.push(grid);
        rPaint.push(pa);
        rSway.push(sw);
      }

      // Ring 1 (Left Gold Band) & Ring 2 (Right Interlocked Diamond Solitaire Ring)
      const rot1 = D.mulMat3(D.rotation([0, 1, 0], 0.42), D.rotation([1, 0, 0], 0.36));
      const rot2 = D.mulMat3(D.rotation([0, 1, 0], -0.44), D.rotation([1, 0, 0], -0.28));
      buildTorusBand([-0.108, 0.44, 0.02], 0.195, 0.026, rot1, [206, 138, 62], [255, 224, 146]);
      buildTorusBand([0.108, 0.48, 0.02], 0.190, 0.022, rot2, [218, 162, 118], [255, 236, 206]);

      // Brilliant-Cut 3D Faceted Diamond perched at the crown of Ring 2!
      const crownLocal = [0.0, 0.190 + 0.056, 0.0];
      const dCenter = D.matMulColVec(rot2, crownLocal);
      dCenter[0] += 0.108;
      dCenter[1] += 0.48;
      dCenter[2] += 0.02;

      const dR = 0.072;
      const dRows = 22, dCols = 17; // 16 crisp brilliant facets!
      const dGrid = new Float32Array(dRows * dCols * 3);
      const dRaw = new Float32Array(dRows * dCols * 3);
      const dSw = new Float32Array(dRows * dCols);
      for (let r = 0; r < dRows; r++) {
        const u = r / (dRows - 1); // 0 = bottom culet, 0.58 = girdle, 0.84 = table edge, 1.0 = table center
        let rad, ly;
        if (u < 0.58) {
          const t = u / 0.58;
          rad = dR * t;
          ly = -0.055 + 0.055 * t;
        } else if (u < 0.84) {
          const t = (u - 0.58) / 0.26;
          rad = dR * (1 - 0.38 * t);
          ly = 0.032 * t;
        } else {
          const t = (u - 0.84) / 0.16;
          rad = dR * 0.62 * (1 - t);
          ly = 0.032;
        }
        for (let c = 0; c < dCols; c++) {
          const facetIdx = c % 16;
          const ang = (c / 16) * D.TAU;
          const wp = D.matMulColVec(rot2, [rad * Math.cos(ang), ly, rad * Math.sin(ang)]);
          const idx = r * dCols + c;
          dGrid[idx * 3] = dCenter[0] + wp[0];
          dGrid[idx * 3 + 1] = dCenter[1] + wp[1];
          dGrid[idx * 3 + 2] = dCenter[2] + wp[2];

          const facetFlash = (facetIdx % 3 === 0 ? 1.35 : (facetIdx % 2 === 0 ? 0.9 : 0.65));
          const girdle = Math.exp(-(((u - 0.58) / 0.08) ** 2));
          const fire = facetIdx % 5 === 0 ? [220, 242, 255] : (facetIdx % 5 === 2 ? [255, 228, 244] : [255, 252, 255]);
          const l = (1.65 + 1.45 * girdle) * facetFlash;
          dRaw[idx * 3] = fire[0] * l;
          dRaw[idx * 3 + 1] = fire[1] * l;
          dRaw[idx * 3 + 2] = fire[2] * l;
          dSw[idx] = 0.16;
        }
      }
      const dArea = D.sheetArea(dGrid, dRows, dCols);
      const dPa = new Float32Array(dArea.length * 3);
      for (let i = 0; i < dArea.length; i++) {
        dPa[i * 3] = dRaw[i * 3] * dArea[i];
        dPa[i * 3 + 1] = dRaw[i * 3 + 1] * dArea[i];
        dPa[i * 3 + 2] = dRaw[i * 3 + 2] * dArea[i];
      }
      rPos.push(dGrid);
      rPaint.push(dPa);
      rSway.push(dSw);

      for (let sp = 0; sp < 6; sp++) {
        const a = (sp / 6) * D.TAU;
        extraFloatingSparkles.push({
          x: dCenter[0] + 0.05 * Math.cos(a),
          y: dCenter[1] + 0.03 + 0.04 * Math.sin(a),
          z: dCenter[2],
          phase: sp * 1.1,
          speed: 2.8,
        });
      }

      const rSwAll = concatF32(rSway);
      staticParts.push({ pos: concatF32(rPos), paint: concatF32(rPaint), sway: rSwAll, count: rSwAll.length, groupIdx: 3.0, swayAmp: 0.01 });

      // Romantic Ivory-Blush Bridal Rose & Lily Bouquet cradling the rings below!
      const brRose = { main: [246, 148, 186], deep: [196, 68, 122], rim: [255, 250, 252], throat: [255, 234, 188], mid: [255, 226, 238], light: 0.52 };
      const brLily = { main: [248, 152, 194], deep: [198, 68, 128], rim: [255, 248, 252], throat: [255, 238, 196], mid: [255, 218, 236], light: 0.46 };
      addFlower({ species: "rose", x: 0.51, y: 1.04, z: 0.08, axis: [0.0, 0.50, 0.86], size: 0.27, spin: 10, delay: 0.1, palette: brRose });
      addFlower({ species: "lily", x: 0.32, y: 1.12, z: 0.06, axis: [-0.38, 0.52, 0.76], size: 0.28, spin: 24, delay: 0.3, shine: 0.74, palette: brLily });
      addFlower({ species: "lily", x: 0.70, y: 1.12, z: 0.06, axis: [0.38, 0.52, 0.76], size: 0.28, spin: -20, delay: 0.4, shine: 0.74, palette: brLily });
      addFlower({ species: "rose", x: 0.41, y: 1.30, z: 0.12, axis: [-0.20, 0.42, 0.88], size: 0.23, spin: 35, delay: 0.55, palette: brRose });
      addFlower({ species: "rose", x: 0.61, y: 1.30, z: 0.12, axis: [0.20, 0.42, 0.88], size: 0.23, spin: -32, delay: 0.65, palette: brRose });

      const bow = buildSilkBow3D(D, [0.0, -0.54, 0.14], 0.95, [246, 192, 152], [255, 248, 238]);
      staticParts.push({ ...bow, groupIdx: 3.0, swayAmp: 0.014, scalePaint: 0.72 });

      const bb = buildBabysBreath(D, [[0.36, 1.00, 0.08], [0.66, 1.00, 0.08], [0.22, 1.22, 0.06], [0.80, 1.22, 0.06]], 10, rng, [255, 246, 234]);
      staticParts.push({ ...bb, groupIdx: 3.0, swayAmp: 0.018 });

      const stems = [
        [[[0.52, 1.02], [0.52, 1.30], [0.52, 1.58], [0.52, 1.84]], 0.010],
        [[[0.32, 1.12], [0.40, 1.36], [0.47, 1.60], [0.50, 1.84]], 0.009],
        [[[0.72, 1.12], [0.64, 1.36], [0.57, 1.60], [0.54, 1.84]], 0.009],
      ];
      const leaves = [
        [[[0.30, 1.26], [0.18, 1.18], [0.10, 1.12], [0.04, 1.08]], 0.032, 36, 0.02],
        [[[0.74, 1.26], [0.86, 1.18], [0.94, 1.12], [1.00, 1.08]], 0.032, -36, 0.02],
      ];
      const gr = buildStemAndLeafBundle(D, stems, leaves, [0.52, 1.84], worldSpanY, rng, {
        fiberColors: [[255, 234, 188], [218, 242, 192], [255, 220, 234]],
      });
      staticParts.push({ ...gr, groupIdx: 2.0, swayAmp: 0.012 });
    }

    return {
      meta,
      flowers,
      staticParts,
      curveRows: Math.max(4, curveRows),
      pivot,
      extraFloatingSparkles,
    };
  }

  function registerCustomScene(meta) {
    if (!meta || !meta.id) return;
    if (!SCENE_CATALOG.some((s) => s.id === meta.id)) {
      SCENE_CATALOG.push(meta);
    }
  }

  window.ScenesData = {
    SCENE_CATALOG,
    getSceneMeta,
    registerCustomScene,
    computeFlowerCurves,
    buildSceneGeometry,
    buildSceneAura,
  };
})();
