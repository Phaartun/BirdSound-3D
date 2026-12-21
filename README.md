# BioSound 3D — Visualizador Bioacústico de Cantos de Aves

Aplicativo web interativo (**PWA instalável no celular**) para visualização **3D** e **espectral** em tempo real de cantos de aves, captura de áudio em campo com redução de ruídos inteligente, catálogo global aberto, reconhecimento automático das espécies prováveis e diário de campo com mapa interativo.

## Abrir o aplicativo online
- **[Abrir BioSound 3D v2.6 PRO (Recomendado · PWA + Catálogo Global + Mapa + 3D)](https://phaartun.github.io/BirdSound-3D/v2/)**
- **[Jogar BioSound Games (BioQuiz 3D & Detetive Bioacústico)](https://phaartun.github.io/BioSound-Games/)**
- [Abrir Laboratório BirdNET (Testes isolados via API / TFLite)](https://phaartun.github.io/BirdSound-3D/v2/birdnet-test.html)
- [Abrir BioSound 3D v1 (Versão original em arquivo único)](https://phaartun.github.io/BirdSound-3D/)

## Principais Recursos Atuais (`v2.6 PRO`)
- **Visualizador 3D & Análise Espectral 2D**: 3 geometrias 3D (**Espiral**, **Anel 360°**, **Onda 3D**), anéis de frequência, espectrograma 2D em cascata com **curva FFT** e marcador de pico na faixa inferior dedicada, além de exportação em PNG.
- **Catálogo Global + Offline Seletivo**: 20 espécies nativas (brasileiras e globais) com síntese bioacústica offline, acervo aberto **Xeno-canto CC (Sem Chave)**, catálogo taxonômico **11.000+ Aves** (iNaturalist) com filtro anti-voz, opção **▶ Só Ouvir** vs **⬇ Salvar Offline** (IndexedDB), favoritos, criação de novas espécies e **📊 Mapa Sonoro** individual.
- **Captura de Campo Limpa**: **Redução de Ruídos** unificada (corta-vento 24 dB/oitava + passa-baixa + Noise Gate suave de 680 ms) e chave exclusiva **Filtrar Voz Humana**.
- **Reconhecimento Automático (Top 3) + WhatsApp MP4**: analisa gravações ao vivo ou arquivos (`.mp4`, `.opus`, `.m4a`, `.wav`, `.mp3`, `.ogg`), sugere as 3 aves mais prováveis e oferece análise opcional por **IA Gemini Áudio**.
- **Diário de Campo & Mapa Interativo**: mapa escuro **OpenStreetMap** sem chave de API, GPS, pinos coloridos por frequência e exportação em **CSV**.
- **5 Idiomas & PWA**: seletor instantâneo (**🇧🇷 PT**, **🇺🇸 EN**, **🇪🇸 ES**, **🇫🇷 FR**, **🇨🇳 中文**) e atualização automática em segundo plano via Service Worker.

## Como instalar no celular (PWA)
- **Android (Chrome / Edge)**: abra [https://phaartun.github.io/BirdSound-3D/v2/](https://phaartun.github.io/BirdSound-3D/v2/) no navegador e toque em **Instalar App** (no topo da tela ou no menu → *Instalar aplicativo*).
- **iPhone / iPad (Safari)**: abra o link no Safari, toque em **Compartilhar** e selecione **Adicionar à Tela de Início**.

## Histórico Completo de Versões (clique para expandir)

<details>
<summary><strong>v2.6 PRO — Paletas Científicas (Inferno/Viridis), Cascata 3D e Curva FFT Inferior</strong></summary>

- **3 paletas científicas no Espectrograma 2D**: *Neon*, *Inferno Lab* e *Viridis*, com grade calibrada (`1k`, `3k`, `6k`), marcador de pico na lateral direita e **curva FFT preenchida em gradiente na faixa inferior**.
- **BioSound 3D Pro**: piso espacial calibrado em 3D, feixes luminosos duplos e **4º modo `Cascata 3D`** (terreno acústico tridimensional).

</details>

<details>
<summary><strong>v2.5 / v2.5.1 — Catálogo Global (11.000+ Aves), BirdNET Lab e Espectrograma Limpo</strong></summary>

- **Catálogo Global de 11.000+ Aves** via API aberta do iNaturalist (nomes no idioma selecionado + busca automática de cantos reais).
- **Filtro anti-voz humana** na busca do acervo global (bloqueia artigos narrados da Wikipédia e pronúncias humanas).
- **Laboratório BirdNET isolado (`birdnet-test.html`)** para testar identificação via API BirdNET-Analyzer e inferência offline TensorFlow.js/TFLite WASM.
- **Espectrograma 2D aprimorado**: curva FFT e marcador de pico movidos para a faixa preta inferior, sem sobrepor as linhas do canto.

</details>

<details>
<summary><strong>v2.4 — Modos 3D, Curva FFT ao Vivo e Mapa Sonoro por Espécie</strong></summary>

- **3 modos de geometria 3D**: *Espiral*, *Anel 360°* e *Onda 3D*, com anéis de altitude por frequência e halo harmônico na nota ativa.
- **Curva FFT em tempo real** e linhas de referência (1, 3 e 6 kHz) no espectrograma 2D.
- **📊 Mapa Sonoro característico** em cada espécie e filtro limpo no feed automático *Global (XC)*.

</details>

<details>
<summary><strong>v2.3 — Biblioteca Dinâmica, Offline Seletivo e 5 Idiomas</strong></summary>

- Banco nativo ampliado para **20 espécies** (16 brasileiras + 4 globais) com síntese bioacústica dedicada.
- Separação entre **▶ Só Ouvir** (streaming) e **⬇ Salvar Offline** (IndexedDB com tamanho em KB/MB e botão para apagar), além de **★ Favoritas** e **+ Nova Espécie** com contador dinâmico.
- Seletor multilíngue no topo (**PT, EN, ES, FR, 中文**).

</details>

<details>
<summary><strong>v2.2 / v2.2.1 / v2.2.2 — Noise Gate Suavizado, Voz Humana e Mapa OpenStreetMap</strong></summary>

- **Redução de Ruídos unificada** com Noise Gate suavizado (**680 ms** de sustentação, ataque de 6 ms e piso gentil de -13 dB) para não cortar sílabas suaves.
- Chave exclusiva **Filtrar Voz Humana** e suporte direto a áudios `.mp4` / `.opus` do WhatsApp.
- **Diário de Campo + Mapa Interativo** em modo escuro usando **OpenStreetMap** sem chave de API, GPS e exportação CSV.
- **Service Worker `network-first`** para atualizações automáticas no celular.

</details>

<details>
<summary><strong>v2.0 / v2.1 — Arquitetura Modular, PWA, Logo Exclusiva e Reconhecimento Top 3</strong></summary>

- Separação em módulos JavaScript limpos dentro de `/v2` com funcionamento offline via `file://` e HTTPS.
- Logo exclusiva, manifesto PWA, ícones `192×192` e `512×512`, integração Wikimedia Commons (CC) / Xeno-canto e painel de **Reconhecimento Automático Top 3**.

</details>

<details>
<summary><strong>v1.0 — Versão Original Corrigida (Arquivo Único)</strong></summary>

- Correção de codificação HTML no `index.html` original, ajuste do relógio de sessão ao trocar de modo, otimização de fonte no Canvas 3D e proteção contra XSS.

</details>

<details>
<summary><strong>Estrutura modular (/v2) — clique para ver os arquivos</strong></summary>

```text
v2/
├── index.html             # Estrutura HTML semântica e metadados PWA
├── birdnet-test.html      # Laboratório isolado BirdNET (API + TFLite WASM)
├── manifest.json          # Manifesto de aplicativo instalável (PWA)
├── sw.js                  # Service Worker (network-first + offline)
├── icons/                 # Logo exclusiva em SVG, 192×192 e 512×512 PNG
├── css/
│   └── styles.css         # Interface escura, HUD de telemetria, mapa e espectrograma 2D
└── js/
    ├── i18n.js            # Tradução instantânea em 5 idiomas (PT, EN, ES, FR, 中文)
    ├── species-db.js      # Catálogo nativo (20 espécies), customizadas e cache offline (IndexedDB)
    ├── bird-synth.js      # Sintetizador bioacústico multi-harmônico offline
    ├── bird-identifier.js # Reconhecimento automático Top 3 (offline + IA Gemini Áudio opcional)
    ├── field-diary.js     # Mapa interativo (OpenStreetMap escuro + GPS) e diário CSV
    ├── audio-engine.js    # Web Audio API (Mic + Redução de Ruídos + Noise Gate 680 ms + Voz + FFT)
    ├── spectrogram-2d.js  # Espectrograma 2D em cascata + faixa FFT inferior
    ├── renderer-3d.js     # Projeção 3D (Espiral, Anel 360°, Onda 3D), câmera orbital e PNG
    ├── xenocanto.js       # Acervo Global CC, 11.000+ Aves (iNaturalist) e Xeno-canto API v3
    ├── pwa.js             # Registro do Service Worker e botão Instalar App
    └── main.js            # Orquestração da interface e loop principal
```

</details>

## Créditos & Fontes Abertas
- **Áudio**: gravações reais sob licenças Creative Commons via Wikimedia Commons e integração com o [Xeno-canto](https://xeno-canto.org).
- **Taxonomia Global**: catálogo de espécies de aves via [iNaturalist](https://www.inaturalist.org).
- **Mapas**: dados cartográficos © [OpenStreetMap](https://www.openstreetmap.org/copyright).

## Colaboradores & Contribuidores
- **Idealização, Direção & Testes de Campo**: [@Phaartun](https://github.com/Phaartun)
- **Desenvolvimento Assistido por IA**: **Antigravity (Google DeepMind)** com modelos **Gemini** (arquitetura modular, motor DSP bioacústico, análise espectral, PWA, mapa, i18n e validação ao vivo) + **Nano Banana** (criação da logo exclusiva do BioSound 3D)
