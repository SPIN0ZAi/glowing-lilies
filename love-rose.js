(() => {
  "use strict";

  const reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const reducedMotion = () => Boolean(reduceQuery && reduceQuery.matches);
  const motionScale = () => (reducedMotion() ? 0.15 : 1.0);

  // High-priority Arabic & widely-known Latin "I love you" phrases (weighted ~75% in the calligraphy atlases!)
  const ARABIC_HERO_PHRASES = [
    ["أحبك", "Ohibbuka", 2],
    ["بحبك", "Bhebbak", 2],
    ["أهواك", "Ahwak", 2],
    ["أعشقك", "A'shaqak", 2],
    ["أحبكِ", "Ohibbuki", 2],
    ["أحبك كثيرًا", "I love you so much", 1],
    ["يا حبيبي", "My love", 1],
    ["قلبي لك", "My heart is yours", 1],
  ];

  const LATIN_HERO_PHRASES = [
    ["I love you", "I love you", 2],
    ["Je t'aime", "Je t'aime", 2],
    ["Te amo", "Te amo", 2],
    ["Te quiero", "Te quiero", 2],
    ["Ti amo", "Ti amo", 2],
    ["Ich liebe dich", "Ich liebe dich", 2],
    ["Eu te amo", "Eu te amo", 2],
    ["Ik hou van jou", "Ik hou van jou", 2],
    ["Seni seviyorum", "Seni seviyorum", 2],
    ["Kocham Cię", "Kocham Cie", 1],
    ["Jeg elsker deg", "Jeg elsker deg", 1],
    ["Jag älskar dig", "Jag alskar dig", 1],
    ["Jeg elsker dig", "Jeg elsker dig", 1],
    ["Te iubesc", "Te iubesc", 1],
    ["Miluji tě", "Miluji te", 1],
    ["Volim te", "Volim te", 1],
    ["Quiérote", "Quierote", 1],
    ["T'estimo", "T'estimo", 1],
    ["Nakupenda", "Nakupenda", 1],
    ["Aku cinta kamu", "Aku cinta kamu", 1],
    ["Anh yêu em", "Anh yeu em", 1],
    ["Mahal kita", "Mahal kita", 1],
    ["Minä rakastan sinua", "Mina rakastan sinua", 1],
    ["Ma armastan sind", "Ma armastan sind", 1],
    ["Es tevi mīlu", "Es tevi milu", 1],
    ["Aš tave myliu", "As tave myliu", 1],
    ["Szeretlek", "Szeretlek", 1],
    ["Të dua", "Te dua", 1],
    ["Maite zaitut", "Maite zaitut", 1],
    ["T'amo", "T'amo", 1],
  ];

  // Full 143 "I love you" world language list preserved (secondary scripts placed gently as subtle accents)
  const LOVE_PHRASES = [
    ["I love you", "I love you", 2],
    ["Je t'aime", "Je t'aime", 2],
    ["أحبك", "Ohibbuka", 2],
    ["Te amo", "Te amo", 2],
    ["Quiérote", "Quierote", 2],
    ["Σ' αγαπώ", "S' agapo", 0],
    ["愛してる", "Aishiteru", 0],
    ["Szeretlek", "Szeretlek", 1],
    ["আমি তোমাকে ভালোবাসি", "Ami tomake bhalobashi", 0],
    ["Jeg elsker deg", "Jeg elsker deg", 1],
    ["Ich liebe dich", "Ich liebe dich", 2],
    ["Ti amo", "Ti amo", 2],
    ["사랑해", "Saranghae", 0],
    ["我爱你", "Wo ai ni", 0],
    ["Я тебя люблю", "Ya tebya lyublyu", 0],
    ["دوستت دارم", "Doostet daram", 1],
    ["Ik hou van jou", "Ik hou van jou", 2],
    ["Eu te amo", "Eu te amo", 2],
    ["मैं तैनूं पिआर करदा हां", "Main tainu pyaar karda haan", 0],
    ["मुझे तुमसे प्यार है", "Mujhe tumse pyaar hai", 0],
    ["Seni seviyorum", "Seni seviyorum", 2],
    ["Я тебе кохаю", "Ya tebe kokhayu", 0],
    ["אני אוהב אותך", "Ani ohev otach", 0],
    ["Nakupenda", "Nakupenda", 1],
    ["Kocham Cię", "Kocham Cie", 1],
    ["Мен сени сүйөм", "Men seni suyom", 0],
    ["T'estimo", "T'estimo", 1],
    ["Saya sayang kamu", "Saya sayang kamu", 1],
    ["Ek het jou lief", "Ek het jou lief", 1],
    ["Kaluguran daka", "Kaluguran daka", 1],
    ["Jeg elsker dig", "Jeg elsker dig", 1],
    ["Jag älskar dig", "Jag alskar dig", 1],
    ["Minä rakastan sinua", "Mina rakastan sinua", 1],
    ["Ma armastan sind", "Ma armastan sind", 1],
    ["Es tevi mīlu", "Es tevi milu", 1],
    ["Aš tave myliu", "As tave myliu", 1],
    ["Te iubesc", "Te iubesc", 1],
    ["Miluji tě", "Miluji te", 1],
    ["Ľúbim ťa", "Lubim ta", 1],
    ["Обичам те", "Obicham te", 0],
    ["Volim te", "Volim te", 1],
    ["Ljubim te", "Ljubim te", 1],
    ["Të dua", "Te dua", 1],
    ["Maite zaitut", "Maite zaitut", 1],
    ["Ámote", "Amote", 1],
    ["Ég elska þig", "Eg elska thig", 1],
    ["Tá grá agam duit", "Ta gra agam duit", 1],
    ["Tha gaol agam ort", "Tha gaol agam ort", 1],
    ["Rwy'n dy garu di", "Rwy'n dy garu di", 1],
    ["Da garout a ran", "Da garout a ran", 1],
    ["My a'th kar", "My a'th kar", 1],
    ["Mwen renmen ou", "Mwen renmen ou", 1],
    ["Mo nifẹ rẹ", "Mo nife re", 1],
    ["Ngiyakuthanda", "Ngiyakuthanda", 1],
    ["Ndiyakuthanda", "Ndiyakuthanda", 1],
    ["Waan ku jeclahay", "Waan ku jeclahay", 1],
    ["Ke a go rata", "Ke a go rata", 1],
    ["Ndinokuda", "Ndinokuda", 1],
    ["Aku cinta kamu", "Aku cinta kamu", 1],
    ["Anh yêu em", "Anh yeu em", 1],
    ["Mahal kita", "Mahal kita", 1],
    ["Gihigugma tika", "Gihigugma tika", 1],
    ["Ay-ayatenka", "Ay-ayatenka", 1],
    ["Palangga ta ikaw", "Palangga ta ikaw", 1],
    ["Abdi bogoh ka anjeun", "Abdi bogoh ka anjeun", 1],
    ["Aku tresna sampeyan", "Aku tresna sampeyan", 1],
    ["ฉันรักคุณ", "Chan rak khun", 0],
    ["ຂ້ອຍຮັກເຈົ້າ", "Khony hak chao", 0],
    ["ខ្ញុំស្រលាញ់អ្នក", "Knhom sralanh anak", 0],
    ["ချစ်တယ်", "Chit tal", 0],
    ["我愛你", "Ngo oi nei", 0],
    ["நான் உன்னை காதலிக்கிறேன்", "Naan unnai kadhalikkiren", 0],
    ["నేను నిన్ను ప్రేమిస్తున్నాను", "Nenu ninnu premistunnanu", 0],
    ["ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ", "Naanu ninnannu preetisuttene", 0],
    ["ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു", "Njan ninne snehikkunnu", 0],
    ["मी तुझ्यावर प्रेम करतो", "Mi tujhyavar prem karto", 0],
    ["હું તને પ્રેમ કરું છું", "Hu tane prem karu chu", 0],
    ["ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ", "Main tainu pyaar karda haan", 0],
    ["මම ඔයාට ආදරෙයි", "Mama oyata adarei", 0],
    ["म तिमीलाई माया गर्छु", "Ma timilai maya garchu", 0],
    ["मैं तुझसे प्यार करता हूँ", "Main tujhse pyaar karta hoon", 0],
    ["میں تم سے پیار کرتا ہوں", "Main tum se pyar karta hoon", 0],
    ["زه له تا سره مینه لرم", "Za le ta sara meena laram", 0],
    ["Mən səni sevirəm", "Men seni sevirem", 1],
    ["Мен сені жақсы көремін", "Men seni zhaksy koremin", 0],
    ["Men seni sevaman", "Men seni sevaman", 1],
    ["Men seni söýýärin", "Men seni soyyarin", 1],
    ["Би чамд хайртай", "Bi chamd khairtai", 0],
    ["Ez ji te hez dikim", "Ez ji te hez dikim", 1],
    ["მიყვარხარ", "Miqvarkhar", 0],
    ["Ես քեզ սիրում եմ", "Yes qez sirum em", 0],
    ["Ego te amo", "Ego te amo", 1],
    ["Mi amas vin", "Mi amas vin", 1],
    ["Inħobbok", "Inhobbok", 1],
    ["Ech hunn dech gär", "Ech hunn dech gar", 1],
    ["Ik hâld fan dy", "Ik hald fan dy", 1],
    ["Eg elski teg", "Eg elski teg", 1],
    ["Я цябе кахаю", "Ya tsyabe kakhayu", 0],
    ["Те сакам", "Te sakam", 0],
    ["T'aimi", "T'aimi", 1],
    ["Ti tengu caru", "Ti tengu caru", 1],
    ["T'amo", "T'amo", 1],
    ["Inaro taka", "Inaro taka", 1],
    ["Ndimakukonda", "Ndimakukonda", 1],
    ["Ndagukunda", "Ndagukunda", 1],
    ["Nkwagala", "Nkwagala", 1],
    ["Ndashaka", "Ndashaka", 1],
    ["A hụrụ m gị n'anya", "A huru m gi n'anya", 0],
    ["Ina son ki", "Ina son ki", 1],
    ["Mina ni fɛ", "Mina ni fe", 0],
    ["አፈቅርሻለሁ", "Afekirishalehu", 0],
    ["Aloha au iā ʻoe", "Aloha au ia oe", 1],
    ["Aroha ahau ki a koe", "Aroha ahau ki a koe", 1],
    ["Au domoni iko", "Au domoni iko", 1],
    ["Ou te alofa ia te oe", "Ou te alofa ia te oe", 1],
    ["Ua here vau ia oe", "Ua here vau ia oe", 1],
    ["Ofa atu", "Ofa atu", 1],
    ["Hu guaiya hao", "Hu guaiya hao", 1],
    ["Tiako ianao", "Tiako ianao", 1],
    ["Mo kontan twa", "Mo kontan twa", 1],
    ["Mi stima bo", "Mi stima bo", 1],
    ["Ḥemmleɣ-kem", "Hemmlegh-kem", 0],
    ["Righ-kem", "Righ-kem", 1],
    ["Nimitztlazohtla", "Nimitztlazohtla", 0],
    ["Kuyayki", "Kuyayki", 0],
    ["Rohayhu", "Rohayhu", 0],
    ["Ayóóʼánííníshní", "Ayoo'aniinishni", 0],
    ["Gizaagi'in", "Gizaagi'in", 0],
    ["Kisâkihitin", "Kisakihitin", 0],
    ["In k'aatech", "In k'aatech", 0],
    ["Munasmawa", "Munasmawa", 0],
    ["Nagligivagit", "Nagligivagit", 0],
    ["Asavakkit", "Asavakkit", 0],
    ["Gvgeyu", "Gvgeyu", 0],
    ["Namomotan ta ka", "Namomotan ta ka", 0],
    ["איך האָב דיך ליב", "Ikh hob dikh lib", 0],
    ["ମୁଁ ତୁମକୁ ଭଲ ପାଏ", "Mu tumaku bhala pae", 0],
    ["हांव तुका मोग करतां", "Hanv tuka mog kortam", 0],
    ["मइँ तोसे प्यार करऽत बा", "Main tose pyaar karat ba", 0],
    ["Ngikuyakuthanda", "Ngikuyakuthanda", 0],
    ["Mwen enmen w", "Mwen enmen w", 0],
    ["Mi ama bo", "Mi ama bo", 0],
    ["Te quiero", "Te quiero", 2],
  ];

  const ROSE_STYLE_ORDER = ["stardust", "smoke", "velvet"];
  const ROSE_STYLE_LABELS = {
    stardust: "Style: Stardust",
    smoke: "Style: Silk Smoke",
    velvet: "Style: Velvet SSS",
  };

  function createRng(seed) {
    let s = seed >>> 0;
    function rand() {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    return {
      rand,
      range(a, b) {
        return a + (b - a) * rand();
      },
    };
  }

  let cachedWeighted = null;

  function verifyText(ctx, tofuData, tofuSum, text) {
    if (!/[^\x00-\xFF]/.test(text)) return true;
    for (const ch of text) {
      if (ch.trim() === "") continue;
      ctx.clearRect(0, 0, 48, 48);
      ctx.fillText(ch, 24, 24);
      const d = ctx.getImageData(0, 0, 48, 48).data;
      let sum = 0;
      let diff = 0;
      for (let i = 3; i < d.length; i += 4) {
        sum += d[i];
        diff += Math.abs(d[i] - tofuData[i]);
      }
      if (sum < 24 || (tofuSum > 40 && diff < 28)) return false;
    }
    return true;
  }

  function buildWeightedPhrasePools() {
    if (cachedWeighted) return cachedWeighted;
    const cv = document.createElement("canvas");
    cv.width = 48;
    cv.height = 48;
    const ctx = cv.getContext("2d", { willReadFrequently: true });
    ctx.font = '600 22px "Amiri", "Cormorant Garamond", "Segoe UI", Arial, sans-serif';
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";

    ctx.clearRect(0, 0, 48, 48);
    ctx.fillStyle = "#fff";
    ctx.fillText(String.fromCharCode(65535), 24, 24);
    const tofuData = ctx.getImageData(0, 0, 48, 48).data;
    let tofuSum = 0;
    for (let i = 3; i < tofuData.length; i += 4) tofuSum += tofuData[i];

    const check = ([nat, fb, tier]) => ({
      text: verifyText(ctx, tofuData, tofuSum, nat) ? nat : fb,
      tier: tier ?? 1,
      isArabic: /[\u0600-\u06FF]/.test(nat),
    });

    const arabicPool = ARABIC_HERO_PHRASES.map(check);
    const latinPool = LATIN_HERO_PHRASES.map(check);
    const secondaryPool = LOVE_PHRASES.map(check).filter((p) => !p.isArabic && p.tier === 0);
    const latinAllPool = LOVE_PHRASES.map(check).filter((p) => !p.isArabic && p.tier >= 1);

    cachedWeighted = { arabicPool, latinPool, latinAllPool, secondaryPool };
    return cachedWeighted;
  }

  let cachedPetalCanvas = null;
  let cachedLeafPBRCanvas = null;

  // Channel-packed 2048x2048 GL_REPEAT petal calligraphy atlas:
  //   - ~36% Arabic hero phrases ("أحبك", "بحبك", "أهواك", "أعشقك", "أحبكِ"...)
  //   - ~40% Latin / widely-known phrases ("I love you", "Je t'aime", "Te amo", "Ti amo", "Ich liebe dich"...)
  //   - ~24% softer secondary world languages (keeps all 143 represented without crowding close-ups!)
  function createWeightedPetalCalligraphyCanvas(w, h, rowCount, baseFontPx) {
    const { arabicPool, latinPool, latinAllPool, secondaryPool } = buildWeightedPhrasePools();
    const rng = createRng(143777);

    function fontFor(text, px) {
      const isRTL = /[\u0600-\u06FF\u0590-\u05FF]/.test(text);
      if (isRTL) {
        return {
          rtl: true,
          font: `700 ${Math.round(px * 1.12)}px "Amiri", "Segoe UI", "Times New Roman", serif`,
        };
      }
      return {
        rtl: false,
        font: `600 ${Math.round(px)}px "Cormorant Garamond", "Georgia", "Times New Roman", "Segoe UI", serif`,
      };
    }

    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h);
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";

    const qw = Math.max(128, w >> 2);
    const qh = Math.max(128, h >> 2);
    const haloCv = document.createElement("canvas");
    haloCv.width = qw;
    haloCv.height = qh;
    const hCtx = haloCv.getContext("2d");
    hCtx.fillStyle = "#000000";
    hCtx.fillRect(0, 0, qw, qh);
    hCtx.scale(qw / w, qh / h);
    hCtx.textBaseline = "middle";
    hCtx.textAlign = "left";
    hCtx.shadowColor = "rgb(0, 0, 255)";
    hCtx.shadowBlur = 13;

    const rowH = h / rowCount;
    let arPtr = 0;
    let laPtr = 0;
    let secPtr = 0;

    for (let r = 0; r < rowCount; r++) {
      const cy = (r + 0.5) * rowH + rng.range(-1.4, 1.4);
      const isWhisperRow = r % 4 === 3;
      const rowPx = isWhisperRow ? baseFontPx * 0.88 : baseFontPx * (r % 3 === 0 ? 1.06 : 1.0);
      const minGap = isWhisperRow ? 24 : 30;

      const items = [];
      let sumWidths = 0;
      let safety = 0;

      while (safety++ < 56) {
        let entry;
        const pick = rng.rand();
        if (isWhisperRow) {
          // Whisper rows hold subtle world accents alongside Latin & Arabic so all 143 live inside the rose
          if (pick < 0.24) {
            entry = arabicPool[arPtr++ % arabicPool.length];
          } else if (pick < 0.50) {
            entry = latinAllPool[laPtr++ % latinAllPool.length];
          } else {
            entry = secondaryPool[secPtr++ % secondaryPool.length];
          }
        } else {
          // Hero & primary rows heavily spotlight Arabic & familiar Latin phrases!
          if (pick < 0.44) {
            entry = arabicPool[arPtr++ % arabicPool.length];
          } else if (pick < 0.88) {
            entry = latinPool[laPtr++ % latinPool.length];
          } else {
            entry = secondaryPool[secPtr++ % secondaryPool.length];
          }
        }

        const fSpec = fontFor(entry.text, rowPx);
        ctx.font = fSpec.font;
        const pw = Math.max(24, ctx.measureText(entry.text).width);
        if (items.length >= 3 && sumWidths + pw + (items.length + 1) * minGap > w) break;

        let tier = isWhisperRow ? (entry.isArabic ? 1 : 0) : entry.tier;
        if (!isWhisperRow && entry.isArabic && tier < 2) tier = rng.rand() < 0.7 ? 2 : 1;
        items.push({ text: entry.text, tier, w: pw, font: fSpec.font, rtl: fSpec.rtl });
        sumWidths += pw;
      }

      const exactGap = Math.max(10, (w - sumWidths) / Math.max(1, items.length));
      let x = (r * 211 + Math.floor(rng.range(0, 80))) % w;

      for (const it of items) {
        ctx.font = it.font;
        hCtx.font = it.font;
        const py = cy + rng.range(-1.4, 1.4);
        const gVal = it.tier === 2 ? 255 : it.tier === 1 ? 168 : 82;
        const bAlpha = it.tier === 2 ? 0.94 : it.tier === 1 ? 0.68 : 0.40;
        ctx.fillStyle = `rgb(255, ${gVal}, 0)`;
        hCtx.fillStyle = `rgba(0, 0, 255, ${bAlpha})`;

        const drawBoth = (dx) => {
          ctx.save();
          ctx.direction = it.rtl ? "rtl" : "ltr";
          ctx.fillText(it.text, dx, py);
          ctx.restore();

          hCtx.save();
          hCtx.direction = it.rtl ? "rtl" : "ltr";
          hCtx.fillText(it.text, dx, py);
          hCtx.restore();
        };

        const wrappedX = x % w;
        drawBoth(wrappedX);
        if (wrappedX + it.w > w - 18) drawBoth(wrappedX - w);
        if (wrappedX < 18) drawBoth(wrappedX + w);

        x += it.w + exactGap;
      }
    }

    // Subtle delicate silk micro-stipple so wide shots glow smoothly like woven light
    for (let i = 0; i < 1600; i++) {
      const dx = rng.rand() * w;
      const dy = rng.rand() * h;
      const rad = rng.range(0.5, 1.3);
      ctx.fillStyle = `rgba(215, ${rng.rand() > 0.55 ? 255 : 140}, 90, ${rng.range(0.24, 0.72).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(dx, dy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(haloCv, 0, 0, w, h);
    ctx.restore();

    return cv;
  }

  // Procedural 1024x1024 Botanical Leaf PBR Texture Pack (eliminates EVERY trace of polygon / PS1 leaf look!):
  //   R = razor-fine serrated alpha-feathered botanical leaf silhouette (acuminate pointed tip + organic rose teeth!)
  //   G = intricate curving botanical venation heightfield (tapered midrib + 10 pairs sweeping lateral veins + tertiary micro-net)
  //   B = subsurface scattering (SSS) thickness map (thin translucent lamina glows brightly; thick midrib/base stays deep jade)
  //   A = delicate Arabic & Latin micro-calligraphy ("أحبك", "I love you", "Je t'aime", "Te amo") + stipple woven INSIDE the blade!
  function createBotanicalLeafPBRCanvas(size = 1024) {
    const rng = createRng(40499);
    const cv = document.createElement("canvas");
    cv.width = size;
    cv.height = size;
    const ctx = cv.getContext("2d");

    // 1. Paint offscreen Mask (R) + Thickness (B)
    const maskCv = document.createElement("canvas");
    maskCv.width = size;
    maskCv.height = size;
    const mCtx = maskCv.getContext("2d");
    mCtx.fillStyle = "#000";
    mCtx.fillRect(0, 0, size, size);

    // Coordinate convention: u (vertical in canvas? No: X = v across width [-1..1], Y = u from base (bottom=size) -> tip (top=0))
    const cx = size * 0.5;
    const baseY = size * 0.94;
    const tipY = size * 0.05;
    const len = baseY - tipY;
    const maxHalfW = size * 0.39;

    function buildSerratedPath(pCtx, scaleW) {
      const steps = 180;
      pCtx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        // Authentic ovate-elliptic rose leaflet profile with tapered acuminate tip
        const env = Math.pow(Math.sin(Math.pow(u, 0.70) * Math.PI), 0.78) * (1.0 - 0.16 * Math.pow(u, 2.6));
        const teethFreq = 13.5;
        const saw = (u * teethFreq) % 1.0;
        const tooth = Math.pow(saw, 0.55) * (1.0 - Math.pow(saw, 4.0));
        const toothAmp = 0.068 * Math.sin(Math.min(1, u * 1.15) * Math.PI) * (u > 0.08 && u < 0.96 ? 1 : 0);
        const w = (env + tooth * toothAmp) * maxHalfW * scaleW;
        const y = baseY - u * len;
        if (i === 0) pCtx.moveTo(cx, y);
        else pCtx.lineTo(cx + w, y);
      }
      for (let i = steps; i >= 0; i--) {
        const u = i / steps;
        const env = Math.pow(Math.sin(Math.pow(u, 0.70) * Math.PI), 0.78) * (1.0 - 0.16 * Math.pow(u, 2.6));
        const teethFreq = 13.5;
        const saw = ((u * teethFreq) + 0.18) % 1.0;
        const tooth = Math.pow(saw, 0.55) * (1.0 - Math.pow(saw, 4.0));
        const toothAmp = 0.068 * Math.sin(Math.min(1, u * 1.15) * Math.PI) * (u > 0.08 && u < 0.96 ? 1 : 0);
        const w = (env + tooth * toothAmp) * maxHalfW * scaleW;
        const y = baseY - u * len;
        pCtx.lineTo(cx - w, y);
      }
      pCtx.closePath();
    }

    // Soft feathered outer edge halo + crisp serrated core for R channel
    mCtx.save();
    mCtx.shadowColor = "#ffffff";
    mCtx.shadowBlur = 16;
    mCtx.fillStyle = "#ffffff";
    buildSerratedPath(mCtx, 1.0);
    mCtx.fill();
    mCtx.restore();
    buildSerratedPath(mCtx, 0.97);
    mCtx.fillStyle = "#ffffff";
    mCtx.fill();

    // 2. Paint offscreen Venation (G)
    const veinCv = document.createElement("canvas");
    veinCv.width = size;
    veinCv.height = size;
    const vCtx = veinCv.getContext("2d");
    vCtx.fillStyle = "#000";
    vCtx.fillRect(0, 0, size, size);

    vCtx.save();
    buildSerratedPath(vCtx, 0.985);
    vCtx.clip();

    // Subtle glowing tertiary cellular micro-venation net across the lamina
    vCtx.strokeStyle = "rgba(255,255,255,0.20)";
    vCtx.lineWidth = 1.2;
    for (let i = 0; i < 150; i++) {
      const rx = rng.range(size * 0.12, size * 0.88);
      const ry = rng.range(tipY, baseY);
      const ang = rng.range(0, Math.PI * 2);
      const seg = rng.range(16, 44);
      vCtx.beginPath();
      vCtx.moveTo(rx, ry);
      vCtx.quadraticCurveTo(
        rx + Math.cos(ang + 0.5) * seg * 0.5,
        ry + Math.sin(ang + 0.5) * seg * 0.5,
        rx + Math.cos(ang) * seg,
        ry + Math.sin(ang) * seg
      );
      vCtx.stroke();
    }

    // Curved secondary lateral veins branching organically from central midrib
    const pairCount = 10;
    for (let side of [-1, 1]) {
      for (let i = 0; i < pairCount; i++) {
        const u0 = 0.08 + (i / (pairCount - 0.5)) * 0.78 + (side > 0 ? 0.018 : -0.012);
        const y0 = baseY - u0 * len;
        const env = Math.pow(Math.sin(Math.pow(Math.min(0.98, u0 + 0.12), 0.70) * Math.PI), 0.78);
        const reachX = side * maxHalfW * env * rng.range(0.86, 1.02);
        const liftY = -len * rng.range(0.085, 0.145) * (1.0 - 0.28 * u0);
        const thick = Math.max(1.8, (1.0 - u0 * 0.70) * 6.5);

        vCtx.save();
        vCtx.strokeStyle = "rgba(255,255,255,0.88)";
        vCtx.shadowColor = "#ffffff";
        vCtx.shadowBlur = 7;
        vCtx.lineCap = "round";
        vCtx.lineWidth = thick;
        vCtx.beginPath();
        vCtx.moveTo(cx, y0);
        vCtx.bezierCurveTo(
          cx + reachX * 0.36,
          y0 + liftY * 0.22,
          cx + reachX * 0.74,
          y0 + liftY * 0.65,
          cx + reachX,
          y0 + liftY * 1.15
        );
        vCtx.stroke();

        // Fine sub-branches near outer third of each vein
        vCtx.shadowBlur = 3;
        vCtx.lineWidth = thick * 0.45;
        vCtx.strokeStyle = "rgba(255,255,255,0.52)";
        const bx = cx + reachX * 0.58;
        const by = y0 + liftY * 0.52;
        vCtx.beginPath();
        vCtx.moveTo(bx, by);
        vCtx.quadraticCurveTo(bx + reachX * 0.22, by + liftY * 0.05, bx + reachX * 0.34, by + liftY * 0.42);
        vCtx.stroke();
        vCtx.restore();
      }
    }

    // Tapered organic central midrib
    for (let i = 0; i < 60; i++) {
      const u = i / 60;
      const y0 = baseY - u * len;
      const y1 = baseY - ((i + 1.2) / 60) * len;
      const w = Math.max(1.4, Math.pow(1.0 - u, 0.82) * 14.5);
      vCtx.strokeStyle = "rgba(255,255,255,0.98)";
      vCtx.shadowColor = "#ffffff";
      vCtx.shadowBlur = 9;
      vCtx.lineWidth = w;
      vCtx.lineCap = "round";
      vCtx.beginPath();
      vCtx.moveTo(cx + Math.sin(u * Math.PI * 1.4) * 3.0, y0);
      vCtx.lineTo(cx + Math.sin((u + 0.02) * Math.PI * 1.4) * 3.0, y1);
      vCtx.stroke();
    }

    // Delicate glowing serrated edge rim tracery
    vCtx.shadowBlur = 10;
    vCtx.strokeStyle = "rgba(255,255,255,0.85)";
    vCtx.lineWidth = 4.5;
    buildSerratedPath(vCtx, 0.99);
    vCtx.stroke();
    vCtx.restore();

    // 3. Paint offscreen micro-calligraphy & glowing stipple (A channel)
    const textCv = document.createElement("canvas");
    textCv.width = size;
    textCv.height = size;
    const tCtx = textCv.getContext("2d");
    tCtx.fillStyle = "#000";
    tCtx.fillRect(0, 0, size, size);
    tCtx.save();
    buildSerratedPath(tCtx, 0.97);
    tCtx.clip();

    const leafWords = ["أحبك", "I love you", "بحبك", "Je t'aime", "أهواك", "Te amo", "Ti amo", "أعشقك"];
    tCtx.textBaseline = "middle";
    tCtx.textAlign = "center";
    let wi = 0;
    for (let y = tipY + 18; y < baseY - 14; y += 26) {
      const isRowOffset = ((y / 26) | 0) % 2 === 1;
      for (let x = (isRowOffset ? 52 : 10); x < size; x += 122) {
        const w = leafWords[wi++ % leafWords.length];
        const isAr = /[\u0600-\u06FF]/.test(w);
        tCtx.save();
        tCtx.translate(x + rng.range(-8, 8), y + rng.range(-3, 3));
        tCtx.rotate(rng.range(-0.08, 0.08));
        tCtx.direction = isAr ? "rtl" : "ltr";
        tCtx.font = isAr
          ? '700 22px "Amiri", "Segoe UI", serif'
          : '500 italic 19px "Cormorant Garamond", Georgia, serif';
        tCtx.fillStyle = `rgba(255,255,255,${rng.range(0.58, 0.96).toFixed(2)})`;
        tCtx.fillText(w, 0, 0);
        tCtx.restore();
      }
    }
    // Delicate glowing-lilies stipple dust woven inside the leaf
    for (let i = 0; i < 2200; i++) {
      const px = rng.range(size * 0.08, size * 0.92);
      const py = rng.range(tipY, baseY);
      const rad = rng.range(0.8, 2.1);
      tCtx.fillStyle = `rgba(255,255,255,${rng.range(0.22, 0.85).toFixed(2)})`;
      tCtx.beginPath();
      tCtx.arc(px, py, rad, 0, Math.PI * 2);
      tCtx.fill();
    }
    tCtx.restore();

    // 4. Channel-pack R=Mask, G=Veins, B=Thinness(SSS), A=Letters+Stipple
    const mData = mCtx.getImageData(0, 0, size, size).data;
    const vData = vCtx.getImageData(0, 0, size, size).data;
    const tData = tCtx.getImageData(0, 0, size, size).data;
    const outImg = ctx.createImageData(size, size);
    const out = outImg.data;
    for (let y = 0; y < size; y++) {
      const u = (baseY - y) / len;
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const mask = mData[idx];
        const vein = vData[idx];
        const txt = tData[idx];
        const distMid = Math.abs((x - cx) / maxHalfW);
        // Thinner near edges & tip -> stronger backlit SSS glow!
        const thinness = Math.min(1.0, Math.max(0.0, 0.25 + 0.55 * distMid + 0.35 * Math.max(0, u) - (vein / 255) * 0.28));
        out[idx] = mask;
        out[idx + 1] = vein;
        out[idx + 2] = Math.round(thinness * mask);
        out[idx + 3] = Math.max(1, txt); // keep >=1 to prevent premultiplied-alpha RGB zeroing on WebGL upload!
      }
    }
    ctx.putImageData(outImg, 0, 0);
    return cv;
  }

  // Build organic asymmetric 3D rose + true compound 3-leaflet serrated botanical rose sprays!
  function buildRoseGeometry() {
    const rng = createRng(1432026);
    const segU = 28;
    const segV = 44;

    const tiers = [
      { count: 4, baseR: 0.000, h: 0.32, angSpan: 2.15, tiltOpen: 0.02, curlOpen: 0.02, yOff: 0.015, delay: 0.34 },
      { count: 5, baseR: 0.008, h: 0.35, angSpan: 1.48, tiltOpen: 0.16, curlOpen: 0.09, yOff: 0.022, delay: 0.27 },
      { count: 5, baseR: 0.019, h: 0.37, angSpan: 1.18, tiltOpen: 0.32, curlOpen: 0.16, yOff: 0.020, delay: 0.21 },
      { count: 5, baseR: 0.032, h: 0.39, angSpan: 1.00, tiltOpen: 0.49, curlOpen: 0.24, yOff: 0.018, delay: 0.16 },
      { count: 6, baseR: 0.045, h: 0.41, angSpan: 0.90, tiltOpen: 0.67, curlOpen: 0.33, yOff: 0.015, delay: 0.12 },
      { count: 6, baseR: 0.058, h: 0.43, angSpan: 0.84, tiltOpen: 0.85, curlOpen: 0.42, yOff: 0.011, delay: 0.09 },
      { count: 6, baseR: 0.071, h: 0.44, angSpan: 0.80, tiltOpen: 1.02, curlOpen: 0.50, yOff: 0.006, delay: 0.06 },
      { count: 6, baseR: 0.084, h: 0.45, angSpan: 0.76, tiltOpen: 1.17, curlOpen: 0.57, yOff: 0.002, delay: 0.03 },
      { count: 6, baseR: 0.096, h: 0.46, angSpan: 0.74, tiltOpen: 1.31, curlOpen: 0.64, yOff: -0.003, delay: 0.00 },
    ];

    let totalPetalCount = 0;
    for (const tr of tiers) totalPetalCount += tr.count;
    const vertsPerPetal = segU * segV;
    const trisPerPetal = (segU - 1) * (segV - 1) * 2;

    const vTotal = totalPetalCount * vertsPerPetal;
    const iTotal = totalPetalCount * trisPerPetal * 3;
    const aPos = new Float32Array(vTotal * 3);
    const aUVMeta = new Float32Array(vTotal * 4);
    const aParam = new Float32Array(vTotal * 4);
    const aOpen = new Float32Array(vTotal * 4);
    const indices = new Uint16Array(iTotal);

    // Foliage arrays built dynamically so compound sprays + twigs + sepals + stem + thorns fit cleanly!
    const fPosArr = [];
    const fUVArr = [];
    const fMetaArr = [];
    const fIdxArr = [];
    const coalescePoints = [];
    const foliagePts = [];

    let vPtr = 0;
    let iPtr = 0;
    let fvPtr = 0;
    let pGlobal = 0;
    const goldenAngle = 2.39996323;

    function evalClosedPetalJS(u, v, tierNorm, yOff, phi, baseR, H, angSpan, pSeed) {
      const sv = v * 2.0 - 1.0;
      const shoulder = Math.pow(Math.max(0.0, Math.cos(sv * 1.40)), 0.46);
      const gentleCurve = 0.012 * Math.sin(sv * 1.8 + pSeed * 6.28318) * u;
      const scallop = 1.0 + 0.010 * Math.cos(sv * 3.0 + pSeed * 6.28318) * u + gentleCurve - 0.012 * Math.exp(-sv * sv * 10.0) * u;
      const uEff = Math.min(1.04, Math.max(0.0, u * (0.34 + 0.66 * shoulder) * scallop));
      const u01 = Math.min(1.0, Math.max(0.0, uEff));
      const belly = Math.sin(Math.pow(u01, 0.76) * 2.62);
      const tipFlick = Math.pow(Math.max(0.0, u01 - 0.74) / 0.26, 2.0) * (0.016 + 0.022 * tierNorm);
      const r = baseR * 0.46 + (0.038 + 0.118 * Math.pow(tierNorm, 0.78)) * belly + tipFlick;
      const y = 0.135 + yOff * 0.65 + uEff * H * (1.02 - 0.05 * tierNorm);
      const widthEnv = Math.pow(Math.sin(Math.min(1, Math.max(0.02, u)) * Math.PI * 0.78), 0.56);
      const theta = phi + sv * angSpan * (0.60 + 0.34 * widthEnv);
      return [r * Math.sin(theta), y, r * Math.cos(theta)];
    }

    for (let ti = 0; ti < tiers.length; ti++) {
      const tr = tiers[ti];
      const tierNorm = ti / (tiers.length - 1);
      for (let pi = 0; pi < tr.count; pi++) {
        const phi = ti * goldenAngle + (pi * Math.PI * 2) / tr.count + rng.range(-0.075, 0.075);
        const pIdx = pGlobal++;
        const pSeed = (pIdx * 1.6180339) % 1.0;
        const sOffset = (pIdx * 0.293) % 1.0;
        const tOffset = ((ti * 5 + pi * 7) % 26) / 26.0;
        // Per-petal organic variation (computed ONCE per petal so every surface is silky-smooth!)
        const pDelay = tr.delay + rng.range(-0.015, 0.015);
        const pBaseR = tr.baseR + rng.range(-0.002, 0.002);
        const pH = tr.h * rng.range(0.96, 1.04);
        const pAngSpan = tr.angSpan * rng.range(0.95, 1.05);
        const pTiltOpen = tr.tiltOpen + rng.range(-0.04, 0.04);
        const pCurlOpen = tr.curlOpen + rng.range(-0.03, 0.04);
        const baseV = vPtr;

        for (let iu = 0; iu < segU; iu++) {
          const u = iu / (segU - 1);
          for (let iv = 0; iv < segV; iv++) {
            const v = iv / (segV - 1);
            const sv = v * 2.0 - 1.0;
            const topRim = Math.exp(-Math.pow((1.0 - u) / 0.012, 2.0));
            const sideRim =
              Math.exp(-Math.pow((1.0 - Math.abs(sv)) / 0.015, 2.0)) *
              Math.min(1, Math.max(0, (u - 0.22) / 0.55));
            const rimMask = Math.min(1.25, topRim + 0.72 * sideRim);

            aPos[vPtr * 3] = tierNorm;
            aPos[vPtr * 3 + 1] = tr.yOff + pSeed * 0.012;
            aPos[vPtr * 3 + 2] = pDelay;

            aUVMeta[vPtr * 4] = u;
            aUVMeta[vPtr * 4 + 1] = v;
            aUVMeta[vPtr * 4 + 2] = 0.0;
            aUVMeta[vPtr * 4 + 3] = rimMask;

            aParam[vPtr * 4] = phi;
            aParam[vPtr * 4 + 1] = pBaseR;
            aParam[vPtr * 4 + 2] = pH;
            aParam[vPtr * 4 + 3] = pAngSpan;

            aOpen[vPtr * 4] = sOffset;
            aOpen[vPtr * 4 + 1] = tOffset;
            aOpen[vPtr * 4 + 2] = pTiltOpen;
            aOpen[vPtr * 4 + 3] = pCurlOpen;

            if ((iu % 2 === 0 && iv % 3 === 0) || iu === segU - 1) {
              const cp = evalClosedPetalJS(u, v, tierNorm, tr.yOff, phi, tr.baseR, tr.h, tr.angSpan, pSeed);
              coalescePoints.push({ p: cp, green: 0.0 });
            }
            vPtr++;
          }
        }
        for (let iu = 0; iu < segU - 1; iu++) {
          for (let iv = 0; iv < segV - 1; iv++) {
            const a = baseV + iu * segV + iv;
            const b = a + segV;
            const c = a + 1;
            const d = b + 1;
            indices[iPtr++] = a;
            indices[iPtr++] = c;
            indices[iPtr++] = b;
            indices[iPtr++] = c;
            indices[iPtr++] = d;
            indices[iPtr++] = b;
          }
        }
      }
    }

    function pushFolVert(x, y, z, tu, tv, kind, lu, sv, nx, ny, nz) {
      fPosArr.push(x, y, z);
      fUVArr.push(tu, tv, kind, lu);
      fMetaArr.push(sv, nx, ny, nz);
      return fvPtr++;
    }

    function addTube(evalPt, segs, rings, radFn, kind) {
      const baseV = fvPtr;
      for (let is = 0; is < segs; is++) {
        const s = is / (segs - 1);
        const p0 = evalPt(s);
        const p1 = evalPt(Math.min(1, s + 0.015));
        const tx = p1[0] - p0[0], ty = p1[1] - p0[1], tz = p1[2] - p0[2];
        const tl = Math.hypot(tx, ty, tz) || 1;
        // Stable orthonormal frame along curved tube
        let ux = -tz / tl, uy = 0, uz = tx / tl;
        let ul = Math.hypot(ux, uy, uz);
        if (ul < 0.05) { ux = 1; uy = 0; uz = 0; ul = 1; }
        ux /= ul; uz /= ul;
        const bx = (ty / tl) * uz - (tz / tl) * uy;
        const by = (tz / tl) * ux - (tx / tl) * uz;
        const bz = (tx / tl) * uy - (ty / tl) * ux;
        const rad = radFn(s);

        for (let ir = 0; ir < rings; ir++) {
          const fracR = ir / (rings - 1);
          const ang = fracR * Math.PI * 2;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          const nx = ca * ux + sa * bx;
          const ny = ca * uy + sa * by;
          const nz = ca * uz + sa * bz;
          const px = p0[0] + rad * nx;
          const py = p0[1] + rad * ny;
          const pz = p0[2] + rad * nz;
          pushFolVert(px, py, pz, fracR, s, kind, s, ca, nx, ny, nz);
          if (is % 3 === 0 && ir % 3 === 0) coalescePoints.push({ p: [px, py, pz], green: 1.0 });
        }
      }
      for (let is = 0; is < segs - 1; is++) {
        for (let ir = 0; ir < rings - 1; ir++) {
          const a = baseV + is * rings + ir;
          const b = a + rings;
          const c = a + 1;
          const d = b + 1;
          fIdxArr.push(a, b, c, c, b, d);
        }
      }
    }

    // Graceful S-curved main stem
    function evalStem(s) {
      const y = 0.098 - s * 1.02;
      const x = -0.044 * Math.sin(s * Math.PI * 1.32) + 0.025 * s * s;
      const z = 0.018 * Math.sin(s * Math.PI * 1.48);
      return [x, y, z];
    }

    addTube(
      evalStem,
      72,
      14,
      (s) => {
        const bulb = s < 0.075 ? Math.sin((1.0 - s / 0.075) * Math.PI * 0.5) * 0.036 : 0.0;
        return 0.0175 * Math.pow(1.0 - s * 0.65, 0.62) + bulb;
      },
      2.0 // stem
    );

    // Subtle delicate thorns along stem (adds unmistakable authentic rose silhouette!)
    const thornSpecs = [
      { s: 0.16, dir: -1, tilt: -0.25 },
      { s: 0.34, dir: 1, tilt: -0.30 },
      { s: 0.58, dir: -1, tilt: -0.28 },
      { s: 0.78, dir: 1, tilt: -0.22 },
    ];
    for (const th of thornSpecs) {
      const root = evalStem(th.s);
      addTube(
        (u) => [
          root[0] + th.dir * (0.012 + u * 0.036),
          root[1] + th.tilt * u * 0.022 - u * u * 0.014,
          root[2] + 0.008 * Math.sin(u * Math.PI),
        ],
        8,
        6,
        (u) => 0.0075 * Math.pow(1.0 - u, 1.35),
        2.0
      );
    }

    // Lush glowing stem particle spine (zero broken dashed pixels at any distance!)
    for (let k = 0; k < 1200; k++) {
      const s = Math.pow(rng.rand(), 0.96);
      const p0 = evalStem(s);
      const rad = 0.011 * Math.pow(1.0 - s * 0.65, 0.62) * Math.pow(rng.rand(), 0.5);
      const ang = rng.range(0, Math.PI * 2);
      foliagePts.push({
        p: [p0[0] + Math.cos(ang) * rad, p0[1] + rng.range(-0.004, 0.004), p0[2] + Math.sin(ang) * rad],
        size: k % 5 === 0 ? rng.range(4.2, 6.8) : rng.range(2.0, 3.8),
        seed: rng.rand(),
        kind: 2, // stem aqua glow filament
      });
    }

    // 5 graceful arching slender sepals cradling the calyx receptacle
    const sepalCount = 5;
    for (let si = 0; si < sepalCount; si++) {
      const basePhi = (si * Math.PI * 2) / sepalCount + 0.28;
      const cp = Math.cos(basePhi), sp = Math.sin(basePhi);
      const sepLen = 0.205 + (si % 2) * 0.028;
      const baseV = fvPtr;
      const sepU = 18, sepV = 9;
      for (let iu = 0; iu < sepU; iu++) {
        const u = iu / (sepU - 1);
        const r = 0.030 + u * sepLen;
        const y = 0.118 + 0.044 * Math.sin(u * Math.PI * 0.72) - 0.115 * Math.pow(u, 1.48);
        const halfW = 0.034 * Math.pow(1.0 - u, 0.80) * (0.45 + 0.55 * Math.sin(Math.min(1, u * 4.0) * Math.PI * 0.5));
        for (let iv = 0; iv < sepV; iv++) {
          const v = iv / (sepV - 1);
          const sv = v * 2.0 - 1.0;
          const cupY = 0.006 * (1.0 - sv * sv) * (1.0 - u);
          const px = r * sp + sv * halfW * cp;
          const py = y + cupY;
          const pz = r * cp - sv * halfW * sp;
          // Map to procedural leaf PBR texture (base bottom=0.94, tip top=0.05)
          const tu = 0.5 + sv * 0.42;
          const tv = 0.94 - u * 0.88;
          pushFolVert(px, py, pz, tu, tv, 1.0, u, sv, sp * 0.35, 0.88, cp * 0.35);
          if (iu % 3 === 0 && iv % 2 === 0) coalescePoints.push({ p: [px, py, pz], green: 1.0 });
        }
      }
      for (let iu = 0; iu < sepU - 1; iu++) {
        for (let iv = 0; iv < sepV - 1; iv++) {
          const a = baseV + iu * sepV + iv;
          const b = a + sepV;
          const c = a + 1;
          const d = b + 1;
          fIdxArr.push(a, b, c, c, b, d);
        }
      }
    }

    // Helper: add ONE realistic curved, cupped, softly twisted botanical rose leaflet mapped to the 1024x1024 PBR leaf atlas!
    function addLeaflet(root, dirVec, sideVec, len, maxW, droop, twist, camBiasZ, leafSeed) {
      const dl = Math.hypot(dirVec[0], dirVec[1], dirVec[2]) || 1;
      const dx = dirVec[0] / dl, dy = dirVec[1] / dl, dz = dirVec[2] / dl;
      const sl = Math.hypot(sideVec[0], sideVec[1], sideVec[2]) || 1;
      const sx = sideVec[0] / sl, sy = sideVec[1] / sl, sz = sideVec[2] / sl;
      // Normal perpendicular to dir & side
      let nx0 = dy * sz - dz * sy, ny0 = dz * sx - dx * sz, nz0 = dx * sy - dy * sx;
      const nl0 = Math.hypot(nx0, ny0, nz0) || 1;
      nx0 /= nl0; ny0 /= nl0; nz0 /= nl0;
      if (nz0 < 0 && camBiasZ > 0) { nx0 = -nx0; ny0 = -ny0; nz0 = -nz0; }

      function evalPt(u, sv) {
        const reach = len * u;
        const arch = 0.048 * len * Math.sin(u * Math.PI * 0.92) - droop * Math.pow(u, 2.05);
        const tw = twist * u;
        const ct = Math.cos(tw), st = Math.sin(tw);
        // Width spans smoothly along side vector twisted delicately along normal
        const wx = sx * ct + nx0 * st;
        const wy = sy * ct + ny0 * st;
        const wz = sz * ct + nz0 * st;
        // Subtle natural botanical V-fold along midrib + gentle organic margin undulation
        const cup = (0.048 * maxW) * Math.abs(sv) * (1.0 - 0.3 * u) + 0.012 * Math.sin(u * Math.PI * 3.0 + sv * 2.4 + leafSeed * 6.0) * Math.abs(sv);
        const off = sv * maxW;
        return [
          root[0] + dx * reach + wx * off + nx0 * (arch + cup),
          root[1] + dy * reach + wy * off + ny0 * (arch + cup) - droop * 0.45 * u * u,
          root[2] + dz * reach + wz * off + nz0 * (arch + cup),
        ];
      }

      const luSegs = 22, lvSegs = 13;
      const baseV = fvPtr;
      for (let iu = 0; iu < luSegs; iu++) {
        const u = iu / (luSegs - 1);
        for (let iv = 0; iv < lvSegs; iv++) {
          const v = iv / (lvSegs - 1);
          const sv = v * 2.0 - 1.0;
          const p = evalPt(u, sv);
          const du = u < 0.94 ? 0.03 : -0.03;
          const dv = v < 0.94 ? 0.04 : -0.04;
          const pu = evalPt(u + du, sv);
          const pv = evalPt(u, sv + dv);
          const ux = (pu[0] - p[0]) / du, uy = (pu[1] - p[1]) / du, uz = (pu[2] - p[2]) / du;
          const vx = (pv[0] - p[0]) / dv, vy = (pv[1] - p[1]) / dv, vz = (pv[2] - p[2]) / dv;
          let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
          const nl = Math.hypot(nx, ny, nz) || 1;
          nx /= nl; ny /= nl; nz /= nl;

          // Map full square [0..1]x[0..1] onto the PBR serrated leaf canvas (so alpha mask cuts exact organic serrated rose teeth!)
          const tu = v;
          const tv = 1.0 - u;
          pushFolVert(p[0], p[1], p[2], tu, tv, 0.0, u, sv, nx, ny, nz);
          if (iu % 2 === 0 && iv % 2 === 0) coalescePoints.push({ p, green: 1.0 });
        }
      }
      for (let iu = 0; iu < luSegs - 1; iu++) {
        for (let iv = 0; iv < lvSegs - 1; iv++) {
          const a = baseV + iu * lvSegs + iv;
          const b = a + lvSegs;
          const c = a + 1;
          const d = b + 1;
          fIdxArr.push(a, b, c, c, b, d);
        }
      }

      // Soft airy stardust & vein sparkles hugging each leaflet (prominent in Option A, subtle in B/C!)
      const pCount = 260;
      for (let k = 0; k < pCount; k++) {
        const mode = rng.rand();
        const u = Math.pow(rng.rand(), 0.78);
        const env = Math.pow(Math.sin(Math.pow(u, 0.70) * Math.PI), 0.78);
        const sv = mode < 0.35
          ? (rng.rand() < 0.5 ? -1 : 1) * env * rng.range(0.75, 0.96)
          : (mode < 0.50 ? rng.range(-0.08, 0.08) : rng.range(-env * 0.85, env * 0.85));
        const p = evalPt(Math.max(0.02, Math.min(0.98, u)), sv);
        foliagePts.push({
          p: [p[0] + rng.range(-0.006, 0.006), p[1] + rng.range(-0.006, 0.006), p[2] + rng.range(-0.006, 0.006)],
          size: rng.range(2.2, 4.6),
          seed: rng.rand(),
          kind: 0, // soft emerald-mint dust
        });
      }
    }

    // TRUE COMPOUND 3-LEAFLET ROSE LEAF SPRAYS (Matches Options A, B, and C concept images!)
    const sprays = [
      // Upper-left compound spray (sweeping gracefully outward-upward then bowing softly!)
      { s: 0.31, dirX: -1.0, dirY: -0.14, dirZ: 0.22, twigLen: 0.26, scale: 1.04, seed: 0.13 },
      // Mid-right compound spray (lush opposing balance)
      { s: 0.50, dirX: 1.0, dirY: -0.18, dirZ: 0.28, twigLen: 0.28, scale: 1.08, seed: 0.47 },
      // Lower-left tender smaller 3-leaflet spray
      { s: 0.72, dirX: -0.92, dirY: 0.16, dirZ: 0.18, twigLen: 0.17, scale: 0.72, seed: 0.81 },
    ];

    for (const sp of sprays) {
      const node = evalStem(sp.s);
      const evalTwig = (t) => [
        node[0] + sp.dirX * sp.twigLen * t,
        node[1] + sp.dirY * sp.twigLen * t + 0.036 * Math.sin(t * Math.PI) - 0.05 * sp.scale * t * t,
        node[2] + sp.dirZ * sp.twigLen * t,
      ];
      // Slender curved woody petiole twig
      addTube(evalTwig, 16, 7, (t) => 0.0065 * sp.scale * (1.0 - t * 0.48), 2.0);

      // Lateral leaflet pair at t=0.46 along twig (angled gracefully up-out and down-out, facing camera!)
      const latNode = evalTwig(0.46);
      const sSign = Math.sign(sp.dirX);
      // Upper lateral leaflet
      addLeaflet(
        latNode,
        [sSign * 0.48, 0.78, 0.38],
        [sSign * 0.74, -0.58, -0.32],
        0.24 * sp.scale,
        0.098 * sp.scale,
        0.045 * sp.scale,
        sSign * 0.24,
        1,
        sp.seed + 0.1
      );
      // Lower lateral leaflet
      addLeaflet(
        latNode,
        [sSign * 0.56, -0.68, 0.44],
        [sSign * 0.76, 0.56, 0.24],
        0.22 * sp.scale,
        0.092 * sp.scale,
        0.052 * sp.scale,
        -sSign * 0.20,
        1,
        sp.seed + 0.2
      );
      // Terminal larger leaflet at twig tip
      const tipNode = evalTwig(0.98);
      addLeaflet(
        tipNode,
        [sp.dirX * 0.94, sp.dirY - 0.12, 0.28],
        [0.14 * sSign, 0.88, -0.45],
        0.30 * sp.scale,
        0.120 * sp.scale,
        0.070 * sp.scale,
        sSign * 0.18,
        1,
        sp.seed + 0.3
      );
    }

    // Soft pink rim dust (Option A) + golden-rose firefly spores (Option C)
    for (let k = 0; k < 1400; k++) {
      const ti = Math.min(tiers.length - 1, Math.floor(Math.pow(rng.rand(), 0.65) * tiers.length));
      const tr = tiers[ti];
      const tierNorm = ti / (tiers.length - 1);
      const pi = Math.floor(rng.rand() * tr.count);
      const phi = ti * goldenAngle + (pi * Math.PI * 2) / tr.count;
      const cp = evalClosedPetalJS(rng.range(0.65, 1.0), rng.range(0.02, 0.98), tierNorm, tr.yOff, phi, tr.baseR, tr.h, tr.angSpan, pi * 1.618);
      foliagePts.push({
        p: [cp[0] + rng.range(-0.015, 0.015), cp[1] + rng.range(-0.012, 0.016), cp[2] + rng.range(-0.015, 0.015)],
        size: rng.range(2.0, 4.4),
        seed: rng.rand(),
        kind: 3,
      });
    }

    // Coalesce cloud
    const coalCount = coalescePoints.length;
    const coalTarget = new Float32Array(coalCount * 4);
    const coalOffset = new Float32Array(coalCount * 4);
    for (let i = 0; i < coalCount; i++) {
      const item = coalescePoints[i];
      coalTarget[i * 4] = item.p[0];
      coalTarget[i * 4 + 1] = item.p[1];
      coalTarget[i * 4 + 2] = item.p[2];
      coalTarget[i * 4 + 3] = item.green;

      const th = rng.range(0, Math.PI * 2);
      const ph = Math.acos(rng.range(-1, 1));
      const rad = Math.pow(rng.rand(), 0.65) * (item.green > 0.5 ? 0.22 : 0.34);
      coalOffset[i * 4] = rad * Math.sin(ph) * Math.cos(th) + Math.pow(rng.rand(), 1.8) * 0.24;
      coalOffset[i * 4 + 1] = rad * Math.cos(ph) * 0.85 + rng.range(-0.05, 0.10);
      coalOffset[i * 4 + 2] = rad * Math.sin(ph) * Math.sin(th);
      coalOffset[i * 4 + 3] = rng.rand();
    }

    // Sweeping champagne-pink stardust arc + deep cosmic stars + 4-point diamond stars + firefly spores
    const arcDustCount = 2200;
    const arcGemCount = 90;
    const bgPinStars = 820;
    const diamondStars = 115;
    const sporeCount = 180;
    const dustCount = arcDustCount + arcGemCount + bgPinStars + diamondStars + sporeCount;
    const dustData = new Float32Array(dustCount * 4);
    let dPtr = 0;

    function evalRibbonArc(s) {
      const ang = -1.15 + s * 4.55;
      const rad = 0.28 + 0.25 * Math.sin(s * Math.PI * 0.92);
      const x = -rad * Math.sin(ang) * 1.15 + (s > 0.72 ? Math.pow((s - 0.72) / 0.28, 1.5) * 0.22 : 0);
      const y = -0.85 + s * 1.28 + 0.06 * Math.sin(s * Math.PI * 2.0);
      const z = rad * Math.cos(ang) * 0.78 - 0.06;
      return [x, y, z];
    }

    for (let i = 0; i < arcDustCount; i++) {
      const isSecondary = i >= arcDustCount * 0.80;
      let cx, cy, cz;
      if (!isSecondary) {
        const s = Math.pow(rng.rand(), 0.92);
        const c = evalRibbonArc(s);
        const spread = (0.018 + 0.048 * Math.sin(s * Math.PI) + (s > 0.8 ? 0.045 : 0)) * Math.pow(rng.rand(), 0.6);
        const a = rng.range(0, Math.PI * 2);
        cx = c[0] + spread * Math.cos(a);
        cy = c[1] + spread * Math.sin(a) * 0.75;
        cz = c[2] + rng.range(-spread, spread);
      } else {
        const u = rng.rand();
        cx = -0.08 + u * 0.54 + rng.range(-0.03, 0.03);
        cy = -0.44 - 0.05 * Math.sin(u * 4.0) + rng.range(-0.035, 0.035);
        cz = rng.range(-0.08, 0.08);
      }
      dustData[dPtr * 4] = cx;
      dustData[dPtr * 4 + 1] = cy;
      dustData[dPtr * 4 + 2] = cz;
      dustData[dPtr * 4 + 3] = rng.rand() * 0.98;
      dPtr++;
    }
    for (let i = 0; i < arcGemCount; i++) {
      const c = evalRibbonArc(rng.range(0.08, 0.96));
      dustData[dPtr * 4] = c[0] + rng.range(-0.045, 0.045);
      dustData[dPtr * 4 + 1] = c[1] + rng.range(-0.045, 0.045);
      dustData[dPtr * 4 + 2] = c[2] + rng.range(-0.045, 0.045);
      dustData[dPtr * 4 + 3] = 1.0 + rng.rand() * 0.98;
      dPtr++;
    }
    for (let i = 0; i < bgPinStars; i++) {
      const r = rng.range(1.1, 4.2);
      const th = rng.range(0, Math.PI * 2);
      const ph = Math.acos(rng.range(-1, 1));
      dustData[dPtr * 4] = r * Math.sin(ph) * Math.cos(th);
      dustData[dPtr * 4 + 1] = r * Math.cos(ph);
      dustData[dPtr * 4 + 2] = r * Math.sin(ph) * Math.sin(th) - 0.4;
      dustData[dPtr * 4 + 3] = 2.0 + rng.rand() * 0.98;
      dPtr++;
    }
    for (let i = 0; i < diamondStars; i++) {
      const r = rng.range(0.68, 2.85);
      const th = rng.range(0, Math.PI * 2);
      dustData[dPtr * 4] = r * Math.cos(th);
      dustData[dPtr * 4 + 1] = rng.range(-1.35, 1.35);
      dustData[dPtr * 4 + 2] = r * Math.sin(th) - 0.25;
      dustData[dPtr * 4 + 3] = 3.0 + rng.rand() * 0.98;
      dPtr++;
    }
    // Floating golden-mint firefly spores drifting organically around the leaves & rose (Style C + subtle B)
    for (let i = 0; i < sporeCount; i++) {
      const r = rng.range(0.18, 0.85);
      const th = rng.range(0, Math.PI * 2);
      dustData[dPtr * 4] = r * Math.cos(th);
      dustData[dPtr * 4 + 1] = rng.range(-0.92, 0.52);
      dustData[dPtr * 4 + 2] = r * Math.sin(th);
      dustData[dPtr * 4 + 3] = 4.0 + rng.rand() * 0.98;
      dPtr++;
    }

    const folCount = foliagePts.length;
    const folPos = new Float32Array(folCount * 3);
    const folInfo = new Float32Array(folCount * 4);
    for (let i = 0; i < folCount; i++) {
      const fp = foliagePts[i];
      folPos[i * 3] = fp.p[0];
      folPos[i * 3 + 1] = fp.p[1];
      folPos[i * 3 + 2] = fp.p[2];
      folInfo[i * 4] = fp.size;
      folInfo[i * 4 + 1] = fp.seed;
      folInfo[i * 4 + 2] = fp.kind;
      folInfo[i * 4 + 3] = 0.0;
    }

    return {
      aPos,
      aUVMeta,
      aParam,
      aOpen,
      indices,
      indexCount: iPtr,
      fPos: new Float32Array(fPosArr),
      fUV: new Float32Array(fUVArr),
      fMeta: new Float32Array(fMetaArr),
      fIndices: new Uint16Array(fIdxArr),
      fIndexCount: fIdxArr.length,
      folPos,
      folInfo,
      folCount,
      coalTarget,
      coalOffset,
      coalCount,
      dustData,
      dustCount,
    };
  }

  function createLoveRoseSimulation(canvas, viewportW, viewportH, nameCanvas, hueShift = 0, roseStyle = "stardust") {
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: true,
      depth: true,
      preserveDrawingBuffer: false,
      powerPreference: "high-performance",
    });
    if (!gl) return null;

    let styleIdx = Math.max(0, ROSE_STYLE_ORDER.indexOf((roseStyle || "stardust").toLowerCase()));

    const hasColorFloat = Boolean(
      gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float")
    );
    const anisoExt =
      gl.getExtension("EXT_texture_filter_anisotropic") ||
      gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const outW = Math.max(320, Math.round(viewportW * dpr));
    const outH = Math.max(320, Math.round(viewportH * dpr));
    canvas.width = outW;
    canvas.height = outH;

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        const msg = gl.getShaderInfoLog(s);
        gl.deleteShader(s);
        throw new Error(msg + "\n" + src);
      }
      return s;
    }
    function link(vs, fs) {
      const p = gl.createProgram();
      const sv = compile(gl.VERTEX_SHADER, vs);
      const sf = compile(gl.FRAGMENT_SHADER, fs);
      gl.attachShader(p, sv);
      gl.attachShader(p, sf);
      gl.linkProgram(p);
      gl.deleteShader(sv);
      gl.deleteShader(sf);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(p));
      }
      return p;
    }

    function makeFBO(w, h, withDepth) {
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (hasColorFloat) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      let rb = null;
      if (withDepth) {
        rb = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
      }
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { fbo, tex, rb, width: w, height: h };
    }

    const ROSE_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec4 aUVMeta;
layout(location = 2) in vec4 aParam;
layout(location = 3) in vec4 aOpen;

uniform mat4 uViewProj;
uniform float uBloom;
uniform float uTime;

out vec2 vTexUv;
out vec2 vLocalUV;
out float vRimMask;
out float vTier;
out vec3 vNormal;
out vec3 vWorldPos;

vec3 evalPetal(
  float u,
  float v,
  float tier,
  float yOff,
  float localBloom,
  float phi,
  float baseR,
  float H,
  float angSpan,
  float tiltOpen,
  float curlOpen,
  float pSeed
) {
  float sv = v * 2.0 - 1.0;

  // Silky-smooth botanical garden-rose curvature (zero high-frequency crumpling or sawtooth folds!)
  float shoulder = pow(max(0.0, cos(sv * 1.40)), 0.46);
  float gentleAsym = 0.012 * sin(sv * 1.8 + pSeed * 6.28318) * u;
  float softWave = 0.011 * cos(sv * 3.0 + pSeed * 6.28318) * u
                 + 0.005 * sin(sv * 4.5 + pSeed * 10.4) * u * u;
  float scallop = 1.0 + softWave + gentleAsym - 0.012 * exp(-sv * sv * 10.0) * u;
  float uEff = clamp(u * (0.34 + 0.66 * shoulder) * scallop, 0.0, 1.04);
  float u01 = clamp(uEff, 0.0, 1.0);

  float belly = sin(pow(u01, 0.76) * 2.62);
  float tipFlick = pow(max(0.0, u01 - 0.74) / 0.26, 2.0) * (0.016 + 0.022 * tier);
  float rClosed = baseR * 0.46 + (0.038 + 0.118 * pow(tier, 0.78)) * belly + tipFlick;
  float yClosed = 0.135 + yOff * 0.65 + uEff * H * (1.02 - 0.05 * tier);

  float cup = (0.082 - 0.020 * tier) * sin(u01 * 3.14159 * 0.88) * (1.0 - sv * sv);
  float lipReflex = curlOpen * pow(max(0.0, u01 - 0.48) / 0.52, 1.82);
  float effTilt = tiltOpen + lipReflex * 0.58;
  float rOpen = baseR + uEff * H * sin(effTilt) + cup * 0.54 + lipReflex * 0.098;
  float yOpen = 0.122 + yOff + uEff * H * cos(effTilt) - lipReflex * 0.118 * (0.4 + 0.6 * tier) - sv * sv * 0.024 * u01;

  float r = mix(rClosed, rOpen, localBloom);
  float y = mix(yClosed, yOpen, localBloom);

  // Flowing vertex-weighted breeze & silk breathing wave (base u=0 pinned firmly at calyx!)
  float windWeight = pow(u01, 1.50);
  float wave = 0.012 * sin(uTime * 0.92 + phi * 2.0 + sv * 1.4) + 0.006 * cos(uTime * 1.45 + tier * 6.0);
  r += wave * windWeight * 0.58;
  y += wave * windWeight * 0.40;

  float widthEnv = pow(sin(clamp(u, 0.02, 1.0) * 3.14159 * 0.78), 0.56);
  float spanScale = mix(0.60 + 0.34 * widthEnv, 0.38 + 0.70 * widthEnv, localBloom);
  float gentleTwist = 0.020 * sin(uTime * 0.55 + pSeed * 6.28318) * windWeight;
  float theta = phi + gentleTwist + sv * angSpan * spanScale;

  return vec3(r * sin(theta), y, r * cos(theta));
}

void main() {
  float u = aUVMeta.x;
  float v = aUVMeta.y;
  vLocalUV = vec2(u, v);
  vRimMask = aUVMeta.w;

  float tier = aPos.x;
  float yOff = aPos.y;
  float delay = aPos.z;
  float localBloom = smoothstep(delay * 0.75, 1.0 - (1.0 - tier) * 0.06, uBloom);
  float phi = aParam.x;
  float baseR = aParam.y;
  float H = aParam.z;
  float angSpan = aParam.w;
  float sOffset = aOpen.x;
  float tOffset = aOpen.y;
  float tiltOpen = aOpen.z;
  float curlOpen = aOpen.w;
  float pSeed = fract(sOffset * 3.71 + tier * 1.9);

  vec3 pos = evalPetal(u, v, tier, yOff, localBloom, phi, baseR, H, angSpan, tiltOpen, curlOpen, pSeed);
  float du = u < 0.96 ? 0.025 : -0.025;
  float dv = v < 0.96 ? 0.025 : -0.025;
  vec3 pU = evalPetal(u + du, v, tier, yOff, localBloom, phi, baseR, H, angSpan, tiltOpen, curlOpen, pSeed);
  vec3 pV = evalPetal(u, v + dv, tier, yOff, localBloom, phi, baseR, H, angSpan, tiltOpen, curlOpen, pSeed);
  vec3 nrm = normalize(cross((pV - pos) / dv, (pU - pos) / du));

  // Per-petal screen-space orientation guarantee: Arabic & Latin phrases ALWAYS read right-side-up!
  vec3 c0 = evalPetal(0.55, 0.50, tier, yOff, localBloom, phi, baseR, H, angSpan, tiltOpen, curlOpen, pSeed);
  vec3 cU = evalPetal(0.60, 0.50, tier, yOff, localBloom, phi, baseR, H, angSpan, tiltOpen, curlOpen, pSeed);
  vec3 cV = evalPetal(0.55, 0.55, tier, yOff, localBloom, phi, baseR, H, angSpan, tiltOpen, curlOpen, pSeed);
  float screenDvX = (uViewProj * vec4(cV - c0, 0.0)).x;
  float screenDuY = (uViewProj * vec4(cU - c0, 0.0)).y;
  float vOriented = screenDvX >= 0.0 ? v : (1.0 - v);
  float uOriented = screenDuY <= 0.0 ? u : (1.0 - u);

  vTexUv = vec2(sOffset + vOriented * 1.90, tOffset + uOriented * 1.02);
  vTier = tier;
  vNormal = nrm;
  vWorldPos = pos;
  gl_Position = uViewProj * vec4(pos, 1.0);
}`;

    const ROSE_FS = `#version 300 es
precision highp float;
in vec2 vTexUv;
in vec2 vLocalUV;
in float vRimMask;
in float vTier;
in vec3 vNormal;
in vec3 vWorldPos;

uniform sampler2D uPetalAtlas;
uniform vec3 uCamEye;
uniform float uMeshAlpha;
uniform float uMacroFade;
uniform float uTime;
uniform float uHueShift;
uniform int uStyleMode; // 0=Stardust (A), 1=Silk Smoke (B), 2=Velvet SSS (C)

out vec4 outFrag;

float spike10(float x) {
  float x2 = x * x;
  float x4 = x2 * x2;
  return x4 * x4 * x2;
}

vec3 shiftHue(vec3 col, float angle) {
  if (abs(angle) < 0.001) return col;
  const vec3 k = vec3(0.577350269);
  float c = cos(angle), s = sin(angle);
  return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
}

void main() {
  vec2 uv = vTexUv;
  float u = vLocalUV.x;
  float sv = vLocalUV.y * 2.0 - 1.0;

  vec3 tex = texture(uPetalAtlas, uv).rgb;
  float uvRate = max(fwidth(uv.x), fwidth(uv.y));
  float fw = clamp(uvRate * 110.0, 0.018, 0.34);
  float crispStroke = smoothstep(0.46 - fw, 0.46 + fw, tex.r);
  float farBlend = smoothstep(0.0032, 0.013, uvRate);
  float tierBright = tex.g;
  float halo = tex.b;

  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  vec3 viewDir = normalize(uCamEye - vWorldPos);
  vec3 lightDir = normalize(vec3(-0.34, 0.72, 0.60));
  vec3 backLightDir = normalize(vec3(0.28, 0.55, -0.78));
  vec3 halfVec = normalize(lightDir + viewDir);

  float diff = max(dot(n, lightDir), 0.0);
  float wrapDiff = max(0.0, (dot(n, lightDir) + 0.45) / 1.45);
  float sss = pow(clamp(dot(viewDir, -backLightDir + n * 0.45), 0.0, 1.0), 2.4) * smoothstep(0.15, 0.95, u);
  float fres = pow(1.0 - clamp(abs(dot(n, viewDir)), 0.0, 1.0), 2.1);
  float spec = pow(max(dot(n, halfVec), 0.0), 26.0);

  float cavityAO = mix(0.28, 1.0, smoothstep(0.0, 0.50, u)) * mix(0.46, 1.0, vTier);
  float rubyLift = 1.0 - 0.62 * uMacroFade;

  float shimmerHash = fract(sin(dot(floor(uv * vec2(190.0, 120.0)), vec2(127.1, 311.7))) * 43758.5453);
  float farShimmer = 0.62 + 0.64 * smoothstep(0.25, 0.95, 0.5 + 0.5 * sin(shimmerHash * 6.28318 + uTime * 2.2));
  float strokeSoft = mix(crispStroke, pow(clamp(tex.r * 1.12, 0.0, 1.0), 0.85) * farShimmer, farBlend);

  // Per-pixel fine scalloped rim
  float rimWidth = mix(0.013, 0.0042, uMacroFade);
  float sideWidth = mix(0.016, 0.0055, uMacroFade);
  float pxRim = exp(-pow((1.0 - u) / rimWidth, 2.0)) +
                0.62 * exp(-pow((1.0 - abs(sv)) / sideWidth, 2.0)) * smoothstep(0.22, 0.78, u);
  float bead = 0.52 + 0.68 * pow(0.5 + 0.5 * sin(sv * 68.0 + uTime * 1.5 + vTier * 17.0), 2.0);

  vec3 lit;
  if (uStyleMode == 0) {
    // OPTION A — Botanical Point-Cloud & Fine Micro-Script
    vec3 velvetBase = vec3(0.032, 0.004, 0.016)
                    + vec3(0.32, 0.048, 0.145) * rubyLift * wrapDiff * cavityAO
                    + vec3(0.46, 0.085, 0.21) * (sss * 0.65 + fres * 0.78) * cavityAO;
    vec3 colW = vec3(0.92, 0.36, 0.62);
    vec3 colM = vec3(1.00, 0.68, 0.86);
    vec3 colH = vec3(1.00, 0.96, 0.98);
    vec3 pTint = tierBright > 0.75 ? mix(colM, colH, (tierBright - 0.75) / 0.25) : mix(colW, colM, clamp((tierBright - 0.25) / 0.50, 0.0, 1.0));
    vec3 textGlow = pTint * (strokeSoft * 1.52 + halo * mix(0.68, 0.92, farBlend)) * (0.90 + 0.35 * diff + 0.25 * fres) * (0.55 + 0.45 * cavityAO);
    vec3 rimCol = vec3(1.0, 0.86, 0.95) * min(1.35, pxRim) * bead * (0.78 + 0.48 * cavityAO) * (1.0 - 0.32 * uMacroFade);
    lit = velvetBase + textGlow + rimCol;
  } else if (uStyleMode == 1) {
    // OPTION B — Glowing Lilies Signature Style (Blush-ivory ASCII silk + caustic waves!)
    float caustic = 1.0 + 0.85 * spike10(0.5 + 0.5 * cos(6.28318 * (u * 1.35 + sv * 0.25 - uTime * 0.24)));
    vec3 blushBase = vec3(0.022, 0.005, 0.015)
                   + vec3(0.28, 0.085, 0.175) * rubyLift * (0.35 + 0.65 * wrapDiff) * cavityAO
                   + vec3(0.36, 0.14, 0.24) * fres * cavityAO * 0.65;
    vec3 colW = vec3(0.92, 0.42, 0.68);
    vec3 colM = vec3(1.00, 0.72, 0.86);
    vec3 colH = vec3(1.00, 0.96, 0.98);
    vec3 pTint = tierBright > 0.75 ? mix(colM, colH, (tierBright - 0.75) / 0.25) : mix(colW, colM, clamp((tierBright - 0.25) / 0.50, 0.0, 1.0));
    vec3 textGlow = pTint * (strokeSoft * 1.18 + halo * 0.74) * caustic * (0.78 + 0.32 * diff) * (0.52 + 0.48 * cavityAO);
    vec3 rimCol = vec3(1.0, 0.88, 0.95) * min(1.25, pxRim) * bead * caustic * 0.76 * (1.0 - 0.32 * uMacroFade);
    lit = blushBase + textGlow + rimCol;
  } else {
    // OPTION C — AAA Subsurface-Lit Silk Velvet (Unreal-style backlit ruby translucency + satin sheen!)
    float radialVeins = 0.90 + 0.10 * sin(sv * 42.0 + sin(u * 6.0) * 1.4);
    vec3 deepVelvet = vec3(0.022, 0.001, 0.008)
                    + vec3(0.36, 0.022, 0.088) * rubyLift * wrapDiff * radialVeins * cavityAO
                    + vec3(0.68, 0.095, 0.22) * sss * (0.65 + 0.35 * rubyLift)
                    + vec3(0.42, 0.065, 0.16) * fres * cavityAO
                    + vec3(1.0, 0.78, 0.88) * spec * 0.24 * cavityAO;
    vec3 colW = vec3(0.95, 0.56, 0.74);
    vec3 colM = vec3(1.00, 0.82, 0.90);
    vec3 colH = vec3(1.00, 0.97, 0.98);
    vec3 pTint = tierBright > 0.75 ? mix(colM, colH, (tierBright - 0.75) / 0.25) : mix(colW, colM, clamp((tierBright - 0.25) / 0.50, 0.0, 1.0));
    float scriptAmt = mix(1.05, 0.62, farBlend);
    vec3 embroidery = pTint * (strokeSoft * scriptAmt + halo * 0.38) * (0.85 + 0.25 * diff) * (0.55 + 0.45 * cavityAO);
    vec3 silkEdge = vec3(1.0, 0.72, 0.84) * min(0.95, pxRim) * (0.55 + 0.45 * sss) * (1.0 - 0.38 * uMacroFade);
    lit = deepVelvet + embroidery + silkEdge;
  }

  lit = shiftHue(lit, uHueShift);
  outFrag = vec4(lit * uMeshAlpha, uMeshAlpha);
}`;

    // Unified PBR Botanical Foliage Shader (alpha-feathered serrated 3-leaflet sprays + branching veins + Two-Sided SSS + Style A/B/C!)
    const LEAF_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec4 aUV;   // x=tu, y=tv, z=kind (0=leaflet,1=sepal,2=stem/twig), w=localU
layout(location = 2) in vec4 aMeta; // x=sv, yzw=normal

uniform mat4 uViewProj;
uniform float uTime;

out vec2 vTexUv;
out float vKind;
out float vLocalU;
out float vSV;
out vec3 vNormal;
out vec3 vWorldPos;

void main() {
  vec3 pos = aPos;
  float distFromCalyx = max(0.0, 0.135 - pos.y);
  // Flowing stem sway + extra organic tip flutter on leaflets!
  pos.x += 0.012 * distFromCalyx * sin(uTime * 0.92 + pos.y * 2.5);
  if (aUV.z < 0.5) {
    float tipWt = pow(clamp(aUV.w, 0.0, 1.0), 1.4);
    pos.y += 0.011 * tipWt * sin(uTime * 1.45 + pos.x * 6.0 + pos.y * 3.0);
    pos.z += 0.008 * tipWt * cos(uTime * 1.15 + pos.x * 5.0);
  }
  vTexUv = aUV.xy;
  vKind = aUV.z;
  vLocalU = aUV.w;
  vSV = aMeta.x;
  vNormal = normalize(aMeta.yzw);
  vWorldPos = pos;
  gl_Position = uViewProj * vec4(pos, 1.0);
}`;

    const LEAF_FS = `#version 300 es
precision highp float;
in vec2 vTexUv;
in float vKind;
in float vLocalU;
in float vSV;
in vec3 vNormal;
in vec3 vWorldPos;

uniform sampler2D uLeafPBR;
uniform vec3 uCamEye;
uniform float uMeshAlpha;
uniform float uOverheadFade;
uniform float uTime;
uniform int uStyleMode; // 0=Stardust (A), 1=Silk Smoke (B), 2=Velvet SSS (C)

out vec4 outFrag;

float spike10(float x) {
  float x2 = x * x;
  float x4 = x2 * x2;
  return x4 * x4 * x2;
}

void main() {
  float vis = uMeshAlpha * (1.0 - uOverheadFade);
  if (vis < 0.01) discard;

  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  vec3 viewDir = normalize(uCamEye - vWorldPos);
  vec3 lightDir = normalize(vec3(-0.32, 0.78, 0.54));
  vec3 backDir = normalize(vec3(0.25, 0.55, -0.78));

  float ndv = clamp(abs(dot(n, viewDir)), 0.0, 1.0);
  float fres = pow(1.0 - ndv, 1.9);

  vec3 outCol;
  float outA;

  if (vKind < 1.5) {
    // Sample 1024x1024 Procedural Botanical Leaf PBR Atlas:
    //   R = feathered serrated silhouette mask, G = branching venation, B = SSS thinness, A = micro-letters + stipple
    vec4 pbr = texture(uLeafPBR, vTexUv);
    float mask = smoothstep(0.06, 0.58, pbr.r);
    if (mask < 0.01) discard;
    float veins = pbr.g;
    float thinSSS = pbr.b;
    float script = pbr.a;

    // Screen-space bump normal perturbation from branching veins (zero polygon flatness!)
    float vx = dFdx(veins);
    float vy = dFdy(veins);
    vec3 bumpN = normalize(n - vec3(vx, vy, 0.0) * 6.5);
    float wrapDiff = max(0.0, (dot(bumpN, lightDir) + 0.52) / 1.52);
    float sss = pow(clamp(dot(viewDir, -backDir + bumpN * 0.45), 0.0, 1.0), 2.1) * (0.45 + 0.85 * thinSSS);

    float sepFade = vKind > 0.5 ? smoothstep(0.04, 0.24, vLocalU) * (1.0 - smoothstep(0.92, 1.0, vLocalU)) : 1.0;
    float m = mask * sepFade * vis;

    if (uStyleMode == 0) {
      // OPTION A — Ethereal Emerald-Aqua Point-Cloud Veins & Fine Script
      float edgeHalo = smoothstep(0.06, 0.42, pbr.r) * (1.0 - smoothstep(0.55, 0.92, pbr.r));
      vec3 body = vec3(0.02, 0.16, 0.12) * (0.35 + 0.55 * wrapDiff);
      vec3 veinCol = vec3(0.42, 0.98, 0.78) * (veins * 0.88 + edgeHalo * 0.65);
      vec3 txtCol = vec3(0.76, 1.0, 0.92) * smoothstep(0.28, 0.78, script) * 0.62;
      outCol = (body + veinCol + txtCol + vec3(0.32, 0.95, 0.72) * sss * 0.26) * m;
      outA = m * 0.76;
    } else if (uStyleMode == 1) {
      // OPTION B — Glowing Lilies Stippled Chartreuse-Mint + Caustic Light Waves
      float caustic = 1.0 + 0.82 * spike10(0.5 + 0.5 * cos(6.28318 * (vLocalU * 1.15 - uTime * 0.24)));
      float edgeGlow = smoothstep(0.08, 0.45, pbr.r) * (1.0 - smoothstep(0.58, 0.95, pbr.r));
      vec3 body = vec3(0.04, 0.18, 0.08) * (0.32 + 0.48 * wrapDiff);
      vec3 veinCol = vec3(0.66, 0.98, 0.56) * (veins * 0.72 + edgeGlow * 0.55) * caustic;
      vec3 txtCol = vec3(0.86, 1.0, 0.78) * smoothstep(0.24, 0.76, script) * 0.78 * caustic;
      outCol = (body + veinCol + txtCol) * m;
      outA = m * 0.80;
    } else {
      // OPTION C — AAA Unreal-Style Two-Sided Foliage Subsurface Scattering & Sculpted Emerald Veins
      vec3 darkJade = vec3(0.012, 0.082, 0.038);
      vec3 sunlitMoss = vec3(0.072, 0.285, 0.120);
      vec3 sssGold = vec3(0.36, 0.78, 0.28);
      vec3 veinMint = vec3(0.38, 0.80, 0.46);
      vec3 sheen = vec3(0.68, 0.96, 0.78) * fres * 0.22;
      vec3 body = mix(darkJade, sunlitMoss, wrapDiff) * (0.88 - 0.18 * thinSSS);
      vec3 litVeins = veinMint * veins * (0.34 + 0.30 * wrapDiff);
      vec3 subSurf = sssGold * sss * 0.44;
      vec3 subtleTxt = vec3(0.68, 0.96, 0.76) * smoothstep(0.36, 0.86, script) * 0.22;
      outCol = (body + litVeins + subSurf + sheen + subtleTxt) * m;
      outA = m * 0.95;
    }
  } else {
    // Graceful organic stem & compound petiole twigs (soft translucent glow, never blown-out white!)
    float coreSoft = pow(ndv, 0.92);
    float bottomFade = smoothstep(1.0, 0.88, vLocalU);
    float topHide = smoothstep(0.015, 0.06, vLocalU);
    float m = bottomFade * topHide * vis;
    if (uStyleMode == 0) {
      vec3 col = mix(vec3(0.08, 0.44, 0.34), vec3(0.46, 0.88, 0.76), coreSoft * 0.78);
      outCol = col * (0.36 + 0.46 * coreSoft) * m;
      outA = m * coreSoft * 0.72;
    } else if (uStyleMode == 1) {
      float caustic = 1.0 + 0.50 * spike10(0.5 + 0.5 * cos(6.28318 * (vLocalU * 1.4 - uTime * 0.22)));
      vec3 col = mix(vec3(0.18, 0.46, 0.20), vec3(0.58, 0.86, 0.50), coreSoft * 0.75);
      outCol = col * (0.34 + 0.44 * coreSoft) * caustic * m;
      outA = m * coreSoft * 0.76;
    } else {
      vec3 stemCol = mix(vec3(0.03, 0.14, 0.06), vec3(0.20, 0.46, 0.18), max(0.0, dot(n, lightDir) * 0.5 + 0.5));
      outCol = (stemCol + vec3(0.32, 0.72, 0.38) * fres * 0.34) * m;
      outA = m * 0.96;
    }
  }

  outFrag = vec4(outCol, outA);
}`;

    const FOL_PTS_VS = `#version 300 es
precision highp float;
precision highp int;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec4 aInfo; // x=size, y=seed, z=kind, w=unused

uniform mat4 uViewProj;
uniform float uTime;
uniform float uMeshAlpha;
uniform float uOverheadFade;
uniform float uMacroFade;
uniform float uDpr;
uniform float uZoomScale;
uniform int uStyleMode;

out float vSeed;
out float vKind;
out float vAlpha;

void main() {
  float kind = aInfo.z;
  float seed = aInfo.y;
  vec3 pos = aPos;
  if (kind < 2.5) {
    float distFromCalyx = max(0.0, 0.135 - pos.y);
    pos.x += 0.012 * distFromCalyx * sin(uTime * 0.92 + pos.y * 2.5);
  } else {
    pos.y += 0.006 * sin(uTime * 1.6 + seed * 28.0);
  }

  float twinkle = 0.55 + 0.45 * sin(uTime * (2.0 + seed * 1.8) + seed * 41.0);
  float styleGain = uStyleMode == 0 ? 1.0 : (uStyleMode == 1 ? 0.62 : 0.34);
  float vis = kind < 2.5
    ? uMeshAlpha * (1.0 - uOverheadFade) * (kind > 1.5 ? max(0.45, styleGain) : styleGain)
    : uMeshAlpha * (1.0 - smoothstep(0.15, 0.65, uMacroFade)) * (uStyleMode == 0 ? 0.90 : (uStyleMode == 1 ? 0.50 : 0.25));

  vSeed = seed;
  vKind = kind;
  vAlpha = twinkle * vis;
  gl_Position = uViewProj * vec4(pos, 1.0);
  gl_PointSize = aInfo.x * uDpr * clamp(uZoomScale, 0.55, 1.55);
}`;

    const FOL_PTS_FS = `#version 300 es
precision highp float;
precision highp int;
in float vSeed;
in float vKind;
in float vAlpha;
uniform float uHueShift;
uniform int uStyleMode;
out vec4 outFrag;
vec3 shiftHue(vec3 col, float angle) {
  if (abs(angle) < 0.001) return col;
  const vec3 k = vec3(0.577350269);
  float c = cos(angle), s = sin(angle);
  return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
}
void main() {
  if (vAlpha < 0.01) discard;
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(q, q);
  if (r2 > 1.0) discard;
  float g = exp(-r2 * 4.0);
  vec3 col;
  if (vKind > 2.5) {
    col = shiftHue(mix(vec3(1.0, 0.56, 0.78), vec3(1.0, 0.90, 0.95), vSeed), uHueShift);
  } else if (uStyleMode == 1) {
    col = mix(vec3(0.60, 0.96, 0.50), vec3(0.92, 1.0, 0.84), vSeed);
  } else {
    col = mix(vec3(0.32, 0.96, 0.72), vec3(0.90, 1.0, 0.95), smoothstep(0.35, 0.95, vSeed));
  }
  float a = g * vAlpha * (vKind > 1.5 && vKind < 2.5 ? 0.10 : 0.32);
  outFrag = vec4(col * a, a * 0.12);
}`;

    const COAL_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aTarget;
layout(location = 1) in vec4 aOffset;
uniform mat4 uViewProj;
uniform float uAssemble;
uniform float uTime;
out vec3 vCol;
out float vAlpha;
void main() {
  float seed = aOffset.w;
  float localA = clamp((uAssemble - seed * 0.16) / 0.84, 0.0, 1.0);
  float ease = 1.0 - pow(1.0 - localA, 3.0);
  float disp = 1.0 - ease;
  float ang = disp * (2.2 + seed * 1.4);
  float ca = cos(ang), sa = sin(ang);
  vec3 off = aOffset.xyz * disp;
  vec3 swirled = vec3(off.x * ca - off.z * sa, off.y, off.x * sa + off.z * ca);
  vec3 pos = aTarget.xyz + swirled;
  bool isGreen = aTarget.w > 0.5;
  float calyxFlash = exp(-length(aTarget.xyz - vec3(0.0, 0.14, 0.0)) * 8.5) * sin(clamp(uAssemble * 1.25, 0.0, 1.0) * 3.14159);
  vec3 basePink = mix(vec3(0.95, 0.34, 0.62), vec3(1.0, 0.84, 0.93), fract(seed * 7.3));
  vec3 baseMint = mix(vec3(0.28, 0.92, 0.66), vec3(0.84, 1.0, 0.93), fract(seed * 5.1));
  vCol = mix(isGreen ? baseMint : basePink, vec3(1.0, 0.97, 0.99), clamp(calyxFlash * 1.35, 0.0, 0.92));
  float twinkle = 0.62 + 0.38 * sin(uTime * 6.5 + seed * 42.0);
  vAlpha = (1.0 - smoothstep(0.72, 0.99, uAssemble)) * twinkle * (0.62 + 0.85 * calyxFlash);
  gl_Position = uViewProj * vec4(pos, 1.0);
  gl_PointSize = (3.4 + 4.0 * step(0.84, seed) + 4.0 * calyxFlash + (seed < 0.22 ? 11.0 * disp : 0.0));
}`;

    const COAL_FS = `#version 300 es
precision highp float;
in vec3 vCol;
in float vAlpha;
uniform float uHueShift;
out vec4 outFrag;
vec3 shiftHue(vec3 col, float angle) {
  if (abs(angle) < 0.001) return col;
  const vec3 k = vec3(0.577350269);
  float c = cos(angle), s = sin(angle);
  return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
}
void main() {
  if (vAlpha < 0.01) discard;
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(q, q);
  if (r2 > 1.0) discard;
  float g = exp(-r2 * 3.8);
  vec3 c = vCol.g > vCol.r ? vCol : shiftHue(vCol, uHueShift);
  outFrag = vec4(c * g * vAlpha, g * vAlpha);
}`;

    const DUST_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aDust;
uniform mat4 uViewProj;
uniform float uTime;
uniform float uAssemble;
uniform float uDpr;
uniform int uStyleMode;
out vec3 vCol;
out float vTwinkle;
out float vKind;
void main() {
  vec3 p = aDust.xyz;
  float k = aDust.w;
  float sub = fract(k);
  vKind = floor(k);

  if (k < 2.0) {
    // Sweeping champagne-pink ribbon prominent in Style A, soft subtle mist in C, hidden in B (B uses silk smoke!)
    float styleK = uStyleMode == 0 ? 1.0 : (uStyleMode == 1 ? 0.16 : 0.42);
    float rot = uTime * 0.08;
    float c = cos(rot), s = sin(rot);
    p.xz = vec2(p.x * c - p.z * s, p.x * s + p.z * c);
    p.y += 0.018 * sin(uTime * 0.9 + sub * 12.0);
    if (k < 1.0) {
      vCol = mix(vec3(1.0, 0.56, 0.78), vec3(1.0, 0.86, 0.72), step(0.45, sub));
      vTwinkle = (0.45 + 0.55 * pow(0.5 + 0.5 * sin(uTime * 2.6 + sub * 31.0), 2.0)) * smoothstep(0.05, 0.7, uAssemble) * styleK;
      gl_Position = uViewProj * vec4(p, 1.0);
      gl_PointSize = (2.0 + 2.2 * sub) * uDpr;
    } else {
      vCol = mix(vec3(1.0, 0.88, 0.74), vec3(1.0, 0.74, 0.88), sub);
      vTwinkle = (0.55 + 0.45 * sin(uTime * 2.2 + sub * 24.0)) * smoothstep(0.1, 0.8, uAssemble) * styleK;
      gl_Position = uViewProj * vec4(p, 1.0);
      gl_PointSize = (8.0 + 7.0 * sub) * uDpr;
    }
  } else if (k < 3.0) {
    vCol = sub < 0.6 ? vec3(0.96, 0.94, 1.0) : (sub < 0.82 ? vec3(1.0, 0.76, 0.90) : vec3(0.74, 0.88, 1.0));
    vTwinkle = (0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * 1.7 + sub * 37.0), 3.0)) * (uStyleMode == 1 ? 0.55 : 1.0);
    gl_Position = uViewProj * vec4(p, 1.0);
    gl_PointSize = (1.8 + 2.4 * step(0.7, sub)) * uDpr;
  } else if (k < 4.0) {
    vCol = sub < 0.68 ? vec3(1.0, 0.98, 0.96) : (sub < 0.86 ? vec3(1.0, 0.78, 0.92) : vec3(0.80, 0.92, 1.0));
    vTwinkle = 0.48 + 0.52 * pow(0.5 + 0.5 * sin(uTime * 1.9 + sub * 19.0), 2.0);
    gl_Position = uViewProj * vec4(p, 1.0);
    gl_PointSize = (12.0 + 13.0 * pow(sub, 1.6)) * uDpr;
  } else {
    // Drifting golden-mint firefly spores (prominent in Style C!)
    float life = fract(uTime * (0.045 + sub * 0.03) + sub * 7.0);
    p.y += life * 0.42;
    p.x += 0.035 * sin(life * 9.0 + sub * 20.0);
    float spK = uStyleMode == 2 ? 1.0 : (uStyleMode == 1 ? 0.42 : 0.25);
    vCol = mix(vec3(0.72, 1.0, 0.56), vec3(1.0, 0.88, 0.62), sub);
    vTwinkle = sin(life * 3.14159) * (0.55 + 0.45 * sin(uTime * 4.5 + sub * 30.0)) * spK;
    gl_Position = uViewProj * vec4(p, 1.0);
    gl_PointSize = (3.8 + 4.4 * sub) * uDpr;
  }
}`;

    const DUST_FS = `#version 300 es
precision highp float;
in vec3 vCol;
in float vTwinkle;
in float vKind;
uniform float uHueShift;
out vec4 outFrag;
vec3 shiftHue(vec3 col, float angle) {
  if (abs(angle) < 0.001) return col;
  const vec3 k = vec3(0.577350269);
  float c = cos(angle), s = sin(angle);
  return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
}
void main() {
  if (vTwinkle < 0.01) discard;
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float shape;
  if (vKind == 1.0 || vKind == 3.0) {
    float astroid = pow(abs(q.x), 0.56) + pow(abs(q.y), 0.56);
    float spikes = pow(max(0.0, 1.0 - astroid), 2.2);
    float crossRay = exp(-abs(q.x) * 9.0) * exp(-abs(q.y) * 1.8) + exp(-abs(q.y) * 9.0) * exp(-abs(q.x) * 1.8);
    shape = spikes * 1.15 + crossRay * 0.45;
  } else {
    float r2 = dot(q, q);
    if (r2 > 1.0) discard;
    shape = exp(-r2 * 4.2);
  }
  if (shape < 0.015) discard;
  vec3 c = vKind < 1.5 ? shiftHue(vCol, uHueShift) : vCol;
  outFrag = vec4(c * shape * vTwinkle, shape * vTwinkle);
}`;

    const QUAD_VS = `#version 300 es
precision highp float;
const vec2 POS[4] = vec2[](vec2(-1,-1), vec2(1,-1), vec2(-1,1), vec2(1,1));
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

    const BLUR_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uStep;
uniform float uThreshold;
out vec4 outFrag;
void main() {
  vec3 acc = vec3(0.0);
  float wSum = 0.0;
  for (int i = -4; i <= 4; i++) {
    float fi = float(i);
    float w = exp(-(fi * fi) / 5.5);
    vec3 s = texture(uTex, clamp(vUv + uStep * fi, 0.0, 1.0)).rgb;
    if (uThreshold > 0.0) {
      float lum = dot(s, vec3(0.299, 0.587, 0.114));
      s *= smoothstep(uThreshold, uThreshold + 0.38, lum);
    }
    acc += s * w;
    wSum += w;
  }
  outFrag = vec4(acc / wSum, 1.0);
}`;

    const COMP_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSceneTex;
uniform sampler2D uBloomTex;
uniform sampler2D uNameTex;
uniform float uTime;
uniform float uNameFade;
uniform float uMacroFade;
uniform int uStyleMode;
uniform float uHueShift;
uniform float uAspect;
out vec4 outFrag;

float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), u.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { return 0.57 * vnoise(p) + 0.29 * vnoise(p * 2.03 + 1.7) + 0.14 * vnoise(p * 4.12 + 3.4); }
float spike10(float x) { float x2 = x * x; float x4 = x2 * x2; return x4 * x4 * x2; }
vec3 shiftHue(vec3 col, float angle) {
  if (abs(angle) < 0.001) return col;
  const vec3 k = vec3(0.577350269);
  float c = cos(angle), s = sin(angle);
  return max(col * c + cross(k, col) * s + k * dot(k, col) * (1.0 - c), vec3(0.0));
}

void main() {
  vec4 sceneTap = texture(uSceneTex, vUv);
  vec3 scene = sceneTap.rgb;
  vec3 bloom = texture(uBloomTex, vUv).rgb;
  vec3 nameGlow = texture(uNameTex, vUv).rgb;

  float r = length(vUv - 0.5);
  vec3 space;

  if (uStyleMode == 1) {
    // OPTION B — Glowing Lilies Warped FBM Silk Smoke rising behind the rose!
    vec2 ctr = uAspect >= 1.15 ? vec2(0.35, 0.50) : vec2(0.50, 0.50);
    float env = exp(-pow(length((vUv - ctr) * vec2(uAspect * 0.85, 0.88)) / 0.44, 2.0));
    vec2 sp = vUv * vec2(uAspect, 1.0) * 2.2;
    float d = uTime * 0.04;
    float w1 = fbm(sp + vec2(d, -d * 1.4));
    float w2 = fbm(sp + vec2(4.2 - d * 0.8, 1.9 - d * 1.1));
    float n0 = fbm(sp * 1.2 + vec2(1.4 * w1, 1.1 * w2 - d));
    float n1 = fbm(sp * 2.2 + vec2(1.2 * w2, -0.8 * w1));
    float veil = smoothstep(0.42, 0.96, 0.5 + 0.5 * cos(n0 * 21.0 - 1.7));
    float wisp = (0.25 + 0.75 * veil) * spike10(0.5 + 0.5 * cos(n1 * 40.0));
    vec3 smTint = shiftHue(mix(vec3(0.45, 0.14, 0.28), vec3(0.95, 0.48, 0.70), min(1.0, wisp * 0.7)), uHueShift);
    vec3 smoke = smTint * (0.14 * veil + 0.20 * wisp) * (0.14 + 1.15 * env) * (1.0 - uMacroFade * 0.85);
    space = vec3(4.0, 2.0, 3.0) / 255.0 + smoke;
  } else if (uStyleMode == 2) {
    // OPTION C — Deep midnight plum-indigo nebula + soft diagonal light veil
    vec3 voidBg = mix(vec3(0.032, 0.012, 0.052), vec3(0.008, 0.003, 0.018), smoothstep(0.0, 0.88, r));
    vec2 sp = vUv * vec2(uAspect, 1.0) * 1.6 + vec2(uTime * 0.015, -uTime * 0.01);
    float neb = fbm(sp) * 0.65 * exp(-pow(length(vUv - vec2(0.76, 0.56)) / 0.50, 2.0));
    float rib = exp(-pow(abs((vUv.y - 0.36) - 0.16 * sin(vUv.x * 5.2 + uTime * 0.25)) / 0.08, 2.0)) * 0.08;
    vec3 nebCol = shiftHue(vec3(0.32, 0.12, 0.42), uHueShift * 0.5);
    vec3 ribCol = shiftHue(vec3(0.85, 0.48, 0.62), uHueShift);
    space = (voidBg + nebCol * neb * 0.55 + ribCol * rib) * (1.0 - uMacroFade * 0.85);
  } else {
    // OPTION A — Cosmic plum-black starry night
    vec3 voidBg = mix(vec3(0.024, 0.007, 0.032), vec3(0.007, 0.002, 0.011), smoothstep(0.0, 0.88, r));
    float neb = exp(-pow(length(vUv - vec2(0.82, 0.42)) / 0.48, 2.0)) * 0.65 +
                exp(-pow(length(vUv - vec2(0.22, 0.68)) / 0.42, 2.0)) * 0.30;
    space = (voidBg + vec3(0.082, 0.018, 0.092) * neb) * (1.0 - uMacroFade * 0.85);
  }

  float fadeName = min(1.0, uTime / 1.6) * (0.88 + 0.12 * sin(uTime * 1.4)) * uNameFade;
  float lumScene = dot(scene, vec3(0.3, 0.59, 0.11));
  float occ = max(sceneTap.a, smoothstep(0.02, 0.16, lumScene));

  float bloomAmt = uStyleMode == 2 ? mix(0.32, 0.20, uMacroFade) : mix(0.46, 0.26, uMacroFade);
  vec3 col = space * (1.0 - sceneTap.a * 0.92) + nameGlow * fadeName * (1.0 - occ * 0.96) + scene + bloom * bloomAmt;

  col = col / (1.0 + col * 0.18);
  outFrag = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

    const roseProg = link(ROSE_VS, ROSE_FS);
    const leafProg = link(LEAF_VS, LEAF_FS);
    const folPtsProg = link(FOL_PTS_VS, FOL_PTS_FS);
    const coalProg = link(COAL_VS, COAL_FS);
    const dustProg = link(DUST_VS, DUST_FS);
    const blurProg = link(QUAD_VS, BLUR_FS);
    const compProg = link(QUAD_VS, COMP_FS);

    function makeTexture(cv, repeat) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      if (anisoExt) {
        const maxAniso = gl.getParameter(anisoExt.MAX_TEXTURE_FILTER_ANISOTROPIC_EXT);
        gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPIC_EXT, Math.min(8, maxAniso));
      }
      return tex;
    }

    if (!cachedPetalCanvas) cachedPetalCanvas = createWeightedPetalCalligraphyCanvas(2048, 2048, 26, 40);
    if (!cachedLeafPBRCanvas) cachedLeafPBRCanvas = createBotanicalLeafPBRCanvas(1024);
    const petalAtlasTex = makeTexture(cachedPetalCanvas, true);
    const leafPBRTex = makeTexture(cachedLeafPBRCanvas, false);

    const nameTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, nameTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nameCanvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    const geom = buildRoseGeometry();
    const bufs = [];
    function attachAttr(arr, loc, comps) {
      const b = gl.createBuffer();
      bufs.push(b);
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, comps, gl.FLOAT, false, 0, 0);
    }

    const roseVAO = gl.createVertexArray();
    gl.bindVertexArray(roseVAO);
    attachAttr(geom.aPos, 0, 3);
    attachAttr(geom.aUVMeta, 1, 4);
    attachAttr(geom.aParam, 2, 4);
    attachAttr(geom.aOpen, 3, 4);
    const ebo = gl.createBuffer();
    bufs.push(ebo);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geom.indices, gl.STATIC_DRAW);

    const leafVAO = gl.createVertexArray();
    gl.bindVertexArray(leafVAO);
    attachAttr(geom.fPos, 0, 3);
    attachAttr(geom.fUV, 1, 4);
    attachAttr(geom.fMeta, 2, 4);
    const fEbo = gl.createBuffer();
    bufs.push(fEbo);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, fEbo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geom.fIndices, gl.STATIC_DRAW);

    const folVAO = gl.createVertexArray();
    gl.bindVertexArray(folVAO);
    attachAttr(geom.folPos, 0, 3);
    attachAttr(geom.folInfo, 1, 4);

    const coalVAO = gl.createVertexArray();
    gl.bindVertexArray(coalVAO);
    attachAttr(geom.coalTarget, 0, 4);
    attachAttr(geom.coalOffset, 1, 4);

    const dustVAO = gl.createVertexArray();
    gl.bindVertexArray(dustVAO);
    attachAttr(geom.dustData, 0, 4);

    const quadVAO = gl.createVertexArray();
    gl.bindVertexArray(null);

    const sceneFBO = makeFBO(outW, outH, true);
    const bloomW = Math.max(160, Math.round(outW / 2));
    const bloomH = Math.max(160, Math.round(outH / 2));
    const bloomFboA = makeFBO(bloomW, bloomH, false);
    const bloomFboB = makeFBO(bloomW, bloomH, false);

    let userYaw = 0, userPitch = 0, userZoom = 1, autoTour = true, dragging = false, lastX = 0, lastY = 0;
    function onDown(e) { dragging = true; lastX = e.clientX; lastY = e.clientY; }
    function onMove(e) {
      if (!dragging) return;
      autoTour = false;
      userYaw -= (e.clientX - lastX) * 0.008;
      userPitch = Math.max(-0.45, Math.min(1.18, userPitch + (e.clientY - lastY) * 0.006));
      lastX = e.clientX; lastY = e.clientY;
    }
    function onUp() { dragging = false; }
    function onWheel(e) {
      e.preventDefault();
      autoTour = false;
      userZoom = Math.max(0.65, Math.min(9.5, userZoom * (e.deltaY > 0 ? 0.89 : 1.12)));
    }
    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    function mat4Perspective(fovRad, aspect, near, far) {
      const f = 1.0 / Math.tan(fovRad / 2);
      const nf = 1 / (near - far);
      return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
    }
    function mat4LookAt(eye, center, up) {
      let zx = eye[0] - center[0], zy = eye[1] - center[1], zz = eye[2] - center[2];
      const zl = Math.hypot(zx, zy, zz) || 1; zx /= zl; zy /= zl; zz /= zl;
      let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
      const xl = Math.hypot(xx, xy, xz) || 1; xx /= xl; xy /= xl; xz /= xl;
      const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      return new Float32Array([
        xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
        -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
        -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
        -(zx * eye[0] + zy * eye[1] + zz * eye[2]), 1,
      ]);
    }
    function mul4(a, b) {
      const out = new Float32Array(16);
      for (let c = 0; c < 4; c++) {
        for (let r = 0; r < 4; r++) {
          out[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3];
        }
      }
      return out;
    }
    function smoothstep(a, b, x) { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
    function mixScalar(a, b, k) { return a + (b - a) * k; }

    const uR = {
      vp: gl.getUniformLocation(roseProg, "uViewProj"),
      bloom: gl.getUniformLocation(roseProg, "uBloom"),
      time: gl.getUniformLocation(roseProg, "uTime"),
      petalAtlas: gl.getUniformLocation(roseProg, "uPetalAtlas"),
      eye: gl.getUniformLocation(roseProg, "uCamEye"),
      alpha: gl.getUniformLocation(roseProg, "uMeshAlpha"),
      macro: gl.getUniformLocation(roseProg, "uMacroFade"),
      hue: gl.getUniformLocation(roseProg, "uHueShift"),
      style: gl.getUniformLocation(roseProg, "uStyleMode"),
    };
    const uL = {
      vp: gl.getUniformLocation(leafProg, "uViewProj"),
      time: gl.getUniformLocation(leafProg, "uTime"),
      leafPBR: gl.getUniformLocation(leafProg, "uLeafPBR"),
      eye: gl.getUniformLocation(leafProg, "uCamEye"),
      alpha: gl.getUniformLocation(leafProg, "uMeshAlpha"),
      overhead: gl.getUniformLocation(leafProg, "uOverheadFade"),
      style: gl.getUniformLocation(leafProg, "uStyleMode"),
    };
    const uFP = {
      vp: gl.getUniformLocation(folPtsProg, "uViewProj"),
      time: gl.getUniformLocation(folPtsProg, "uTime"),
      alpha: gl.getUniformLocation(folPtsProg, "uMeshAlpha"),
      overhead: gl.getUniformLocation(folPtsProg, "uOverheadFade"),
      macro: gl.getUniformLocation(folPtsProg, "uMacroFade"),
      dpr: gl.getUniformLocation(folPtsProg, "uDpr"),
      zoomScale: gl.getUniformLocation(folPtsProg, "uZoomScale"),
      hue: gl.getUniformLocation(folPtsProg, "uHueShift"),
      style: gl.getUniformLocation(folPtsProg, "uStyleMode"),
    };
    const uCoal = {
      vp: gl.getUniformLocation(coalProg, "uViewProj"),
      assemble: gl.getUniformLocation(coalProg, "uAssemble"),
      time: gl.getUniformLocation(coalProg, "uTime"),
      hue: gl.getUniformLocation(coalProg, "uHueShift"),
    };
    const uD = {
      vp: gl.getUniformLocation(dustProg, "uViewProj"),
      time: gl.getUniformLocation(dustProg, "uTime"),
      assemble: gl.getUniformLocation(dustProg, "uAssemble"),
      dpr: gl.getUniformLocation(dustProg, "uDpr"),
      hue: gl.getUniformLocation(dustProg, "uHueShift"),
      style: gl.getUniformLocation(dustProg, "uStyleMode"),
    };
    const uB = {
      tex: gl.getUniformLocation(blurProg, "uTex"),
      step: gl.getUniformLocation(blurProg, "uStep"),
      thresh: gl.getUniformLocation(blurProg, "uThreshold"),
    };
    const uC = {
      scene: gl.getUniformLocation(compProg, "uSceneTex"),
      bloom: gl.getUniformLocation(compProg, "uBloomTex"),
      name: gl.getUniformLocation(compProg, "uNameTex"),
      time: gl.getUniformLocation(compProg, "uTime"),
      nameFade: gl.getUniformLocation(compProg, "uNameFade"),
      macroFade: gl.getUniformLocation(compProg, "uMacroFade"),
      style: gl.getUniformLocation(compProg, "uStyleMode"),
      hue: gl.getUniformLocation(compProg, "uHueShift"),
      aspect: gl.getUniformLocation(compProg, "uAspect"),
    };

    function stepFrame(t) {
      const mScale = motionScale();
      // Keep the reveal at normal pace, then calm ongoing motion.
      const mt = t < 10.2 ? t : 10.2 + (t - 10.2) * mScale;
      // Under reduced motion, hold a calm static camera instead of sweeping through the auto tour.
      const cycle = reducedMotion() ? 5.0 : (t < 32.0 ? t : 6.0 + ((t - 32.0) % 26.0));
      const assemble = t < 1.85 ? smoothstep(0.0, 1.75, t) : 1.0;
      const meshAlpha = t < 1.85 ? smoothstep(0.35, 1.55, t) : 1.0;
      const openWave = t < 1.2 ? 0.04 : t < 7.2 ? 0.04 + 0.94 * smoothstep(1.2, 6.8, t) : 0.96 + 0.04 * mScale * Math.sin(mt * 0.65);

      const aspect = outW / outH;
      const isPortrait = aspect < 0.88;

      let zoomDist, camPitch, camYaw, targetX = 0.0, targetY = 0.0, targetZ = 0.0, macroAmt = 0.0;

      if (autoTour) {
        const toOverhead = smoothstep(3.4, 11.2, cycle) * (1.0 - smoothstep(24.2, 29.8, cycle));
        const toMidZoom = smoothstep(10.0, 14.8, cycle) * (1.0 - smoothstep(24.4, 29.5, cycle));
        macroAmt = smoothstep(14.0, 17.8, cycle) * (1.0 - smoothstep(23.8, 27.2, cycle));
        const heroEnd = smoothstep(25.0, 30.2, cycle);

        const earlyYaw = 0.36 * smoothstep(2.5, 10.5, cycle);
        const overheadSpin = 0.95 * smoothstep(10.0, 24.5, cycle);
        camYaw = (earlyYaw + overheadSpin) * (1.0 - 0.82 * heroEnd);

        const basePitch = 0.09 + 1.01 * toOverhead;
        camPitch = mixScalar(basePitch, 0.98, macroAmt);
        camPitch = mixScalar(camPitch, 0.34, heroEnd * (1.0 - macroAmt));

        const startY = isPortrait ? 0.06 : -0.10;
        targetY = mixScalar(startY, 0.24, smoothstep(3.6, 10.6, cycle));
        targetY = mixScalar(targetY, 0.16, macroAmt);
        targetY = mixScalar(targetY, isPortrait ? 0.05 : -0.02, heroEnd * (1.0 - macroAmt));

        const wideDist = isPortrait ? 2.75 : 2.38;
        zoomDist = mixScalar(wideDist, isPortrait ? 1.16 : 0.94, toMidZoom);
        zoomDist = mixScalar(zoomDist, isPortrait ? 0.56 : 0.46, macroAmt);
        zoomDist = mixScalar(zoomDist, isPortrait ? 1.56 : 1.32, heroEnd * (1.0 - toMidZoom));

        const frontFocus = 0.175 * macroAmt;
        targetX = frontFocus * Math.sin(camYaw);
        targetZ = frontFocus * Math.cos(camYaw);
      } else {
        zoomDist = (isPortrait ? 2.45 : 2.15) / userZoom;
        camYaw = userYaw + mt * 0.04;
        camPitch = 0.34 + userPitch;
        targetY = userZoom > 1.8 ? 0.20 : (isPortrait ? 0.04 : -0.08);
        macroAmt = smoothstep(2.0, 4.5, userZoom);
      }

      const hideName = smoothstep(8.8, 12.2, cycle) * (1.0 - smoothstep(27.5, 31.0, cycle));
      const worldXShift = aspect >= 1.15 && autoTour ? 0.38 * (1.0 - hideName) * (1.0 - smoothstep(24.5, 27.5, cycle) * 0.35) : 0.0;

      const eye = [
        targetX + worldXShift + zoomDist * Math.cos(camPitch) * Math.sin(camYaw),
        targetY + zoomDist * Math.sin(camPitch),
        targetZ + zoomDist * Math.cos(camPitch) * Math.cos(camYaw),
      ];
      const vp = mul4(mat4Perspective((42 * Math.PI) / 180, aspect, 0.03, 24.0), mat4LookAt(eye, [targetX + worldXShift, targetY, targetZ], [0, 1, 0]));

      gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFBO.fbo);
      gl.viewport(0, 0, outW, outH);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // 1. Opaque sculpted silk-velvet petals with Arabic & Latin weighted calligraphy
      if (meshAlpha > 0.01) {
        if (meshAlpha < 0.995) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        } else {
          gl.disable(gl.BLEND);
        }
        gl.useProgram(roseProg);
        gl.bindVertexArray(roseVAO);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, petalAtlasTex);
        gl.uniform1i(uR.petalAtlas, 0);
        gl.uniformMatrix4fv(uR.vp, false, vp);
        gl.uniform1f(uR.bloom, openWave);
        gl.uniform1f(uR.time, mt);
        gl.uniform3f(uR.eye, eye[0], eye[1], eye[2]);
        gl.uniform1f(uR.alpha, meshAlpha);
        gl.uniform1f(uR.macro, macroAmt);
        gl.uniform1f(uR.hue, hueShift);
        gl.uniform1i(uR.style, styleIdx);
        gl.drawElements(gl.TRIANGLES, geom.indexCount, gl.UNSIGNED_SHORT, 0);
      }

      // 2. PBR Compound 3-Leaflet Serrated Botanical Foliage (depth-tested against petals!)
      const overheadFade = smoothstep(0.56, 0.82, camPitch);
      if (meshAlpha > 0.01 && overheadFade < 0.99) {
        gl.enable(gl.BLEND);
        // Style C uses crisp premultiplied alpha blending so leaflets look sculptural & solid-translucent;
        // Styles A & B use airy additive-like silk blending!
        if (styleIdx === 2) {
          gl.depthMask(true);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        } else {
          gl.depthMask(false);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        }
        gl.useProgram(leafProg);
        gl.bindVertexArray(leafVAO);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, leafPBRTex);
        gl.uniform1i(uL.leafPBR, 0);
        gl.uniformMatrix4fv(uL.vp, false, vp);
        gl.uniform1f(uL.time, mt);
        gl.uniform3f(uL.eye, eye[0], eye[1], eye[2]);
        gl.uniform1f(uL.alpha, meshAlpha);
        gl.uniform1f(uL.overhead, overheadFade);
        gl.uniform1i(uL.style, styleIdx);
        gl.drawElements(gl.TRIANGLES, geom.fIndexCount, gl.UNSIGNED_SHORT, 0);
      }

      // 3. Additive botanical stardust, coalesce cloud & cosmic ribbons/spores
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);

      if (meshAlpha > 0.01) {
        gl.useProgram(folPtsProg);
        gl.bindVertexArray(folVAO);
        gl.uniformMatrix4fv(uFP.vp, false, vp);
        gl.uniform1f(uFP.time, mt);
        gl.uniform1f(uFP.alpha, meshAlpha);
        gl.uniform1f(uFP.overhead, overheadFade);
        gl.uniform1f(uFP.macro, macroAmt);
        gl.uniform1f(uFP.dpr, dpr);
        gl.uniform1f(uFP.zoomScale, (isPortrait ? 2.6 : 2.2) / Math.max(0.75, zoomDist));
        gl.uniform1f(uFP.hue, hueShift);
        gl.uniform1i(uFP.style, styleIdx);
        gl.drawArrays(gl.POINTS, 0, geom.folCount);
      }

      if (assemble < 0.995) {
        gl.useProgram(coalProg);
        gl.bindVertexArray(coalVAO);
        gl.uniformMatrix4fv(uCoal.vp, false, vp);
        gl.uniform1f(uCoal.assemble, assemble);
        gl.uniform1f(uCoal.time, mt);
        gl.uniform1f(uCoal.hue, hueShift);
        gl.drawArrays(gl.POINTS, 0, geom.coalCount);
      }

      gl.useProgram(dustProg);
      gl.bindVertexArray(dustVAO);
      gl.uniformMatrix4fv(uD.vp, false, vp);
      gl.uniform1f(uD.time, mt);
      gl.uniform1f(uD.assemble, assemble);
      gl.uniform1f(uD.dpr, dpr);
      gl.uniform1f(uD.hue, hueShift);
      gl.uniform1i(uD.style, styleIdx);
      gl.drawArrays(gl.POINTS, 0, geom.dustCount);

      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);

      // 4. Multi-pass HDR Bloom
      gl.useProgram(blurProg);
      gl.bindVertexArray(quadVAO);

      gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFboA.fbo);
      gl.viewport(0, 0, bloomW, bloomH);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sceneFBO.tex);
      gl.uniform1i(uB.tex, 0);
      gl.uniform2f(uB.step, 1.8 / bloomW, 0);
      gl.uniform1f(uB.thresh, 0.24 + 0.18 * macroAmt);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFboB.fbo);
      gl.bindTexture(gl.TEXTURE_2D, bloomFboA.tex);
      gl.uniform2f(uB.step, 0, 1.8 / bloomH);
      gl.uniform1f(uB.thresh, 0.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFboA.fbo);
      gl.bindTexture(gl.TEXTURE_2D, bloomFboB.tex);
      gl.uniform2f(uB.step, 4.2 / bloomW, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFboB.fbo);
      gl.bindTexture(gl.TEXTURE_2D, bloomFboA.tex);
      gl.uniform2f(uB.step, 0, 4.2 / bloomH);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // 5. Final Composite (Style-specific nebula / silk smoke backdrop + name + bloom)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, outW, outH);
      gl.useProgram(compProg);
      gl.bindVertexArray(quadVAO);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sceneFBO.tex);
      gl.uniform1i(uC.scene, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, bloomFboB.tex);
      gl.uniform1i(uC.bloom, 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, nameTex);
      gl.uniform1i(uC.name, 2);
      gl.uniform1f(uC.time, reducedMotion() ? Math.max(1.6, mt) : t);
      gl.uniform1f(uC.nameFade, autoTour ? 1.0 - hideName : 1.0 - macroAmt);
      gl.uniform1f(uC.macroFade, macroAmt);
      gl.uniform1i(uC.style, styleIdx);
      gl.uniform1f(uC.hue, hueShift);
      gl.uniform1f(uC.aspect, aspect);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      return {
        bloomPct: Math.round(openWave * 100),
        lettersCount: LOVE_PHRASES.length,
        hudSecondLabel: "languages",
      };
    }

    function toggleTour() {
      autoTour = !autoTour;
      if (autoTour) { userZoom = 1; userPitch = 0; userYaw = 0; }
      return autoTour;
    }

    function toggleRoseStyle() {
      styleIdx = (styleIdx + 1) % ROSE_STYLE_ORDER.length;
      return ROSE_STYLE_ORDER[styleIdx];
    }

    function setRoseStyle(next) {
      const i = ROSE_STYLE_ORDER.indexOf((next || "").toLowerCase());
      if (i >= 0) styleIdx = i;
      return ROSE_STYLE_ORDER[styleIdx];
    }

    function destroy() {
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("wheel", onWheel);
      for (const f of [sceneFBO, bloomFboA, bloomFboB]) {
        gl.deleteFramebuffer(f.fbo);
        gl.deleteTexture(f.tex);
        if (f.rb) gl.deleteRenderbuffer(f.rb);
      }
      gl.deleteTexture(petalAtlasTex);
      gl.deleteTexture(leafPBRTex);
      gl.deleteTexture(nameTex);
      gl.deleteVertexArray(roseVAO);
      gl.deleteVertexArray(leafVAO);
      gl.deleteVertexArray(folVAO);
      gl.deleteVertexArray(coalVAO);
      gl.deleteVertexArray(dustVAO);
      gl.deleteVertexArray(quadVAO);
      for (const b of bufs) gl.deleteBuffer(b);
    }

    return {
      mode: "webgl2-rose",
      width: outW,
      height: outH,
      stepFrame,
      toggleTour,
      toggleRoseStyle,
      setRoseStyle,
      getRoseStyle: () => ROSE_STYLE_ORDER[styleIdx],
      destroy,
    };
  }

  window.LoveRoseGL = {
    createLoveRoseSimulation,
    ROSE_STYLE_ORDER,
    ROSE_STYLE_LABELS,
    _shared: {
      buildRoseGeometry,
      getPetalCanvas: () => {
        if (!cachedPetalCanvas) cachedPetalCanvas = createWeightedPetalCalligraphyCanvas(2048, 2048, 26, 40);
        return cachedPetalCanvas;
      },
      getLeafCanvas: () => {
        if (!cachedLeafPBRCanvas) cachedLeafPBRCanvas = createBotanicalLeafPBRCanvas(1024);
        return cachedLeafPBRCanvas;
      },
    },
  };
})();
