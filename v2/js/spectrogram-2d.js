(() => {
  const NS = (window.BioSound = window.BioSound || {});

  // Scientific perceptual colormaps (Inferno & Viridis) + BioSound Neon
  function sampleInferno(mag) {
    const t = Math.max(0, Math.min(1, mag));
    if (t < 0.25) {
      const k = t / 0.25;
      return `rgba(${Math.round(8 + k * 72)}, ${Math.round(6 + k * 10)}, ${Math.round(24 + k * 88)}, ${(0.25 + k * 0.55).toFixed(2)})`;
    }
    if (t < 0.55) {
      const k = (t - 0.25) / 0.3;
      return `rgba(${Math.round(80 + k * 135)}, ${Math.round(16 + k * 42)}, ${Math.round(112 - k * 45)}, ${(0.8 + k * 0.15).toFixed(2)})`;
    }
    if (t < 0.82) {
      const k = (t - 0.55) / 0.27;
      return `rgba(${Math.round(215 + k * 38)}, ${Math.round(58 + k * 122)}, ${Math.round(67 - k * 40)}, 0.96)`;
    }
    const k = (t - 0.82) / 0.18;
    return `rgba(${Math.round(253 + k * 2)}, ${Math.round(180 + k * 72)}, ${Math.round(27 + k * 195)}, 1)`;
  }

  function sampleViridis(mag) {
    const t = Math.max(0, Math.min(1, mag));
    if (t < 0.33) {
      const k = t / 0.33;
      return `rgba(${Math.round(20 + k * 25)}, ${Math.round(18 + k * 72)}, ${Math.round(62 + k * 68)}, ${(0.3 + k * 0.55).toFixed(2)})`;
    }
    if (t < 0.68) {
      const k = (t - 0.33) / 0.35;
      return `rgba(${Math.round(45 - k * 10)}, ${Math.round(90 + k * 88)}, ${Math.round(130 - k * 15)}, 0.92)`;
    }
    const k = (t - 0.68) / 0.32;
    return `rgba(${Math.round(35 + k * 215)}, ${Math.round(178 + k * 58)}, ${Math.round(115 - k * 75)}, 1)`;
  }

  function createSpectrogram2D(canvasEl, hudEl, tonalityEl, filterRangeEl) {
    const ctx = canvasEl.getContext('2d');
    const W = canvasEl.width;
    const H = canvasEl.height;
    const BAR_H = 20;
    const WF_H = Math.max(56, H - BAR_H - 2);

    const wfCanvas = document.createElement('canvas');
    wfCanvas.width = W;
    wfCanvas.height = WF_H;
    const wfCtx = wfCanvas.getContext('2d');

    wfCtx.fillStyle = '#04060a';
    wfCtx.fillRect(0, 0, W, WF_H);
    ctx.fillStyle = '#04060a';
    ctx.fillRect(0, 0, W, H);

    let showFftCurve = true;
    let palette = 'neon'; // 'neon' | 'inferno' | 'viridis'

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

    function setPalette(nextPalette) {
      if (nextPalette === 'inferno' || nextPalette === 'viridis' || nextPalette === 'neon') {
        palette = nextPalette;
      }
    }

    function clear() {
      wfCtx.fillStyle = '#04060a';
      wfCtx.fillRect(0, 0, W, WF_H);
      ctx.fillStyle = '#04060a';
      ctx.fillRect(0, 0, W, H);
    }

    function colorForMag(hz, mag) {
      if (palette === 'inferno') return sampleInferno(mag);
      if (palette === 'viridis') return sampleViridis(mag);
      const col = NS.freqToColor(hz);
      const alpha = Math.min(1, Math.pow(mag, 1.3) * 1.35);
      const light = 22 + mag * 54;
      return `hsla(${col.hue.toFixed(0)}, 95%, ${light.toFixed(0)}%, ${alpha.toFixed(2)})`;
    }

    function drawOverlay(sample) {
      ctx.fillStyle = '#04060a';
      ctx.fillRect(0, 0, W, H);
      ctx.drawImage(wfCanvas, 0, 0);

      ctx.save();
      // Calibrated scientific frequency gridlines (1 kHz, 3 kHz, 6 kHz) with subtle labels
      ctx.font = '8px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      [1000, 3000, 6000].forEach((hz) => {
        const col = NS.freqToColor(hz);
        const y = Math.round((1 - col.t) * (WF_H - 1)) + 0.5;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();

        ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
        ctx.fillText(`${hz / 1000}k`, 3, y - 1);
      });

      // Right-edge live dominant frequency marker aligned with vertical waterfall axis
      if (sample.amp > 0.02 && sample.domFreq >= 300) {
        const col = NS.freqToColor(sample.domFreq);
        const py = Math.round((1 - col.t) * (WF_H - 1));
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.beginPath();
        ctx.arc(W - 5, py, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(W - 5, py, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dedicated bottom strip: Live horizontal FFT spectrum curve (300 Hz left -> 10 kHz right)
      const barTop = WF_H + 2;
      ctx.fillStyle = '#030509';
      ctx.fillRect(0, barTop, W, H - barTop);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.beginPath();
      ctx.moveTo(0, barTop + 0.5);
      ctx.lineTo(W, barTop + 0.5);
      ctx.stroke();

      if (showFftCurve && sample.freqData && sample.freqData.length > 0) {
        const minF = 300;
        const maxF = 10000;
        const logMin = Math.log(minF);
        const logSpan = Math.log(maxF) - logMin;
        const nyquist = (sample.sampleRate || 48000) / 2;
        const binHz = nyquist / sample.freqData.length;

        const curveGrad = ctx.createLinearGradient(0, barTop, 0, H);
        curveGrad.addColorStop(0, palette === 'inferno' ? 'rgba(253, 180, 27, 0.42)' : 'rgba(56, 228, 182, 0.36)');
        curveGrad.addColorStop(1, 'rgba(56, 228, 182, 0.04)');

        ctx.beginPath();
        ctx.moveTo(0, H);
        for (let x = 0; x < W; x += 2) {
          const norm = x / (W - 1);
          const hz = Math.exp(logMin + norm * logSpan);
          const bin = Math.min(sample.freqData.length - 1, Math.max(1, Math.round(hz / binHz)));
          const mag = sample.freqData[bin] / 255;
          const py = H - 1 - mag * (BAR_H - 3);
          ctx.lineTo(x, py);
        }
        ctx.lineTo(W, H);
        ctx.closePath();
        ctx.fillStyle = curveGrad;
        ctx.fill();

        ctx.strokeStyle = palette === 'inferno' ? 'rgba(253, 195, 58, 0.95)' : 'rgba(56, 228, 182, 0.95)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let x = 0; x < W; x += 2) {
          const norm = x / (W - 1);
          const hz = Math.exp(logMin + norm * logSpan);
          const bin = Math.min(sample.freqData.length - 1, Math.max(1, Math.round(hz / binHz)));
          const mag = sample.freqData[bin] / 255;
          const py = H - 1 - mag * (BAR_H - 3);
          if (x === 0) ctx.moveTo(x, py);
          else ctx.lineTo(x, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    function pushColumn(sample) {
      if (!hudEl || hudEl.classList.contains('hidden')) return;

      if (tonalityEl) {
        tonalityEl.textContent = sample.amp > 0.01 ? `Tonal: ${sample.tonality}%` : 'Tonal: —';
      }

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
          if (mag < 0.07) continue;

          wfCtx.fillStyle = colorForMag(hz, mag);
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
          wfCtx.fillStyle = colorForMag(sample.domFreq, falloff * sample.amp * 1.1);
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
      setPalette,
      clear,
    };
  }

  NS.createSpectrogram2D = createSpectrogram2D;
})();
