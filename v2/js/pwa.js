(() => {
  const NS = (window.BioSound = window.BioSound || {});

  function initPWA(installBtn, showToast) {
    let deferredPrompt = null;

    // Register Service Worker on HTTPS or localhost (skipped on file://)
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }

    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isStandalone =
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;

    if (isIos && !isStandalone && installBtn) {
      installBtn.style.display = 'inline-flex';
      installBtn.textContent = 'Add à Tela';
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      if (installBtn && !isStandalone) {
        installBtn.style.display = 'inline-flex';
        installBtn.textContent = 'Instalar App';
      }
    });

    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      if (installBtn) installBtn.style.display = 'none';
      if (showToast) showToast('BioSound 3D instalado na tela inicial!');
    });

    if (installBtn) {
      installBtn.addEventListener('click', async () => {
        if (deferredPrompt) {
          deferredPrompt.prompt();
          try {
            const choice = await deferredPrompt.userChoice;
            if (choice && choice.outcome === 'accepted') {
              installBtn.style.display = 'none';
            }
          } catch (_) {}
          deferredPrompt = null;
        } else if (isIos) {
          if (showToast) {
            showToast('No Safari: toque em Compartilhar (↑) e depois em "Adicionar à Tela de Início".');
          }
        }
      });
    }
  }

  NS.initPWA = initPWA;
})();
