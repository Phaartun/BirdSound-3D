(() => {
  const NS = (window.BioSound = window.BioSound || {});

  function createOnlineBirdSearch(els, hooks) {
    let sourceMode = 'commons'; // 'commons' (no API key, CORS-friendly CC audio) | 'xc' (Xeno-canto API v3)
    let xcOnlyBrazil = true;
    let xcOnlyAB = true;

    try {
      const savedKey = localStorage.getItem('biosound_xc_key') || '';
      const savedProxy = localStorage.getItem('biosound_xc_proxy') || '';
      if (savedKey) els.xcApiKeyInput.value = savedKey;
      if (savedProxy && els.xcProxyInput) els.xcProxyInput.value = savedProxy;
    } catch (_) {}

    function setSourceMode(mode) {
      sourceMode = mode;
      els.srcCommonsBtn.classList.toggle('on', mode === 'commons');
      els.srcXcBtn.classList.toggle('on', mode === 'xc');
      els.xcKeyArea.style.display = mode === 'xc' ? 'flex' : 'none';
      els.xcStatus.className = 'xc-status';
      els.xcStatus.textContent =
        mode === 'commons'
          ? 'Busca Livre carrega gravações reais (Wikimedia CC / Xeno-canto) direto no 3D sem precisar de chave.'
          : els.xcApiKeyInput.value.trim()
            ? 'Chave Xeno-canto v3 carregada. Digite uma espécie ou ID (ex.: XC142580) e toque em Buscar.'
            : 'Cole sua chave gratuita do Xeno-canto v3 acima ou volte para "Busca Livre (Sem Chave)".';
    }

    els.srcCommonsBtn.addEventListener('click', () => setSourceMode('commons'));
    els.srcXcBtn.addEventListener('click', () => setSourceMode('xc'));

    els.xcSaveKeyBtn.addEventListener('click', () => {
      const k = els.xcApiKeyInput.value.trim();
      const px = els.xcProxyInput ? els.xcProxyInput.value.trim() : '';
      try {
        if (k) localStorage.setItem('biosound_xc_key', k);
        else localStorage.removeItem('biosound_xc_key');
        if (px) localStorage.setItem('biosound_xc_proxy', px);
        else localStorage.removeItem('biosound_xc_proxy');
        els.xcStatus.className = 'xc-status';
        els.xcStatus.textContent = k ? 'Configurações do Xeno-canto salvas neste aparelho.' : 'Chave removida.';
        hooks.showToast(k ? 'Chave Xeno-canto salva.' : 'Chave removida.');
      } catch (_) {
        hooks.showToast('Chave definida para esta sessão.');
      }
    });

    els.xcFilterBrazil.addEventListener('click', () => {
      xcOnlyBrazil = !xcOnlyBrazil;
      els.xcFilterBrazil.classList.toggle('on', xcOnlyBrazil);
    });

    els.xcFilterQuality.addEventListener('click', () => {
      xcOnlyAB = !xcOnlyAB;
      els.xcFilterQuality.classList.toggle('on', xcOnlyAB);
    });

    // Mode 1: Free Wikimedia Commons Audio Search (Zero API key, full CORS support, includes CC Xeno-canto recordings!)
    async function searchCommonsAudio(rawQuery) {
      els.xcStatus.className = 'xc-status';
      els.xcStatus.textContent = 'Buscando gravações reais (Wikimedia Commons / CC)...';
      els.xcResults.innerHTML = '';

      try {
        const searchUrl =
          'https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6' +
          `&srsearch=${encodeURIComponent(`${rawQuery} filetype:audio`)}` +
          '&srlimit=10&format=json&origin=*';

        const resp = await fetch(searchUrl);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        const hits = (data && data.query && data.query.search) || [];
        if (hits.length === 0) {
          els.xcStatus.textContent =
            'Nenhum áudio encontrado na Busca Livre. Tente o nome científico (ex.: Turdus rufiventris) ou a aba Xeno-canto API v3.';
          return;
        }

        els.xcStatus.textContent = `${hits.length} gravações reais encontradas (toque em "Tocar no 3D").`;
        els.xcResults.innerHTML = hits
          .map((h) => {
            const cleanTitle = h.title.replace(/^File:/i, '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' ');
            const pageUrl = `https://commons.wikimedia.org/wiki/${encodeURIComponent(h.title.replace(/ /g, '_'))}`;
            const isXc = /XC\d+/i.test(cleanTitle);
            return `
              <div class="xc-rec-card">
                <div class="xc-rec-head">
                  <div class="xc-rec-title">${NS.escapeHtml(cleanTitle)}</div>
                  <span class="xc-q-badge qa">${isXc ? 'XC · CC' : 'CC Audio'}</span>
                </div>
                <div class="xc-rec-meta">Wikimedia Commons · Áudio real pronto para 3D</div>
                <div class="species-card-actions">
                  <button class="btn active" data-commons-file="${NS.escapeHtml(h.title)}" data-commons-label="${NS.escapeHtml(cleanTitle)}" style="padding:4px 9px; font-size:10px;">▶ Tocar no 3D</button>
                  <a class="btn" href="${NS.escapeHtml(pageUrl)}" target="_blank" rel="noopener" style="padding:4px 8px; font-size:10px; text-decoration:none;">Detalhes ↗</a>
                </div>
              </div>
            `;
          })
          .join('');

        els.xcResults.querySelectorAll('[data-commons-file]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const fileTitle = btn.dataset.commonsFile;
            const label = btn.dataset.commonsLabel;
            hooks.showToast('Carregando áudio real...');
            try {
              const resolved = await NS.resolveCommonsAudioUrl(fileTitle);
              if (!resolved || !resolved.primaryUrl) {
                throw new Error('URL de áudio indisponível');
              }
              hooks.onPlayRemoteAudio(resolved.primaryUrl, label, 'Gravação real · Wikimedia Commons (CC)', {
                fallbackUrl: resolved.fallbackUrl !== resolved.primaryUrl ? resolved.fallbackUrl : null,
                badgeLabel: 'CANTO REAL (CC)',
              });
            } catch (err) {
              hooks.showToast(`Não foi possível carregar este áudio (${err.message}).`);
            }
          });
        });
      } catch (err) {
        els.xcStatus.className = 'xc-status err';
        els.xcStatus.textContent = `Erro na busca online (${err.message}). Verifique sua conexão.`;
      }
    }

    // Mode 2: Xeno-canto API v3 (supports species name, scientific name, or direct XC ID / URL!)
    async function searchXenoCanto(rawQuery) {
      const apiKey = els.xcApiKeyInput.value.trim();
      const proxyPrefix = els.xcProxyInput ? els.xcProxyInput.value.trim() : '';

      if (!apiKey) {
        els.xcStatus.className = 'xc-status err';
        els.xcStatus.textContent =
          'Para a API Xeno-canto v3, cole sua chave gratuita acima — ou use "Busca Livre (Sem Chave)".';
        return;
      }

      // Parse pasted Xeno-canto URL or XC ID (e.g. https://xeno-canto.org/142580 or XC142580)
      const xcIdMatch = rawQuery.match(/(?:xeno-canto\.org\/|XC)(\d+)/i);
      const tags = [];
      if (xcIdMatch) {
        tags.push(`nr:${xcIdMatch[1]}`);
      } else {
        tags.push('grp:"birds"');
        if (rawQuery.includes(':')) {
          tags.push(rawQuery);
        } else {
          const parts = rawQuery.split(/\s+/);
          if (parts.length >= 2) {
            tags.push(`sp:"${parts[0]} ${parts[1]}"`);
          } else {
            tags.push(`"${rawQuery}"`);
          }
        }
        if (xcOnlyBrazil) tags.push('cnt:"Brazil"');
        if (xcOnlyAB) tags.push('q:">C"');
      }

      const qStr = tags.join(' ');
      const url = `https://xeno-canto.org/api/3/recordings?query=${encodeURIComponent(qStr)}&key=${encodeURIComponent(apiKey)}`;

      els.xcStatus.className = 'xc-status';
      els.xcStatus.textContent = 'Consultando API Xeno-canto v3...';
      els.xcResults.innerHTML = '';

      try {
        const resp = await fetch(url);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        if (data.error) throw new Error(data.message || data.error);

        const recs = Array.isArray(data.recordings) ? data.recordings.slice(0, 12) : [];
        if (recs.length === 0) {
          els.xcStatus.textContent =
            'Nenhuma gravação encontrada com esses filtros. Tente desativar "Qualidade A/B" ou usar o nome científico.';
          return;
        }

        els.xcStatus.textContent = `${data.numRecordings || recs.length} gravações no Xeno-canto (mostrando ${recs.length}).`;
        els.xcResults.innerHTML = recs
          .map((r) => {
            const sci = `${r.gen || ''} ${r.sp || ''}`.trim();
            const q = (r.q || '?').toUpperCase();
            const qClass = q === 'A' || q === 'B' ? 'qa' : '';
            const recUrl = `https://xeno-canto.org/${encodeURIComponent(String(r.id || ''))}`;
            const rawFileUrl = r.file && r.file.startsWith('http') ? r.file : r.file ? `https:${r.file}` : '';
            const playUrl = rawFileUrl && proxyPrefix ? `${proxyPrefix}${encodeURIComponent(rawFileUrl)}` : rawFileUrl;
            const loc = [r.loc, r.cnt].filter(Boolean).join(', ');
            const title = r.en || sci || `XC${r.id}`;
            return `
              <div class="xc-rec-card">
                <div class="xc-rec-head">
                  <div class="xc-rec-title">${NS.escapeHtml(title)}</div>
                  <span class="xc-q-badge ${qClass}">Q:${NS.escapeHtml(q)}</span>
                </div>
                <div class="xc-rec-meta">${NS.escapeHtml(sci)} · ${NS.escapeHtml(r.type || 'vocalização')} · ${NS.escapeHtml(r.length || '—')} · ${NS.escapeHtml(loc)}</div>
                <div class="xc-rec-meta">Gravador: ${NS.escapeHtml(r.rec || '—')} · ID: XC${NS.escapeHtml(r.id)}</div>
                <div class="species-card-actions">
                  ${playUrl ? `<button class="btn active" data-xc-play="${NS.escapeHtml(playUrl)}" data-xc-title="${NS.escapeHtml(title)}" data-xc-sci="${NS.escapeHtml(sci)}" style="padding:4px 9px; font-size:10px;">▶ Tocar no 3D</button>` : ''}
                  <a class="btn" href="${NS.escapeHtml(recUrl)}" target="_blank" rel="noopener" style="padding:4px 8px; font-size:10px; text-decoration:none;">Abrir XC${NS.escapeHtml(r.id)} ↗</a>
                </div>
              </div>
            `;
          })
          .join('');

        els.xcResults.querySelectorAll('[data-xc-play]').forEach((btn) => {
          btn.addEventListener('click', () => {
            hooks.onPlayRemoteAudio(
              btn.dataset.xcPlay,
              btn.dataset.xcTitle,
              `${btn.dataset.xcSci} · Xeno-canto API v3`,
              { badgeLabel: 'XENO-CANTO AO VIVO' }
            );
          });
        });
      } catch (err) {
        els.xcStatus.className = 'xc-status err';
        els.xcStatus.textContent = `Não foi possível consultar (${err.message}). Verifique a chave ou tente a Busca Livre.`;
      }
    }

    function runSearch(customQuery, forceMode) {
      if (forceMode) setSourceMode(forceMode);
      const q = (customQuery !== undefined ? customQuery : els.xcQueryInput.value).trim();
      if (customQuery !== undefined) els.xcQueryInput.value = q;
      if (!q) {
        els.xcStatus.className = 'xc-status err';
        els.xcStatus.textContent = 'Digite uma espécie ou nome científico (ex.: Turdus rufiventris).';
        return;
      }
      if (sourceMode === 'commons') {
        searchCommonsAudio(q);
      } else {
        searchXenoCanto(q);
      }
    }

    els.xcSearchBtn.addEventListener('click', () => runSearch());
    els.xcQueryInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') runSearch();
    });

    return {
      runSearch,
      setSourceMode,
    };
  }

  NS.createOnlineBirdSearch = createOnlineBirdSearch;
})();
