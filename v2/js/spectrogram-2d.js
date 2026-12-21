(() => {
  const NS = (window.BioSound = window.BioSound || {});

  function createSpectrogram2D(canvasEl, hudEl, tonalityEl, filterRangeEl) {
    const ctx = canvasEl.getContext('2d');
    const W = canvasEl.width;
    const H = canvasEl.height;

    // Offscreen waterfall buffer so live right-side FFT curve + gridlines stay crisp without smearing
    const wfCanvas = document.createElement('canvas');
    wfCanvas.width = W;
    wfCanvas.height = H;
    const wfCtx = wfCanvas.getContext('2d');

    wfCtx.fillStyle = '#04060a';
    wfCtx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#04060a';
    ctx.fillRect(0, 0, W, H);

    let showFftCurve = true;

    function setFilterLabel(hpHz, lpHz) {
      if (!filterRangeEl) return;
      const lpStr = lpHz >= 1000 ? `${(lpHz / 1000).toFixed(1).replace(/\.0$/, '')}k` : `${lpHz}`;
      filterRangeEl.textContent = `Filtro ${hpHz}–${lpStr} Hz`;
    }

    function setVisible(visible) {
      if (!hudEl) return;
      hudEl.classList.toggle('hidden', !visible);
    }

    function setFftOverlay(enabled) {
      showFftCurve = Boolean(enabled);
    }

    function clear() {
      wfCtx.fillStyle = '#04060a';
      wfCtx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#04060a';
      ctx.fillRect(0, 0, W, H);
    }

    function drawOverlay(sample) {
      ctx.drawImage(wfCanvas, 0, 0);

      // Subtle frequency reference gridlines (1 kHz, 3 kHz, 6 kHz)
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      [1000, 3000, 6000].forEach((hz) => {
        const col = NS.freqToColor(hz);
        const y = Math.round((1 - col.t) * (H - 1)) + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      });

      // Live vertical FFT spectrum curve on the right 46px strip (aligned with waterfall frequency axis)
      if (showFftCurve && sample.freqData && sample.freqData.length > 0) {
        const stripW = 46;
        const xBase = W - 1;
        const minF = 300;
        const maxF = 10000;
        const logMin = Math.log(minF);
        const logSpan = Math.log(maxF) - logMin;
        const nyquist = (sample.sampleRate || 48000) / 2;
        const binHz = nyquist / sample.freqData.length;

        ctx.fillStyle = 'rgba(4, 6, 10, 0.45)';
        ctx.fillRect(W - stripW, 0, stripW, H);

        ctx.strokeStyle = 'rgba(56, 228, 182, 0.9)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let y = 0; y < H; y += 2) {
          const norm = 1 - y / (H - 1);
          const hz = Math.exp(logMin + norm * logSpan);
          const bin = Math.min(sample.freqData.length - 1, Math.max(1, Math.round(hz / binHz)));
          const mag = sample.freqData[bin] / 255;
          const px = xBase - mag * (stripW - 4);
          if (y === 0) ctx.moveTo(px, y);
          else ctx.lineTo(px, y);
        }
        ctx.stroke();
      }

      // Live dominant frequency marker
      if (sample.amp > 0.02 && sample.domFreq >= 300) {
        const col = NS.freqToColor(sample.domFreq);
        const py = Math.round((1 - col.t) * (H - 1));
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(W - 4, py, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function pushColumn(sample) {
      if (!hudEl || hudEl.classList.contains('hidden')) return;

      if (tonalityEl) {
        tonalityEl.textContent = sample.amp > 0.01 ? `Tonal: ${sample.tonality}%` : 'Tonal: —';
      }

      // Shift waterfall left by 1px
      wfCtx.drawImage(wfCanvas, 1, 0, W - 1, H, 0, 0, W - 1, H);
      wfCtx.fillStyle = '#04060a';
      wfCtx.fillRect(W - 1, 0, 1, H);

      const minF = 300;
      const maxF = 10000;
      const logMin = Math.log(minF);
      const logSpan = Math.log(maxF) - logMin;

      if (sample.freqData && sample.freqData.length > 0) {
        const nyquist = (sample.sampleRate || 48000) / 2;
        const binHz = nyquist / sample.freqData.length;

        for (let y = 0; y < H; y++) {
          const norm = 1 - y / (H - 1);
          const hz = Math.exp(logMin + norm * logSpan);
          const bin = Math.min(sample.freqData.length - 1, Math.max(1, Math.round(hz / binHz)));
          const mag = sample.freqData[bin] / 255;
          if (mag < 0.08) continue;

          const col = NS.freqToColor(hz);
          const alpha = Math.min(1, Math.pow(mag, 1.35) * 1.35);
          const light = 22 + mag * 52;
          wfCtx.fillStyle = `hsla(${col.hue.toFixed(0)}, 95%, ${light.toFixed(0)}%, ${alpha.toFixed(2)})`;
          wfCtx.fillRect(W - 1, y, 1, 1);
        }
      } else if (sample.amp > 0.04 && sample.domFreq >= minF) {
        const col = NS.freqToColor(sample.domFreq);
        const cy = Math.round((1 - col.t) * (H - 1));
        const spread = Math.max(2, Math.round(4 + sample.amp * 8));
        for (let dy = -spread; dy <= spread; dy++) {
          const y = cy + dy;
          if (y < 0 || y >= H) continue;
          const falloff = Math.max(0, 1 - Math.abs(dy) / (spread + 0.5));
          wfCtx.fillStyle = `hsla(${col.hue.toFixed(0)}, 95%, ${(35 + falloff * 38).toFixed(0)}%, ${(falloff * sample.amp * 1.4).toFixed(2)})`;
          wfCtx.fillRect(W - 1, y, 1, 1);
        }
      }

      drawOverlay(sample);
    }

    return {
      pushColumn,
      setFilterLabel,
      setVisible,
      setFftOverlay,
      clear,
    };
  }

  NS.createSpectrogram2D = createSpectrogram2D;
})();
