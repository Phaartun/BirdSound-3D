# BioSound 3D — Visualizador Bioacústico de Cantos de Aves

Aplicativo web interativo (PWA instalável no celular) para visualização 3D em tempo real de cantos de aves brasileiras, captura de áudio em campo com redução de ruídos inteligente, reconhecimento automático das espécies prováveis e diário de campo com mapa interativo.

## Abrir o aplicativo online
- **[Abrir BioSound 3D v2.2 (Recomendado · PWA + Sons Reais + Mapa + Filtros)](https://phaartun.github.io/BirdSound-3D/v2/)**
- [Abrir BioSound 3D v1 (Versão original em arquivo único)](https://phaartun.github.io/BirdSound-3D/)

## Novidades da versão 2.2
- **Redução de Ruídos unificada**: combina filtro corta-vento duplo (24 dB/oitava), corte de ruídos graves de trânsito/motos, limitador suave sem "bombeamento" e **Noise Gate adaptativo (-24 dB)** que elimina o chiado contínuo ("som de cachoeira") entre um canto e outro.
- **Filtrar Voz Humana (chave exclusiva)**: isola conversas ao redor atuando nas frequências e formantes da fala (`1.05–2.05 kHz` + passa-alta `1.45 kHz`) mantendo os cantos agudos das aves limpos.
- **Reconhecimento Automático (Top 3 aves)**: ao encerrar uma gravação ao vivo ou importar áudios do celular/WhatsApp (`.mp4`, `.opus`, `.m4a`, `.wav`, `.mp3`, `.ogg`), o sistema analisa espectro, ritmo e tonalidade e lista as 3 espécies mais prováveis com botão para ouvir o canto real de cada uma e confirmar — além de opção opcional com **IA Gemini Áudio**.
- **Diário de Campo + Mapa Interativo**: aba **Mapa** com cartografia escura sem chave de API (OpenStreetMap), localização via GPS, pinos coloridos por frequência do canto, notas de campo, reprodução de áudio vinculado e exportação em **CSV**.
- **Cantos reais + síntese bioacústica offline**: biblioteca com 8 espécies brasileiras reproduzindo gravações reais (Creative Commons / Wikimedia Commons e busca no Xeno-canto) e síntese bioacústica própria quando estiver sem internet.
- **PWA instalável com logo exclusiva**: ícone dedicado e funcionamento offline via Service Worker.

## Como instalar no celular (PWA)
- **Android (Chrome / Edge)**: abra [https://phaartun.github.io/BirdSound-3D/v2/](https://phaartun.github.io/BirdSound-3D/v2/) no navegador e toque em **Instalar App** (no topo da tela ou no menu do navegador → *Instalar aplicativo*).
- **iPhone / iPad (Safari)**: abra o link no Safari, toque em **Compartilhar** e selecione **Adicionar à Tela de Início**.

## Estrutura modular (`/v2`)
```text
v2/
├── index.html             # Estrutura HTML semântica e metadados PWA
├── manifest.json          # Manifesto de aplicativo instalável (PWA)
├── sw.js                  # Service Worker (cache offline + atualização automática)
├── icons/                 # Logo exclusiva em SVG, 192×192 e 512×512 PNG
├── css/
│   └── styles.css         # Interface escura, HUD de telemetria, mapa e espectrograma 2D
└── js/
    ├── species-db.js      # Banco de espécies brasileiras + resolvedor de áudio real (MP3/Ogg CORS)
    ├── bird-synth.js      # Sintetizador bioacústico multi-harmônico offline
    ├── bird-identifier.js # Reconhecimento automático Top 3 (offline + IA Gemini Áudio opcional)
    ├── field-diary.js     # Mapa interativo (OpenStreetMap escuro + GPS) e diário de observação CSV
    ├── audio-engine.js    # Web Audio API (Mic + ganho + Redução de Ruídos + Noise Gate + Voz + FFT)
    ├── spectrogram-2d.js  # Espectrograma 2D em cascata em tempo real (300 Hz – 10 kHz)
    ├── renderer-3d.js     # Projeção 3D matemática em Canvas 2D, câmera orbital e exportação PNG
    ├── xenocanto.js       # Busca Livre (Wikimedia CC sem chave) + API Xeno-canto v3
    ├── pwa.js             # Registro do Service Worker e botão Instalar App
    └── main.js            # Orquestração da interface e loop principal
```

## Créditos
- **Áudio**: gravações reais sob licenças Creative Commons via Wikimedia Commons e integração opcional com o [Xeno-canto](https://xeno-canto.org).
- **Mapas**: dados cartográficos © [OpenStreetMap](https://www.openstreetmap.org/copyright).

## Colaboradores & Contribuidores

- **Idealização, Direção & Testes de Campo**: [@Phaartun](https://github.com/Phaartun)
- **Desenvolvimento Assistido por IA**: **Antigravity (Google DeepMind)** com modelos **Gemini** (arquitetura modular, motor DSP bioacústico, análise espectral, PWA, mapa, i18n e validação ao vivo) + **Nano Banana** (criação da logo exclusiva do BioSound 3D)
- **Apoio Técnico & APIs Abertas**: Wikimedia Commons (CC), Xeno-canto, iNaturalist (Aves) e OpenStreetMap
