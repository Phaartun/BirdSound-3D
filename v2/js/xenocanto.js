(() => {
  const NS = (window.BioSound = window.BioSound || {});

  function createOnlineBirdSearch(els, hooks) {
    let sourceMode = 'commons'; // 'commons' (no API key, CORS-friendly CC audio) | 'xc' (Xeno-canto API v3)
    let xcOnlyBrazil = true;
    let xcOnlyAB = true;

    // Open Global Feed state (zero typing required!)
    let openFeedFilter = 'global_xc'; // 'global_xc' | 'brazil' | 'songs'
    let openFeedOffset = 0;
    let openFeedLoadedOnce = false;
    let openFeedLoading = false;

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

    function isRealBirdAudioTitle(title) {
      const t = String(title || '');
      // Exclude spoken Wikipedia articles, Lingua Libre human pronunciations, and non-bird clips
      if (/^File:(En|Nl|De|Fr|Es|Pt|It|Ru|Pl|Sv|Ja|Zh|Uk|Ar|LL-Q\d+)-/i.test(t)) return false;
      if (/\b(spoken|pronunciation|wikipedia|audiobook|interview|speech)\b/i.test(t)) return false;
      return true;
    }

    function parseSpeciesFromTitle(cleanTitle) {
      // Extract clean bird name & scientific guess from Wikimedia / XC filenames
      const withoutXc = cleanTitle.replace(/\bXC\d+\b/gi, '').replace(/\([^)]*\)/g, '').trim();
      const parts = withoutXc.split(/\s*-\s*/);
      const sciMatch = withoutXc.match(/\b([A-Z][a-z]+ [a-z]{3,})\b/);
      const name = parts[0] && parts[0].length > 2 ? parts[0].trim() : cleanTitle;
      const sci = sciMatch ? sciMatch[1] : name;
      return { name, sci };
    }

    function wireCommonsCardActions(containerEl) {
      containerEl.querySelectorAll('[data-commons-play]').forEach((btn) => {
        if (btn.dataset.wired) return;
        btn.dataset.wired = '1';
        btn.addEventListener('click', async () => {
          const fileTitle = btn.dataset.commonsPlay;
          const label = btn.dataset.commonsLabel;
          hooks.showToast(`Só ouvindo online: ${label}...`);
          try {
            const resolved = await NS.resolveCommonsAudioUrl(fileTitle);
            if (!resolved || !resolved.primaryUrl) throw new Error('URL de áudio indisponível');
            hooks.onPlayRemoteAudio(resolved.primaryUrl, label, 'Streaming Online · Wikimedia / Xeno-canto CC', {
              fallbackUrl: resolved.fallbackUrl !== resolved.primaryUrl ? resolved.fallbackUrl : null,
              badgeLabel: 'CANTO REAL (CC)',
            });
          } catch (err) {
            hooks.showToast(`Não foi possível carregar este áudio (${err.message}).`);
          }
        });
      });

      containerEl.querySelectorAll('[data-commons-offline]').forEach((btn) => {
        if (btn.dataset.wired) return;
        btn.dataset.wired = '1';
        btn.addEventListener('click', async () => {
          const fileTitle = btn.dataset.commonsOffline;
          const label = btn.dataset.commonsLabel;
          if (!NS.offlineAudio || !NS.addCustomSpecies) return;

          btn.disabled = true;
          const prevText = btn.textContent;
          btn.textContent = 'Baixando...';
          try {
            const resolved = await NS.resolveCommonsAudioUrl(fileTitle);
            if (!resolved || !resolved.primaryUrl) throw new Error('URL indisponível');
            const parsed = parseSpeciesFromTitle(label);
            const sp = NS.addCustomSpecies({
              name: parsed.name,
              sci: parsed.sci,
              commonsFile: fileTitle,
              audioCredit: 'Xeno-canto / Wikimedia CC',
            });
            const rec = await NS.offlineAudio.saveFromUrl(`sp:${sp.id}`, resolved.primaryUrl, {
              title: sp.name,
              sci: sp.sci,
              credit: 'Salvo Offline (CC)',
            });
            btn.textContent = `✓ Offline (${NS.formatBytes(rec.sizeBytes)})`;
            btn.classList.add('on');
            hooks.showToast(`${sp.name} salva offline (${NS.formatBytes(rec.sizeBytes)})!`);
            if (hooks.onLibraryChanged) hooks.onLibraryChanged();
          } catch (err) {
            btn.textContent = prevText;
            btn.disabled = false;
            hooks.showToast(`Erro ao salvar offline: ${err.message}`);
          }
        });
      });

      containerEl.querySelectorAll('[data-commons-add]').forEach((btn) => {
        if (btn.dataset.wired) return;
        btn.dataset.wired = '1';
        btn.addEventListener('click', () => {
          const fileTitle = btn.dataset.commonsAdd;
          const label = btn.dataset.commonsLabel;
          if (!NS.addCustomSpecies) return;
          const parsed = parseSpeciesFromTitle(label);
          const sp = NS.addCustomSpecies({
            name: parsed.name,
            sci: parsed.sci,
            commonsFile: fileTitle,
            audioCredit: 'Xeno-canto / Wikimedia CC',
          });
          btn.textContent = '✓ Na Lista';
          btn.disabled = true;
          hooks.showToast(`${sp.name} adicionada à sua biblioteca!`);
          if (hooks.onLibraryChanged) hooks.onLibraryChanged();
        });
      });
    }

    function buildCommonsCardsHtml(hits) {
      return hits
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
                <button class="btn active" data-commons-play="${NS.escapeHtml(h.title)}" data-commons-label="${NS.escapeHtml(cleanTitle)}" style="padding:4px 8px; font-size:10px;">▶ Só Ouvir</button>
                <button class="btn" data-commons-offline="${NS.escapeHtml(h.title)}" data-commons-label="${NS.escapeHtml(cleanTitle)}" style="padding:4px 8px; font-size:10px;">⬇ Salvar Offline</button>
                <button class="btn" data-commons-add="${NS.escapeHtml(h.title)}" data-commons-label="${NS.escapeHtml(cleanTitle)}" style="padding:4px 8px; font-size:10px;">+ Minha Lista</button>
                <a class="btn" href="${NS.escapeHtml(pageUrl)}" target="_blank" rel="noopener" style="padding:4px 7px; font-size:10px; text-decoration:none;">↗</a>
              </div>
            </div>
          `;
        })
        .join('');
    }

    // Mode 1: Free Wikimedia Commons Audio Search (Zero API key, full CORS support, includes CC Xeno-canto recordings!)
    async function searchCommonsAudio(rawQuery) {
      els.xcStatus.className = 'xc-status';
      els.xcStatus.textContent = 'Buscando gravações reais (Wikimedia Commons / Xeno-canto CC)...';
      els.xcResults.innerHTML = '';

      try {
        const searchUrl =
          'https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6' +
          `&srsearch=${encodeURIComponent(`${rawQuery} filetype:audio`)}` +
          '&srlimit=12&format=json&origin=*';

        const resp = await fetch(searchUrl);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        const rawHits = (data && data.query && data.query.search) || [];
        const hits = rawHits.filter((h) => isRealBirdAudioTitle(h.title));
        if (hits.length === 0) {
          els.xcStatus.textContent =
            'Nenhum áudio encontrado na Busca Livre. Tente o nome científico (ex.: Turdus rufiventris) ou a aba Xeno-canto API v3.';
          return;
        }

        els.xcStatus.textContent = `${hits.length} gravações reais encontradas (escolha Só Ouvir ou Salvar Offline).`;
        els.xcResults.innerHTML = buildCommonsCardsHtml(hits);
        wireCommonsCardActions(els.xcResults);
      } catch (err) {
        els.xcStatus.className = 'xc-status err';
        els.xcStatus.textContent = `Erro na busca online (${err.message}). Verifique sua conexão.`;
      }
    }

    // Open Global Auto-Browse Catalog (Zero typing required!)
    let taxaPage = 1;

    async function loadOpenCatalog(reset = false) {
      if (!els.xcOpenFeed || openFeedLoading) return;
      openFeedLoading = true;
      if (reset) {
        openFeedOffset = 0;
        taxaPage = 1;
        els.xcOpenFeed.innerHTML = '';
      }
      if (els.xcOpenStatus) {
        els.xcOpenStatus.textContent =
          openFeedFilter === 'all_taxa'
            ? 'Consultando catálogo global de aves (11.000+ espécies)...'
            : 'Carregando gravações reais do acervo global...';
      }
      if (els.xcLoadMoreBtn) {
        els.xcLoadMoreBtn.disabled = true;
      }

      if (openFeedFilter === 'all_taxa') {
        try {
          const lang = NS.i18n ? NS.i18n.getLang() : 'pt';
          const localeMap = { pt: 'pt-BR', en: 'en', es: 'es', fr: 'fr', zh: 'zh-CN' };
          const locale = localeMap[lang] || 'pt-BR';
          const url =
            `https://api.inaturalist.org/v1/taxa?taxon_id=3&rank=species&order_by=observations_count` +
            `&locale=${encodeURIComponent(locale)}&per_page=20&page=${taxaPage}`;
          const resp = await fetch(url);
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
          const data = await resp.json();
          const results = Array.isArray(data.results) ? data.results : [];
          const totalResults = data.total_results || 11000;

          if (results.length === 0) {
            if (els.xcOpenStatus) els.xcOpenStatus.textContent = 'Fim da lista de espécies.';
          } else {
            taxaPage += 1;
            openFeedOffset += results.length;
            openFeedLoadedOnce = true;
            const html = results
              .map((t) => {
                const common = t.preferred_common_name || t.name;
                const sci = t.name;
                const obs = (t.observations_count || 0).toLocaleString();
                const xcUrl = `https://xeno-canto.org/explore?query=${encodeURIComponent(sci)}`;
                return `
                  <div class="xc-rec-card">
                    <div class="xc-rec-head">
                      <div class="xc-rec-title">${NS.escapeHtml(common)}</div>
                      <span class="xc-q-badge qa">AVE · ${NS.escapeHtml(obs)} obs</span>
                    </div>
                    <div class="xc-rec-meta">${NS.escapeHtml(sci)} · Catálogo Global Aves</div>
                    <div class="species-card-actions">
                      <button class="btn active" data-taxa-play="${NS.escapeHtml(sci)}" data-taxa-name="${NS.escapeHtml(common)}" style="padding:4px 8px; font-size:10px;">▶ Ouvir Canto</button>
                      <button class="btn" data-taxa-search="${NS.escapeHtml(sci)}" style="padding:4px 8px; font-size:10px;">🔍 Gravações</button>
                      <button class="btn" data-taxa-add="${NS.escapeHtml(sci)}" data-taxa-name="${NS.escapeHtml(common)}" style="padding:4px 8px; font-size:10px;">+ Minha Lista</button>
                      <a class="btn" href="${NS.escapeHtml(xcUrl)}" target="_blank" rel="noopener" style="padding:4px 7px; font-size:10px; text-decoration:none;">XC ↗</a>
                    </div>
                  </div>
                `;
              })
              .join('');
            els.xcOpenFeed.insertAdjacentHTML('beforeend', html);

            els.xcOpenFeed.querySelectorAll('[data-taxa-play]').forEach((btn) => {
              if (btn.dataset.wired) return;
              btn.dataset.wired = '1';
              btn.addEventListener('click', async () => {
                const sci = btn.dataset.taxaPlay;
                const name = btn.dataset.taxaName;
                hooks.showToast(`Buscando áudio real de ${name}...`);
                try {
                  const sUrl =
                    'https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6' +
                    `&srsearch=${encodeURIComponent(`${sci} filetype:audio`)}&srlimit=10&format=json&origin=*`;
                  const r = await fetch(sUrl);
                  const d = await r.json();
                  const raw = (d && d.query && d.query.search) || [];
                  const birdHits = raw.filter((h) => isRealBirdAudioTitle(h.title));
                  // Prefer Xeno-canto (XC) or explicit song/call recordings
                  const hit =
                    birdHits.find((h) => /\bXC\d{3,}\b|song|call|canto|sound/i.test(h.title)) || birdHits[0];
                  if (!hit) throw new Error('Sem canto real disponível no Commons para esta ave (tente XC ↗)');
                  const resolved = await NS.resolveCommonsAudioUrl(hit.title);
                  if (!resolved || !resolved.primaryUrl) throw new Error('URL indisponível');
                  hooks.onPlayRemoteAudio(resolved.primaryUrl, `${name} (${sci})`, 'Acervo Global CC (Canto Real)', {
                    fallbackUrl: resolved.fallbackUrl !== resolved.primaryUrl ? resolved.fallbackUrl : null,
                    badgeLabel: 'CANTO REAL (CC)',
                  });
                } catch (err) {
                  hooks.showToast(err.message);
                }
              });
            });

            els.xcOpenFeed.querySelectorAll('[data-taxa-search]').forEach((btn) => {
              if (btn.dataset.wired) return;
              btn.dataset.wired = '1';
              btn.addEventListener('click', () => runSearch(btn.dataset.taxaSearch, 'commons'));
            });

            els.xcOpenFeed.querySelectorAll('[data-taxa-add]').forEach((btn) => {
              if (btn.dataset.wired) return;
              btn.dataset.wired = '1';
              btn.addEventListener('click', () => {
                if (!NS.addCustomSpecies) return;
                const sp = NS.addCustomSpecies({
                  name: btn.dataset.taxaName,
                  sci: btn.dataset.taxaAdd,
                  audioCredit: 'Catálogo Global Aves',
                });
                btn.textContent = '✓ Na Lista';
                btn.disabled = true;
                hooks.showToast(`${sp.name} adicionada à sua biblioteca!`);
                if (hooks.onLibraryChanged) hooks.onLibraryChanged();
              });
            });

            if (els.xcOpenStatus) {
              els.xcOpenStatus.textContent = `Mostrando ${openFeedOffset} de ~${totalResults.toLocaleString()} espécies registradas no mundo.`;
            }
          }
        } catch (err) {
          if (els.xcOpenStatus) {
            els.xcOpenStatus.textContent = `Catálogo global indisponível (${err.message}).`;
          }
        } finally {
          openFeedLoading = false;
          if (els.xcLoadMoreBtn) els.xcLoadMoreBtn.disabled = false;
        }
        return;
      }

      const queryMap = {
        global_xc: 'XC filetype:audio',
        brazil: 'Brazil bird filetype:audio',
        songs: 'bird song filetype:audio',
      };
      const srsearch = queryMap[openFeedFilter] || queryMap.global_xc;

      try {
        const url =
          'https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6' +
          `&srsearch=${encodeURIComponent(srsearch)}` +
          `&srlimit=15&sroffset=${openFeedOffset}&format=json&origin=*`;
        const resp = await fetch(url);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        const rawHits = (data && data.query && data.query.search) || [];
        const totalHits = data && data.query && data.query.searchinfo ? data.query.searchinfo.totalhits : null;
        const hits =
          openFeedFilter === 'global_xc'
            ? rawHits.filter((h) => /\bXC\d{3,}\b/i.test(h.title) && isRealBirdAudioTitle(h.title))
            : rawHits.filter((h) => isRealBirdAudioTitle(h.title));

        if (rawHits.length === 0) {
          if (els.xcOpenStatus) {
            els.xcOpenStatus.textContent = 'Fim do acervo para este filtro.';
          }
        } else {
          openFeedOffset += rawHits.length;
          openFeedLoadedOnce = true;
          if (hits.length > 0) {
            els.xcOpenFeed.insertAdjacentHTML('beforeend', buildCommonsCardsHtml(hits));
            wireCommonsCardActions(els.xcOpenFeed);
          } else if (openFeedOffset < 100) {
            openFeedLoading = false;
            return loadOpenCatalog(false);
          }
          if (els.xcOpenStatus) {
            const totalLabel = totalHits ? ` de ${totalHits.toLocaleString()} gravações` : '';
            els.xcOpenStatus.textContent = `Acervo ativo (${openFeedOffset}${totalLabel} consultadas — toque em Só Ouvir ou Salvar Offline).`;
          }
        }
      } catch (err) {
        if (els.xcOpenStatus) {
          els.xcOpenStatus.textContent = `Acervo online indisponível (${err.message}). Use suas espécies offline abaixo.`;
        }
      } finally {
        openFeedLoading = false;
        if (els.xcLoadMoreBtn) {
          els.xcLoadMoreBtn.disabled = false;
        }
      }
    }

    function ensureOpenCatalogLoaded() {
      if (!openFeedLoadedOnce) {
        loadOpenCatalog(true);
      }
    }

    if (els.xcLoadMoreBtn) {
      els.xcLoadMoreBtn.addEventListener('click', () => loadOpenCatalog(false));
    }

    if (els.openFeedChips) {
      els.openFeedChips.forEach((chip) => {
        chip.addEventListener('click', () => {
          openFeedFilter = chip.dataset.openFeed || 'global_xc';
          els.openFeedChips.forEach((c) => c.classList.toggle('on', c === chip));
          loadOpenCatalog(true);
        });
      });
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
                  ${playUrl ? `<button class="btn active" data-xc-play="${NS.escapeHtml(playUrl)}" data-xc-title="${NS.escapeHtml(title)}" data-xc-sci="${NS.escapeHtml(sci)}" style="padding:4px 9px; font-size:10px;">▶ Só Ouvir</button>` : ''}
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
      ensureOpenCatalogLoaded,
      loadOpenCatalog,
    };
  }

  NS.createOnlineBirdSearch = createOnlineBirdSearch;
})();
