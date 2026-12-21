(() => {
  const NS = (window.BioSound = window.BioSound || {});

  const CUSTOM_SPECIES_KEY = 'biosound3d_custom_species_v2';
  const FAV_SPECIES_KEY = 'biosound3d_fav_species_v2';
  const OFFLINE_DB_NAME = 'biosound3d_offline_audio_v1';
  const OFFLINE_STORE = 'audio_blobs';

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

  // Verified Brazilian bird database (16 iconic species) with real Creative Commons recordings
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
    {
      id: 'pitiguari',
      name: 'Pitiguari',
      sci: 'Cyclarhis gujanensis',
      minHz: 1600,
      maxHz: 4600,
      bandLabel: '1.6–4.6 kHz',
      pattern: 'Frase musical clara de 5 a 7 notas descendentes e bem espaçadas, muito comum em matas e parques.',
      source: 'Bioacústica Neotropical · Síntese + Xeno-canto',
      hpRec: 450,
      lpRec: 6500,
      preset: 'pitiguari',
      xcQuery: 'Cyclarhis gujanensis',
      commonsFile: 'File:Cyclarhis_gujanensis.ogg',
      audioCredit: 'Wikimedia Commons / Xeno-canto (CC)',
    },
    {
      id: 'queroquero',
      name: 'Quero-quero',
      sci: 'Vanellus chilensis',
      minHz: 1200,
      maxHz: 6200,
      bandLabel: '1.2–6.2 kHz',
      pattern: 'Chamado territorial seco e repetitivo ("té-téu / quero-quero") com ataque rápido.',
      source: 'Etologia Sul-Americana · Áudio CC',
      hpRec: 400,
      lpRec: 7500,
      preset: 'queroquero',
      xcQuery: 'Vanellus chilensis',
      commonsFile: 'File:Vanellus_Chilensis.ogg',
      audioCredit: 'Eurico Zimbres · Wikimedia Commons (CC · Resende, RJ)',
    },
    {
      id: 'sanhaco',
      name: 'Sanhaço-cinzento',
      sci: 'Thraupis sayaca',
      minHz: 2800,
      maxHz: 7800,
      bandLabel: '2.8–7.8 kHz',
      pattern: 'Notas finas, sibilantes e agudas em sequência rápida no topo da copa.',
      source: 'Ornitologia Brasileira · Síntese + Xeno-canto',
      hpRec: 600,
      lpRec: 9200,
      preset: 'sanhaco',
      xcQuery: 'Thraupis sayaca',
      commonsFile: null,
      audioCredit: 'Síntese bioacústica + Xeno-canto',
    },
    {
      id: 'tiziu',
      name: 'Tiziu',
      sci: 'Volatinia jacarina',
      minHz: 3500,
      maxHz: 9200,
      bandLabel: '3.5–9.2 kHz',
      pattern: 'Estalo metálico curtíssimo e ascendente ("ti-ziu") emitido durante saltos no capim.',
      source: 'Bioacústica Campos · Áudio CC',
      hpRec: 700,
      lpRec: 10500,
      preset: 'tiziu',
      xcQuery: 'Volatinia jacarina',
      commonsFile: 'File:Volatinia_jacarina.ogg',
      audioCredit: 'Wikimedia Commons (CC)',
    },
    {
      id: 'curio',
      name: 'Curió',
      sci: 'Sporophila angolensis',
      minHz: 2000,
      maxHz: 6800,
      bandLabel: '2.0–6.8 kHz',
      pattern: 'Canto longo, encadeado e melodioso com assobios limpos e trinados suaves.',
      source: 'Avifauna Brasileira · Síntese + Xeno-canto',
      hpRec: 450,
      lpRec: 8500,
      preset: 'curio',
      xcQuery: 'Sporophila angolensis',
      commonsFile: null,
      audioCredit: 'Síntese bioacústica + Xeno-canto',
    },
    {
      id: 'coruja',
      name: 'Coruja-buraqueira',
      sci: 'Athene cunicularia',
      minHz: 600,
      maxHz: 2400,
      bandLabel: '0.6–2.4 kHz',
      pattern: 'Piado grave e aveludado em duas sílabas ("cu-ru") ou estalo de alerta ao entardecer.',
      source: 'Bioacústica Noturna · Áudio CC',
      hpRec: 250,
      lpRec: 4000,
      preset: 'coruja',
      xcQuery: 'Athene cunicularia',
      commonsFile: 'File:Athene_cunicularia.ogg',
      audioCredit: 'Wikimedia Commons (CC)',
    },
    {
      id: 'gaviao',
      name: 'Gavião-carijó',
      sci: 'Rupornis magnirostris',
      minHz: 2000,
      maxHz: 5500,
      bandLabel: '2.0–5.5 kHz',
      pattern: 'Assobio penetrante e descendente repetido em voo ou pousado em postes e copas.',
      source: 'Rapinantes do Brasil · Áudio CC',
      hpRec: 500,
      lpRec: 7000,
      preset: 'gaviao',
      xcQuery: 'Rupornis magnirostris',
      commonsFile: 'File:Rupornis_magnirostris.ogg',
      audioCredit: 'Wikimedia Commons (CC)',
    },
    {
      id: 'uirapuru',
      name: 'Uirapuru-verdadeiro',
      sci: 'Cyphorhinus arada',
      minHz: 1400,
      maxHz: 5000,
      bandLabel: '1.4–5.0 kHz',
      pattern: 'Intervalos puros semelhantes a flauta amazônica com pausas expressivas.',
      source: 'Amazônia Bioacústica · Áudio CC',
      hpRec: 400,
      lpRec: 6800,
      preset: 'uirapuru',
      xcQuery: 'Cyphorhinus arada',
      commonsFile: 'File:Cyphorhinus_arada.ogg',
      audioCredit: 'Wikimedia Commons (CC)',
    },
    {
      id: 'nightingale',
      name: 'Rouxinol-comum (Nightingale)',
      sci: 'Luscinia megarhynchos',
      minHz: 1400,
      maxHz: 7500,
      bandLabel: '1.4–7.5 kHz',
      pattern: 'Canto noturno e diurno famoso por crescendos de notas puras e trinados rápidos (Europa/Ásia).',
      source: 'Global Birdsong · Wikimedia Commons (CC)',
      hpRec: 400,
      lpRec: 8800,
      preset: 'sabia',
      xcQuery: 'Luscinia megarhynchos',
      commonsFile: 'File:Luscinia_megarhynchos_-_Common_Nightingale_XC135370.ogg',
      audioCredit: 'Xeno-canto XC135370 via Wikimedia Commons (CC)',
    },
    {
      id: 'robin',
      name: 'Pisco-de-peito-ruivo (European Robin)',
      sci: 'Erithacus rubecula',
      minHz: 2200,
      maxHz: 8500,
      bandLabel: '2.2–8.5 kHz',
      pattern: 'Frases cristalinas e melódicas com mudanças rápidas de altura (Europa).',
      source: 'Global Birdsong · Wikimedia Commons (CC)',
      hpRec: 450,
      lpRec: 9500,
      preset: 'curio',
      xcQuery: 'Erithacus rubecula',
      commonsFile: 'File:Erithacus_rubecula.ogg',
      audioCredit: 'Wikimedia Commons (CC)',
    },
    {
      id: 'cardinal',
      name: 'Cardeal-do-norte (Northern Cardinal)',
      sci: 'Cardinalis cardinalis',
      minHz: 1600,
      maxHz: 5200,
      bandLabel: '1.6–5.2 kHz',
      pattern: 'Assobios claros e descendentes repetidos em séries rítmicas (América do Norte).',
      source: 'Global Birdsong · Wikimedia Commons (CC)',
      hpRec: 400,
      lpRec: 7000,
      preset: 'pitiguari',
      xcQuery: 'Cardinalis cardinalis',
      commonsFile: 'File:Cardinalis_cardinalis_-_Northern_Cardinal.ogg',
      audioCredit: 'Wikimedia Commons (CC)',
    },
    {
      id: 'blackbird',
      name: 'Melro-preto (Common Blackbird)',
      sci: 'Turdus merula',
      minHz: 1200,
      maxHz: 4800,
      bandLabel: '1.2–4.8 kHz',
      pattern: 'Canto flautado rico e pausado, parente próximo dos sabiás (Europa/Global).',
      source: 'Global Birdsong · Wikimedia Commons (CC)',
      hpRec: 350,
      lpRec: 6500,
      preset: 'sabia',
      xcQuery: 'Turdus merula',
      commonsFile: 'File:Turdus_merula_song.ogg',
      audioCredit: 'Wikimedia Commons (CC)',
    },
  ];

  // --- Dynamic Custom Species (user-added from Xeno-canto/Commons or manual form) ---
  function loadCustomSpecies() {
    try {
      const raw = localStorage.getItem(CUSTOM_SPECIES_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveCustomSpecies(list) {
    try {
      localStorage.setItem(CUSTOM_SPECIES_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  function getAllSpecies() {
    return [...SPECIES_DB, ...loadCustomSpecies()];
  }

  function addCustomSpecies(entry) {
    const name = String(entry.name || '').trim();
    if (!name) return null;
    const sci = String(entry.sci || name).trim();
    const minHz = Math.max(300, Math.min(9000, Number(entry.minHz) || 1800));
    const maxHz = Math.max(minHz + 400, Math.min(12000, Number(entry.maxHz) || 6500));
    const id = `custom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const sp = {
      id,
      name,
      sci,
      minHz,
      maxHz,
      bandLabel: `${(minHz / 1000).toFixed(1)}–${(maxHz / 1000).toFixed(1)} kHz`,
      pattern: entry.pattern || 'Espécie adicionada à biblioteca pessoal pelo usuário.',
      source: entry.source || 'Biblioteca Pessoal · BioSound 3D',
      hpRec: Math.max(250, Math.round(minHz * 0.45)),
      lpRec: Math.min(11000, Math.round(maxHz * 1.15)),
      preset: 'custom',
      xcQuery: sci,
      commonsFile: entry.commonsFile || null,
      directAudioUrl: entry.directAudioUrl || null,
      audioCredit: entry.audioCredit || 'Acervo Pessoal / Xeno-canto CC',
      isCustom: true,
    };
    const list = loadCustomSpecies();
    // Avoid exact duplicate by name or commonsFile
    const existing = list.find(
      (x) =>
        x.name.toLowerCase() === sp.name.toLowerCase() ||
        (sp.commonsFile && x.commonsFile === sp.commonsFile)
    );
    if (existing) return existing;
    list.unshift(sp);
    saveCustomSpecies(list);
    return sp;
  }

  function removeCustomSpecies(id) {
    const next = loadCustomSpecies().filter((s) => s.id !== id);
    saveCustomSpecies(next);
  }

  // --- Favorites ---
  function getFavorites() {
    try {
      const raw = localStorage.getItem(FAV_SPECIES_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (_) {
      return new Set();
    }
  }

  function toggleFavoriteSpecies(id) {
    const favs = getFavorites();
    if (favs.has(id)) favs.delete(id);
    else favs.add(id);
    try {
      localStorage.setItem(FAV_SPECIES_KEY, JSON.stringify([...favs]));
    } catch (_) {}
    return favs.has(id);
  }

  // --- Selective Offline Audio Cache (IndexedDB) ---
  let offlineDbPromise = null;
  const offlineUrlCache = new Map();

  function openOfflineDb() {
    if (offlineDbPromise) return offlineDbPromise;
    offlineDbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB indisponível'));
        return;
      }
      const req = indexedDB.open(OFFLINE_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(OFFLINE_STORE)) {
          db.createObjectStore(OFFLINE_STORE, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return offlineDbPromise;
  }

  function formatBytes(bytes) {
    const b = Number(bytes) || 0;
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${Math.round(b / 1024)} KB`;
    return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  }

  const offlineAudio = {
    async saveFromUrl(key, url, meta = {}) {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const blob = await resp.blob();
      if (!blob || blob.size === 0) throw new Error('Arquivo de áudio vazio');
      const db = await openOfflineDb();
      const record = {
        key,
        blob,
        sizeBytes: blob.size,
        title: meta.title || key,
        sci: meta.sci || '',
        credit: meta.credit || 'Offline Salvo',
        sourceUrl: url,
        savedAt: Date.now(),
      };
      await new Promise((resolve, reject) => {
        const tx = db.transaction(OFFLINE_STORE, 'readwrite');
        tx.objectStore(OFFLINE_STORE).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      if (offlineUrlCache.has(key)) {
        try {
          URL.revokeObjectURL(offlineUrlCache.get(key));
        } catch (_) {}
        offlineUrlCache.delete(key);
      }
      return record;
    },

    async getRecord(key) {
      try {
        const db = await openOfflineDb();
        return await new Promise((resolve, reject) => {
          const tx = db.transaction(OFFLINE_STORE, 'readonly');
          const req = tx.objectStore(OFFLINE_STORE).get(key);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => reject(req.error);
        });
      } catch (_) {
        return null;
      }
    },

    async getBlobUrl(key) {
      const rec = await this.getRecord(key);
      if (!rec || !rec.blob) return null;
      let url = offlineUrlCache.get(key);
      if (!url) {
        url = URL.createObjectURL(rec.blob);
        offlineUrlCache.set(key, url);
      }
      return {
        url,
        sizeBytes: rec.sizeBytes || rec.blob.size,
        title: rec.title,
        sci: rec.sci,
        credit: rec.credit,
      };
    },

    async listAll() {
      try {
        const db = await openOfflineDb();
        return await new Promise((resolve, reject) => {
          const tx = db.transaction(OFFLINE_STORE, 'readonly');
          const req = tx.objectStore(OFFLINE_STORE).getAll();
          req.onsuccess = () => {
            const rows = (req.result || []).map((r) => ({
              key: r.key,
              sizeBytes: r.sizeBytes || (r.blob ? r.blob.size : 0),
              title: r.title,
              sci: r.sci,
              credit: r.credit,
              savedAt: r.savedAt,
            }));
            resolve(rows);
          };
          req.onerror = () => reject(req.error);
        });
      } catch (_) {
        return [];
      }
    },

    async remove(key) {
      if (offlineUrlCache.has(key)) {
        try {
          URL.revokeObjectURL(offlineUrlCache.get(key));
        } catch (_) {}
        offlineUrlCache.delete(key);
      }
      const db = await openOfflineDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(OFFLINE_STORE, 'readwrite');
        tx.objectStore(OFFLINE_STORE).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    },
  };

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
    const mp3 = derivatives.find(
      (d) => (d.type && d.type.includes('mpeg')) || (d.src && d.src.toLowerCase().endsWith('.mp3'))
    );
    const ogg = derivatives.find(
      (d) => (d.type && d.type.includes('ogg')) || (d.src && d.src.toLowerCase().endsWith('.ogg'))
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
    return getAllSpecies().find((s) => s.id === id) || SPECIES_DB[0];
  }

  NS.escapeHtml = escapeHtml;
  NS.freqToColor = freqToColor;
  NS.SPECIES_DB = SPECIES_DB;
  NS.getAllSpecies = getAllSpecies;
  NS.addCustomSpecies = addCustomSpecies;
  NS.removeCustomSpecies = removeCustomSpecies;
  NS.getFavorites = getFavorites;
  NS.toggleFavoriteSpecies = toggleFavoriteSpecies;
  NS.offlineAudio = offlineAudio;
  NS.formatBytes = formatBytes;
  NS.getSpeciesById = getSpeciesById;
  NS.resolveCommonsAudioUrl = resolveCommonsAudioUrl;
})();
