(() => {
  const NS = (window.BioSound = window.BioSound || {});

  function createSpectrogram2D(canvasEl, hudEl, tonalityEl, filterRangeEl) {
    const ctx = canvasEl.getContext('2d');
    const W = canvasEl.width;
    const H = canvasEl.height;

    // Clear initial background
    ctx.fillStyle = '#04060a';
    ctx.fillRect(0, 0, W, H);

    function setFilterLabel(hpHz, lpHz) {
      if (!filterRangeEl) return;
      const lpStr = lpHz >= 1000 ? `${(lpHz / 1000).toFixed(1).replace(/\.0$/, '')}k` : `${lpHz}`;
      filterRangeEl.textContent = `Filtro ${hpHz}–${lpStr} Hz`;
    }

    function setVisible(visible) {
      if (!hudEl) return;
      hudEl.classList.toggle('hidden', !visible);
    }

    function clear() {
      ctx.fillStyle = '#04060a';
      ctx.fillRect(0, 0, W, H);
    }

    function pushColumn(sample) {
      if (!hudEl || hudEl.classList.contains('hidden')) return;

      if (tonalityEl) {
        tonalityEl.textContent = sample.amp > 0.01 ? `Tonal: ${sample.tonality}%` : 'Tonal: —';
      }

      // Shift spectrogram left by 1px
      ctx.drawImage(canvasEl, 1, 0, W - 1, H, 0, 0, W - 1, H);
      ctx.fillStyle = '#04060a';
      ctx.fillRect(W - 1, 0, 1, H);

      const minF = 300;
      const maxF = 10000;
      const logMin = Math.log(minF);
      const logSpan = Math.log(maxF) - logMin;

      if (sample.freqData && sample.freqData.length > 0) {
        const nyquist = (sample.sampleRate || 48000) / 2;
        const binHz = nyquist / sample.freqData.length;

        for (let y = 0; y < H; y++) {
          const norm = 1 - y / (H - 1); // 0 bottom (300 Hz) .. 1 top (10 kHz)
          const hz = Math.exp(logMin + norm * logSpan);
          const bin = Math.min(sample.freqData.length - 1, Math.max(1, Math.round(hz / binHz)));
          const mag = sample.freqData[bin] / 255;
          if (mag < 0.08) continue;

          const col = NS.freqToColor(hz);
          const alpha = Math.min(1, Math.pow(mag, 1.35) * 1.35);
          const light = 22 + mag * 52;
          ctx.fillStyle = `hsla(${col.hue.toFixed(0)}, 95%, ${light.toFixed(0)}%, ${alpha.toFixed(2)})`;
          ctx.fillRect(W - 1, y, 1, 1);
        }
      } else if (sample.amp > 0.04 && sample.domFreq >= minF) {
        // Generative preview synthetic band glow
        const col = NS.freqToColor(sample.domFreq);
        const cy = Math.round((1 - col.t) * (H - 1));
        const spread = Math.max(2, Math.round(4 + sample.amp * 8));
        for (let dy = -spread; dy <= spread; dy++) {
          const y = cy + dy;
          if (y < 0 || y >= H) continue;
          const falloff = Math.max(0, 1 - Math.abs(dy) / (spread + 0.5));
          ctx.fillStyle = `hsla(${col.hue.toFixed(0)}, 95%, ${(35 + falloff * 38).toFixed(0)}%, ${(falloff * sample.amp * 1.4).toFixed(2)})`;
          ctx.fillRect(W - 1, y, 1, 1);
        }
      }
    }

    return {
      pushColumn,
      setFilterLabel,
      setVisible,
      clear,
    };
  }

  NS.createSpectrogram2D = createSpectrogram2D;
})();
