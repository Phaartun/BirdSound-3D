(() => {
  const NS = (window.BioSound = window.BioSound || {});

  function createSpectrogram2D(canvasEl, hudEl, tonalityEl, filterRangeEl) {
    const ctx = canvasEl.getContext('2d');
    const W = canvasEl.width;
    const H = canvasEl.height;
    const BAR_H = 24;
    const WF_H = Math.max(48, H - BAR_H - 2);

    // Offscreen waterfall buffer (top WF_H px) so bottom bar never overlaps bird song lines
    const wfCanvas = document.createElement('canvas');
    wfCanvas.width = W;
    wfCanvas.height = WF_H;
    const wfCtx = wfCanvas.getContext('2d');

    wfCtx.fillStyle = '#04060a';
    wfCtx.fillRect(0, 0, W, WF_H);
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
      wfCtx.fillRect(0, 0, W, WF_H);
      ctx.fillStyle = '#04060a';
      ctx.fillRect(0, 0, W, H);
    }

    function drawOverlay(sample) {
      ctx.fillStyle = '#04060a';
      ctx.fillRect(0, 0, W, H);
      ctx.drawImage(wfCanvas, 0, 0);

      ctx.save();
      // Subtle frequency reference gridlines (1 kHz, 3 kHz, 6 kHz) in waterfall
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1;
      [1000, 3000, 6000].forEach((hz) => {
        const col = NS.freqToColor(hz);
        const y = Math.round((1 - col.t) * (WF_H - 1)) + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      });

      // Dedicated bottom black intensity / FFT bar (300 Hz left -> 10 kHz right, below waterfall!)
      const barTop = WF_H + 2;
      ctx.fillStyle = '#030509';
      ctx.fillRect(0, barTop, W, H - barTop);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.beginPath();
      ctx.moveTo(0, barTop + 0.5);
      ctx.lineTo(W, barTop + 0.5);
      ctx.stroke();

      const minF = 300;
      const maxF = 10000;
      const logMin = Math.log(minF);
      const logSpan = Math.log(maxF) - logMin;

      if (showFftCurve && sample.freqData && sample.freqData.length > 0) {
        const nyquist = (sample.sampleRate || 48000) / 2;
        const binHz = nyquist / sample.freqData.length;

        ctx.strokeStyle = 'rgba(56, 228, 182, 0.92)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let x = 0; x < W; x += 2) {
          const norm = x / (W - 1);
          const hz = Math.exp(logMin + norm * logSpan);
          const bin = Math.min(sample.freqData.length - 1, Math.max(1, Math.round(hz / binHz)));
          const mag = sample.freqData[bin] / 255;
          const py = H - 2 - mag * (BAR_H - 5);
          if (x === 0) ctx.moveTo(x, py);
          else ctx.lineTo(x, py);
        }
        ctx.stroke();
      } else if (showFftCurve && sample.amp > 0.02) {
        // Generative preview smooth intensity pulse in bottom bar
        const col = NS.freqToColor(sample.domFreq || 2200);
        const cx = Math.round(col.t * (W - 1));
        ctx.fillStyle = `hsla(${col.hue.toFixed(0)}, 95%, 60%, 0.55)`;
        ctx.fillRect(Math.max(0, cx - 18), H - 4 - sample.amp * (BAR_H - 6), 36, 3);
      }

      // Live dominant frequency marker sitting cleanly inside the bottom black bar
      if (sample.amp > 0.02 && sample.domFreq >= minF) {
        const col = NS.freqToColor(sample.domFreq);
        const px = Math.round(col.t * (W - 1));
        const py = H - 3 - Math.min(1, sample.amp) * (BAR_H - 7);
        ctx.fillStyle = col.css;
        ctx.fillRect(px - 1, barTop + 1, 2, H - barTop - 2);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, 2.3, 0, Math.PI * 2);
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
      wfCtx.drawImage(wfCanvas, 1, 0, W - 1, WF_H, 0, 0, W - 1, WF_H);
      wfCtx.fillStyle = '#04060a';
      wfCtx.fillRect(W - 1, 0, 1, WF_H);

      const minF = 300;
      const maxF = 10000;
      const logMin = Math.log(minF);
      const logSpan = Math.log(maxF) - logMin;

      if (sample.freqData && sample.freqData.length > 0) {
        const nyquist = (sample.sampleRate || 48000) / 2;
        const binHz = nyquist / sample.freqData.length;

        for (let y = 0; y < WF_H; y++) {
          const norm = 1 - y / (WF_H - 1);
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
        const cy = Math.round((1 - col.t) * (WF_H - 1));
        const spread = Math.max(2, Math.round(4 + sample.amp * 7));
        for (let dy = -spread; dy <= spread; dy++) {
          const y = cy + dy;
          if (y < 0 || y >= WF_H) continue;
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
