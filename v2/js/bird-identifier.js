(() => {
  const NS = (window.BioSound = window.BioSound || {});

  // Acoustic reference profiles for multi-feature offline ranking (8 Brazilian species)
  // Includes similar-sounding cousin species hints for ear comparison.
  const ACOUSTIC_PROFILES = {
    sabia: {
      centerHz: 2350,
      minHz: 1000,
      maxHz: 4000,
      bwHz: 750,
      syllablesPerSec: 2.2,
      tonality: 82,
      similar: ['sabiabarranco', 'ticotico'],
    },
    bemtevi: {
      centerHz: 3450,
      minHz: 1800,
      maxHz: 7800,
      bwHz: 1850,
      syllablesPerSec: 3.1,
      tonality: 64,
      similar: ['joaodebarro', 'sabiabarranco'],
    },
    ticotico: {
      centerHz: 4100,
      minHz: 2400,
      maxHz: 6000,
      bwHz: 950,
      syllablesPerSec: 6.2,
      tonality: 78,
      similar: ['canario', 'sabia'],
    },
    sabiabarranco: {
      centerHz: 4800,
      minHz: 1800,
      maxHz: 7300,
      bwHz: 1450,
      syllablesPerSec: 2.8,
      tonality: 74,
      similar: ['sabia', 'bemtevi'],
    },
    coleirinho: {
      centerHz: 7100,
      minHz: 4800,
      maxHz: 9200,
      bwHz: 1350,
      syllablesPerSec: 6.8,
      tonality: 72,
      similar: ['canario', 'corruira'],
    },
    canario: {
      centerHz: 4950,
      minHz: 2200,
      maxHz: 8200,
      bwHz: 1750,
      syllablesPerSec: 4.1,
      tonality: 70,
      similar: ['coleirinho', 'ticotico'],
    },
    joaodebarro: {
      centerHz: 3900,
      minHz: 1500,
      maxHz: 9800,
      bwHz: 2400,
      syllablesPerSec: 6.5,
      tonality: 55,
      similar: ['bemtevi', 'corruira'],
    },
    corruira: {
      centerHz: 4400,
      minHz: 1580,
      maxHz: 7800,
      bwHz: 1950,
      syllablesPerSec: 8.5,
      tonality: 66,
      similar: ['ticotico', 'joaodebarro'],
    },
  };

  // Pure-JS Radix-2 FFT for offline AudioBuffer spectral analysis
  function fftMagnitude(frame) {
    const N = frame.length;
    const re = new Float32Array(N);
    const im = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      // Hann window
      const w = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (N - 1)));
      re[i] = frame[i] * w;
    }

    // Bit-reversal permutation
    let j = 0;
    for (let i = 0; i < N; i++) {
      if (i < j) {
        const tr = re[i];
        re[i] = re[j];
        re[j] = tr;
      }
      let m = N >> 1;
      while (m >= 1 && j >= m) {
        j -= m;
        m >>= 1;
      }
      j += m;
    }

    // Cooley-Tukey butterflies
    for (let size = 2; size <= N; size <<= 1) {
      const half = size >> 1;
      const step = (-2 * Math.PI) / size;
      for (let i = 0; i < N; i += size) {
        for (let k = 0; k < half; k++) {
          const ang = step * k;
          const wr = Math.cos(ang);
          const wi = Math.sin(ang);
          const idx1 = i + k;
          const idx2 = idx1 + half;
          const tr = wr * re[idx2] - wi * im[idx2];
          const ti = wr * im[idx2] + wi * re[idx2];
          re[idx2] = re[idx1] - tr;
          im[idx2] = im[idx1] - ti;
          re[idx1] += tr;
          im[idx1] += ti;
        }
      }
    }

    const mags = new Float32Array(N >> 1);
    for (let i = 0; i < mags.length; i++) {
      mags[i] = Math.hypot(re[i], im[i]);
    }
    return mags;
  }

  function percentile(sorted, p) {
    if (!sorted.length) return 0;
    const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor(sorted.length * p)));
    return sorted[idx];
  }

  /**
   * Decodes a recorded Blob and extracts acoustic fingerprint features + Top-3 ranked species.
   */
  async function analyzeRecordingOffline(blob, audioCtx, filterBounds = { hpHz: 300, lpHz: 10500 }) {
    const arrBuf = await blob.arrayBuffer();
    const audioBuffer = await audioCtx.decodeAudioData(arrBuf.slice(0));
    const ch = audioBuffer.getChannelData(0);
    const sr = audioBuffer.sampleRate;
    const durationSec = Math.max(0.1, audioBuffer.duration);

    const frameSize = 1024;
    const hopSize = 512;
    const binHz = sr / frameSize;
    const minBin = Math.max(2, Math.floor((filterBounds.hpHz || 300) / binHz));
    const maxBin = Math.min((frameSize >> 1) - 1, Math.floor(Math.min(11500, filterBounds.lpHz || 10500) / binHz));

    const frameRms = [];
    const framePeaks = [];
    const frameCentroids = [];
    const frameBws = [];
    const frameTonalities = [];
    const windowBuf = new Float32Array(frameSize);

    for (let pos = 0; pos + frameSize <= ch.length; pos += hopSize) {
      let sq = 0;
      for (let i = 0; i < frameSize; i++) {
        const s = ch[pos + i];
        windowBuf[i] = s;
        sq += s * s;
      }
      const rms = Math.sqrt(sq / frameSize);
      frameRms.push(rms);

      const mags = fftMagnitude(windowBuf);
      let maxVal = 0;
      let maxIdx = minBin;
      let magSum = 0;
      let weightedSum = 0;
      let count = 0;

      for (let b = minBin; b <= maxBin; b++) {
        const v = mags[b];
        if (v > maxVal) {
          maxVal = v;
          maxIdx = b;
        }
        magSum += v;
        weightedSum += v * (b * binHz);
        count++;
      }

      const centroid = magSum > 1e-6 ? weightedSum / magSum : 0;
      let spreadSum = 0;
      if (magSum > 1e-6) {
        for (let b = minBin; b <= maxBin; b++) {
          const d = b * binHz - centroid;
          spreadSum += mags[b] * d * d;
        }
      }
      const bw = magSum > 1e-6 ? Math.sqrt(spreadSum / magSum) * 2 : 0;
      const avg = count > 0 ? magSum / count : 0;
      const tonality = maxVal > 1e-5 ? Math.min(100, ((maxVal - avg) / maxVal) * 100) : 0;

      framePeaks.push(maxIdx * binHz);
      frameCentroids.push(centroid);
      frameBws.push(bw);
      frameTonalities.push(tonality);
    }

    // Active frames above adaptive energy threshold
    const sortedRms = [...frameRms].sort((a, b) => a - b);
    const noiseFloor = percentile(sortedRms, 0.25);
    const peakRms = percentile(sortedRms, 0.97);
    const activeThresh = Math.max(0.004, noiseFloor * 1.8 + (peakRms - noiseFloor) * 0.18);

    const activePeaks = [];
    const activeCentroids = [];
    const activeBws = [];
    const activeTonal = [];
    let onsets = 0;
    let wasActive = false;
    let activeFrameCount = 0;

    for (let i = 0; i < frameRms.length; i++) {
      const isAct = frameRms[i] >= activeThresh && framePeaks[i] >= (filterBounds.hpHz || 300);
      if (isAct) {
        activeFrameCount++;
        activePeaks.push(framePeaks[i]);
        activeCentroids.push(frameCentroids[i]);
        activeBws.push(frameBws[i]);
        activeTonal.push(frameTonalities[i]);
        if (!wasActive) onsets++;
      }
      wasActive = isAct;
    }

    const sortedPeaks = [...activePeaks].sort((a, b) => a - b);
    const activeSec = Math.max(0.25, (activeFrameCount * hopSize) / sr);
    const features = {
      durationSec,
      activeFrames: activeFrameCount,
      lowHz: Math.round(percentile(sortedPeaks, 0.15)),
      medianHz: Math.round(percentile(sortedPeaks, 0.5)),
      highHz: Math.round(percentile(sortedPeaks, 0.88)),
      centroidHz: Math.round(
        activeCentroids.length ? activeCentroids.reduce((a, b) => a + b, 0) / activeCentroids.length : 0
      ),
      bandwidthHz: Math.round(
        activeBws.length ? activeBws.reduce((a, b) => a + b, 0) / activeBws.length : 0
      ),
      tonality: Math.round(
        activeTonal.length ? activeTonal.reduce((a, b) => a + b, 0) / activeTonal.length : 0
      ),
      syllablesPerSec: Number((onsets / Math.min(durationSec, Math.max(1.2, activeSec * 1.8))).toFixed(1)),
      snrRatio: noiseFloor > 1e-6 ? Number((peakRms / noiseFloor).toFixed(1)) : 1,
    };

    const hasClearSignal = activeFrameCount >= 4 && features.medianHz >= 350;

    // Score each species in SPECIES_DB
    const scored = NS.SPECIES_DB.map((sp) => {
      const prof = ACOUSTIC_PROFILES[sp.id] || {
        centerHz: (sp.minHz + sp.maxHz) / 2,
        minHz: sp.minHz,
        maxHz: sp.maxHz,
        bwHz: 1500,
        syllablesPerSec: 3.5,
        tonality: 70,
      };

      if (!hasClearSignal) {
        return { species: sp, rawScore: 0.25, reason: 'Sinal fraco — tente aumentar o ganho do microfone.' };
      }

      // 1. Frequency range overlap (0..1)
      const recLow = Math.max(300, features.lowHz);
      const recHigh = Math.max(recLow + 200, features.highHz);
      const overlap = Math.max(0, Math.min(recHigh, prof.maxHz) - Math.max(recLow, prof.minHz));
      const union = Math.max(1, Math.max(recHigh, prof.maxHz) - Math.min(recLow, prof.minHz));
      const rangeScore = Math.min(1, (overlap / Math.max(1, recHigh - recLow)) * 0.7 + (overlap / union) * 0.3);

      // 2. Median / centroid frequency proximity in log space (0..1)
      const logDist = Math.abs(Math.log2(Math.max(300, features.medianHz) / Math.max(300, prof.centerHz)));
      const centerScore = Math.exp(-logDist * logDist * 2.6);

      // 3. Bandwidth match (0..1)
      const bwDiff = Math.abs(features.bandwidthHz - prof.bwHz) / 2400;
      const bwScore = Math.exp(-bwDiff * bwDiff * 1.5);

      // 4. Cadence / syllables per second match (0..1)
      const sylDiff = Math.abs(features.syllablesPerSec - prof.syllablesPerSec) / 5.0;
      const sylScore = Math.exp(-sylDiff * sylDiff * 1.2);

      // 5. Tonality match (0..1)
      const tonDiff = Math.abs(features.tonality - prof.tonality) / 45;
      const tonScore = Math.exp(-tonDiff * tonDiff * 1.0);

      const rawScore =
        centerScore * 0.36 +
        rangeScore * 0.30 +
        bwScore * 0.14 +
        sylScore * 0.12 +
        tonScore * 0.08;

      const reasons = [];
      if (centerScore > 0.7) reasons.push(`frequência principal compatível (~${(features.medianHz / 1000).toFixed(1)} kHz)`);
      else if (rangeScore > 0.55) reasons.push(`faixa ${sp.bandLabel} sobreposta`);
      if (sylScore > 0.7) reasons.push(`ritmo semelhante (~${features.syllablesPerSec} síl/s)`);
      if (bwScore > 0.72) reasons.push(features.bandwidthHz < 1200 ? 'timbre puro/flautado' : 'harmônicos amplos');

      return {
        species: sp,
        rawScore,
        reason: reasons.length ? reasons.join(' · ') : `faixa de referência ${sp.bandLabel}`,
      };
    });

    scored.sort((a, b) => b.rawScore - a.rawScore);

    // Normalize Top-3 to readable relative probabilities
    const top3 = scored.slice(0, 3);
    const sumTop = top3.reduce((acc, x) => acc + Math.max(0.01, x.rawScore), 0);
    const candidates = top3.map((item) => ({
      id: item.species.id,
      name: item.species.name,
      sci: item.species.sci,
      bandLabel: item.species.bandLabel,
      commonsFile: item.species.commonsFile,
      xcQuery: item.species.xcQuery,
      confidence: hasClearSignal ? Math.max(12, Math.min(92, Math.round((item.rawScore / sumTop) * 100))) : 0,
      reason: item.reason,
      species: item.species,
    }));

    return {
      source: 'offline',
      hasClearSignal,
      features,
      candidates,
      audioBuffer,
    };
  }

  /**
   * Encodes an AudioBuffer into a lightweight 16 kHz mono 16-bit PCM WAV Blob
   * (universally accepted as `audio/wav` by Gemini Audio API, ~32 KB/sec).
   */
  function audioBufferToMonoWavBase64(audioBuffer, maxSeconds = 20) {
    const srcRate = audioBuffer.sampleRate;
    const targetRate = 16000;
    const ch0 = audioBuffer.getChannelData(0);
    const maxSrcSamples = Math.min(ch0.length, Math.floor(srcRate * maxSeconds));
    const ratio = srcRate / targetRate;
    const outLen = Math.max(1, Math.floor(maxSrcSamples / ratio));

    const wavBuf = new ArrayBuffer(44 + outLen * 2);
    const view = new DataView(wavBuf);

    const writeStr = (off, s) => {
      for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
    };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + outLen * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, targetRate, true);
    view.setUint32(28, targetRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, outLen * 2, true);

    let offset = 44;
    for (let i = 0; i < outLen; i++) {
      const idx = Math.min(maxSrcSamples - 1, Math.floor(i * ratio));
      const s = Math.max(-1, Math.min(1, ch0[idx]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }

    const bytes = new Uint8Array(wavBuf);
    let binary = '';
    const step = 0x8000;
    for (let i = 0; i < bytes.length; i += step) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
    }
    return btoa(binary);
  }

  /**
   * Optional real AI Bird Identification via Gemini Audio Interactions API (gemini-4-hydrogen).
   * Returns Top-3 Brazilian bird candidates with explanations so user can listen & confirm.
   */
  async function identifyWithGeminiAI(audioBuffer, features, apiKey) {
    if (!apiKey) throw new Error('Informe sua chave gratuita da API Gemini.');
    const base64Wav = audioBufferToMonoWavBase64(audioBuffer, 20);

    const prompt =
      'Você é um especialista em bioacústica de aves brasileiras (ornitologia de campo). ' +
      'Ouça atentamente esta gravação de canto de ave (gravada no Brasil). ' +
      `Dados espectrais medidos: faixa ${features.lowHz}–${features.highHz} Hz, pico mediano ${features.medianHz} Hz, ritmo ${features.syllablesPerSec} sílabas/s. ` +
      'Retorne APENAS um JSON válido (sem markdown) no formato: ' +
      '{"summary":"breve descrição do som ouvido","candidates":[{"name":"Nome popular em português","sci":"Nome científico","confidence":75,"reason":"motivo bioacústico curto (ritmo, notas, frequência)"}]} ' +
      'Liste exatamente 3 espécies brasileiras mais prováveis (em ordem decrescente de probabilidade), incluindo espécies de canto parecido caso haja dúvida. Se não houver canto de ave audível, informe isso em summary com confidence baixa.';

    const resp = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: {
        'x-goog-api-key': apiKey,
        'Content-Type': 'application/json',
        'Api-Revision': '2026-05-20',
      },
      body: JSON.stringify({
        model: 'gemini-4-hydrogen',
        input: [
          { type: 'text', text: prompt },
          { type: 'audio', data: base64Wav, mime_type: 'audio/wav' },
        ],
      }),
    });

    if (!resp.ok) {
      const errTxt = await resp.text().catch(() => '');
      throw new Error(`HTTP ${resp.status}${errTxt ? ': ' + errTxt.slice(0, 120) : ''}`);
    }
    const data = await resp.json();

    // Extract text from Interactions API response (supports output_text or outputs/steps blocks)
    let rawText = data.output_text || '';
    if (!rawText && Array.isArray(data.outputs)) {
      const txtBlock = data.outputs.find((o) => o.type === 'text' && o.text);
      if (txtBlock) rawText = txtBlock.text;
    }
    if (!rawText && Array.isArray(data.steps)) {
      for (const st of data.steps) {
        if (Array.isArray(st.content)) {
          const blk = st.content.find((c) => c.type === 'text' && c.text);
          if (blk) rawText = blk.text;
        }
      }
    }

    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Resposta da IA fora do formato esperado.');
    const parsed = JSON.parse(jsonMatch[0]);
    const list = Array.isArray(parsed.candidates) ? parsed.candidates.slice(0, 3) : [];

    const candidates = list.map((c) => {
      const localMatch = NS.SPECIES_DB.find(
        (s) =>
          s.sci.toLowerCase() === String(c.sci || '').toLowerCase() ||
          s.name.toLowerCase() === String(c.name || '').toLowerCase()
      );
      return {
        id: localMatch ? localMatch.id : null,
        name: String(c.name || 'Espécie desconhecida'),
        sci: String(c.sci || ''),
        bandLabel: localMatch ? localMatch.bandLabel : `${(features.lowHz / 1000).toFixed(1)}–${(features.highHz / 1000).toFixed(1)} kHz`,
        commonsFile: localMatch ? localMatch.commonsFile : null,
        xcQuery: String(c.sci || c.name || ''),
        confidence: Math.max(5, Math.min(99, Number(c.confidence) || 50)),
        reason: String(c.reason || ''),
        species: localMatch || null,
      };
    });

    return {
      source: 'gemini',
      summary: String(parsed.summary || ''),
      features,
      candidates,
    };
  }

  /**
   * Resolves a real bird recording for ANY species (local DB or dynamic Wikimedia Commons lookup).
   */
  async function resolveAnySpeciesAudio(candidate) {
    if (candidate.commonsFile) {
      return await NS.resolveCommonsAudioUrl(candidate.commonsFile);
    }
    const query = (candidate.sci || candidate.xcQuery || candidate.name || '').trim();
    if (!query) return null;

    const searchUrl =
      'https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6' +
      `&srsearch=${encodeURIComponent(`${query} filetype:audio`)}` +
      '&srlimit=3&format=json&origin=*';
    const resp = await fetch(searchUrl);
    if (!resp.ok) return null;
    const data = await resp.json();
    const hit = data && data.query && data.query.search && data.query.search[0];
    if (!hit || !hit.title) return null;
    return await NS.resolveCommonsAudioUrl(hit.title);
  }

  NS.BirdIdentifier = {
    analyzeRecordingOffline,
    identifyWithGeminiAI,
    resolveAnySpeciesAudio,
  };
})();
