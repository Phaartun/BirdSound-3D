(() => {
  const NS = (window.BioSound = window.BioSound || {});

  let noiseBuffer = null;

  function getNoiseBuffer(ctx) {
    if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
    const len = Math.floor(ctx.sampleRate * 1.0);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = buf;
    return buf;
  }

  /**
   * Organic syrinx-inspired bird syllable:
   * - Fundamental + 2nd & 3rd harmonics with independent amplitude curves
   * - Multi-point pitch contour (start -> mid -> end)
   * - Optional FM vibrato / trill modulation
   * - Band-pass filtered breathy air component for natural bird timbre
   */
  function playSyllable(ctx, dest, opts) {
    const {
      fStart,
      fMid = null,
      fEnd,
      duration = 0.22,
      delay = 0,
      gainPeak = 0.2,
      vibratoHz = 0,
      vibratoDepth = 0,
      h2 = 0.22,
      h3 = 0.06,
      air = 0.05,
      attack = 0.018,
    } = opts;

    const t0 = ctx.currentTime + delay;
    const tMid = t0 + duration * 0.45;
    const tEnd = t0 + duration;

    // Master envelope
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(Math.max(0.001, gainPeak), t0 + Math.min(attack, duration * 0.3));
    env.gain.exponentialRampToValueAtTime(Math.max(0.0008, gainPeak * 0.72), t0 + duration * 0.78);
    env.gain.exponentialRampToValueAtTime(0.0001, tEnd);

    // Subtle vocal tract formant filter to soften electronic harshness
    const tract = ctx.createBiquadFilter();
    tract.type = 'bandpass';
    tract.frequency.setValueAtTime(Math.max(500, (fStart + fEnd) * 0.52), t0);
    tract.Q.value = 1.6;
    env.connect(tract);
    tract.connect(dest);

    const schedulePitch = (param, mult) => {
      param.setValueAtTime(Math.max(120, fStart * mult), t0);
      if (fMid !== null) {
        param.exponentialRampToValueAtTime(Math.max(120, fMid * mult), tMid);
      }
      param.exponentialRampToValueAtTime(Math.max(120, fEnd * mult), tEnd);
    };

    // Fundamental oscillator
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    schedulePitch(osc1.frequency, 1);

    // Optional vibrato LFO
    let lfo = null;
    if (vibratoHz > 0 && vibratoDepth > 0) {
      lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = vibratoHz;
      lfoGain.gain.value = vibratoDepth;
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);
      lfo.start(t0);
      lfo.stop(tEnd + 0.04);
    }
    osc1.connect(env);
    osc1.start(t0);
    osc1.stop(tEnd + 0.05);

    // 2nd harmonic (warmer, flute-like avian overtone)
    if (h2 > 0) {
      const osc2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc2.type = 'triangle';
      g2.gain.value = h2;
      schedulePitch(osc2.frequency, 2);
      osc2.connect(g2);
      g2.connect(env);
      osc2.start(t0);
      osc2.stop(tEnd + 0.05);
    }

    // 3rd harmonic (crisp brightness for sharp calls like Bem-te-vi / João-de-barro)
    if (h3 > 0) {
      const osc3 = ctx.createOscillator();
      const g3 = ctx.createGain();
      osc3.type = 'sine';
      g3.gain.value = h3;
      schedulePitch(osc3.frequency, 3);
      osc3.connect(g3);
      g3.connect(env);
      osc3.start(t0);
      osc3.stop(tEnd + 0.05);
    }

    // Breathy syrinx noise burst
    if (air > 0) {
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = getNoiseBuffer(ctx);
      const nBp = ctx.createBiquadFilter();
      nBp.type = 'bandpass';
      nBp.frequency.setValueAtTime(Math.max(800, fStart * 1.15), t0);
      nBp.Q.value = 6.0;
      const nGain = ctx.createGain();
      nGain.gain.value = air;
      nSrc.connect(nBp);
      nBp.connect(nGain);
      nGain.connect(env);
      nSrc.start(t0);
      nSrc.stop(tEnd + 0.04);
    }
  }

  // Distinct bioacoustic phrase definitions for all 8 Brazilian species
  const PHRASE_INTERVAL_MS = {
    sabia: 3400,
    bemtevi: 2600,
    ticotico: 2500,
    sabiabarranco: 3100,
    coleirinho: 2300,
    canario: 2700,
    joaodebarro: 3200,
    corruira: 2800,
  };

  function scheduleSpeciesPhrase(ctx, dest, presetId) {
    const play = (o) => playSyllable(ctx, dest, o);

    switch (presetId) {
      case 'sabia':
        // Sabiá-laranjeira: rich melodic flute phrases in 1.6–3.4 kHz with gentle vibrato
        play({ fStart: 1850, fMid: 2600, fEnd: 2380, duration: 0.36, delay: 0.00, gainPeak: 0.24, vibratoHz: 5.5, vibratoDepth: 32, h2: 0.16, h3: 0.02, air: 0.04 });
        play({ fStart: 2520, fMid: 2150, fEnd: 1740, duration: 0.40, delay: 0.44, gainPeak: 0.22, vibratoHz: 4.8, vibratoDepth: 28, h2: 0.14, h3: 0.02, air: 0.03 });
        play({ fStart: 2050, fMid: 3050, fEnd: 2780, duration: 0.32, delay: 1.02, gainPeak: 0.25, vibratoHz: 6.2, vibratoDepth: 42, h2: 0.18, h3: 0.03, air: 0.04 });
        play({ fStart: 2880, fMid: 2420, fEnd: 1920, duration: 0.44, delay: 1.42, gainPeak: 0.20, vibratoHz: 5.0, vibratoDepth: 30, h2: 0.15, h3: 0.02, air: 0.03 });
        play({ fStart: 1780, fMid: 2720, fEnd: 2180, duration: 0.42, delay: 2.08, gainPeak: 0.23, vibratoHz: 6.0, vibratoDepth: 35, h2: 0.16, h3: 0.02, air: 0.04 });
        break;

      case 'bemtevi':
        // Bem-te-vi: emphatic 3-syllable "BEM - te - VI!" (rising sharp bark + low mid + bright high finish)
        play({ fStart: 1950, fMid: 2650, fEnd: 2250, duration: 0.13, delay: 0.04, gainPeak: 0.30, vibratoHz: 18, vibratoDepth: 45, h2: 0.36, h3: 0.16, air: 0.10, attack: 0.008 });
        play({ fStart: 2700, fMid: 2300, fEnd: 2050, duration: 0.11, delay: 0.21, gainPeak: 0.24, vibratoHz: 14, vibratoDepth: 30, h2: 0.30, h3: 0.12, air: 0.08, attack: 0.008 });
        play({ fStart: 2950, fMid: 4350, fEnd: 3850, duration: 0.32, delay: 0.37, gainPeak: 0.32, vibratoHz: 24, vibratoDepth: 95, h2: 0.34, h3: 0.18, air: 0.11, attack: 0.01 });
        // Second slightly softer call
        play({ fStart: 2000, fMid: 2600, fEnd: 2200, duration: 0.12, delay: 1.32, gainPeak: 0.27, vibratoHz: 16, vibratoDepth: 40, h2: 0.32, h3: 0.14, air: 0.09, attack: 0.008 });
        play({ fStart: 2620, fMid: 2220, fEnd: 1980, duration: 0.11, delay: 1.48, gainPeak: 0.22, vibratoHz: 12, vibratoDepth: 25, h2: 0.28, h3: 0.11, air: 0.07, attack: 0.008 });
        play({ fStart: 3050, fMid: 4550, fEnd: 3920, duration: 0.34, delay: 1.64, gainPeak: 0.29, vibratoHz: 26, vibratoDepth: 100, h2: 0.32, h3: 0.16, air: 0.10, attack: 0.01 });
        break;

      case 'ticotico':
        // Tico-tico: 2–3 clear whistled introductory notes around 3.6–4.5 kHz + rapid descending trill
        play({ fStart: 3650, fMid: 4180, fEnd: 4050, duration: 0.22, delay: 0.04, gainPeak: 0.23, vibratoHz: 4, vibratoDepth: 15, h2: 0.12, h3: 0.02, air: 0.04 });
        play({ fStart: 4480, fMid: 4220, fEnd: 3900, duration: 0.24, delay: 0.34, gainPeak: 0.24, vibratoHz: 5, vibratoDepth: 18, h2: 0.12, h3: 0.02, air: 0.04 });
        play({ fStart: 4250, fMid: 4650, fEnd: 4350, duration: 0.16, delay: 0.66, gainPeak: 0.22, h2: 0.10, h3: 0.02, air: 0.04 });
        for (let i = 0; i < 11; i++) {
          const base = 4750 - i * 95;
          play({
            fStart: base,
            fEnd: base - 1150,
            duration: 0.055,
            delay: 0.90 + i * 0.075,
            gainPeak: 0.19 - i * 0.006,
            h2: 0.14,
            h3: 0.04,
            air: 0.05,
            attack: 0.005,
          });
        }
        break;

      case 'sabiabarranco':
        // Sabiá-barranco: lively varied phrases + high-pitched alert chirp (4.5–6.8 kHz)
        play({ fStart: 2200, fMid: 3250, fEnd: 2650, duration: 0.22, delay: 0.05, gainPeak: 0.23, vibratoHz: 9, vibratoDepth: 55, h2: 0.18, h3: 0.04, air: 0.05 });
        play({ fStart: 3100, fMid: 2450, fEnd: 2950, duration: 0.26, delay: 0.34, gainPeak: 0.22, vibratoHz: 8, vibratoDepth: 48, h2: 0.18, h3: 0.04, air: 0.05 });
        play({ fStart: 4800, fMid: 6550, fEnd: 5200, duration: 0.19, delay: 0.78, gainPeak: 0.25, vibratoHz: 22, vibratoDepth: 110, h2: 0.20, h3: 0.06, air: 0.06 });
        play({ fStart: 5100, fMid: 6850, fEnd: 5400, duration: 0.18, delay: 1.06, gainPeak: 0.24, vibratoHz: 24, vibratoDepth: 120, h2: 0.20, h3: 0.06, air: 0.06 });
        play({ fStart: 2650, fMid: 3850, fEnd: 2900, duration: 0.34, delay: 1.48, gainPeak: 0.21, vibratoHz: 7, vibratoDepth: 45, h2: 0.16, h3: 0.03, air: 0.04 });
        break;

      case 'coleirinho':
        // Coleirinho: high metallic "tui-tui" rapid sparkling chirps (5.4–8.4 kHz)
        play({ fStart: 5600, fMid: 7600, fEnd: 6200, duration: 0.11, delay: 0.05, gainPeak: 0.22, vibratoHz: 32, vibratoDepth: 180, h2: 0.18, h3: 0.05, air: 0.06, attack: 0.006 });
        play({ fStart: 6100, fMid: 8200, fEnd: 6500, duration: 0.12, delay: 0.22, gainPeak: 0.24, vibratoHz: 36, vibratoDepth: 210, h2: 0.18, h3: 0.05, air: 0.06, attack: 0.006 });
        play({ fStart: 5800, fMid: 7900, fEnd: 5900, duration: 0.16, delay: 0.42, gainPeak: 0.23, vibratoHz: 42, vibratoDepth: 240, h2: 0.20, h3: 0.06, air: 0.07, attack: 0.006 });
        for (let i = 0; i < 6; i++) {
          play({
            fStart: 6200 + (i % 2) * 700,
            fMid: 8100 - i * 160,
            fEnd: 5900 + (i % 3) * 300,
            duration: 0.07,
            delay: 0.72 + i * 0.10,
            gainPeak: 0.19,
            vibratoHz: 38,
            vibratoDepth: 180,
            h2: 0.16,
            h3: 0.05,
            air: 0.05,
            attack: 0.005,
          });
        }
        break;

      case 'canario':
        // Canário-da-terra: bright descending whistles & sparkling vibrato (~2.8–7.6 kHz)
        play({ fStart: 6800, fMid: 4900, fEnd: 3300, duration: 0.18, delay: 0.04, gainPeak: 0.23, vibratoHz: 26, vibratoDepth: 150, h2: 0.22, h3: 0.06, air: 0.05 });
        play({ fStart: 3500, fMid: 5900, fEnd: 4200, duration: 0.20, delay: 0.28, gainPeak: 0.24, vibratoHz: 22, vibratoDepth: 130, h2: 0.20, h3: 0.05, air: 0.05 });
        play({ fStart: 7200, fMid: 5400, fEnd: 3100, duration: 0.22, delay: 0.56, gainPeak: 0.25, vibratoHz: 30, vibratoDepth: 190, h2: 0.22, h3: 0.06, air: 0.06 });
        play({ fStart: 4100, fMid: 6500, fEnd: 3800, duration: 0.25, delay: 0.88, gainPeak: 0.22, vibratoHz: 28, vibratoDepth: 170, h2: 0.20, h3: 0.05, air: 0.05 });
        play({ fStart: 6200, fMid: 4800, fEnd: 2900, duration: 0.28, delay: 1.24, gainPeak: 0.21, vibratoHz: 20, vibratoDepth: 120, h2: 0.18, h3: 0.04, air: 0.04 });
        break;

      case 'joaodebarro':
        // João-de-barro: energetic accelerating polyphonic laughing duet (2 voices)
        for (let i = 0; i < 12; i++) {
          const dt = i * (0.145 - i * 0.0045);
          // Male voice (faster, slightly lower, bright harmonics)
          play({
            fStart: 2900 + Math.sin(i * 0.6) * 450,
            fMid: 4200 + i * 90,
            fEnd: 2600,
            duration: 0.075,
            delay: 0.05 + dt,
            gainPeak: 0.22,
            vibratoHz: 35,
            vibratoDepth: 110,
            h2: 0.34,
            h3: 0.16,
            air: 0.10,
            attack: 0.005,
          });
          // Female response voice (higher & more spaced)
          if (i % 2 === 0) {
            play({
              fStart: 4600,
              fMid: 5800 + i * 60,
              fEnd: 4100,
              duration: 0.11,
              delay: 0.11 + dt,
              gainPeak: 0.18,
              vibratoHz: 28,
              vibratoDepth: 130,
              h2: 0.24,
              h3: 0.10,
              air: 0.07,
              attack: 0.006,
            });
          }
        }
        break;

      case 'pitiguari':
        // Pitiguari: clear 6-note descending musical phrase
        [3600, 3350, 3100, 2900, 2650, 2450].forEach((f, i) => {
          play({
            fStart: f,
            fMid: f * 0.96,
            fEnd: f * 0.88,
            duration: 0.14,
            delay: 0.05 + i * 0.21,
            gainPeak: 0.22,
            vibratoHz: 14,
            vibratoDepth: 35,
            h2: 0.22,
            h3: 0.04,
            air: 0.03,
            attack: 0.014,
          });
        });
        break;

      case 'queroquero':
        // Quero-quero: sharp rhythmic staccato territorial call
        for (let i = 0; i < 6; i++) {
          play({
            fStart: i % 2 === 0 ? 3200 : 2700,
            fMid: i % 2 === 0 ? 4100 : 3400,
            fEnd: 2100,
            duration: 0.095,
            delay: 0.05 + i * 0.18,
            gainPeak: 0.24,
            vibratoHz: 42,
            vibratoDepth: 140,
            h2: 0.34,
            h3: 0.16,
            air: 0.12,
            attack: 0.004,
          });
        }
        break;

      case 'sanhaco':
        // Sanhaço-cinzento: high wispy thin notes
        for (let i = 0; i < 7; i++) {
          const f = 4800 + Math.sin(i * 1.1) * 900;
          play({
            fStart: f,
            fMid: f + 600,
            fEnd: f - 400,
            duration: 0.09,
            delay: 0.05 + i * 0.15,
            gainPeak: 0.19,
            vibratoHz: 22,
            vibratoDepth: 85,
            h2: 0.15,
            h3: 0.03,
            air: 0.07,
            attack: 0.008,
          });
        }
        break;

      case 'tiziu':
        // Tiziu: crisp metallic upward snap ("ti-ziu")
        for (let i = 0; i < 3; i++) {
          const d = 0.08 + i * 0.52;
          play({ fStart: 4200, fMid: 6100, fEnd: 7900, duration: 0.11, delay: d, gainPeak: 0.24, h2: 0.26, h3: 0.10, air: 0.10, attack: 0.004 });
        }
        break;

      case 'curio':
        // Curió: rich melodious chained whistles
        [3200, 3900, 4400, 3600, 4800, 4100, 3400].forEach((f, i) => {
          play({
            fStart: f * 0.9,
            fMid: f,
            fEnd: f * 1.06,
            duration: 0.17,
            delay: 0.05 + i * 0.20,
            gainPeak: 0.22,
            vibratoHz: 24,
            vibratoDepth: 95,
            h2: 0.24,
            h3: 0.05,
            air: 0.03,
            attack: 0.015,
          });
        });
        break;

      case 'coruja':
        // Coruja-buraqueira: low velvety nocturnal two-note hoot
        play({ fStart: 920, fMid: 1080, fEnd: 980, duration: 0.22, delay: 0.08, gainPeak: 0.26, h2: 0.12, h3: 0.01, air: 0.08, attack: 0.03 });
        play({ fStart: 960, fMid: 1180, fEnd: 880, duration: 0.42, delay: 0.42, gainPeak: 0.26, h2: 0.12, h3: 0.01, air: 0.08, attack: 0.03 });
        break;

      case 'gaviao':
        // Gavião-carijó: piercing descending raptor whistle
        for (let i = 0; i < 3; i++) {
          play({ fStart: 4600, fMid: 3800, fEnd: 2700, duration: 0.34, delay: 0.06 + i * 0.50, gainPeak: 0.24, h2: 0.25, h3: 0.08, air: 0.06, attack: 0.015 });
        }
        break;

      case 'uirapuru':
        // Uirapuru-verdadeiro: pure Amazonian flute intervals
        [2100, 2800, 3500, 2600, 3150].forEach((f, i) => {
          play({
            fStart: f,
            fMid: f,
            fEnd: f * 0.99,
            duration: 0.26,
            delay: 0.06 + i * 0.34,
            gainPeak: 0.23,
            vibratoHz: 6,
            vibratoDepth: 15,
            h2: 0.14,
            h3: 0.02,
            air: 0.02,
            attack: 0.025,
          });
        });
        break;

      case 'corruira':
      default:
        // Corruíra: bubbling, exuberant cascading warble across 2.0–7.2 kHz
        for (let i = 0; i < 16; i++) {
          const wave = Math.sin(i * 0.85);
          const f1 = 4200 + wave * 1650 + (i < 6 ? i * 180 : -(i - 6) * 140);
          const f2 = f1 + (i % 2 === 0 ? 1150 : -1050);
          play({
            fStart: Math.max(1650, f1),
            fMid: Math.max(1800, (f1 + f2) * 0.52),
            fEnd: Math.max(1600, f2),
            duration: 0.068,
            delay: 0.04 + i * 0.088,
            gainPeak: 0.20,
            vibratoHz: 30,
            vibratoDepth: 160,
            h2: 0.20,
            h3: 0.06,
            air: 0.06,
            attack: 0.005,
          });
        }
        break;
    }
  }

  NS.BirdSynth = {
    PHRASE_INTERVAL_MS,
    scheduleSpeciesPhrase,
  };
})();
