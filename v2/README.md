# BioSound 3D — Visualizador Bioacústico de Cantos de Aves (v2 Modular + PWA)

Visualizador 3D interativo de bioacústica para cantos de aves brasileiras com **sons reais** (Creative Commons / Wikimedia Commons & Xeno-canto), **síntese bioacústica offline** dedicada para cada espécie, **gravação ao vivo pelo microfone** em campo, **filtros espectrais passa-faixa**, **espectrograma 2D em tempo real** e suporte completo a **PWA** (instalável no celular Android e iOS).

## Abrir o aplicativo online
- **Versão 2 (Modular + Sons Reais + Espectrograma 2D + PWA)**: https://phaartun.github.io/BirdSound-3D/v2/
- **Versão 1 (Original corrigida)**: https://phaartun.github.io/BirdSound-3D/

## Estrutura em compartimentos (módulos)
```text
BirdSound-3D-v2/
├── index.html             # Estrutura HTML semântica e metadados PWA
├── manifest.json          # Manifesto de aplicativo instalável (PWA)
├── sw.js                  # Service Worker para funcionamento offline em campo
├── icons/
│   ├── icon.svg           # Ícone vetorial
│   ├── icon-192.png       # Ícone PWA 192×192
│   └── icon-512.png       # Ícone PWA 512×512
├── css/
│   └── styles.css         # Interface escura, HUD de telemetria e espectrograma 2D
└── js/
    ├── species-db.js      # Banco das 8 espécies brasileiras + resolvedor de áudio real (MP3/Ogg CORS)
    ├── bird-synth.js      # Sintetizador bioacústico multi-harmônico para todas as 8 espécies
    ├── bird-identifier.js # Reconhecimento automático pós-gravação (Top 3 offline + IA Gemini Áudio)
    ├── audio-engine.js    # Web Audio API (Mic + ganho + corta-vento 24dB + compressor + FFT + IndexedDB)
    ├── spectrogram-2d.js  # Espectrograma 2D em cascata em tempo real (300 Hz – 10 kHz)
    ├── renderer-3d.js     # Projeção 3D interativa, câmera orbital e exportação PNG
    ├── xenocanto.js       # Busca Livre (Wikimedia CC sem chave) + API Xeno-canto v3 + Proxy CORS
    ├── pwa.js             # Registro do Service Worker e botão Instalar App
    └── main.js            # Orquestração da interface e loop principal
```

## Como instalar no celular (PWA)
- **Android (Chrome / Edge)**: abra o link no navegador e toque em **Instalar App** (no topo do BioSound 3D ou no menu do navegador → *Instalar aplicativo*).
- **iPhone / iPad (Safari)**: abra o link no Safari, toque em **Compartilhar** e selecione **Adicionar à Tela de Início**.

## Créditos de áudio
Gravações reais reproduzidas diretamente via Wikimedia Commons (licenças Creative Commons, incluindo registros brasileiros de Eurico Zimbres e registros Xeno-canto como `XC142580`) e integração opcional com a API pública do [Xeno-canto](https://xeno-canto.org).
