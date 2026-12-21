(() => {
  const NS = (window.BioSound = window.BioSound || {});

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Frequency (Hz) -> Color mapping matching the vertical spectrum bar (300 Hz .. 10 kHz)
  function freqToColor(hz) {
    const minF = 300;
    const maxF = 10000;
    const clamped = Math.max(minF, Math.min(maxF, hz || minF));
    const t = (Math.log(clamped) - Math.log(minF)) / (Math.log(maxF) - Math.log(minF));
    const hue = 12 + t * 265; // 12 (red-orange) -> 277 (violet)
    const sat = 95;
    const light = 62;
    return { hue, sat, light, t, css: `hsl(${hue.toFixed(0)}, ${sat}%, ${light}%)` };
  }

  // Verified Brazilian bird database with real Creative Commons recordings (Wikimedia Commons / Xeno-canto CC)
  // + dedicated bioacoustic synth preset + recommended Band-Pass filter bounds.
  const SPECIES_DB = [
    {
      id: 'sabia',
      name: 'Sabiá-laranjeira',
      sci: 'Turdus rufiventris',
      minHz: 1000,
      maxHz: 4000,
      bandLabel: '1.0–4.0 kHz',
      pattern: 'Canto flautado, melódico e repetitivo em frases pausadas.',
      source: 'UFSM bioacústica · Áudio CC (Petrópolis, RJ)',
      hpRec: 400,
      lpRec: 5500,
      preset: 'sabia',
      xcQuery: 'Turdus rufiventris',
      commonsFile: 'File:Turdus_rufiventris.ogg',
      audioCredit: 'Wikimedia Commons (CC · Petrópolis, RJ)',
    },
    {
      id: 'bemtevi',
      name: 'Bem-te-vi',
      sci: 'Pitangus sulphuratus',
      minHz: 2000,
      maxHz: 8000,
      bandLabel: '2.0–8.0 kHz',
      pattern: 'Chamado trissilábico forte (~0.5–2 s), também emite alertas agudos.',
      source: 'UFSC / literatura acústica · Áudio CC',
      hpRec: 350,
      lpRec: 9000,
      preset: 'bemtevi',
      xcQuery: 'Pitangus sulphuratus',
      commonsFile: 'File:Pitangus_sulphuratus_call.ogg',
      audioCredit: 'Wikimedia Commons (CC)',
    },
    {
      id: 'ticotico',
      name: 'Tico-tico',
      sci: 'Zonotrichia capensis',
      minHz: 2400,
      maxHz: 6000,
      bandLabel: '2.4–6.0 kHz*',
      pattern: 'Notas claras em torno de 4 kHz encerradas por trinado rápido (*mínimo verificado 2.4–4.9 kHz).',
      source: 'Molecular Psychology · Áudio CC',
      hpRec: 450,
      lpRec: 7500,
      preset: 'ticotico',
      xcQuery: 'Zonotrichia capensis',
      commonsFile: 'File:Canto_de_un_Zonotrichia_capensis.ogg',
      audioCredit: 'Wikimedia Commons (CC)',
    },
    {
      id: 'sabiabarranco',
      name: 'Sabiá-barranco',
      sci: 'Turdus leucomelas',
      minHz: 1500,
      maxHz: 7300,
      bandLabel: '1.5–7.3 kHz',
      pattern: 'Frases melodiosas seguidas de chamado de alerta agudo (~4.2–7.3 kHz).',
      source: 'SciELO bioacústica · Busca Xeno-canto',
      hpRec: 500,
      lpRec: 8500,
      preset: 'sabiabarranco',
      xcQuery: 'Turdus leucomelas',
      commonsFile: null,
      audioCredit: 'Síntese bioacústica + Xeno-canto',
    },
    {
      id: 'coleirinho',
      name: 'Coleirinho',
      sci: 'Sporophila caerulescens',
      minHz: 3500,
      maxHz: 9000,
      bandLabel: '3.5–9.0 kHz',
      pattern: 'Canto metálico e agudo ("tui-tui") de alta frequência, menos mascarado por ruído urbano.',
      source: 'UnB bioacústica · Áudio CC (Visconde de Mauá, RJ)',
      hpRec: 600,
      lpRec: 10000,
      preset: 'coleirinho',
      xcQuery: 'Sporophila caerulescens',
      commonsFile: 'File:Sporophila_caerulescens.ogg',
      audioCredit: 'Eurico Zimbres · Wikimedia Commons (CC)',
    },
    {
      id: 'canario',
      name: 'Canário-da-terra',
      sci: 'Sicalis flaveola',
      minHz: 2200,
      maxHz: 8200,
      bandLabel: '2.2–8.2 kHz',
      pattern: 'Frases curtas (~2.1 s) com ~3.9 sílabas/s, assobios descendentes e vibrato vibrante.',
      source: 'CONICET bioacústica · Áudio CC (Rio de Janeiro)',
      hpRec: 400,
      lpRec: 9500,
      preset: 'canario',
      xcQuery: 'Sicalis flaveola',
      commonsFile: 'File:Sicalis_flaveola.ogg',
      audioCredit: 'Eurico Zimbres · Wikimedia Commons (CC)',
    },
    {
      id: 'joaodebarro',
      name: 'João-de-barro',
      sci: 'Furnarius rufus',
      minHz: 1500,
      maxHz: 10000,
      bandLabel: 'dueto ~8 s (agudos)',
      pattern: 'Duetos polifônicos sincronizados e estridentes; fêmea canta mais agudo e pausado que o macho.',
      source: 'Avian Research / Etologia Brasil · Áudio CC',
      hpRec: 350,
      lpRec: 10500,
      preset: 'joaodebarro',
      xcQuery: 'Furnarius rufus',
      commonsFile: 'File:Furnarius_rufus.ogg',
      audioCredit: 'Wikimedia Commons (CC)',
    },
    {
      id: 'corruira',
      name: 'Corruíra',
      sci: 'Troglodytes aedon / musculus',
      minHz: 1580,
      maxHz: 7800,
      bandLabel: 'mín. ~1.6 kHz+',
      pattern: 'Canto complexo, vibrante e rápido em cascata com ampla variação de altura.',
      source: 'Royal Society · Xeno-canto XC142580 (CC)',
      hpRec: 350,
      lpRec: 9000,
      preset: 'corruira',
      xcQuery: 'Troglodytes musculus',
      commonsFile: 'File:Troglodytes_aedon_-_House_Wren_XC142580.ogg',
      audioCredit: 'Xeno-canto XC142580 via Wikimedia Commons (CC)',
    },
  ];

  // Cache of resolved Wikimedia Commons CORS-friendly audio URLs (prefer MP3 derivative for iOS Safari + universal support)
  const resolvedAudioCache = new Map();

  async function resolveCommonsAudioUrl(commonsFileTitle) {
    if (!commonsFileTitle) return null;
    if (resolvedAudioCache.has(commonsFileTitle)) {
      return resolvedAudioCache.get(commonsFileTitle);
    }

    const endpoint =
      'https://commons.wikimedia.org/w/api.php?action=query' +
      `&titles=${encodeURIComponent(commonsFileTitle)}` +
      '&prop=videoinfo&viprop=derivatives|url&format=json&origin=*';

    const resp = await fetch(endpoint);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    const pages = data && data.query && data.query.pages ? Object.values(data.query.pages) : [];
    const page = pages[0];
    const vi = page && Array.isArray(page.videoinfo) ? page.videoinfo[0] : null;
    if (!vi) return null;

    const derivatives = Array.isArray(vi.derivatives) ? vi.derivatives : [];
    const mp3 = derivatives.find((d) =>
      (d.type && d.type.includes('mpeg')) || (d.src && d.src.toLowerCase().endsWith('.mp3'))
    );
    const ogg = derivatives.find((d) =>
      (d.type && d.type.includes('ogg')) || (d.src && d.src.toLowerCase().endsWith('.ogg'))
    );

    const normalizeUrl = (u) => {
      if (!u) return null;
      return u.startsWith('//') ? `https:${u}` : u;
    };

    const result = {
      primaryUrl: normalizeUrl((mp3 && mp3.src) || vi.url || (ogg && ogg.src)),
      fallbackUrl: normalizeUrl(vi.url || (ogg && ogg.src)),
      pageUrl: `https://commons.wikimedia.org/wiki/${encodeURIComponent(commonsFileTitle.replace(/ /g, '_'))}`,
    };
    if (result.primaryUrl) {
      resolvedAudioCache.set(commonsFileTitle, result);
    }
    return result;
  }

  function getSpeciesById(id) {
    return SPECIES_DB.find((s) => s.id === id) || SPECIES_DB[0];
  }

  NS.escapeHtml = escapeHtml;
  NS.freqToColor = freqToColor;
  NS.SPECIES_DB = SPECIES_DB;
  NS.getSpeciesById = getSpeciesById;
  NS.resolveCommonsAudioUrl = resolveCommonsAudioUrl;
})();
