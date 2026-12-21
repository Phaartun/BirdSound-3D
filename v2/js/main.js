(() => {
  const NS = (window.BioSound = window.BioSound || {});

  // --- DOM Refs ---
  const canvas = document.getElementById('stage');
  const dropOverlay = document.getElementById('dropOverlay');
  const statusDot = document.getElementById('statusDot');
  const modeBadge = document.getElementById('modeBadge');
  const installAppBtn = document.getElementById('installAppBtn');
  const ampVal = document.getElementById('ampVal');
  const timeVal = document.getElementById('timeVal');
  const freqVal = document.getElementById('freqVal');
  const centroidVal = document.getElementById('centroidVal');
  const bandVal = document.getElementById('bandVal');
  const freqPointer = document.getElementById('freqPointer');

  const specHud = document.getElementById('specHud');
  const specCanvas = document.getElementById('specCanvas');
  const specTonalityVal = document.getElementById('specTonalityVal');
  const specFilterRange = document.getElementById('specFilterRange');
  const hideSpecBtn = document.getElementById('hideSpecBtn');

  const micBtn = document.getElementById('micBtn');
  const recBtn = document.getElementById('recBtn');
  const recLabel = document.getElementById('recLabel');
  const demoBtn = document.getElementById('demoBtn');
  const demoLabel = document.getElementById('demoLabel');
  const resetCamBtn = document.getElementById('resetCamBtn');
  const settingsBtn = document.getElementById('settingsBtn');
  const closeDrawerBtn = document.getElementById('closeDrawerBtn');
  const drawer = document.getElementById('drawer');

  const audioBar = document.getElementById('audioBar');
  const playPauseBtn = document.getElementById('playPauseBtn');
  const playPauseIcon = document.getElementById('playPauseIcon');
  const seekSlider = document.getElementById('seekSlider');
  const fileTimeVal = document.getElementById('fileTimeVal');
  const identifyAudioBarBtn = document.getElementById('identifyAudioBarBtn');
  const stopAudioBarBtn = document.getElementById('stopAudioBarBtn');

  const hpSlider = document.getElementById('hpSlider');
  const hpVal = document.getElementById('hpVal');
  const lpSlider = document.getElementById('lpSlider');
  const lpVal = document.getElementById('lpVal');
  const micGainSlider = document.getElementById('micGainSlider');
  const micGainVal = document.getElementById('micGainVal');
  const filterModeBadge = document.getElementById('filterModeBadge');
  const noiseReductionBtn = document.getElementById('noiseReductionBtn');
  const voiceFilterBtn = document.getElementById('voiceFilterBtn');
  const toggleAutoIdentify = document.getElementById('toggleAutoIdentify');
  const threshSlider = document.getElementById('threshSlider');
  const threshVal = document.getElementById('threshVal');
  const autoThreshBtn = document.getElementById('autoThreshBtn');
  const noiseFloorLabel = document.getElementById('noiseFloorLabel');
  const lifeSlider = document.getElementById('lifeSlider');
  const lifeVal = document.getElementById('lifeVal');
  const spreadSlider = document.getElementById('spreadSlider');
  const spreadVal = document.getElementById('spreadVal');

  const toggleLabels = document.getElementById('toggleLabels');
  const toggleLines = document.getElementById('toggleLines');
  const toggleRotate = document.getElementById('toggleRotate');
  const toggleSpecHud = document.getElementById('toggleSpecHud');
  const snapshotBtn = document.getElementById('snapshotBtn');
  const toggleClear = document.getElementById('toggleClear');

  const pickAudioBtn = document.getElementById('pickAudioBtn');
  const audioFileInput = document.getElementById('audioFileInput');
  const pickThumbBtn = document.getElementById('pickThumbBtn');
  const thumbFileInput = document.getElementById('thumbFileInput');
  const thumbBox = document.getElementById('thumbBox');
  const thumbImg = document.getElementById('thumbImg');
  const thumbVideo = document.getElementById('thumbVideo');

  const speciesMetaBtn = document.getElementById('speciesMetaBtn');
  const speciesNameEl = document.getElementById('speciesName');
  const speciesSciEl = document.getElementById('speciesSci');
  const renameModal = document.getElementById('renameModal');
  const inputSpeciesName = document.getElementById('inputSpeciesName');
  const inputSpeciesSci = document.getElementById('inputSpeciesSci');
  const cancelRenameBtn = document.getElementById('cancelRenameBtn');
  const saveRenameBtn = document.getElementById('saveRenameBtn');

  const freqRefBand = document.getElementById('freqRefBand');
  const matchBanner = document.getElementById('matchBanner');
  const speciesSearch = document.getElementById('speciesSearch');
  const speciesList = document.getElementById('speciesList');
  const speciesDockBtn = document.getElementById('speciesDockBtn');

  const takeList = document.getElementById('takeList');
  const takeCount = document.getElementById('takeCount');
  const toastEl = document.getElementById('toast');

  const identifyModal = document.getElementById('identifyModal');
  const identifyTitle = document.getElementById('identifyTitle');
  const identifySub = document.getElementById('identifySub');
  const closeIdentifyBtn = document.getElementById('closeIdentifyBtn');
  const playRecordedTakeBtn = document.getElementById('playRecordedTakeBtn');
  const identifyMethodBadge = document.getElementById('identifyMethodBadge');
  const identifyMetrics = document.getElementById('identifyMetrics');
  const identifyList = document.getElementById('identifyList');
  const geminiApiKeyInput = document.getElementById('geminiApiKeyInput');
  const saveGeminiKeyBtn = document.getElementById('saveGeminiKeyBtn');
  const runAiIdentifyBtn = document.getElementById('runAiIdentifyBtn');
  const aiIdentifyStatus = document.getElementById('aiIdentifyStatus');

  // --- Shared App State ---
  const state = {
    mode: 'idle_preview', // 'idle_preview' | 'mic' | 'demo' | 'file'
    selectedSpeciesId: 'sabia',
    demoPreset: 'sabia',
    highPassHz: 300,
    lowPassHz: 10000,
    micGain: 1.6,
    noiseReduction: true,
    voiceFilter: false,
    autoIdentify: true,
    threshold: 0.14,
    autoThreshold: true,
    ampHistory: [],
    noiseFloor: 0.02,
    lastAutoUpdate: 0,
    lifetimeSec: 6.0,
    spread: 1.0,
    showLabels: true,
    showLines: true,
    autoRotate: true,
    showSpecHud: true,
    recording: false,
    sessionTime: 0,
    lastEmissionTime: 0,
    currentAmp: 0,
    currentFreq: 0,
    yaw: 0.55,
    pitch: 0.28,
    distance: 560,
    isDragging: false,
    lastPointerX: 0,
    lastPointerY: 0,
    pinchDist: null,
    nodes: [],
    maxNodes: 260,
    takes: [],
  };

  function resetSessionTimeline() {
    state.sessionTime = 0;
    state.lastEmissionTime = 0;
    state.lastAutoUpdate = 0;
    state.nodes = [];
  }

  let toastTimeout = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toastEl.classList.remove('show'), 2800);
  }

  function updatePlayPauseIcon(isPlaying) {
    playPauseIcon.innerHTML = isPlaying
      ? '<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>'
      : '<svg viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
  }

  function setMode(mode, labelText) {
    state.mode = mode;
    statusDot.className = 'status-dot';
    if (state.recording) {
      statusDot.classList.add('recording');
    } else if (mode === 'mic' || mode === 'demo' || mode === 'file') {
      statusDot.classList.add('live');
    }
    modeBadge.textContent = labelText;
  }

  function syncFilterUI() {
    hpSlider.value = String(state.highPassHz);
    hpVal.textContent = `${state.highPassHz} Hz`;
    lpSlider.value = String(state.lowPassHz);
    lpVal.textContent = `${state.lowPassHz} Hz`;
    const bounds = audio ? audio.getEffectiveBounds() : { effHp: state.highPassHz, effLp: state.lowPassHz };
    spec2D.setFilterLabel(bounds.effHp, bounds.effLp);
    if (filterModeBadge) {
      const parts = [];
      if (state.noiseReduction) parts.push('Ruído');
      if (state.voiceFilter) parts.push('Voz');
      filterModeBadge.textContent = parts.length ? `${parts.join(' + ')} (${bounds.effHp} Hz)` : 'Manual';
    }
  }

  function syncPresetChips(presetId) {
    document.querySelectorAll('[data-preset]').forEach((b) => {
      b.classList.toggle('on', b.dataset.preset === presetId);
    });
  }

  // --- Initialize Modules ---
  let audio = null;
  const spec2D = NS.createSpectrogram2D(specCanvas, specHud, specTonalityVal, specFilterRange);
  const renderer = NS.createRenderer3D(canvas, state);
  renderer.bindCameraControls(() => drawer.classList.remove('open'));
  NS.initPWA(installAppBtn, showToast);

  audio = NS.createAudioEngine(state, {
    showToast,
    onSourcesStopped() {
      demoBtn.classList.remove('active');
      demoLabel.textContent = 'Ouvir';
      micBtn.classList.remove('active');
      updatePlayPauseIcon(false);
    },
    onMicStarted() {
      audioBar.classList.remove('visible');
      identifyAudioBarBtn.style.display = 'none';
      micBtn.classList.add('active');
      resetSessionTimeline();
      state.ampHistory = [];
      const b = audio.getEffectiveBounds();
      speciesNameEl.textContent = 'Microfone ao vivo (Campo)';
      speciesSciEl.textContent = `Banda ${b.effHp}–${(b.effLp / 1000).toFixed(1)} kHz · ${state.noiseReduction ? 'Redução de Ruídos ativa' : 'Modo manual'}`;
      setMode('mic', 'MICROFONE AO VIVO');
      showToast('Microfone ativo — cante ou grave pássaros para ver o 3D na hora.');
    },
    onReturnIdle() {
      audioBar.classList.remove('visible');
      setMode('idle_preview', 'PRÉVIA GENERATIVA (SEM ÁUDIO)');
    },
    onRecordingState(isRec) {
      recBtn.classList.toggle('rec-active', isRec);
      recLabel.textContent = isRec ? 'Parar' : 'Gravar';
      setMode(state.mode, modeBadge.textContent);
    },
    onDemoStarted(presetId) {
      audioBar.classList.remove('visible');
      identifyAudioBarBtn.style.display = 'none';
      demoBtn.classList.add('active');
      demoLabel.textContent = 'Parar';
      syncPresetChips(presetId);
      resetSessionTimeline();
      state.ampHistory = [];
      const sp = NS.getSpeciesById(presetId);
      speciesNameEl.textContent = `${sp.name} (Síntese)`;
      speciesSciEl.textContent = `${sp.sci} · síntese bioacústica offline`;
      setMode('demo', 'SÍNTESE BIOACÚSTICA');
    },
    onFileLoaded(title, subtitle, badgeLabel) {
      audioBar.classList.add('visible');
      demoBtn.classList.add('active');
      demoLabel.textContent = 'Parar';
      speciesNameEl.textContent = title;
      speciesSciEl.textContent = subtitle || 'Áudio carregado';
      resetSessionTimeline();
      state.ampHistory = [];
      if (NS.i18n) NS.i18n.applyTranslations();
  syncFilterUI();
      setMode('file', badgeLabel);
    },
    onPlayState(isPlaying) {
      updatePlayPauseIcon(isPlaying);
    },
    onFileTimeUpdate(cur, dur) {
      seekSlider.value = String((cur / dur) * 100);
      const mins = Math.floor(cur / 60);
      const secs = Math.floor(cur % 60).toString().padStart(2, '0');
      fileTimeVal.textContent = `${mins}:${secs}`;
    },
    onTakesUpdated() {
      renderTakes();
    },
    onRecordingComplete(record) {
      if (state.autoIdentify && record && record.blob) {
        openIdentifierForTake(record);
      }
    },
  });

  const onlineSearch = NS.createOnlineBirdSearch(
    {
      srcCommonsBtn: document.getElementById('srcCommonsBtn'),
      srcXcBtn: document.getElementById('srcXcBtn'),
      xcKeyArea: document.getElementById('xcKeyArea'),
      xcApiKeyInput: document.getElementById('xcApiKey'),
      xcProxyInput: document.getElementById('xcProxyInput'),
      xcSaveKeyBtn: document.getElementById('xcSaveKeyBtn'),
      xcQueryInput: document.getElementById('xcQueryInput'),
      xcSearchBtn: document.getElementById('xcSearchBtn'),
      xcFilterBrazil: document.getElementById('xcFilterBrazil'),
      xcFilterQuality: document.getElementById('xcFilterQuality'),
      xcStatus: document.getElementById('xcStatus'),
      xcResults: document.getElementById('xcResults'),
      xcOpenStatus: document.getElementById('xcOpenStatus'),
      xcOpenFeed: document.getElementById('xcOpenFeed'),
      xcLoadMoreBtn: document.getElementById('xcLoadMoreBtn'),
      openFeedChips: document.querySelectorAll('[data-open-feed]'),
    },
    {
      showToast,
      onPlayRemoteAudio(url, title, subtitle, opts) {
        audio.loadAudioUrl(url, title, subtitle, opts);
        drawer.classList.remove('open');
      },
      onLibraryChanged() {
        renderSpeciesDB(speciesSearch.value);
      },
    }
  );

  const fieldDiary = NS.createFieldDiary(
    {
      mapCanvas: document.getElementById('mapCanvas'),
      mapZoomInBtn: document.getElementById('mapZoomInBtn'),
      mapZoomOutBtn: document.getElementById('mapZoomOutBtn'),
      mapLocateBtn: document.getElementById('mapLocateBtn'),
      diarySpeciesInput: document.getElementById('diarySpeciesInput'),
      diaryNotesInput: document.getElementById('diaryNotesInput'),
      diaryAddBtn: document.getElementById('diaryAddBtn'),
      diaryExportBtn: document.getElementById('diaryExportBtn'),
      diaryCount: document.getElementById('diaryCount'),
      diaryList: document.getElementById('diaryList'),
    },
    {
      showToast,
      getCurrentSpecies: () => ({
        name: speciesNameEl.textContent,
        sci: speciesSciEl.textContent.split('·')[0].trim(),
      }),
      getCurrentFreq: () => state.currentFreq,
      onPlayTakeId(takeId) {
        const found = state.takes.find((x) => x.id === takeId);
        if (found) {
          audio.loadAudioUrl(found.url, found.name, `Gravação de campo · ${found.sub}`, {
            badgeLabel: 'GRAVAÇÃO DE CAMPO',
          });
          activeAudioRecord = found;
          identifyAudioBarBtn.style.display = 'inline-flex';
          drawer.classList.remove('open');
        } else {
          showToast('Gravação não encontrada nesta sessão.');
        }
      },
    }
  );

  // --- Automatic Bird Identification Top-3 Modal ---
  let activeAudioRecord = null;
  let activeIdentifyTake = null;
  let activeIdentifyAnalysis = null;

  try {
    const savedGeminiKey = localStorage.getItem('biosound_gemini_key') || '';
    if (savedGeminiKey && geminiApiKeyInput) geminiApiKeyInput.value = savedGeminiKey;
  } catch (_) {}

  function renderCandidateCards(candidates, badgeText, summaryText) {
    identifyMethodBadge.textContent = badgeText;
    if (summaryText) identifySub.textContent = summaryText;

    if (!candidates || candidates.length === 0) {
      identifyList.innerHTML =
        '<div class="empty-msg">Nenhuma espécie compatível encontrada. Tente gravar mais perto da ave ou aumentar o ganho do microfone.</div>';
      return;
    }

    identifyList.innerHTML = candidates
      .map(
        (c, idx) => `
      <div class="id-candidate ${idx === 0 ? 'top-match' : ''}">
        <div class="id-cand-top">
          <div>
            <div class="species-card-name"><span class="id-cand-rank">#${idx + 1}</span>${NS.escapeHtml(c.name)}</div>
            <div class="species-card-sci">${NS.escapeHtml(c.sci || '')}</div>
          </div>
          <span class="species-freq-badge">${c.confidence > 0 ? `${c.confidence}%` : NS.escapeHtml(c.bandLabel || '')}</span>
        </div>
        ${c.confidence > 0 ? `<div class="id-conf-bar"><div class="id-conf-fill" style="width:${c.confidence}%"></div></div>` : ''}
        <div class="species-card-desc">${NS.escapeHtml(c.reason || '')}</div>
        <div class="species-card-actions">
          <button class="btn active" data-id-listen="${idx}" style="padding:5px 9px; font-size:11px;">▶ Ouvir canto</button>
          <button class="btn" data-id-confirm="${idx}" style="padding:5px 9px; font-size:11px;">✓ É esta espécie</button>
          <button class="btn" data-id-more="${idx}" style="padding:5px 9px; font-size:11px;">Mais áudios</button>
        </div>
      </div>
    `
      )
      .join('');

    identifyList.querySelectorAll('[data-id-listen]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const c = candidates[Number(btn.dataset.idListen)];
        if (!c) return;
        if (c.species) {
          selectSpeciesContext(c.species);
          audio.playSpeciesReal(c.species);
          return;
        }
        showToast(`Buscando canto real de ${c.name}...`);
        try {
          const resolved = await NS.BirdIdentifier.resolveAnySpeciesAudio(c);
          if (resolved && resolved.primaryUrl) {
            audio.loadAudioUrl(resolved.primaryUrl, `${c.name} (Real)`, `${c.sci} · Wikimedia Commons (CC)`, {
              fallbackUrl: resolved.fallbackUrl !== resolved.primaryUrl ? resolved.fallbackUrl : null,
              badgeLabel: 'CANTO REAL (CC)',
            });
            return;
          }
        } catch (_) {}
        showToast(`Sem áudio direto para ${c.name} — abrindo busca online.`);
        identifyModal.classList.remove('open');
        openSpeciesTab();
        onlineSearch.runSearch(c.xcQuery || c.sci || c.name);
      });
    });

    identifyList.querySelectorAll('[data-id-confirm]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const c = candidates[Number(btn.dataset.idConfirm)];
        if (!c) return;
        if (c.species) selectSpeciesContext(c.species);
        speciesNameEl.textContent = c.name;
        speciesSciEl.textContent = c.sci ? `${c.sci} · confirmado na gravação` : 'Espécie confirmada';
        if (activeIdentifyTake && activeIdentifyTake.id && state.takes.some((t) => t.id === activeIdentifyTake.id)) {
          await audio.renameTake(activeIdentifyTake.id, c.name, `${activeIdentifyTake.sub} · ${c.sci || 'Confirmado'}`);
        }
        const medianHz = activeIdentifyAnalysis && activeIdentifyAnalysis.features ? activeIdentifyAnalysis.features.medianHz : state.currentFreq;
        fieldDiary.logIdentifiedSpecies(c.name, c.sci, activeIdentifyTake ? activeIdentifyTake.id : null, medianHz);
        identifyModal.classList.remove('open');
        showToast(`Confirmado e salvo no Diário/Mapa: ${c.name}!`);
      });
    });

    identifyList.querySelectorAll('[data-id-more]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = candidates[Number(btn.dataset.idMore)];
        if (!c) return;
        identifyModal.classList.remove('open');
        openSpeciesTab();
        drawer.scrollTop = 0;
        onlineSearch.runSearch(c.xcQuery || c.sci || c.name);
      });
    });
  }

  async function openIdentifierForTake(record) {
    activeIdentifyTake = record;
    activeIdentifyAnalysis = null;
    identifyTitle.textContent = `Reconhecimento · ${record.name}`;
    identifySub.textContent = 'Analisando espectro, ritmo e harmônicos da gravação...';
    identifyMethodBadge.textContent = 'Analisando...';
    identifyMetrics.textContent = 'Decodificando áudio...';
    identifyList.innerHTML = '';
    identifyModal.classList.add('open');

    try {
      const ctx = audio.ensureAudioContext();
      const bounds = audio.getEffectiveBounds();
      const analysis = await NS.BirdIdentifier.analyzeRecordingOffline(record.blob, ctx, {
        hpHz: bounds.effHp,
        lpHz: bounds.effLp,
      });
      activeIdentifyAnalysis = analysis;
      const f = analysis.features;
      identifyMetrics.textContent = analysis.hasClearSignal
        ? `Faixa ativa: ${(f.lowHz / 1000).toFixed(1)}–${(f.highHz / 1000).toFixed(1)} kHz · Pico mediano: ${f.medianHz} Hz · Ritmo: ${f.syllablesPerSec} síl/s · Tonalidade: ${f.tonality}% · SNR: ${f.snrRatio}×`
        : `Sinal baixo detectado (${f.durationSec.toFixed(1)}s · SNR ${f.snrRatio}×). Tente aproximar o microfone ou aumentar o Ganho em Ajustes.`;

      const subMsg = analysis.hasClearSignal
        ? 'Compare ouvindo os 3 cantos abaixo e toque em "✓ É esta espécie" para confirmar:'
        : 'Áudio muito fraco para triagem segura — ouça as opções ou tente a análise por IA:';
      renderCandidateCards(analysis.candidates, 'Triagem Acústica Offline', subMsg);

      // If user saved a Gemini API key, automatically run AI recognition too!
      const savedKey = geminiApiKeyInput ? geminiApiKeyInput.value.trim() : '';
      if (savedKey && analysis.hasClearSignal) {
        runGeminiAnalysis();
      }
    } catch (err) {
      identifyMethodBadge.textContent = 'Erro na análise';
      identifyMetrics.textContent = `Não foi possível analisar o áudio (${err.message}).`;
      identifyList.innerHTML = '<div class="empty-msg">Tente gravar por pelo menos 2 segundos.</div>';
    }
  }

  async function runGeminiAnalysis() {
    const key = geminiApiKeyInput ? geminiApiKeyInput.value.trim() : '';
    if (!key) {
      aiIdentifyStatus.className = 'xc-status err';
      aiIdentifyStatus.textContent = 'Cole sua chave gratuita do Google AI Studio acima para usar a IA.';
      return;
    }
    if (!activeIdentifyAnalysis || !activeIdentifyAnalysis.audioBuffer) {
      aiIdentifyStatus.className = 'xc-status err';
      aiIdentifyStatus.textContent = 'Aguarde o áudio terminar de decodificar.';
      return;
    }
    aiIdentifyStatus.className = 'xc-status';
    aiIdentifyStatus.textContent = 'Enviando áudio (WAV 16 kHz) para análise bioacústica com IA...';
    try {
      const res = await NS.BirdIdentifier.identifyWithGeminiAI(
        activeIdentifyAnalysis.audioBuffer,
        activeIdentifyAnalysis.features,
        key
      );
      aiIdentifyStatus.textContent = res.summary || 'Análise por IA concluída! Ouça as 3 opções abaixo para confirmar.';
      renderCandidateCards(res.candidates, 'Gemini Áudio IA (Top 3)', res.summary || '3 espécies mais prováveis sugeridas pela IA:');
    } catch (err) {
      aiIdentifyStatus.className = 'xc-status err';
      aiIdentifyStatus.textContent = `Falha na IA (${err.message}). Os candidatos da triagem offline continuam disponíveis.`;
    }
  }

  closeIdentifyBtn.addEventListener('click', () => identifyModal.classList.remove('open'));
  playRecordedTakeBtn.addEventListener('click', () => {
    if (!activeIdentifyTake) return;
    audio.loadAudioUrl(activeIdentifyTake.url, activeIdentifyTake.name, `Sua gravação · ${activeIdentifyTake.sub}`, {
      badgeLabel: 'SUA GRAVAÇÃO',
    });
  });
  saveGeminiKeyBtn.addEventListener('click', () => {
    const k = geminiApiKeyInput.value.trim();
    try {
      if (k) localStorage.setItem('biosound_gemini_key', k);
      else localStorage.removeItem('biosound_gemini_key');
      aiIdentifyStatus.className = 'xc-status';
      aiIdentifyStatus.textContent = k ? 'Chave Gemini salva neste aparelho.' : 'Chave removida.';
      showToast(k ? 'Chave de IA salva.' : 'Chave removida.');
    } catch (_) {
      showToast('Chave definida para esta sessão.');
    }
  });
  runAiIdentifyBtn.addEventListener('click', runGeminiAnalysis);

  // --- Takes UI ---
  function renderTakes() {
    takeCount.textContent = String(state.takes.length);
    if (state.takes.length === 0) {
      takeList.innerHTML =
        '<div class="empty-msg">Nenhuma gravação salva ainda.<br />Toque em <strong>Gravar</strong> no menu inferior para capturar cantos de aves ao vivo — eles ficam salvos no aparelho.</div>';
      return;
    }
    takeList.innerHTML = state.takes
      .map(
        (t) => `
      <div class="take-item" data-id="${NS.escapeHtml(t.id)}">
        <div class="take-meta">
          <div class="take-name">${NS.escapeHtml(t.name)}</div>
          <div class="take-sub">${NS.escapeHtml(t.sub)}</div>
        </div>
        <div class="take-actions">
          <button class="btn active" data-action="play" data-id="${NS.escapeHtml(t.id)}" style="padding:5px 8px; font-size:11px;">▶ 3D</button>
          <button class="btn" data-action="identify" data-id="${NS.escapeHtml(t.id)}" style="padding:5px 8px; font-size:11px;" title="Reconhecer espécie desta gravação">Identificar</button>
          <a class="btn" href="${NS.escapeHtml(t.url)}" download="${NS.escapeHtml(t.name.toLowerCase().replace(/[^a-z0-9]+/g, '_'))}.${NS.escapeHtml(t.ext || 'webm')}" style="padding:5px 8px; font-size:11px; text-decoration:none;">Baixar</a>
          <button class="btn" data-action="del" data-id="${NS.escapeHtml(t.id)}" style="padding:5px 7px; font-size:11px;" title="Excluir gravação">✕</button>
        </div>
      </div>
    `
      )
      .join('');

    takeList.querySelectorAll('[data-action="play"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = state.takes.find((x) => x.id === btn.dataset.id);
        if (found) {
          audio.loadAudioUrl(found.url, found.name, `Gravação de campo · ${found.sub}`, {
            badgeLabel: 'GRAVAÇÃO DE CAMPO',
          });
          drawer.classList.remove('open');
        }
      });
    });

    takeList.querySelectorAll('[data-action="identify"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = state.takes.find((x) => x.id === btn.dataset.id);
        if (found && found.blob) {
          drawer.classList.remove('open');
          openIdentifierForTake(found);
        }
      });
    });

    takeList.querySelectorAll('[data-action="del"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.deleteTake(btn.dataset.id);
        showToast('Gravação removida.');
      });
    });
  }

  // --- Species Reference Band & Cards ---
  function updateRefBand(sp) {
    if (!sp) {
      freqRefBand.style.display = 'none';
      return;
    }
    const minC = NS.freqToColor(sp.minHz).t;
    const maxC = NS.freqToColor(sp.maxHz).t;
    const topPct = (1 - maxC) * 100;
    const heightPct = Math.max(4, (maxC - minC) * 100);
    freqRefBand.style.top = `${topPct.toFixed(1)}%`;
    freqRefBand.style.height = `${heightPct.toFixed(1)}%`;
    freqRefBand.style.display = 'block';
  }

  function selectSpeciesContext(sp) {
    state.selectedSpeciesId = sp.id;
    state.demoPreset = sp.preset || sp.id;
    updateRefBand(sp);
    audio.setHighPass(sp.hpRec || 300);
    if (sp.lpRec) audio.setLowPass(sp.lpRec);
    if (NS.i18n) NS.i18n.applyTranslations();
  syncFilterUI();
    syncPresetChips(state.demoPreset);
  }

  let speciesFilterMode = 'all'; // 'all' | 'offline' | 'favs' | 'custom'
  let offlineMetaMap = new Map();

  async function refreshOfflineMeta() {
    if (!NS.offlineAudio) return;
    const rows = await NS.offlineAudio.listAll();
    offlineMetaMap = new Map();
    let totalBytes = 0;
    rows.forEach((r) => {
      offlineMetaMap.set(r.key, r);
      totalBytes += r.sizeBytes || 0;
    });
    const offlineCountBadge = document.getElementById('offlineCountBadge');
    const offlineStorageLabel = document.getElementById('offlineStorageLabel');
    if (offlineCountBadge) offlineCountBadge.textContent = String(rows.length);
    if (offlineStorageLabel) offlineStorageLabel.textContent = `Offline: ${NS.formatBytes(totalBytes)}`;
  }

  async function renderSpeciesDB(filterText = '') {
    await refreshOfflineMeta();
    const allSpecies = NS.getAllSpecies ? NS.getAllSpecies() : NS.SPECIES_DB;
    const favs = NS.getFavorites ? NS.getFavorites() : new Set();
    const t = NS.i18n ? NS.i18n.t : (k) => k;

    const speciesTabCount = document.getElementById('speciesTabCount');
    const synthCountLabel = document.getElementById('synthCountLabel');
    if (speciesTabCount) speciesTabCount.textContent = String(allSpecies.length);
    if (synthCountLabel) synthCountLabel.textContent = String(allSpecies.length);

    const q = filterText.trim().toLowerCase();
    const filtered = allSpecies.filter((s) => {
      if (speciesFilterMode === 'offline' && !offlineMetaMap.has(`sp:${s.id}`)) return false;
      if (speciesFilterMode === 'favs' && !favs.has(s.id)) return false;
      if (speciesFilterMode === 'custom' && !s.isCustom) return false;
      return (
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.sci.toLowerCase().includes(q) ||
        s.pattern.toLowerCase().includes(q)
      );
    });

    if (filtered.length === 0) {
      speciesList.innerHTML = '<div class="empty-msg">Nenhuma espécie encontrada para esse filtro.</div>';
      return;
    }

    speciesList.innerHTML = filtered
      .map((s) => {
        const isSel = s.id === state.selectedSpeciesId;
        const isFav = favs.has(s.id);
        const offRec = offlineMetaMap.get(`sp:${s.id}`);
        const xcUrl = `https://xeno-canto.org/explore?query=${encodeURIComponent(s.xcQuery || s.sci)}`;
        const hasOnline = Boolean(s.commonsFile || s.directAudioUrl);
        return `
        <div class="species-card ${isSel ? 'selected' : ''}" data-sp-id="${NS.escapeHtml(s.id)}">
          <div class="species-card-top">
            <div>
              <div class="species-card-name">${NS.escapeHtml(s.name)} ${offRec ? `<span class="xc-q-badge qa" style="margin-left:4px;">OFFLINE · ${NS.formatBytes(offRec.sizeBytes)}</span>` : ''}</div>
              <div class="species-card-sci">${NS.escapeHtml(s.sci)}</div>
            </div>
            <div style="display:flex; align-items:center; gap:4px;">
              <button class="btn ${isFav ? 'active' : ''}" data-action="toggle-fav" data-id="${NS.escapeHtml(s.id)}" style="padding:2px 6px; font-size:11px;" title="Favoritar">★</button>
              <span class="species-freq-badge">${NS.escapeHtml(s.bandLabel)}</span>
            </div>
          </div>
          <div class="species-card-desc">${NS.escapeHtml(s.pattern)}</div>
          <div class="species-card-meta">${NS.escapeHtml(s.source)} · Filtro: ${s.hpRec}–${(s.lpRec / 1000).toFixed(1)} kHz</div>
          <div class="species-card-actions">
            ${hasOnline || offRec ? `<button class="btn active" data-action="play-real" data-id="${NS.escapeHtml(s.id)}" style="padding:5px 9px; font-size:11px;">${offRec ? t('playOffline') : t('listenOnly')}</button>` : ''}
            ${hasOnline && !offRec ? `<button class="btn" data-action="save-offline" data-id="${NS.escapeHtml(s.id)}" style="padding:5px 9px; font-size:11px;">${t('saveOffline')}</button>` : ''}
            ${offRec ? `<button class="btn" data-action="del-offline" data-id="${NS.escapeHtml(s.id)}" style="padding:5px 8px; font-size:11px;">${t('deleteOffline')}</button>` : ''}
            <button class="btn" data-action="play-synth" data-id="${NS.escapeHtml(s.id)}" style="padding:5px 9px; font-size:11px;">${t('synthBtn')}</button>
            <button class="btn" data-action="bird-map" data-id="${NS.escapeHtml(s.id)}" style="padding:5px 8px; font-size:11px;">📊 Mapa Sonoro</button>
            <button class="btn" data-action="search-online" data-id="${NS.escapeHtml(s.id)}" style="padding:5px 9px; font-size:11px;">${t('moreXcBtn')}</button>
            ${s.isCustom ? `<button class="btn" data-action="remove-custom" data-id="${NS.escapeHtml(s.id)}" style="padding:5px 7px; font-size:11px;" title="Remover da lista">✕</button>` : ''}
            <a class="btn" href="${NS.escapeHtml(xcUrl)}" target="_blank" rel="noopener" style="padding:5px 7px; font-size:11px; text-decoration:none;">XC ↗</a>
          </div>
        </div>
      `;
      })
      .join('');

    speciesList.querySelectorAll('[data-action="toggle-fav"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (NS.toggleFavoriteSpecies) NS.toggleFavoriteSpecies(btn.dataset.id);
        renderSpeciesDB(speciesSearch.value);
      });
    });

    speciesList.querySelectorAll('[data-action="play-real"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sp = NS.getSpeciesById(btn.dataset.id);
        selectSpeciesContext(sp);
        renderSpeciesDB(speciesSearch.value);
        drawer.classList.remove('open');
        audio.playSpeciesReal(sp);
      });
    });

    speciesList.querySelectorAll('[data-action="save-offline"]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const sp = NS.getSpeciesById(btn.dataset.id);
        if (!sp || !NS.offlineAudio) return;
        btn.disabled = true;
        btn.textContent = 'Baixando...';
        try {
          let targetUrl = sp.directAudioUrl;
          if (!targetUrl && sp.commonsFile) {
            const resolved = await NS.resolveCommonsAudioUrl(sp.commonsFile);
            targetUrl = resolved && resolved.primaryUrl;
          }
          if (!targetUrl) throw new Error('Áudio indisponível');
          const rec = await NS.offlineAudio.saveFromUrl(`sp:${sp.id}`, targetUrl, {
            title: sp.name,
            sci: sp.sci,
            credit: sp.audioCredit || 'Offline Salvo',
          });
          showToast(`${sp.name} salva offline (${NS.formatBytes(rec.sizeBytes)})!`);
          renderSpeciesDB(speciesSearch.value);
        } catch (err) {
          showToast(`Erro ao baixar offline: ${err.message}`);
          renderSpeciesDB(speciesSearch.value);
        }
      });
    });

    speciesList.querySelectorAll('[data-action="del-offline"]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!NS.offlineAudio) return;
        await NS.offlineAudio.remove(`sp:${btn.dataset.id}`);
        showToast('Áudio offline removido do aparelho.');
        renderSpeciesDB(speciesSearch.value);
      });
    });

    speciesList.querySelectorAll('[data-action="remove-custom"]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (NS.removeCustomSpecies) NS.removeCustomSpecies(btn.dataset.id);
        if (NS.offlineAudio) await NS.offlineAudio.remove(`sp:${btn.dataset.id}`);
        showToast('Espécie removida da sua lista.');
        renderSpeciesDB(speciesSearch.value);
      });
    });

    speciesList.querySelectorAll('[data-action="play-synth"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sp = NS.getSpeciesById(btn.dataset.id);
        selectSpeciesContext(sp);
        renderSpeciesDB(speciesSearch.value);
        drawer.classList.remove('open');
        audio.startSynthDemo(sp.preset || sp.id);
      });
    });

    speciesList.querySelectorAll('[data-action="bird-map"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sp = NS.getSpeciesById(btn.dataset.id);
        openBirdCharacteristicMap(sp);
      });
    });

    speciesList.querySelectorAll('[data-action="search-online"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sp = NS.getSpeciesById(btn.dataset.id);
        selectSpeciesContext(sp);
        renderSpeciesDB(speciesSearch.value);
        drawer.scrollTop = 0;
        onlineSearch.runSearch(sp.xcQuery);
      });
    });
  }

  function openSpeciesTab() {
    drawer.classList.add('open');
    document.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === 'species');
    });
    document.querySelectorAll('.tab-panel').forEach((p) => {
      p.style.display = p.id === 'tab-species' ? 'block' : 'none';
    });
    renderSpeciesDB(speciesSearch.value);
    if (onlineSearch.ensureOpenCatalogLoaded) onlineSearch.ensureOpenCatalogLoaded();
  }

  // --- Wire Dock & Drawer Controls ---
  micBtn.addEventListener('click', () => {
    if (state.mode === 'mic') {
      audio.stopAllSources();
      setMode('idle_preview', 'PRÉVIA GENERATIVA (SEM ÁUDIO)');
      showToast('Microfone pausado.');
    } else {
      audio.startMic();
    }
  });

  recBtn.addEventListener('click', () => audio.toggleRecording());

  demoBtn.addEventListener('click', () => {
    if (state.mode === 'demo' || state.mode === 'file') {
      audio.stopAllSources();
      audioBar.classList.remove('visible');
      setMode('idle_preview', 'PRÉVIA GENERATIVA (SEM ÁUDIO)');
    } else {
      const sp = NS.getSpeciesById(state.selectedSpeciesId || state.demoPreset);
      selectSpeciesContext(sp);
      audio.playSpeciesReal(sp);
    }
  });

  playPauseBtn.addEventListener('click', () => audio.toggleFilePlayPause());
  seekSlider.addEventListener('input', () => audio.seekFile(Number(seekSlider.value)));
  stopAudioBarBtn.addEventListener('click', () => {
    audio.stopAllSources();
    audioBar.classList.remove('visible');
    identifyAudioBarBtn.style.display = 'none';
    activeAudioRecord = null;
    setMode('idle_preview', 'PRÉVIA GENERATIVA (SEM ÁUDIO)');
  });

  identifyAudioBarBtn.addEventListener('click', () => {
    if (activeAudioRecord && activeAudioRecord.blob) {
      openIdentifierForTake(activeAudioRecord);
    }
  });

  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sp = NS.getSpeciesById(btn.dataset.preset);
      selectSpeciesContext(sp);
      renderSpeciesDB(speciesSearch.value);
      audio.startSynthDemo(sp.preset || sp.id);
    });
  });

  function loadLocalAudioFile(file) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const cleanName = file.name.replace(/\.[^/.]+$/, '');
    activeAudioRecord = {
      id: 'import_' + Date.now(),
      name: cleanName,
      sub: 'Áudio importado',
      url,
      blob: file,
    };
    identifyAudioBarBtn.style.display = 'inline-flex';
    audio.loadAudioUrl(url, cleanName, 'Áudio importado · arraste para girar 3D', {
      badgeLabel: 'ÁUDIO IMPORTADO',
    });
    drawer.classList.remove('open');
    if (state.autoIdentify) {
      openIdentifierForTake(activeAudioRecord);
    }
  }

  pickAudioBtn.addEventListener('click', () => audioFileInput.click());
  audioFileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) loadLocalAudioFile(file);
    e.target.value = '';
  });

  // Drag & Drop audio files anywhere on window
  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => {
    e.preventDefault();
    dragDepth++;
    dropOverlay.classList.add('visible');
  });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dropOverlay.classList.remove('visible');
  });
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    dragDepth = 0;
    dropOverlay.classList.remove('visible');
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file && (file.type.startsWith('audio/') || file.type === 'video/mp4' || /\.(mp3|wav|ogg|m4a|mp4|opus|aac|webm|flac)$/i.test(file.name))) {
      loadLocalAudioFile(file);
    } else if (file) {
      showToast('Arraste um arquivo de áudio (.mp3, .mp4, .wav, .ogg, .m4a, .opus).');
    }
  });

  pickThumbBtn.addEventListener('click', () => thumbFileInput.click());
  thumbFileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    thumbBox.classList.add('has-media');
    if (file.type.startsWith('video/')) {
      thumbImg.style.display = 'none';
      thumbVideo.style.display = 'block';
      thumbVideo.src = url;
      thumbVideo.play().catch(() => {});
    } else {
      thumbVideo.pause();
      thumbVideo.style.display = 'none';
      thumbImg.style.display = 'block';
      thumbImg.src = url;
    }
    showToast('Miniatura adicionada ao canto.');
    e.target.value = '';
  });

  settingsBtn.addEventListener('click', () => drawer.classList.toggle('open'));
  closeDrawerBtn.addEventListener('click', () => drawer.classList.remove('open'));
  speciesDockBtn.addEventListener('click', openSpeciesTab);
  matchBanner.addEventListener('click', openSpeciesTab);
  speciesSearch.addEventListener('input', () => renderSpeciesDB(speciesSearch.value));

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const tab = btn.dataset.tab;
      document.querySelectorAll('.tab-panel').forEach((p) => {
        p.style.display = p.id === `tab-${tab}` ? 'block' : 'none';
      });
      if (tab === 'diary') {
        fieldDiary.drawMap();
      } else if (tab === 'species') {
        renderSpeciesDB(speciesSearch.value);
        if (onlineSearch.ensureOpenCatalogLoaded) onlineSearch.ensureOpenCatalogLoaded();
      }
    });
  });

  // Dynamic Library filter pills, + Nova Espécie form & 5-language switcher
  document.querySelectorAll('[data-sp-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      speciesFilterMode = btn.dataset.spFilter || 'all';
      document.querySelectorAll('[data-sp-filter]').forEach((b) => b.classList.toggle('on', b === btn));
      renderSpeciesDB(speciesSearch.value);
    });
  });

  const toggleAddSpeciesBtn = document.getElementById('toggleAddSpeciesBtn');
  const addSpeciesForm = document.getElementById('addSpeciesForm');
  const saveNewSpeciesBtn = document.getElementById('saveNewSpeciesBtn');
  if (toggleAddSpeciesBtn && addSpeciesForm) {
    toggleAddSpeciesBtn.addEventListener('click', () => {
      const open = addSpeciesForm.style.display === 'flex';
      addSpeciesForm.style.display = open ? 'none' : 'flex';
      addSpeciesForm.style.flexDirection = 'column';
    });
  }
  if (saveNewSpeciesBtn) {
    saveNewSpeciesBtn.addEventListener('click', () => {
      const nameEl = document.getElementById('newSpeciesName');
      const sciEl = document.getElementById('newSpeciesSci');
      const minEl = document.getElementById('newSpeciesMinHz');
      const maxEl = document.getElementById('newSpeciesMaxHz');
      const name = nameEl ? nameEl.value.trim() : '';
      if (!name) {
        showToast('Digite o nome da espécie.');
        return;
      }
      const sp = NS.addCustomSpecies({
        name,
        sci: sciEl ? sciEl.value.trim() : '',
        minHz: minEl ? Number(minEl.value) : 1500,
        maxHz: maxEl ? Number(maxEl.value) : 6500,
      });
      if (nameEl) nameEl.value = '';
      if (sciEl) sciEl.value = '';
      if (addSpeciesForm) addSpeciesForm.style.display = 'none';
      showToast(`${sp.name} adicionada à biblioteca!`);
      renderSpeciesDB(speciesSearch.value);
    });
  }

  const langSelect = document.getElementById('langSelect');
  if (langSelect && NS.i18n) {
    langSelect.addEventListener('change', () => {
      NS.i18n.setLang(langSelect.value);
      renderSpeciesDB(speciesSearch.value);
    });
  }

  // 3D Geometry mode selector, Scientific Spectrogram Palette & FFT Spectrum overlay toggle
  document.querySelectorAll('[data-v3d-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.visualMode = btn.dataset.v3dMode || 'spiral';
      document.querySelectorAll('[data-v3d-mode]').forEach((b) => b.classList.toggle('on', b === btn));
      state.nodes.length = 0;
      renderer.seedInitialNodes();
    });
  });

  document.querySelectorAll('[data-spec-palette]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pal = btn.dataset.specPalette || 'neon';
      document.querySelectorAll('[data-spec-palette]').forEach((b) => b.classList.toggle('on', b === btn));
      if (spec2D.setPalette) spec2D.setPalette(pal);
    });
  });

  const toggleFftCurve = document.getElementById('toggleFftCurve');
  if (toggleFftCurve && spec2D.setFftOverlay) {
    let fftOn = true;
    toggleFftCurve.addEventListener('click', () => {
      fftOn = !fftOn;
      spec2D.setFftOverlay(fftOn);
      toggleFftCurve.classList.toggle('on', fftOn);
    });
  }

  // Bioacoustic Characteristic Map Modal ("Mapa Sonoro" of each bird)
  const birdMapModal = document.getElementById('birdMapModal');
  const closeBirdMapBtn = document.getElementById('closeBirdMapBtn');
  if (closeBirdMapBtn && birdMapModal) {
    closeBirdMapBtn.addEventListener('click', () => birdMapModal.classList.remove('open'));
    birdMapModal.addEventListener('click', (e) => {
      if (e.target === birdMapModal) birdMapModal.classList.remove('open');
    });
  }

  function openBirdCharacteristicMap(sp) {
    if (!sp || !birdMapModal) return;
    const titleEl = document.getElementById('birdMapTitle');
    const sciEl = document.getElementById('birdMapSci');
    const detailsEl = document.getElementById('birdMapDetails');
    const c = document.getElementById('birdMapCanvas');
    if (titleEl) titleEl.textContent = `Mapa Sonoro · ${sp.name}`;
    if (sciEl) sciEl.textContent = `${sp.sci} · Faixa: ${sp.bandLabel}`;
    if (detailsEl) {
      detailsEl.innerHTML = `<strong>Padrão bioacústico:</strong> ${NS.escapeHtml(sp.pattern)}<br/><strong>Janela de filtro recomendada:</strong> ${sp.hpRec} Hz – ${(sp.lpRec / 1000).toFixed(1)} kHz · <strong>Fonte:</strong> ${NS.escapeHtml(sp.source)}`;
    }
    if (c) {
      const ctx = c.getContext('2d');
      const W = c.width;
      const H = c.height;
      ctx.fillStyle = '#05080f';
      ctx.fillRect(0, 0, W, H);

      // Frequency gridlines (500 Hz .. 10 kHz)
      const ticks = [500, 1000, 2000, 4000, 6000, 8000, 10000];
      ctx.font = '10px ui-monospace, monospace';
      ticks.forEach((hz) => {
        const col = NS.freqToColor(hz);
        const x = 18 + col.t * (W - 36);
        ctx.strokeStyle = 'rgba(148,163,184,0.16)';
        ctx.beginPath();
        ctx.moveTo(x, 14);
        ctx.lineTo(x, H - 24);
        ctx.stroke();
        ctx.fillStyle = 'rgba(180,196,216,0.65)';
        ctx.textAlign = 'center';
        ctx.fillText(hz >= 1000 ? `${hz / 1000}k` : `${hz}`, x, H - 8);
      });

      // Active species spectral band highlight
      const cMin = NS.freqToColor(sp.minHz);
      const cMax = NS.freqToColor(sp.maxHz);
      const x1 = 18 + cMin.t * (W - 36);
      const x2 = 18 + cMax.t * (W - 36);
      const grad = ctx.createLinearGradient(x1, 0, x2, 0);
      grad.addColorStop(0, `hsla(${cMin.hue.toFixed(0)}, 90%, 55%, 0.28)`);
      grad.addColorStop(1, `hsla(${cMax.hue.toFixed(0)}, 90%, 55%, 0.28)`);
      ctx.fillStyle = grad;
      ctx.fillRect(x1, 20, Math.max(8, x2 - x1), H - 48);

      // Characteristic acoustic contour curve across the species band
      ctx.strokeStyle = '#38e4b6';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const midX = (x1 + x2) * 0.5;
      for (let px = x1; px <= x2; px += 3) {
        const u = (px - x1) / Math.max(1, x2 - x1);
        const env = Math.sin(u * Math.PI);
        const mod = 0.65 + 0.35 * Math.sin(u * Math.PI * 5);
        const py = H - 30 - env * mod * (H - 65);
        if (px === x1) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Peak marker
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(midX, 34, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'center';
      ctx.fillText(`Centro ~${Math.round((sp.minHz + sp.maxHz) / 2)} Hz`, midX, 24);
    }
    birdMapModal.classList.add('open');
  }

  hpSlider.addEventListener('input', () => {
    const val = Number(hpSlider.value);
    audio.setHighPass(val);
    if (val >= state.lowPassHz - 500) {
      audio.setLowPass(Math.min(12000, val + 500));
    }
    if (NS.i18n) NS.i18n.applyTranslations();
  syncFilterUI();
  });

  lpSlider.addEventListener('input', () => {
    const val = Number(lpSlider.value);
    audio.setLowPass(val);
    if (val <= state.highPassHz + 500) {
      audio.setHighPass(Math.max(20, val - 500));
    }
    if (NS.i18n) NS.i18n.applyTranslations();
  syncFilterUI();
  });

  micGainSlider.addEventListener('input', () => {
    const val = Number(micGainSlider.value);
    audio.setMicGain(val);
    micGainVal.textContent = `${val.toFixed(1)}×`;
  });

  noiseReductionBtn.addEventListener('click', () => {
    audio.setNoiseReduction(!state.noiseReduction);
    noiseReductionBtn.classList.toggle('on', state.noiseReduction);
    state.ampHistory = [];
    if (NS.i18n) NS.i18n.applyTranslations();
  syncFilterUI();
    showToast(
      state.noiseReduction
        ? 'Redução de Ruídos ativada (corta vento, trânsito, motos e chiado de cachoeira).'
        : 'Redução de Ruídos desativada (áudio livre / filtros manuais).'
    );
  });

  voiceFilterBtn.addEventListener('click', () => {
    audio.setVoiceFilter(!state.voiceFilter);
    voiceFilterBtn.classList.toggle('on', state.voiceFilter);
    state.ampHistory = [];
    if (NS.i18n) NS.i18n.applyTranslations();
  syncFilterUI();
    showToast(
      state.voiceFilter
        ? 'Filtro de Voz Humana ativado (atenua conversas e destaca cantos de aves).'
        : 'Filtro de Voz Humana desativado.'
    );
  });

  toggleAutoIdentify.addEventListener('click', () => {
    state.autoIdentify = !state.autoIdentify;
    toggleAutoIdentify.classList.toggle('on', state.autoIdentify);
    showToast(
      state.autoIdentify
        ? 'Reconhecimento automático (Top 3 espécies) ativado.'
        : 'Reconhecimento automático pausado (use o botão Identificar).'
    );
  });

  threshSlider.addEventListener('input', () => {
    state.autoThreshold = false;
    autoThreshBtn.classList.remove('on');
    state.threshold = Number(threshSlider.value);
    threshVal.textContent = `${state.threshold.toFixed(2)} MAN`;
  });

  autoThreshBtn.addEventListener('click', () => {
    state.autoThreshold = !state.autoThreshold;
    autoThreshBtn.classList.toggle('on', state.autoThreshold);
    if (state.autoThreshold) {
      state.ampHistory = [];
      threshVal.textContent = `${state.threshold.toFixed(2)} AUTO`;
      showToast('Sensibilidade automática ativada.');
    } else {
      threshVal.textContent = `${state.threshold.toFixed(2)} MAN`;
      showToast('Sensibilidade em modo manual.');
    }
  });

  lifeSlider.addEventListener('input', () => {
    state.lifetimeSec = Number(lifeSlider.value);
    lifeVal.textContent = `${state.lifetimeSec.toFixed(1)} s`;
  });

  spreadSlider.addEventListener('input', () => {
    state.spread = Number(spreadSlider.value);
    spreadVal.textContent = `${state.spread.toFixed(1)}×`;
  });

  toggleLabels.addEventListener('click', () => {
    state.showLabels = !state.showLabels;
    toggleLabels.classList.toggle('on', state.showLabels);
  });
  toggleLines.addEventListener('click', () => {
    state.showLines = !state.showLines;
    toggleLines.classList.toggle('on', state.showLines);
  });
  toggleRotate.addEventListener('click', () => {
    state.autoRotate = !state.autoRotate;
    toggleRotate.classList.toggle('on', state.autoRotate);
  });
  toggleSpecHud.addEventListener('click', () => {
    state.showSpecHud = !state.showSpecHud;
    toggleSpecHud.classList.toggle('on', state.showSpecHud);
    spec2D.setVisible(state.showSpecHud);
  });
  hideSpecBtn.addEventListener('click', () => {
    state.showSpecHud = false;
    toggleSpecHud.classList.remove('on');
    spec2D.setVisible(false);
  });
  snapshotBtn.addEventListener('click', () => {
    renderer.exportSnapshotPng(speciesNameEl.textContent, speciesSciEl.textContent);
    showToast('Imagem PNG da escultura 3D salva!');
  });
  toggleClear.addEventListener('click', () => {
    resetSessionTimeline();
    spec2D.clear();
    showToast('Escultura 3D reiniciada.');
  });

  resetCamBtn.addEventListener('click', () => {
    state.yaw = 0.55;
    state.pitch = 0.28;
    state.distance = 560;
  });

  speciesMetaBtn.addEventListener('click', () => {
    inputSpeciesName.value = speciesNameEl.textContent;
    inputSpeciesSci.value = speciesSciEl.textContent;
    renameModal.classList.add('open');
  });
  cancelRenameBtn.addEventListener('click', () => renameModal.classList.remove('open'));
  saveRenameBtn.addEventListener('click', () => {
    const n = inputSpeciesName.value.trim();
    const s = inputSpeciesSci.value.trim();
    if (n) speciesNameEl.textContent = n;
    if (s) speciesSciEl.textContent = s;
    renameModal.classList.remove('open');
  });

  // --- Main Real-Time Loop ---
  let lastFrame = performance.now();
  let specThrottle = 0;

  function frame(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    state.sessionTime += dt;

    if (state.autoRotate && !state.isDragging) {
      state.yaw += dt * 0.16;
    }

    const sample = audio.sampleAudio();
    const { amp, domFreq, centroidHz, bandwidthHz } = sample;
    state.currentAmp = amp;
    state.currentFreq = domFreq;

    // Adaptive noise-floor & threshold calibration
    if (state.mode !== 'idle_preview' && (amp > 0.001 || state.ampHistory.length < 30)) {
      state.ampHistory.push(amp);
      if (state.ampHistory.length > 150) state.ampHistory.shift();
      if (state.sessionTime - state.lastAutoUpdate >= 0.25 && state.ampHistory.length >= 16) {
        state.lastAutoUpdate = state.sessionTime;
        const sorted = [...state.ampHistory].sort((a, b) => a - b);
        const p25 = sorted[Math.floor(sorted.length * 0.25)];
        const p95 = sorted[Math.floor(sorted.length * 0.95)];
        state.noiseFloor = p25;
        noiseFloorLabel.textContent = `Ruído base: ${p25.toFixed(3)} · Pico: ${p95.toFixed(3)}`;

        if (state.autoThreshold) {
          const dynamicSpan = Math.max(0.02, p95 - p25);
          const target = Math.max(0.03, Math.min(0.35, p25 * 1.65 + dynamicSpan * 0.14));
          state.threshold = state.threshold * 0.72 + target * 0.28;
          threshSlider.value = state.threshold.toFixed(2);
          threshVal.textContent = `${state.threshold.toFixed(2)} AUTO`;
        }
      }
    } else if (state.mode === 'idle_preview') {
      noiseFloorLabel.textContent = 'Ruído base: ativo em Mic, Canto Real ou Síntese';
    }

    if (amp >= state.threshold && state.sessionTime - state.lastEmissionTime >= 0.042) {
      renderer.emitNode(amp, domFreq);
      state.lastEmissionTime = state.sessionTime;
    }

    // Age & prune nodes
    const maxLife = state.lifetimeSec;
    for (let i = state.nodes.length - 1; i >= 0; i--) {
      state.nodes[i].lifetime += dt;
      if (state.nodes[i].lifetime > maxLife) {
        state.nodes.splice(i, 1);
      }
    }

    renderer.renderFrame();

    // Update 2D waterfall spectrogram (~30 cols/sec)
    specThrottle += dt;
    if (specThrottle >= 0.032) {
      specThrottle = 0;
      spec2D.pushColumn(sample);
    }

    // Update telemetry HUD
    ampVal.textContent = amp.toFixed(4);
    timeVal.textContent = `${state.sessionTime.toFixed(2)}s`;
    if (amp >= state.threshold && domFreq > 0) {
      freqVal.textContent = `${Math.round(domFreq)} Hz`;
      centroidVal.textContent = centroidHz > 0 ? `${Math.round(centroidHz)} Hz` : '— Hz';
      bandVal.textContent = bandwidthHz > 0 ? `${Math.round(bandwidthHz)} Hz` : '—';
      const col = NS.freqToColor(domFreq);
      freqPointer.style.top = `${((1 - col.t) * 100).toFixed(1)}%`;
    } else {
      freqVal.textContent = '— Hz';
      centroidVal.textContent = '— Hz';
      bandVal.textContent = '—';
    }

    requestAnimationFrame(frame);
  }

  // Periodically match dominant frequency against verified DB
  setInterval(() => {
    if (state.currentAmp >= state.threshold && state.currentFreq > 350) {
      const allSp = NS.getAllSpecies ? NS.getAllSpecies() : NS.SPECIES_DB;
      const matches = allSp.filter(
        (s) => state.currentFreq >= s.minHz && state.currentFreq <= s.maxHz
      );
      if (matches.length > 0) {
        const names = matches.slice(0, 2).map((m) => m.name).join(', ');
        const more = matches.length > 2 ? ` +${matches.length - 2}` : '';
        matchBanner.textContent = `Faixa compatível: ${names}${more}`;
        matchBanner.classList.add('visible');
      } else {
        matchBanner.classList.remove('visible');
      }
    } else {
      matchBanner.classList.remove('visible');
    }
  }, 280);

  // --- Boot Sequence ---
  if (NS.i18n) NS.i18n.applyTranslations();
  syncFilterUI();
  updateRefBand(NS.getSpeciesById(state.selectedSpeciesId));
  renderSpeciesDB('');
  renderer.seedInitialNodes();

  audio.loadSavedTakes().then((saved) => {
    if (saved && saved.length > 0) {
      state.takes = saved;
      renderTakes();
    }
  });

  requestAnimationFrame(frame);
})();
