(() => {
  const NS = (window.BioSound = window.BioSound || {});

  const STORAGE_KEY = 'biosound3d_diary_v2';

  function loadEntries() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveEntries(entries) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch (_) {}
  }

  // Web Mercator slippy-tile math (zero external map libraries needed!)
  function latLonToWorld(lat, lon, zoom) {
    const scale = 256 * Math.pow(2, zoom);
    const x = ((lon + 180) / 360) * scale;
    const sinLat = Math.sin((lat * Math.PI) / 180);
    const clampedSin = Math.max(-0.9999, Math.min(0.9999, sinLat));
    const y = (0.5 - Math.log((1 + clampedSin) / (1 - clampedSin)) / (4 * Math.PI)) * scale;
    return { x, y };
  }

  function createFieldDiary(els, hooks) {
    let entries = loadEntries();
    let selectedId = null;

    // Default map center: Minas Gerais / Brazil (auto-centers on user's GPS or latest sighting)
    let mapState = {
      lat: entries[0] && typeof entries[0].lat === 'number' ? entries[0].lat : -19.9167,
      lon: entries[0] && typeof entries[0].lon === 'number' ? entries[0].lon : -43.9345,
      zoom: entries[0] && typeof entries[0].lat === 'number' ? 13 : 5,
      isDragging: false,
      lastX: 0,
      lastY: 0,
      userGps: null,
    };

    const tileCache = new Map();
    const canvas = els.mapCanvas;
    const ctx = canvas ? canvas.getContext('2d') : null;

    function getTile(z, tx, ty) {
      const n = Math.pow(2, z);
      const wrapX = ((tx % n) + n) % n;
      if (ty < 0 || ty >= n) return null;
      const key = `${z}/${wrapX}/${ty}`;
      if (tileCache.has(key)) return tileCache.get(key);

      const img = new Image();
      const entry = { img, loaded: false, failed: false };
      img.onload = () => {
        entry.loaded = true;
        drawMap();
      };
      img.onerror = () => {
        entry.failed = true;
      };
      // Keyless OpenStreetMap tiles (styled dark on canvas, zero API key required)
      img.src = `https://tile.openstreetmap.org/${z}/${wrapX}/${ty}.png`;
      tileCache.set(key, entry);
      return entry;
    }

    function drawMap() {
      if (!canvas || !ctx) return;
      const W = canvas.width;
      const H = canvas.height;

      ctx.fillStyle = '#070b12';
      ctx.fillRect(0, 0, W, H);

      const center = latLonToWorld(mapState.lat, mapState.lon, mapState.zoom);
      const topLeftX = center.x - W / 2;
      const topLeftY = center.y - H / 2;

      const startTileX = Math.floor(topLeftX / 256);
      const endTileX = Math.floor((topLeftX + W) / 256);
      const startTileY = Math.floor(topLeftY / 256);
      const endTileY = Math.floor((topLeftY + H) / 256);

      // Subtle offline grid fallback behind tiles
      ctx.strokeStyle = 'rgba(56, 228, 182, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < W; gx += 36) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }
      for (let gy = 0; gy < H; gy += 36) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
        ctx.stroke();
      }

      // Render keyless OSM tiles in BioSound dark theme without tinting pins/HUD
      ctx.save();
      if ('filter' in ctx) {
        ctx.filter = 'invert(92%) hue-rotate(180deg) saturate(0.75) brightness(0.86) contrast(1.08)';
      }
      for (let tx = startTileX; tx <= endTileX; tx++) {
        for (let ty = startTileY; ty <= endTileY; ty++) {
          const tile = getTile(mapState.zoom, tx, ty);
          if (tile && tile.loaded) {
            const dx = Math.round(tx * 256 - topLeftX);
            const dy = Math.round(ty * 256 - topLeftY);
            ctx.drawImage(tile.img, dx, dy, 256, 256);
          }
        }
      }
      ctx.restore();

      // Draw user GPS dot if available
      if (mapState.userGps) {
        const gp = latLonToWorld(mapState.userGps.lat, mapState.userGps.lon, mapState.zoom);
        const sx = gp.x - topLeftX;
        const sy = gp.y - topLeftY;
        if (sx >= -12 && sx <= W + 12 && sy >= -12 && sy <= H + 12) {
          ctx.fillStyle = 'rgba(0, 212, 255, 0.22)';
          ctx.beginPath();
          ctx.arc(sx, sy, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#00d4ff';
          ctx.beginPath();
          ctx.arc(sx, sy, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw bird sighting pins
      for (const e of entries) {
        if (typeof e.lat !== 'number' || typeof e.lon !== 'number') continue;
        const pt = latLonToWorld(e.lat, e.lon, mapState.zoom);
        const sx = pt.x - topLeftX;
        const sy = pt.y - topLeftY;
        if (sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue;

        const isSel = e.id === selectedId;
        const col = NS.freqToColor(e.freqHz || 3000).css;

        ctx.fillStyle = isSel ? 'rgba(56, 228, 182, 0.35)' : 'rgba(56, 228, 182, 0.18)';
        ctx.beginPath();
        ctx.arc(sx, sy, isSel ? 13 : 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isSel ? '#ffffff' : col;
        ctx.strokeStyle = '#030406';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, sy, isSel ? 6 : 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (isSel) {
          ctx.font = '600 10px ui-monospace, monospace';
          const label = e.species.slice(0, 22);
          const tw = ctx.measureText(label).width + 10;
          const bx = Math.max(4, Math.min(W - tw - 4, sx - tw / 2));
          const by = Math.max(4, sy - 26);
          ctx.fillStyle = 'rgba(8, 12, 18, 0.92)';
          ctx.fillRect(bx, by, tw, 17);
          ctx.strokeStyle = 'rgba(56, 228, 182, 0.7)';
          ctx.lineWidth = 1;
          ctx.strokeRect(bx, by, tw, 17);
          ctx.fillStyle = '#e8fff8';
          ctx.fillText(label, bx + 5, by + 12);
        }
      }

      // Coordinates & OSM attribution bar
      ctx.fillStyle = 'rgba(7, 11, 18, 0.72)';
      ctx.fillRect(0, H - 18, W, 18);
      ctx.font = '9px ui-monospace, monospace';
      ctx.fillStyle = 'rgba(220, 232, 245, 0.78)';
      ctx.fillText(
        `${mapState.lat.toFixed(4)}, ${mapState.lon.toFixed(4)} · z${mapState.zoom} · ${entries.filter((x) => typeof x.lat === 'number').length} pinos`,
        8,
        H - 6
      );
      const attr = '© OpenStreetMap';
      ctx.fillStyle = 'rgba(180, 200, 220, 0.65)';
      ctx.fillText(attr, W - ctx.measureText(attr).width - 8, H - 6);
    }

    function bindMapInteractions() {
      if (!canvas) return;
      canvas.addEventListener('pointerdown', (ev) => {
        const rect = canvas.getBoundingClientRect();
        const px = ((ev.clientX - rect.left) / rect.width) * canvas.width;
        const py = ((ev.clientY - rect.top) / rect.height) * canvas.height;

        // Check if user tapped an existing pin
        const center = latLonToWorld(mapState.lat, mapState.lon, mapState.zoom);
        const topLeftX = center.x - canvas.width / 2;
        const topLeftY = center.y - canvas.height / 2;
        for (const e of entries) {
          if (typeof e.lat !== 'number' || typeof e.lon !== 'number') continue;
          const pt = latLonToWorld(e.lat, e.lon, mapState.zoom);
          const sx = pt.x - topLeftX;
          const sy = pt.y - topLeftY;
          if (Math.hypot(px - sx, py - sy) < 15) {
            selectedId = e.id;
            renderList();
            drawMap();
            return;
          }
        }

        mapState.isDragging = true;
        mapState.lastX = ev.clientX;
        mapState.lastY = ev.clientY;
      });

      window.addEventListener('pointermove', (ev) => {
        if (!mapState.isDragging) return;
        const dx = ev.clientX - mapState.lastX;
        const dy = ev.clientY - mapState.lastY;
        mapState.lastX = ev.clientX;
        mapState.lastY = ev.clientY;

        const scale = 256 * Math.pow(2, mapState.zoom);
        const center = latLonToWorld(mapState.lat, mapState.lon, mapState.zoom);
        const nx = center.x - dx;
        const ny = Math.max(0, Math.min(scale, center.y - dy));
        mapState.lon = (nx / scale) * 360 - 180;
        const n = Math.PI - (2 * Math.PI * ny) / scale;
        mapState.lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
        mapState.lat = Math.max(-82, Math.min(82, mapState.lat));
        drawMap();
      });

      window.addEventListener('pointerup', () => {
        mapState.isDragging = false;
      });
    }

    function requestGps() {
      return new Promise((resolve) => {
        if (!navigator.geolocation) {
          resolve(null);
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const coords = {
              lat: Number(pos.coords.latitude.toFixed(5)),
              lon: Number(pos.coords.longitude.toFixed(5)),
            };
            mapState.userGps = coords;
            mapState.lat = coords.lat;
            mapState.lon = coords.lon;
            mapState.zoom = Math.max(mapState.zoom, 14);
            drawMap();
            resolve(coords);
          },
          () => resolve(null),
          { enableHighAccuracy: true, timeout: 7000, maximumAge: 60000 }
        );
      });
    }

    function addEntry(data) {
      const entry = {
        id: 'obs_' + Date.now(),
        species: String(data.species || 'Ave observada').trim(),
        sci: String(data.sci || '').trim(),
        notes: String(data.notes || '').trim(),
        freqHz: data.freqHz ? Math.round(data.freqHz) : 0,
        lat: typeof data.lat === 'number' ? data.lat : null,
        lon: typeof data.lon === 'number' ? data.lon : null,
        takeId: data.takeId || null,
        createdAt: Date.now(),
        dateStr: new Date().toLocaleString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      entries.unshift(entry);
      selectedId = entry.id;
      saveEntries(entries);
      if (typeof entry.lat === 'number' && typeof entry.lon === 'number') {
        mapState.lat = entry.lat;
        mapState.lon = entry.lon;
        mapState.zoom = Math.max(mapState.zoom, 14);
      }
      renderList();
      drawMap();
      return entry;
    }

    function renderList() {
      if (els.diaryCount) els.diaryCount.textContent = String(entries.length);
      if (!els.diaryList) return;

      if (entries.length === 0) {
        els.diaryList.innerHTML =
          '<div class="empty-msg">Nenhum avistamento no diário ainda.<br />Toque em <strong>Marcar avistamento aqui</strong> ou confirme uma ave após gravar para marcar no mapa!</div>';
        return;
      }

      els.diaryList.innerHTML = entries
        .map((e) => {
          const isSel = e.id === selectedId;
          const hasGps = typeof e.lat === 'number' && typeof e.lon === 'number';
          const mapsUrl = hasGps ? `https://www.google.com/maps?q=${e.lat},${e.lon}` : null;
          return `
            <div class="species-card ${isSel ? 'selected' : ''}" data-obs-id="${NS.escapeHtml(e.id)}">
              <div class="species-card-top">
                <div>
                  <div class="species-card-name">${NS.escapeHtml(e.species)}</div>
                  <div class="species-card-sci">${NS.escapeHtml(e.sci || 'Registro de campo')} · ${NS.escapeHtml(e.dateStr)}</div>
                </div>
                <span class="species-freq-badge">${hasGps ? 'GPS ✓' : 'Sem GPS'}</span>
              </div>
              ${e.notes ? `<div class="species-card-desc">${NS.escapeHtml(e.notes)}</div>` : ''}
              <div class="species-card-meta">${hasGps ? `${e.lat.toFixed(4)}, ${e.lon.toFixed(4)}` : 'Localização não informada'}${e.freqHz > 0 ? ` · ~${e.freqHz} Hz` : ''}</div>
              <div class="species-card-actions">
                ${hasGps ? `<button class="btn" data-obs-focus="${NS.escapeHtml(e.id)}" style="padding:4px 8px; font-size:10px;">Ver no Mapa</button>` : ''}
                ${e.takeId ? `<button class="btn active" data-obs-play="${NS.escapeHtml(e.takeId)}" style="padding:4px 8px; font-size:10px;">▶ Ouvir Gravação</button>` : ''}
                ${mapsUrl ? `<a class="btn" href="${NS.escapeHtml(mapsUrl)}" target="_blank" rel="noopener" style="padding:4px 8px; font-size:10px; text-decoration:none;">Google Maps ↗</a>` : ''}
                <button class="btn" data-obs-del="${NS.escapeHtml(e.id)}" style="padding:4px 7px; font-size:10px;" title="Remover registro">✕</button>
              </div>
            </div>
          `;
        })
        .join('');

      els.diaryList.querySelectorAll('[data-obs-focus]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const found = entries.find((x) => x.id === btn.dataset.obsFocus);
          if (found && typeof found.lat === 'number') {
            selectedId = found.id;
            mapState.lat = found.lat;
            mapState.lon = found.lon;
            mapState.zoom = Math.max(mapState.zoom, 14);
            renderList();
            drawMap();
          }
        });
      });

      els.diaryList.querySelectorAll('[data-obs-play]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (hooks.onPlayTakeId) hooks.onPlayTakeId(btn.dataset.obsPlay);
        });
      });

      els.diaryList.querySelectorAll('[data-obs-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          entries = entries.filter((x) => x.id !== btn.dataset.obsDel);
          saveEntries(entries);
          renderList();
          drawMap();
          hooks.showToast('Registro removido do diário.');
        });
      });
    }

    function exportDiaryCsv() {
      if (entries.length === 0) {
        hooks.showToast('Seu diário ainda está vazio.');
        return;
      }
      const header = 'Data,Especie,Cientifico,FreqHz,Latitude,Longitude,Observacoes\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = entries
        .map((e) =>
          [e.dateStr, e.species, e.sci, e.freqHz || '', e.lat ?? '', e.lon ?? '', e.notes].map(esc).join(',')
        )
        .join('\n');
      const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `biosound3d_diario_${Date.now()}.csv`;
      a.click();
      hooks.showToast('Diário exportado em CSV!');
    }

    // Bind diary buttons
    if (els.mapZoomInBtn) {
      els.mapZoomInBtn.addEventListener('click', () => {
        mapState.zoom = Math.min(18, mapState.zoom + 1);
        drawMap();
      });
    }
    if (els.mapZoomOutBtn) {
      els.mapZoomOutBtn.addEventListener('click', () => {
        mapState.zoom = Math.max(3, mapState.zoom - 1);
        drawMap();
      });
    }
    if (els.mapLocateBtn) {
      els.mapLocateBtn.addEventListener('click', async () => {
        hooks.showToast('Obtendo sua localização GPS...');
        const coords = await requestGps();
        if (coords) {
          hooks.showToast(`GPS centralizado (${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)}).`);
        } else {
          hooks.showToast('Não foi possível obter GPS. Verifique a permissão de localização.');
        }
      });
    }
    if (els.diaryAddBtn) {
      els.diaryAddBtn.addEventListener('click', async () => {
        const spName = els.diarySpeciesInput.value.trim() || hooks.getCurrentSpecies().name;
        const spSci = hooks.getCurrentSpecies().sci;
        const notes = els.diaryNotesInput.value.trim();
        let coords = mapState.userGps;
        if (!coords) coords = await requestGps();
        addEntry({
          species: spName,
          sci: spSci,
          notes,
          freqHz: hooks.getCurrentFreq(),
          lat: coords ? coords.lat : null,
          lon: coords ? coords.lon : null,
        });
        els.diaryNotesInput.value = '';
        hooks.showToast(coords ? `Avistamento de ${spName} marcado no mapa!` : `${spName} salvo no diário (sem GPS).`);
      });
    }
    if (els.diaryExportBtn) {
      els.diaryExportBtn.addEventListener('click', exportDiaryCsv);
    }

    bindMapInteractions();
    renderList();
    drawMap();

    return {
      addEntry,
      requestGps,
      drawMap,
      renderList,
      async logIdentifiedSpecies(speciesName, sciName, takeId, freqHz) {
        let coords = mapState.userGps;
        if (!coords) coords = await requestGps();
        return addEntry({
          species: speciesName,
          sci: sciName,
          notes: 'Confirmado via reconhecimento BioSound 3D',
          freqHz,
          lat: coords ? coords.lat : null,
          lon: coords ? coords.lon : null,
          takeId,
        });
      },
    };
  }

  NS.createFieldDiary = createFieldDiary;
})();
