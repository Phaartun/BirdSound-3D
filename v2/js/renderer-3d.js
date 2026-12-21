(() => {
  const NS = (window.BioSound = window.BioSound || {});

  function createRenderer3D(canvas, state) {
    const ctx = canvas.getContext('2d');
    const MONO_FONT =
      getComputedStyle(document.documentElement).getPropertyValue('--mono').trim() ||
      'ui-monospace, monospace';

    let viewW = 0;
    let viewH = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      canvas.width = Math.floor(viewW * dpr);
      canvas.height = Math.floor(viewH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    window.addEventListener('resize', resize);
    resize();

    function emitNode(amp, domFreq) {
      const col = NS.freqToColor(domFreq);
      const t = state.sessionTime;
      const spread = state.spread;
      const mode = state.visualMode || 'spiral';

      let x = 0;
      let y = 0;
      let z = 0;

      if (mode === 'ring') {
        // 360° Spectral Ring: radius encodes amplitude, vertical height encodes pitch
        const angle = col.t * Math.PI * 4 + t * 0.85;
        const radial = (70 + amp * 200) * spread;
        x = Math.cos(angle) * radial;
        z = Math.sin(angle) * radial;
        y = (col.t - 0.5) * 240 * spread;
      } else if (mode === 'wave') {
        // 3D Temporal Wave Ribbon: sweeps smoothly across X while depth & height pulse with sound
        const phase = t * 1.9;
        x = Math.sin(phase * 0.65) * 195 * spread;
        y = (col.t - 0.5) * 235 * spread + Math.cos(phase * 2.2) * 16 * amp * spread;
        z = Math.cos(phase * 1.15) * (60 + amp * 165) * spread;
      } else if (mode === 'waterfall') {
        // True 3D Acoustic Waterfall Terrain: X = frequency, Y = amplitude peak, Z = scrolling time
        x = (col.t - 0.5) * 340 * spread;
        y = (-75 + amp * 230) * spread;
        z = 140 * spread;
        // Shift existing waterfall nodes backward along Z
        for (let i = 0; i < state.nodes.length; i++) {
          state.nodes[i].z -= 4.2 * spread;
        }
      } else {
        // Classic Bioacoustic Spiral
        const angle = t * 1.45 + col.t * Math.PI * 2.2;
        const radial = (55 + amp * 190 + Math.sin(t * 2.1) * 28) * spread;
        x = Math.cos(angle) * radial + Math.sin(t * 3.7) * 22 * spread;
        y = (col.t - 0.5) * 230 * spread + Math.cos(t * 4.3) * 18 * amp * spread;
        z = Math.sin(angle) * radial + Math.cos(t * 2.9) * 28 * spread;
      }

      state.nodes.push({
        x,
        y,
        z,
        amp,
        freq: domFreq,
        color: col.css,
        hue: col.hue,
        emissionTime: t,
        lifetime: 0,
      });

      if (state.nodes.length > state.maxNodes) {
        state.nodes.shift();
      }
    }

    function project(x, y, z) {
      const cosY = Math.cos(state.yaw);
      const sinY = Math.sin(state.yaw);
      const cosP = Math.cos(state.pitch);
      const sinP = Math.sin(state.pitch);

      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y2 = y * cosP - z1 * sinP;
      const z2 = y * sinP + z1 * cosP;

      const fov = 560;
      const camZ = state.distance + z2;
      if (camZ < 40) return null;
      const scale = fov / camZ;
      return {
        sx: viewW * 0.5 + x1 * scale,
        sy: viewH * 0.5 - y2 * scale,
        scale,
        depth: camZ,
      };
    }

    function renderFrame() {
      ctx.fillStyle = '#030406';
      ctx.fillRect(0, 0, viewW, viewH);

      const grad = ctx.createRadialGradient(
        viewW * 0.5,
        viewH * 0.5,
        20,
        viewW * 0.5,
        viewH * 0.5,
        Math.max(viewW, viewH) * 0.55
      );
      grad.addColorStop(0, 'rgba(20, 32, 48, 0.22)');
      grad.addColorStop(1, 'rgba(3, 4, 6, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, viewW, viewH);

      // Calibrated 3D spatial floor grid for depth perception
      const floorY = -135 * state.spread;
      const gridLim = 210 * state.spread;
      ctx.strokeStyle = 'rgba(56, 228, 182, 0.055)';
      ctx.lineWidth = 1;
      for (let g = -gridLim; g <= gridLim; g += 70 * state.spread) {
        const p1 = project(g, floorY, -gridLim);
        const p2 = project(g, floorY, gridLim);
        if (p1 && p2) {
          ctx.beginPath();
          ctx.moveTo(p1.sx, p1.sy);
          ctx.lineTo(p2.sx, p2.sy);
          ctx.stroke();
        }
        const q1 = project(-gridLim, floorY, g);
        const q2 = project(gridLim, floorY, g);
        if (q1 && q2) {
          ctx.beginPath();
          ctx.moveTo(q1.sx, q1.sy);
          ctx.lineTo(q2.sx, q2.sy);
          ctx.stroke();
        }
      }

      // Subtle 3D frequency altitude rings (1 kHz, 3 kHz, 6 kHz) for pitch orientation
      const ringRadius = 155 * state.spread;
      [1000, 3000, 6000].forEach((hz) => {
        const col = NS.freqToColor(hz);
        const ry = (col.t - 0.5) * 230 * state.spread;
        ctx.strokeStyle = `hsla(${col.hue.toFixed(0)}, 65%, 55%, 0.08)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        let started = false;
        for (let s = 0; s <= 24; s++) {
          const a = (s / 24) * Math.PI * 2;
          const rp = project(Math.cos(a) * ringRadius, ry, Math.sin(a) * ringRadius);
          if (!rp) continue;
          if (!started) {
            ctx.moveTo(rp.sx, rp.sy);
            started = true;
          } else {
            ctx.lineTo(rp.sx, rp.sy);
          }
        }
        ctx.stroke();
      });

      const projected = [];
      for (let i = 0; i < state.nodes.length; i++) {
        const n = state.nodes[i];
        const p = project(n.x, n.y, n.z);
        if (p) {
          const alpha = Math.max(0, 1 - n.lifetime / state.lifetimeSec);
          projected.push({ n, p, alpha, idx: i });
        }
      }

      if (state.showLines && projected.length > 1) {
        for (let i = 1; i < projected.length; i++) {
          const a = projected[i - 1];
          const b = projected[i];
          const lineAlpha = Math.min(a.alpha, b.alpha) * 0.46;
          if (lineAlpha < 0.02) continue;

          // Soft outer energy ribbon glow
          ctx.lineWidth = 3.2;
          ctx.strokeStyle = `hsla(${b.n.hue.toFixed(0)}, 90%, 60%, ${(lineAlpha * 0.24).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.p.sx, a.p.sy);
          ctx.lineTo(b.p.sx, b.p.sy);
          ctx.stroke();

          // Crisp core filament
          ctx.lineWidth = 0.95;
          ctx.strokeStyle = `hsla(${b.n.hue.toFixed(0)}, 92%, 72%, ${lineAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.p.sx, a.p.sy);
          ctx.lineTo(b.p.sx, b.p.sy);
          ctx.stroke();

          if (i >= 6) {
            const c = projected[i - 6];
            const dx = b.n.x - c.n.x;
            const dy = b.n.y - c.n.y;
            const dz = b.n.z - c.n.z;
            if (dx * dx + dy * dy + dz * dz < 16500) {
              ctx.lineWidth = 0.8;
              ctx.strokeStyle = `hsla(${b.n.hue.toFixed(0)}, 80%, 60%, ${(lineAlpha * 0.42).toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(b.p.sx, b.p.sy);
              ctx.lineTo(c.p.sx, c.p.sy);
              ctx.stroke();
            }
          }
        }
      }

      projected.sort((a, b) => b.p.depth - a.p.depth);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const total = projected.length;
      for (let i = 0; i < total; i++) {
        const { n, p, alpha, idx } = projected[i];
        const isRecent = idx >= state.nodes.length - 14;
        const size = Math.max(2.2, (3.2 + n.amp * 7.5) * p.scale * 0.72);

        ctx.fillStyle = `hsla(${n.hue.toFixed(0)}, 95%, 62%, ${(alpha * 0.24).toFixed(3)})`;
        ctx.fillRect(p.sx - size * 1.4, p.sy - size * 1.4, size * 2.8, size * 2.8);

        ctx.strokeStyle = `hsla(${n.hue.toFixed(0)}, 95%, 68%, ${(alpha * 0.92).toFixed(3)})`;
        ctx.lineWidth = isRecent ? 1.4 : 0.9;
        ctx.strokeRect(p.sx - size * 0.75, p.sy - size * 0.75, size * 1.5, size * 1.5);

        ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.96).toFixed(3)})`;
        const core = Math.max(1.5, size * 0.42);
        ctx.fillRect(p.sx - core * 0.5, p.sy - core * 0.5, core, core);

        // Harmonic aura on the newest active bird note
        if (idx === state.nodes.length - 1 && alpha > 0.5) {
          ctx.strokeStyle = `hsla(${n.hue.toFixed(0)}, 95%, 72%, ${(alpha * 0.45).toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, size * (1.8 + n.amp * 1.4), 0, Math.PI * 2);
          ctx.stroke();
        }

        if (state.showLabels && (isRecent || idx % 9 === 0) && alpha > 0.28) {
          const fontSize = Math.max(8, Math.min(11, Math.round(9.5 * p.scale * 0.85)));
          ctx.font = `${fontSize}px ${MONO_FONT}`;
          ctx.fillStyle = `rgba(242, 246, 255, ${(alpha * 0.9).toFixed(3)})`;

          ctx.textAlign = 'center';
          ctx.fillText(n.amp.toFixed(4), p.sx, p.sy - size - 7);

          ctx.fillStyle = `rgba(210, 220, 235, ${(alpha * 0.68).toFixed(3)})`;
          ctx.fillText(n.emissionTime.toFixed(2), p.sx, p.sy + size + 8);

          if (isRecent) {
            ctx.textAlign = 'right';
            ctx.fillText(n.lifetime.toFixed(2), p.sx - size - 5, p.sy);
          }
        }
      }
    }

    function exportSnapshotPng(speciesTitle, speciesSub) {
      const out = document.createElement('canvas');
      out.width = canvas.width;
      out.height = canvas.height;
      const octx = out.getContext('2d');
      octx.drawImage(canvas, 0, 0);

      // Subtle watermark header/footer
      const dpr = out.width / Math.max(1, viewW);
      octx.save();
      octx.scale(dpr, dpr);
      octx.font = `600 14px ${MONO_FONT}`;
      octx.fillStyle = 'rgba(243, 245, 248, 0.9)';
      octx.fillText(`BIOSOUND 3D · ${speciesTitle}`, 20, 30);
      octx.font = `11px ${MONO_FONT}`;
      octx.fillStyle = 'rgba(180, 200, 220, 0.72)';
      octx.fillText(
        `${speciesSub} · Amp ${state.currentAmp.toFixed(3)} · Freq ${state.currentFreq > 0 ? Math.round(state.currentFreq) + ' Hz' : '—'}`,
        20,
        48
      );
      octx.restore();

      const a = document.createElement('a');
      const slug = (speciesTitle || 'biosound').toLowerCase().replace(/[^a-z0-9]+/g, '_');
      a.download = `biosound3d_${slug}_${Date.now()}.png`;
      a.href = out.toDataURL('image/png');
      a.click();
    }

    function bindCameraControls(onStartDrag) {
      canvas.addEventListener('pointerdown', (e) => {
        state.isDragging = true;
        state.lastPointerX = e.clientX;
        state.lastPointerY = e.clientY;
        if (onStartDrag) onStartDrag();
      });
      window.addEventListener('pointermove', (e) => {
        if (!state.isDragging) return;
        const dx = e.clientX - state.lastPointerX;
        const dy = e.clientY - state.lastPointerY;
        state.lastPointerX = e.clientX;
        state.lastPointerY = e.clientY;
        state.yaw -= dx * 0.007;
        state.pitch = Math.max(-1.25, Math.min(1.25, state.pitch + dy * 0.006));
      });
      window.addEventListener('pointerup', () => {
        state.isDragging = false;
      });

      canvas.addEventListener(
        'wheel',
        (e) => {
          e.preventDefault();
          state.distance = Math.max(240, Math.min(1050, state.distance + e.deltaY * 0.45));
        },
        { passive: false }
      );

      canvas.addEventListener(
        'touchmove',
        (e) => {
          if (e.touches.length === 2) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const d = Math.hypot(dx, dy);
            if (state.pinchDist !== null) {
              state.distance = Math.max(240, Math.min(1050, state.distance - (d - state.pinchDist) * 1.4));
            }
            state.pinchDist = d;
          }
        },
        { passive: true }
      );
      canvas.addEventListener('touchend', () => {
        state.pinchDist = null;
      });
    }

    function seedInitialNodes() {
      for (let i = 0; i < 36; i++) {
        state.sessionTime = i * 0.08;
        const chirp = Math.sin(i * 0.45) * 0.5 + 0.5;
        emitNode(0.18 + chirp * 0.38, 1700 + chirp * 4200);
        state.nodes.forEach((n) => (n.lifetime += 0.07));
      }
      state.lastEmissionTime = state.sessionTime;
    }

    return {
      resize,
      emitNode,
      renderFrame,
      exportSnapshotPng,
      bindCameraControls,
      seedInitialNodes,
    };
  }

  NS.createRenderer3D = createRenderer3D;
})();
