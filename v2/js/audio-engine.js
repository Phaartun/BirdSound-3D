(() => {
  const NS = (window.BioSound = window.BioSound || {});

  // --- Persistent IndexedDB Storage for Field Recordings ---
  const DB_NAME = 'biosound3d_takes_v2';
  const STORE_NAME = 'takes';

  function openTakesDB() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveTakeToDB(record) {
    try {
      const db = await openTakesDB();
      if (!db) return;
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put({
          id: record.id,
          name: record.name,
          sub: record.sub,
          ext: record.ext,
          createdAt: record.createdAt,
          blob: record.blob,
        });
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {}
  }

  async function deleteTakeFromDB(id) {
    try {
      const db = await openTakesDB();
      if (!db) return;
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {}
  }

  async function loadAllTakesFromDB() {
    try {
      const db = await openTakesDB();
      if (!db) return [];
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => {
          const rows = Array.isArray(req.result) ? req.result : [];
          rows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
          resolve(
            rows.map((r) => ({
              ...r,
              url: r.blob ? URL.createObjectURL(r.blob) : '',
            }))
          );
        };
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return [];
    }
  }

  function createAudioEngine(state, hooks) {
    let audioCtx = null;
    let analyser = null;
    let highPass1 = null;
    let highPass2 = null; // 2-stage steeper 24 dB/oct wind-cut filter!
    let lowPass = null;
    let compressor = null; // Lifts distant bird songs while preventing clipping!
    let recordDest = null; // MediaStreamDestination capturing clean filtered audio!
    let micGain = null;
    let micStream = null;
    let micSource = null;
    let fileAudioEl = null;
    let fileSource = null;
    let freqData = null;
    let timeData = null;
    let demoTimer = null;
    let mediaRecorder = null;
    let recordedChunks = [];
    let recStartMs = 0;
    let recPeakHz = 0;
    let pendingFallbackUrl = null;
    let pendingFallbackSpecies = null;

    function ensureAudioContext() {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AC();

        // Cascaded 24 dB/oct High-Pass filter for much stronger outdoor wind & rumble removal
        highPass1 = audioCtx.createBiquadFilter();
        highPass1.type = 'highpass';
        highPass1.frequency.value = state.highPassHz;
        highPass1.Q.value = 0.707;

        highPass2 = audioCtx.createBiquadFilter();
        highPass2.type = 'highpass';
        highPass2.frequency.value = state.highPassHz;
        highPass2.Q.value = 0.707;

        lowPass = audioCtx.createBiquadFilter();
        lowPass.type = 'lowpass';
        lowPass.frequency.value = state.lowPassHz;
        lowPass.Q.value = 0.707;

        // Gentle field dynamics compressor: lifts distant quiet bird calls & avoids clipping
        compressor = audioCtx.createDynamicsCompressor();
        compressor.threshold.value = -24;
        compressor.knee.value = 18;
        compressor.ratio.value = 3.5;
        compressor.attack.value = 0.005;
        compressor.release.value = 0.14;

        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0.55;

        // Clean filtered recording destination (captures wind-cut, boosted field audio!)
        if (typeof audioCtx.createMediaStreamDestination === 'function') {
          recordDest = audioCtx.createMediaStreamDestination();
        }

        // Signal chain: sources -> highPass1 -> highPass2 -> lowPass -> compressor -> analyser
        highPass1.connect(highPass2);
        highPass2.connect(lowPass);
        lowPass.connect(compressor);
        compressor.connect(analyser);
        if (recordDest) {
          compressor.connect(recordDest);
        }

        freqData = new Uint8Array(analyser.frequencyBinCount);
        timeData = new Uint8Array(analyser.fftSize);
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    }

    function setHighPass(hz) {
      state.highPassHz = hz;
      if (highPass1) highPass1.frequency.value = hz;
      if (highPass2) highPass2.frequency.value = hz;
    }

    function setLowPass(hz) {
      state.lowPassHz = hz;
      if (lowPass) lowPass.frequency.value = hz;
    }

    function setMicGain(val) {
      state.micGain = val;
      if (micGain) micGain.gain.value = val;
    }

    function stopAllSources() {
      if (demoTimer) {
        clearInterval(demoTimer);
        demoTimer = null;
      }
      pendingFallbackUrl = null;
      pendingFallbackSpecies = null;

      if (micSource) {
        try { micSource.disconnect(); } catch (_) {}
        micSource = null;
      }
      if (micGain) {
        try { micGain.disconnect(); } catch (_) {}
        micGain = null;
      }
      if (micStream && !state.recording) {
        micStream.getTracks().forEach((t) => t.stop());
        micStream = null;
      }

      if (fileAudioEl) {
        fileAudioEl.pause();
      }

      try { analyser && analyser.disconnect(); } catch (_) {}
      hooks.onSourcesStopped();
    }

    async function startMic() {
      ensureAudioContext();
      stopAllSources();

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        hooks.showToast('Microfone não disponível neste navegador (use HTTPS).');
        return false;
      }

      try {
        // Request clean 48 kHz field audio without voice-only noise suppression (which erases bird songs!)
        try {
          micStream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: false,
              noiseSuppression: false,
              autoGainControl: false,
              sampleRate: { ideal: 48000 },
              channelCount: { ideal: 1 },
            },
          });
        } catch (constraintErr) {
          if (constraintErr && (constraintErr.name === 'NotAllowedError' || constraintErr.name === 'PermissionDeniedError')) {
            throw constraintErr;
          }
          micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        }

        micSource = audioCtx.createMediaStreamSource(micStream);
        micGain = audioCtx.createGain();
        micGain.gain.value = state.micGain;
        micSource.connect(micGain);
        micGain.connect(highPass1);
        // Do NOT connect analyser to speakers in mic mode to prevent feedback loop

        hooks.onMicStarted();
        return true;
      } catch (err) {
        hooks.showToast('Permissão do microfone negada ou indisponível. Verifique permissões do navegador.');
        hooks.onReturnIdle();
        return false;
      }
    }

    async function toggleRecording() {
      if (state.recording) {
        if (mediaRecorder && mediaRecorder.state !== 'inactive') {
          mediaRecorder.stop();
        }
        state.recording = false;
        if (state.mode !== 'mic' && micStream) {
          micStream.getTracks().forEach((t) => t.stop());
          micStream = null;
        }
        hooks.onRecordingState(false);
        return;
      }

      if (!micStream) {
        const ok = await startMic();
        if (!ok || !micStream) return;
      }

      if (typeof MediaRecorder === 'undefined') {
        hooks.showToast('Gravação direta não suportada neste navegador.');
        return;
      }

      try {
        recordedChunks = [];
        recPeakHz = 0;

        // Record the wind-filtered, boosted, compressed stream when enabled (much cleaner outdoors!)
        const streamToRecord =
          state.recordFiltered && recordDest && recordDest.stream ? recordDest.stream : micStream;

        const preferredMime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(
          (m) => typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(m)
        );
        const recOpts = preferredMime
          ? { mimeType: preferredMime, audioBitsPerSecond: 128000 }
          : { audioBitsPerSecond: 128000 };
        mediaRecorder = new MediaRecorder(streamToRecord, recOpts);

        mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) recordedChunks.push(e.data);
        };
        mediaRecorder.onstop = async () => {
          const mime = mediaRecorder.mimeType || 'audio/webm';
          const ext = mime.includes('mp4') ? 'm4a' : (mime.includes('ogg') ? 'ogg' : 'webm');
          const blob = new Blob(recordedChunks, { type: mime });
          const url = URL.createObjectURL(blob);
          const durSec = Math.max(0.1, (performance.now() - recStartMs) / 1000);
          const id = 'take_' + Date.now();
          const takeNum = state.takes.length + 1;
          const nowStr = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
          const peakTxt = recPeakHz > 300 ? ` · ~${(recPeakHz / 1000).toFixed(1)} kHz` : '';

          const record = {
            id,
            name: `Captura #${takeNum}`,
            sub: `${durSec.toFixed(1)}s · ${nowStr}${peakTxt}`,
            url,
            ext,
            createdAt: Date.now(),
            blob,
          };
          state.takes.unshift(record);
          await saveTakeToDB(record);
          hooks.onTakesUpdated();
          hooks.showToast(`Captura #${takeNum} salva — analisando possíveis espécies...`);
          if (hooks.onRecordingComplete) {
            hooks.onRecordingComplete(record);
          }
        };

        recStartMs = performance.now();
        mediaRecorder.start(250);
        state.recording = true;
        hooks.onRecordingState(true);
        hooks.showToast(
          state.recordFiltered
            ? 'Gravando áudio limpo (corta-vento 24dB + compressor)...'
            : 'Gravando áudio bruto do microfone...'
        );
      } catch (err) {
        hooks.showToast('Não foi possível iniciar a gravação.');
      }
    }

    async function renameTake(id, newName, newSub) {
      const found = state.takes.find((t) => t.id === id);
      if (!found) return;
      if (newName) found.name = newName;
      if (newSub) found.sub = newSub;
      await saveTakeToDB(found);
      hooks.onTakesUpdated();
    }

    function startSynthDemo(presetId) {
      ensureAudioContext();
      stopAllSources();
      const targetPreset = presetId || state.demoPreset || 'sabia';
      state.demoPreset = targetPreset;
      analyser.connect(audioCtx.destination);
      hooks.onDemoStarted(targetPreset);

      const trigger = () => {
        if (state.mode !== 'demo' || !audioCtx) return;
        NS.BirdSynth.scheduleSpeciesPhrase(audioCtx, highPass1, state.demoPreset);
      };
      trigger();
      const intervalMs = NS.BirdSynth.PHRASE_INTERVAL_MS[targetPreset] || 2950;
      demoTimer = setInterval(trigger, intervalMs);
    }

    function loadAudioUrl(url, title, subtitle, options = {}) {
      ensureAudioContext();
      stopAllSources();

      pendingFallbackUrl = options.fallbackUrl || null;
      pendingFallbackSpecies = options.fallbackSynthSpecies || null;

      if (!fileAudioEl) {
        fileAudioEl = new Audio();
        fileAudioEl.crossOrigin = 'anonymous';
        fileAudioEl.loop = true;
        fileAudioEl.preload = 'auto';

        fileAudioEl.addEventListener('timeupdate', () => {
          if (fileAudioEl.duration && !isNaN(fileAudioEl.duration)) {
            hooks.onFileTimeUpdate(fileAudioEl.currentTime, fileAudioEl.duration);
          }
        });

        fileAudioEl.addEventListener('error', () => {
          if (pendingFallbackUrl && fileAudioEl.src !== pendingFallbackUrl) {
            const nextUrl = pendingFallbackUrl;
            pendingFallbackUrl = null;
            fileAudioEl.src = nextUrl;
            fileAudioEl.play().then(() => hooks.onPlayState(true)).catch(() => hooks.onPlayState(false));
            return;
          }
          hooks.onPlayState(false);
          if (pendingFallbackSpecies) {
            const spId = pendingFallbackSpecies;
            pendingFallbackSpecies = null;
            hooks.showToast('Sem conexão para áudio real — iniciando síntese bioacústica offline.');
            startSynthDemo(spId);
            return;
          }
          if (fileAudioEl.src && fileAudioEl.src.startsWith('http')) {
            hooks.showToast('Áudio remoto bloqueado por CORS. Use Busca Livre, Proxy CORS ou "Subir Áudio".');
          } else {
            hooks.showToast('Não foi possível decodificar este arquivo de áudio.');
          }
        });

        fileSource = audioCtx.createMediaElementSource(fileAudioEl);
        fileSource.connect(highPass1);
      }

      fileAudioEl.src = url;
      analyser.connect(audioCtx.destination);
      hooks.onFileLoaded(title, subtitle, options.badgeLabel || 'REPRODUZINDO ÁUDIO');

      fileAudioEl
        .play()
        .then(() => {
          hooks.onPlayState(true);
        })
        .catch(() => {
          hooks.onPlayState(false);
          hooks.showToast('Toque em Play na barra superior para iniciar o áudio.');
        });
    }

    async function playSpeciesReal(species) {
      if (!species) return;
      ensureAudioContext();

      state.demoPreset = species.preset || species.id;
      setHighPass(species.hpRec || 300);
      if (species.lpRec) setLowPass(species.lpRec);

      if (!species.commonsFile) {
        hooks.showToast(`Sem áudio offline para ${species.name} — tocando síntese bioacústica (ou busque no Xeno-canto).`);
        startSynthDemo(species.preset || species.id);
        return;
      }

      hooks.showToast(`Carregando canto real de ${species.name}...`);
      try {
        const resolved = await NS.resolveCommonsAudioUrl(species.commonsFile);
        if (resolved && resolved.primaryUrl) {
          loadAudioUrl(
            resolved.primaryUrl,
            `${species.name} (Real)`,
            `${species.sci} · ${species.audioCredit}`,
            {
              fallbackUrl: resolved.fallbackUrl !== resolved.primaryUrl ? resolved.fallbackUrl : null,
              fallbackSynthSpecies: species.preset || species.id,
              badgeLabel: 'CANTO REAL (CC)',
            }
          );
          return;
        }
      } catch (_) {}

      hooks.showToast(`Offline — iniciando síntese bioacústica de ${species.name}.`);
      startSynthDemo(species.preset || species.id);
    }

    function toggleFilePlayPause() {
      if (!fileAudioEl) return;
      ensureAudioContext();
      if (fileAudioEl.paused) {
        try { analyser.connect(audioCtx.destination); } catch (_) {}
        fileAudioEl.play().then(() => hooks.onPlayState(true)).catch(() => {});
      } else {
        fileAudioEl.pause();
        hooks.onPlayState(false);
      }
    }

    function seekFile(pct) {
      if (!fileAudioEl || !fileAudioEl.duration) return;
      fileAudioEl.currentTime = (pct / 100) * fileAudioEl.duration;
    }

    async function deleteTake(id) {
      const idx = state.takes.findIndex((t) => t.id === id);
      if (idx !== -1) {
        const [removed] = state.takes.splice(idx, 1);
        if (removed && removed.url) {
          try { URL.revokeObjectURL(removed.url); } catch (_) {}
        }
        await deleteTakeFromDB(id);
        hooks.onTakesUpdated();
      }
    }

    function sampleAudio() {
      const isLiveAudio =
        analyser &&
        (state.mode === 'mic' ||
          state.mode === 'demo' ||
          (state.mode === 'file' && fileAudioEl && !fileAudioEl.paused));

      if (isLiveAudio) {
        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(timeData);

        const nyquist = audioCtx.sampleRate / 2;
        const binHz = nyquist / freqData.length;
        const minBin = Math.max(1, Math.floor(state.highPassHz / binHz));
        const maxBin = Math.min(freqData.length - 1, Math.floor(Math.min(11500, state.lowPassHz * 1.1) / binHz));

        let maxVal = 0;
        let maxIdx = minBin;
        let magSum = 0;
        let magSqSum = 0;
        let weightedFreqSum = 0;
        let binCount = 0;

        for (let i = minBin; i <= maxBin; i++) {
          const v = freqData[i];
          if (v > maxVal) {
            maxVal = v;
            maxIdx = i;
          }
          if (v > 6) {
            magSum += v;
            weightedFreqSum += v * (i * binHz);
          }
          const norm = v / 255;
          magSqSum += norm * norm;
          binCount++;
        }

        // Band-focused amplitude (ignores low-frequency motorcycle/wind rumble below highPassHz!)
        let sumSq = 0;
        for (let i = 0; i < timeData.length; i++) {
          const v = (timeData[i] - 128) / 128;
          sumSq += v * v;
        }
        const tdAmp = Math.min(1, Math.sqrt(sumSq / timeData.length) * 3.2);
        const bandPeakAmp = maxVal / 255;
        const bandRmsAmp = binCount > 0 ? Math.sqrt(magSqSum / binCount) * 2.4 : 0;
        const bandAmp = Math.min(1, bandPeakAmp * 0.65 + bandRmsAmp * 0.55);
        const amp = state.mode === 'mic' ? Math.min(1, Math.max(bandAmp, tdAmp * 0.45)) : Math.min(1, Math.max(tdAmp, bandAmp * 0.85));

        const domFreq = maxIdx * binHz;
        const centroidHz = magSum > 0 ? weightedFreqSum / magSum : 0;

        let spreadSum = 0;
        if (magSum > 0) {
          for (let i = minBin; i <= maxBin; i++) {
            const v = freqData[i];
            if (v > 6) {
              const diff = i * binHz - centroidHz;
              spreadSum += v * diff * diff;
            }
          }
        }
        const bandwidthHz = magSum > 0 ? Math.sqrt(spreadSum / magSum) * 2 : 0;
        const avgVal = binCount > 0 ? magSum / binCount : 0;
        const tonality = maxVal > 12 ? Math.min(100, Math.round(((maxVal - avgVal) / Math.max(1, maxVal)) * 100)) : 0;

        if (state.recording && amp >= state.threshold && domFreq > 300) {
          recPeakHz = recPeakHz === 0 ? domFreq : recPeakHz * 0.85 + domFreq * 0.15;
        }

        return {
          amp,
          domFreq,
          centroidHz,
          bandwidthHz,
          tonality,
          freqData,
          sampleRate: audioCtx.sampleRate,
        };
      }

      if (state.mode === 'idle_preview') {
        const t = state.sessionTime;
        const phrase = Math.sin(t * 1.15) * 0.5 + 0.5;
        const chirp = Math.sin(t * 6.8 + Math.sin(t * 1.9) * 2.4) * 0.5 + 0.5;
        const amp = phrase > 0.25 ? 0.14 + chirp * 0.34 * phrase : 0.03;
        const domFreq = 1600 + Math.sin(t * 2.3) * 1200 + chirp * 3800;
        return {
          amp,
          domFreq,
          centroidHz: domFreq * 1.04,
          bandwidthHz: 420 + chirp * 380,
          tonality: phrase > 0.25 ? 78 : 20,
          freqData: null,
          sampleRate: 48000,
        };
      }

      return {
        amp: 0,
        domFreq: 0,
        centroidHz: 0,
        bandwidthHz: 0,
        tonality: 0,
        freqData: null,
        sampleRate: 48000,
      };
    }

    return {
      ensureAudioContext,
      setHighPass,
      setLowPass,
      setMicGain,
      stopAllSources,
      startMic,
      toggleRecording,
      renameTake,
      startSynthDemo,
      loadAudioUrl,
      playSpeciesReal,
      toggleFilePlayPause,
      seekFile,
      deleteTake,
      loadSavedTakes: loadAllTakesFromDB,
      sampleAudio,
    };
  }

  NS.createAudioEngine = createAudioEngine;
})();
