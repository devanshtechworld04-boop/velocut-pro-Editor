/* ==========================================================================
   VELOCUT PRO EDITOR — Complete Client-Side Studio Engine
   • Watermark Removal via Rewarded Ad + Auto Re-Lock on Save or Exit
   • 8 Custom Fonts (1 Free + 7 Ad-Unlocked)
   • Photo Duration Stretch/Shorten (1s - 60s) + Direct Canvas Drag/Resize/Delete
   • Native Android MediaStore Gallery Export
   ========================================================================== */

const ADMOB_CONFIG = {
  appId: 'ca-app-pub-5317235020851620~9004631084',
  appOpenId: 'ca-app-pub-3940256099942544/9257395921',
  bannerId: 'ca-app-pub-3940256099942544/6300978111',
  interstitialId: 'ca-app-pub-3940256099942544/1033173712',
  rewardedId: 'ca-app-pub-3940256099942544/5224354917',
  interstitialCooldownMs: 45000
};

// Safe Local Storage
const SafeStore = {
  mem: {},
  get(k, def) {
    try { const v = localStorage.getItem(k); return v !== null ? v : def; } catch (e) { return this.mem[k] ?? def; }
  },
  set(k, v) {
    this.mem[k] = v;
    try { localStorage.setItem(k, v); } catch (e) {}
  }
};

// 1. ADMOB HYBRID MANAGER
const AdManager = {
  lastInt: 0,
  isNative() { return !!(window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob); },
  verifyOnline() {
    if (navigator.onLine === false) {
      document.getElementById('modalOfflineGate').classList.remove('hidden');
      return false;
    }
    return true;
  },
  async init() {
    if (!this.verifyOnline() || !this.isNative()) return;
    try {
      const { AdMob } = window.Capacitor.Plugins;
      await AdMob.initialize({ requestTrackingAuthorization: true });
      await AdMob.showBanner({ adId: ADMOB_CONFIG.bannerId, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0 });
      await AdMob.prepareInterstitial({ adId: ADMOB_CONFIG.appOpenId });
      await AdMob.showInterstitial();
    } catch (e) { console.warn('AdMob init:', e); }
  },
  async showInterstitial(reason = 'Studio Break') {
    if (!this.verifyOnline()) return;
    const now = Date.now();
    if (now - this.lastInt < ADMOB_CONFIG.interstitialCooldownMs) return;
    this.lastInt = now;
    if (this.isNative()) {
      try {
        const { AdMob } = window.Capacitor.Plugins;
        await AdMob.prepareInterstitial({ adId: ADMOB_CONFIG.interstitialId });
        await AdMob.showInterstitial();
        return;
      } catch (e) {}
    }
    this.openAdPopup('INTERSTITIAL AD', reason, 'Sponsor break between studio actions.', 3, null);
  },
  async showRewarded(featureName, onUnlocked) {
    if (!this.verifyOnline()) return;
    if (this.isNative()) {
      try {
        const { AdMob } = window.Capacitor.Plugins;
        await AdMob.prepareRewardVideoAd({ adId: ADMOB_CONFIG.rewardedId });
        const reward = await AdMob.showRewardVideoAd();
        if (reward && onUnlocked) onUnlocked();
        return;
      } catch (e) {
        alert('Video ad could not load right now. Please check your internet connection and try again.');
        return;
      }
    }
    this.openAdPopup('REWARDED VIDEO AD', `Unlock: ${featureName}`, 'Watch this short ad to unlock this feature for your current edit.', 5, onUnlocked);
  },
  openAdPopup(badge, title, desc, seconds, cb) {
    const modal = document.getElementById('modalAdPreview');
    document.getElementById('lblAdBadge').textContent = badge;
    document.getElementById('lblAdTitle').textContent = title;
    document.getElementById('lblAdDesc').textContent = desc;
    const cdEl = document.getElementById('lblAdCountdown');
    const btn = document.getElementById('btnAdClaim');
    modal.classList.remove('hidden');

    let left = seconds;
    cdEl.textContent = `${left}s`;
    btn.disabled = true;
    btn.textContent = `Please wait (${left}s)...`;

    const timer = setInterval(() => {
      left--;
      if (left > 0) {
        cdEl.textContent = `${left}s`;
        btn.textContent = `Please wait (${left}s)...`;
      } else {
        clearInterval(timer);
        cdEl.textContent = 'READY';
        btn.disabled = false;
        btn.textContent = cb ? '🎁 Claim & Unlock' : '✕ Close Ad';
        btn.onclick = () => { modal.classList.add('hidden'); if (cb) cb(); };
      }
    }, 1000);
  }
};

// Session Unlocks — Resets whether user saves OR exits without saving!
const sessionUnlocks = new Set();
function requireUnlock(key, label, fn) {
  if (sessionUnlocks.has(key)) { fn(); return; }
  AdManager.showRewarded(label, () => { sessionUnlocks.add(key); fn(); });
}

function resetAllLocks() {
  sessionUnlocks.clear();
  state.watermarkRemoved = false;
  state.activeLut = 'none';
  state.activeFx = 'none';
  state.transition = 'none';
  state.chroma.enabled = false;
  state.exportRes = '720';
  state.exportFps = '30';
  updateWatermarkIndicators();
}

// 2. LIBRARIES: 8 FONTS, 10 FILTERS, 8 FX, 6 TRANSITIONS, 6 BACKDROPS
const FONT_LIBRARY = [
  { id: 'Plus Jakarta Sans', label: 'Modern Sans (Free)', free: true },
  { id: 'Anton', label: 'Impact Bold 👑', free: false },
  { id: 'Cinzel', label: 'Cinema Serif 👑', free: false },
  { id: 'Pacifico', label: 'Script Brush 👑', free: false },
  { id: 'JetBrains Mono', label: 'Tech Mono 👑', free: false },
  { id: 'Oswald', label: 'Poster Tall 👑', free: false },
  { id: 'Playfair Display', label: 'Elegant Editorial 👑', free: false },
  { id: 'Ramabhadra', label: 'Telugu / Classic 👑', free: false }
];

const LUT_FILTERS = [
  { id: 'none', name: 'Original (Free)', free: true, css: 'none' },
  { id: 'vivid', name: 'Vivid HDR 👑', free: false, css: 'contrast(118%) saturate(142%) brightness(104%)' },
  { id: 'teal', name: 'Teal & Gold 👑', free: false, css: 'contrast(122%) saturate(128%) hue-rotate(-14deg)' },
  { id: 'cyber', name: 'Cyberpunk 👑', free: false, css: 'contrast(130%) saturate(160%) hue-rotate(24deg)' },
  { id: 'golden', name: 'Golden Hour 👑', free: false, css: 'sepia(28%) saturate(145%) brightness(106%)' },
  { id: 'noir', name: 'Noir B&W 👑', free: false, css: 'grayscale(100%) contrast(138%)' },
  { id: 'vintage', name: 'Vintage 70s 👑', free: false, css: 'sepia(42%) contrast(95%)' },
  { id: 'arctic', name: 'Arctic Cool 👑', free: false, css: 'hue-rotate(16deg) saturate(115%) brightness(106%)' },
  { id: 'emerald', name: 'Emerald Tone 👑', free: false, css: 'hue-rotate(48deg) saturate(125%)' },
  { id: 'highkey', name: 'High-Key Glow 👑', free: false, css: 'brightness(118%) contrast(96%)' }
];

const FX_LIST = [
  { id: 'none', name: 'None', free: true },
  { id: 'rain', name: '🌧 Rain (Free)', free: true },
  { id: 'bokeh', name: '✨ Bokeh 👑', free: false },
  { id: 'snow', name: '❄️ Snow 👑', free: false },
  { id: 'sparks', name: '🔥 Sparks 👑', free: false },
  { id: 'glitch', name: '🌈 Glitch 👑', free: false },
  { id: 'vhs', name: '📼 VHS Lines 👑', free: false },
  { id: 'neon', name: '🟩 Neon Frame 👑', free: false }
];

const TRANSITIONS = [
  { id: 'none', name: 'None', free: true },
  { id: 'fade', name: 'Crossfade (Free)', free: true },
  { id: 'black', name: 'Fade Black 👑', free: false },
  { id: 'white', name: 'Flash White 👑', free: false },
  { id: 'zoom', name: 'Zoom In 👑', free: false },
  { id: 'slide', name: 'Slide Left 👑', free: false }
];

const BACKDROPS = [
  { name: 'Obsidian Black', c1: '#0A0D12', c2: '#1E293B' },
  { name: 'Studio White', c1: '#F8FAFC', c2: '#CBD5E1' },
  { name: 'Emerald Mint', c1: '#059669', c2: '#34D399' },
  { name: 'Royal Indigo', c1: '#4338CA', c2: '#6366F1' },
  { name: 'Golden Sunset', c1: '#D97706', c2: '#FACC15' },
  { name: 'Ocean Blue', c1: '#0284C7', c2: '#38BDF8' }
];

// 3. APPLICATION STATE
const state = {
  isEditorOpen: false,
  aspectRatio: '9:16',
  bgMode: 'blur',
  bgColor: '#0A0D12',

  pickerQueue: [], // { id, type: 'video'|'photo', name, url, imgEl, duration }
  clips: [],       // { id, type, name, url, imgEl, duration, start, end, speed, rotate, flipH, flipV, zoom }
  activeClipIdx: 0,
  isPlaying: false,
  virtualTime: 0,
  lastTs: 0,

  activeLut: 'none',
  activeFx: 'none',
  transition: 'none',
  brightness: 100,
  contrast: 100,
  saturate: 100,

  // Draggable & Resizable Overlays
  texts: [],    // { text, font, color, bg, x, y, scale, start, end }
  stickers: [], // { char, x, y, scale }
  pip: { active: false, type: null, imgEl: null, x: 0.5, y: 0.45, scale: 0.42, opacity: 1 },
  chroma: { enabled: false, color: '#00FF00', sim: 75 },
  selectedOverlay: null, // { kind: 'text'|'sticker'|'pip', idx: number }
  selectionHandles: null, // { x, y, w, h } in canvas pixels for ✕ and ⤢ hit testing

  bgmUrl: null,
  bgmName: '',
  origMuted: false,
  origVol: 1,
  bgmVol: 0.8,

  watermarkRemoved: false,
  exportRes: '720',
  exportFps: '30',
  exportBitrate: 8.0,
  isExporting: false
};

const undoHistory = [];

// DOM Elements
const videoEl = document.getElementById('masterVideoEl');
const pipVideoEl = document.getElementById('pipVideoEl');
const bgmEl = document.getElementById('bgmAudioEl');
const canvas = document.getElementById('previewCanvas');
const ctx = canvas.getContext('2d', { alpha: false });

const tinyBlurCanvas = document.createElement('canvas');
tinyBlurCanvas.width = 64; tinyBlurCanvas.height = 64;
const tinyBlurCtx = tinyBlurCanvas.getContext('2d');

const chromaCanvas = document.createElement('canvas');
const chromaCtx = chromaCanvas.getContext('2d', { willReadFrequently: true });

const particles = Array.from({ length: 40 }, () => ({
  x: Math.random(), y: Math.random(), r: 2 + Math.random() * 4, speed: 0.005 + Math.random() * 0.01
}));

let audioCtx = null, vidSrc = null, bgmSrc = null, vidGain = null, bgmGain = null, exportDest = null;

function initAudio() {
  if (audioCtx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  audioCtx = new AC();
  vidSrc = audioCtx.createMediaElementSource(videoEl);
  bgmSrc = audioCtx.createMediaElementSource(bgmEl);
  vidGain = audioCtx.createGain();
  bgmGain = audioCtx.createGain();
  exportDest = audioCtx.createMediaStreamDestination();
  vidSrc.connect(vidGain);
  bgmSrc.connect(bgmGain);
  vidGain.connect(audioCtx.destination);
  bgmGain.connect(audioCtx.destination);
  vidGain.connect(exportDest);
  bgmGain.connect(exportDest);
}

// 4. SCREEN NAVIGATION
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  state.isEditorOpen = (id === 'screenEditor');
}

// 5. BOOTSTRAP & EVENT WIRING
function initApp() {
  buildBackdropsGrid();
  renderRecentProjects();
  bindAllEvents();
  setupCanvasTouchControls();
  AdManager.init();
  requestAnimationFrame(renderLoop);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initApp);
else initApp();

function buildBackdropsGrid() {
  const grid = document.getElementById('builtinBackdropsGrid');
  grid.innerHTML = '';
  BACKDROPS.forEach(b => {
    const tile = document.createElement('div');
    tile.className = 'backdrop-tile';
    tile.style.background = `linear-gradient(135deg, ${b.c1}, ${b.c2})`;
    tile.textContent = b.name;
    tile.onclick = () => addBackdropToQueue(b);
    grid.appendChild(tile);
  });
}

function addBackdropToQueue(b) {
  const c = document.createElement('canvas');
  c.width = 720; c.height = 1280;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 720, 1280);
  gr.addColorStop(0, b.c1); gr.addColorStop(1, b.c2);
  g.fillStyle = gr; g.fillRect(0, 0, 720, 1280);
  const url = c.toDataURL('image/png');
  const img = new Image();
  img.onload = () => {
    state.pickerQueue.push({ id: Date.now() + Math.random(), type: 'photo', name: b.name, url, imgEl: img, duration: 4 });
    renderPickerQueue();
  };
  img.src = url;
}

function bindAllEvents() {
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };

  on('btnRetryNet', () => {
    if (navigator.onLine !== false) {
      document.getElementById('modalOfflineGate').classList.add('hidden');
      AdManager.init();
    }
  });

  // User Guide Modal
  on('openGuideBtn', () => document.getElementById('modalUserGuide').classList.remove('hidden'));
  on('dashGuideBannerBtn', () => document.getElementById('modalUserGuide').classList.remove('hidden'));
  on('btnEdGuide', () => document.getElementById('modalUserGuide').classList.remove('hidden'));
  on('btnCloseGuide', () => document.getElementById('modalUserGuide').classList.add('hidden'));
  on('btnGuideGotIt', () => document.getElementById('modalUserGuide').classList.add('hidden'));

  // Dashboard Ratio Cards
  document.querySelectorAll('.dash-ratio-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.dash-ratio-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      state.aspectRatio = card.dataset.ratio;
      document.getElementById('dashSelectedRatioTag').textContent = `${state.aspectRatio} Canvas`;
    });
  });

  // Start New Project -> Media Picker
  on('btnNewProject', () => {
    if (!AdManager.verifyOnline()) return;
    resetAllLocks(); // Always lock pro tools for every new project
    state.pickerQueue = [];
    renderPickerQueue();
    showScreen('screenPicker');
  });

  // Picker Screen
  on('btnPickerBack', () => {
    if (state.clips.length > 0 && state.pickerQueue.length === 0) showScreen('screenEditor');
    else showScreen('screenDashboard');
  });
  on('btnTriggerGallery', () => document.getElementById('inpGalleryFiles').click());
  document.getElementById('inpGalleryFiles').addEventListener('change', async (e) => {
    await importFilesToQueue(e.target.files);
    e.target.value = '';
  });
  on('btnClearQueue', () => { state.pickerQueue = []; renderPickerQueue(); });

  on('btnPickerProceed', () => {
    if (!state.pickerQueue.length) return;
    const newClips = state.pickerQueue.map(item => ({
      ...item,
      start: 0,
      end: item.duration,
      speed: 1,
      rotate: 0,
      flipH: false,
      flipV: false,
      zoom: 1
    }));
    if (state.clips.length > 0 && state.isEditorOpen === false && document.getElementById('btnPickerProceed').dataset.append === 'true') {
      state.clips.push(...newClips);
    } else {
      state.clips = newClips;
      state.texts = [];
      state.stickers = [];
      state.pip.active = false;
    }
    delete document.getElementById('btnPickerProceed').dataset.append;
    state.pickerQueue = [];
    applyCanvasRatio(state.aspectRatio);
    loadClip(0);
    showScreen('screenEditor');
    AdManager.showInterstitial('Studio Project Loaded');
  });

  // Editor Top Bar
  on('btnEdExit', () => {
    pausePlayback();
    closeDrawer();
    saveRecentProject();
    resetAllLocks(); // Re-lock all features even if user didn't export video!
    renderRecentProjects();
    showScreen('screenDashboard');
    AdManager.showInterstitial('Project Closed • Locks Reset');
  });

  on('btnEdRatio', () => openDrawer('ratio'));
  on('btnToggleGrid', () => document.getElementById('gridOverlay').classList.toggle('hidden'));
  on('btnEdSaveFrame', () => saveFrameToGallery());

  on('btnEdOpenExport', () => {
    if (!AdManager.verifyOnline()) return;
    pausePlayback();
    closeDrawer();
    const c = getActiveClip();
    if (c) drawFrame(c, 0, Math.max(0.1, c.end - c.start));
    document.getElementById('imgExportThumb').src = canvas.toDataURL('image/jpeg', 0.85);
    syncExportUI();
    showScreen('screenExport');
  });

  // Transport & Timeline Quick Stretch / Delete
  on('btnPlayPause', togglePlayPause);
  on('btnPrevClip', () => loadClip(Math.max(0, state.activeClipIdx - 1)));
  on('btnNextClip', () => loadClip(Math.min(state.clips.length - 1, state.activeClipIdx + 1)));
  on('btnUndo', () => {
    if (!undoHistory.length) return;
    const prev = JSON.parse(undoHistory.pop());
    state.texts = prev.texts;
    state.stickers = prev.stickers;
  });
  on('btnSmartDelete', deleteSelectedOrActiveClip);

  document.getElementById('rngTimelineScrub').addEventListener('input', (e) => {
    const c = getActiveClip();
    if (!c) return;
    const dur = Math.max(0.1, c.end - c.start);
    const t = (parseFloat(e.target.value) / 100) * dur;
    if (c.type === 'video') videoEl.currentTime = c.start + t;
    else state.virtualTime = t;
  });

  // Photo / Clip Stretch & Shorten Buttons (+1s / -1s)
  on('btnStretchClip', () => adjustClipDuration(1.0));
  on('btnShortenClip', () => adjustClipDuration(-1.0));
  on('btnAddMoreMedia', () => {
    pausePlayback();
    state.pickerQueue = [];
    renderPickerQueue();
    document.getElementById('btnPickerProceed').dataset.append = 'true';
    showScreen('screenPicker');
  });

  // Layers Summary Pills
  on('stripAudioBtn', () => openDrawer('audio'));
  on('stripTextBtn', () => openDrawer('text'));
  on('stripOverlayBtn', () => openDrawer('overlay'));

  // Bottom Tool Dock
  document.querySelectorAll('.dock-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tool = btn.dataset.tool;
      if (tool === 'split') { splitActiveClip(); return; }
      if (tool === 'delete') { deleteSelectedOrActiveClip(); return; }
      openDrawer(tool);
    });
  });

  on('btnCloseDrawer', closeDrawer);

  // File Inputs for Audio, PiP & SRT
  document.getElementById('inpMusicFile').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (!f) return;
    state.bgmUrl = URL.createObjectURL(f);
    state.bgmName = f.name;
    bgmEl.src = state.bgmUrl;
    document.getElementById('lblAudioTrack').textContent = f.name.slice(0, 14);
  });

  document.getElementById('inpPipFile').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    state.pip.active = true;
    state.pip.x = 0.5; state.pip.y = 0.45; state.pip.scale = 0.42;
    if (f.type.startsWith('video/')) {
      state.pip.type = 'video';
      pipVideoEl.src = url;
      pipVideoEl.play().catch(() => {});
    } else {
      state.pip.type = 'image';
      const img = new Image();
      img.onload = () => { state.pip.imgEl = img; };
      img.src = url;
    }
    state.selectedOverlay = { kind: 'pip', idx: 0 };
    updateLayersSummary();
    openDrawer('overlay');
  });

  document.getElementById('inpSrtFile').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const subs = parseSrtText(await f.text());
    state.texts.push(...subs);
    updateLayersSummary();
    alert(`Imported ${subs.length} subtitles!`);
  });

  // Export Screen Controls
  on('btnExportBack', () => { if (!state.isExporting) showScreen('screenEditor'); });

  document.querySelectorAll('#expResGroup .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const r = btn.dataset.res;
      const setR = () => { state.exportRes = r; syncExportUI(); };
      if (r === '1080') requireUnlock('1080p', '1080p Full HD Export', setR);
      else setR();
    });
  });

  document.querySelectorAll('#expFpsGroup .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const f = btn.dataset.fps;
      const setF = () => { state.exportFps = f; syncExportUI(); };
      if (f === '60') requireUnlock('60fps', '60 FPS Smooth Export', setF);
      else setF();
    });
  });

  document.getElementById('rngExpBitrate').addEventListener('input', (e) => {
    state.exportBitrate = parseFloat(e.target.value);
    syncExportUI();
  });

  on('btnExpRemoveWm', () => {
    requireUnlock('watermark', 'Remove VeloCut Watermark', () => {
      state.watermarkRemoved = true;
      updateWatermarkIndicators();
      syncExportUI();
    });
  });

  on('btnStartExport', exportVideoToGallery);
}

// 6. MEDIA PICKER QUEUE
async function importFilesToQueue(fileList) {
  if (!fileList || !fileList.length) return;
  for (const f of Array.from(fileList)) {
    const url = URL.createObjectURL(f);
    if (f.type.startsWith('image/')) {
      const img = await loadImg(url);
      state.pickerQueue.push({ id: Date.now() + Math.random(), type: 'photo', name: f.name.slice(0, 12), url, imgEl: img, duration: 4 });
    } else {
      const dur = await probeDur(url);
      state.pickerQueue.push({ id: Date.now() + Math.random(), type: 'video', name: f.name.slice(0, 12), url, imgEl: null, duration: dur });
    }
  }
  renderPickerQueue();
}

function renderPickerQueue() {
  const btn = document.getElementById('btnPickerProceed');
  btn.disabled = state.pickerQueue.length === 0;
  btn.textContent = `Edit (${state.pickerQueue.length}) →`;

  const strip = document.getElementById('selectedQueueStrip');
  if (!state.pickerQueue.length) {
    strip.innerHTML = '<span class="queue-empty-msg">Your selected videos and photos will appear here in order.</span>';
    return;
  }
  strip.innerHTML = '';
  state.pickerQueue.forEach((item, i) => {
    const chip = document.createElement('div');
    chip.className = 'queue-chip';
    chip.textContent = `${i + 1}. ${item.type === 'video' ? '🎬' : '🖼'} ${item.name} (${item.duration.toFixed(1)}s) ✕`;
    chip.onclick = () => { state.pickerQueue.splice(i, 1); renderPickerQueue(); };
    strip.appendChild(chip);
  });
}

// 7. TIMELINE, PHOTO STRETCHING & DELETE
function applyCanvasRatio(ratio) {
  state.aspectRatio = ratio;
  document.getElementById('lblEdRatio').textContent = ratio;
  const dims = {
    '9:16': [720, 1280], '16:9': [1280, 720], '1:1': [1080, 1080],
    '4:5': [864, 1080], '2.35:1': [1280, 544]
  };
  const [w, h] = dims[ratio] || [720, 1280];
  canvas.width = w; canvas.height = h;
}

function getActiveClip() { return state.clips[state.activeClipIdx] || null; }

function loadClip(idx) {
  if (idx < 0 || idx >= state.clips.length) return;
  state.activeClipIdx = idx;
  state.virtualTime = 0;
  const c = state.clips[idx];
  if (c.type === 'video') {
    videoEl.src = c.url;
    videoEl.currentTime = c.start;
    videoEl.playbackRate = c.speed;
  }
  renderTimelineClips();
}

function renderTimelineClips() {
  const row = document.getElementById('timelineClipsList');
  row.innerHTML = '';
  state.clips.forEach((c, idx) => {
    const dur = Math.max(0.5, c.end - c.start);
    const pill = document.createElement('div');
    pill.className = `clip-pill ${idx === state.activeClipIdx ? 'active' : ''}`;
    pill.innerHTML = `<span>#${idx + 1} ${c.type === 'photo' ? '🖼' : '🎬'} ${c.name}</span><small>${dur.toFixed(1)}s</small>`;
    pill.onclick = () => loadClip(idx);
    row.appendChild(pill);
  });

  const active = getActiveClip();
  if (active) {
    const d = Math.max(0.5, active.end - active.start);
    document.getElementById('lblActiveClipInfo').textContent = `Clip #${state.activeClipIdx + 1} (${d.toFixed(1)}s)`;
  }
}

// Stretch or Shorten Photo Duration (or Video Trim End)
function adjustClipDuration(deltaSec) {
  const c = getActiveClip();
  if (!c) return;
  if (c.type === 'photo') {
    const newDur = Math.min(60, Math.max(1.0, (c.end - c.start) + deltaSec));
    c.duration = newDur;
    c.end = c.start + newDur;
  } else {
    const newEnd = Math.min(c.duration, Math.max(c.start + 0.5, c.end + deltaSec));
    c.end = newEnd;
  }
  renderTimelineClips();
}

function splitActiveClip() {
  const c = getActiveClip();
  if (!c) return;
  const cur = c.type === 'video' ? videoEl.currentTime : c.start + state.virtualTime;
  if (cur <= c.start + 0.3 || cur >= c.end - 0.3) {
    alert('Move the timeline slider to the middle of the clip before splitting.');
    return;
  }
  const second = { ...c, id: Date.now() + Math.random(), start: cur };
  c.end = cur;
  state.clips.splice(state.activeClipIdx + 1, 0, second);
  loadClip(state.activeClipIdx);
}

function deleteSelectedOrActiveClip() {
  const sel = state.selectedOverlay;
  if (sel) {
    if (sel.kind === 'text') state.texts.splice(sel.idx, 1);
    else if (sel.kind === 'sticker') state.stickers.splice(sel.idx, 1);
    else if (sel.kind === 'pip') { state.pip.active = false; pipVideoEl.pause(); }
    state.selectedOverlay = null;
    state.selectionHandles = null;
    updateLayersSummary();
    return;
  }
  if (state.clips.length <= 1) {
    alert('At least 1 video or photo clip is required in the timeline.');
    return;
  }
  state.clips.splice(state.activeClipIdx, 1);
  loadClip(Math.max(0, state.activeClipIdx - 1));
}

function updateLayersSummary() {
  document.getElementById('lblTextTrack').textContent = `${state.texts.length} Text(s)`;
  const ovCount = state.stickers.length + (state.pip.active ? 1 : 0);
  document.getElementById('lblOverlayTrack').textContent = `${ovCount} Overlay(s)`;
}

function updateWatermarkIndicators() {
  const badge = document.getElementById('lblWmBadge');
  badge.textContent = state.watermarkRemoved ? 'Watermark: REMOVED 👑' : 'Watermark: ON';
  badge.className = state.watermarkRemoved ? 'mini-tag ok' : 'mini-tag warn';
}

// 8. CONTEXTUAL TOOL DRAWERS (100% Working Buttons)
function closeDrawer() {
  document.getElementById('toolDrawer').classList.add('hidden');
  document.querySelectorAll('.dock-btn').forEach(b => b.classList.remove('active'));
}

function openDrawer(tool) {
  document.querySelectorAll('.dock-btn').forEach(b => b.classList.toggle('active', b.dataset.tool === tool));
  const drawer = document.getElementById('toolDrawer');
  const title = document.getElementById('drawerTitle');
  const body = document.getElementById('drawerBody');
  drawer.classList.remove('hidden');
  const c = getActiveClip();

  if (tool === 'ratio') {
    title.textContent = 'Canvas Aspect Ratio';
    body.innerHTML = `<div class="d-row">${['9:16', '16:9', '1:1', '4:5', '2.35:1'].map(r =>
      `<button type="button" class="tool-chip ${state.aspectRatio === r ? 'active' : ''}" data-r="${r}">${r}</button>`
    ).join('')}</div>`;
    body.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { applyCanvasRatio(b.dataset.r); openDrawer('ratio'); });
  }
  else if (tool === 'duration') {
    if (c.type === 'photo') {
      const curDur = (c.end - c.start).toFixed(1);
      title.textContent = `Photo Duration (Stretch / Shorten): ${curDur}s`;
      body.innerHTML = `
        <div class="d-slider">
          <label>Drag slider to stretch (up to 60s) or shorten (down to 1s): <b id="lblPhotoDurVal">${curDur}s</b></label>
          <input type="range" id="rngPhotoDur" min="1" max="60" step="0.5" value="${curDur}">
        </div>
        <div class="d-row">
          <button type="button" class="tool-chip" id="btnDurMinus">-1.0s Shorten</button>
          <button type="button" class="tool-chip" id="btnDurPlus">+1.0s Stretch</button>
          <button type="button" class="tool-chip" id="btnDur5">5s</button>
          <button type="button" class="tool-chip" id="btnDur15">15s</button>
          <button type="button" class="tool-chip" id="btnDur30">30s</button>
        </div>`;
      const setPhotoSec = (sec) => {
        c.duration = sec; c.end = c.start + sec;
        body.querySelector('#lblPhotoDurVal').textContent = `${sec.toFixed(1)}s`;
        body.querySelector('#rngPhotoDur').value = sec;
        renderTimelineClips();
      };
      body.querySelector('#rngPhotoDur').oninput = e => setPhotoSec(parseFloat(e.target.value));
      body.querySelector('#btnDurMinus').onclick = () => setPhotoSec(Math.max(1, (c.end - c.start) - 1));
      body.querySelector('#btnDurPlus').onclick = () => setPhotoSec(Math.min(60, (c.end - c.start) + 1));
      body.querySelector('#btnDur5').onclick = () => setPhotoSec(5);
      body.querySelector('#btnDur15').onclick = () => setPhotoSec(15);
      body.querySelector('#btnDur30').onclick = () => setPhotoSec(30);
    } else {
      title.textContent = 'Trim Video Start & End';
      body.innerHTML = `<div class="d-grid-2">
        <div class="d-slider"><label>Start: <b id="vTS">${c.start.toFixed(1)}s</b></label><input type="range" id="rTS" min="0" max="${c.duration}" step="0.1" value="${c.start}"></div>
        <div class="d-slider"><label>End: <b id="vTE">${c.end.toFixed(1)}s</b></label><input type="range" id="rTE" min="0.5" max="${c.duration}" step="0.1" value="${c.end}"></div>
      </div>`;
      body.querySelector('#rTS').oninput = e => {
        const v = +e.target.value;
        if (v < c.end - 0.3) { c.start = v; body.querySelector('#vTS').textContent = v.toFixed(1) + 's'; videoEl.currentTime = v; renderTimelineClips(); }
      };
      body.querySelector('#rTE').oninput = e => {
        const v = +e.target.value;
        if (v > c.start + 0.3) { c.end = v; body.querySelector('#vTE').textContent = v.toFixed(1) + 's'; renderTimelineClips(); }
      };
    }
  }
  else if (tool === 'text') {
    title.textContent = 'Add Text & Custom Fonts (Drag on Screen)';
    const selTxt = (state.selectedOverlay && state.selectedOverlay.kind === 'text') ? state.texts[state.selectedOverlay.idx] : null;
    const activeFont = selTxt ? selTxt.font : 'Plus Jakarta Sans';
    body.innerHTML = `
      <div class="d-row">
        <input type="text" id="inpNewText" class="pro-input" placeholder="Type title or caption..." maxlength="60">
        <button type="button" id="btnAddTextNow" class="tool-chip active">＋ Add</button>
      </div>
      <div class="d-row">${FONT_LIBRARY.map(f =>
        `<button type="button" class="tool-chip ${activeFont === f.id ? 'active' : ''}" style="font-family:'${f.id}',sans-serif" data-font="${f.id}">${f.label}</button>`
      ).join('')}</div>
      <div class="d-row">
        <label class="tool-chip">Text <input type="color" id="colTxt" value="${selTxt ? selTxt.color : '#FFFFFF'}"></label>
        <label class="tool-chip">Box <input type="color" id="colTxtBg" value="${selTxt ? selTxt.bg : '#10B981'}"></label>
        <button type="button" id="btnSrtImport" class="tool-chip">📄 .SRT</button>
        <button type="button" id="btnDelSelText" class="tool-chip danger">🗑 Delete Text</button>
      </div>`;

    body.querySelector('#btnAddTextNow').onclick = () => {
      const val = body.querySelector('#inpNewText').value.trim();
      if (!val) return;
      undoHistory.push(JSON.stringify({ texts: state.texts, stickers: state.stickers }));
      state.texts.push({
        text: val,
        font: 'Plus Jakarta Sans',
        color: body.querySelector('#colTxt').value,
        bg: body.querySelector('#colTxtBg').value,
        x: 0.5, y: 0.72, scale: 1, start: 0, end: 999
      });
      state.selectedOverlay = { kind: 'text', idx: state.texts.length - 1 };
      body.querySelector('#inpNewText').value = '';
      updateLayersSummary();
    };

    body.querySelectorAll('[data-font]').forEach(btn => {
      btn.onclick = () => {
        const fObj = FONT_LIBRARY.find(x => x.id === btn.dataset.font);
        const applyFont = () => {
          if (state.selectedOverlay && state.selectedOverlay.kind === 'text' && state.texts[state.selectedOverlay.idx]) {
            state.texts[state.selectedOverlay.idx].font = fObj.id;
          } else if (state.texts.length > 0) {
            state.texts[state.texts.length - 1].font = fObj.id;
          } else {
            alert('Type and add text first, then select a font!');
          }
          openDrawer('text');
        };
        if (fObj.free) applyFont();
        else requireUnlock(`font_${fObj.id}`, `Font: ${fObj.label}`, applyFont);
      };
    });

    body.querySelector('#colTxt').oninput = e => {
      if (state.selectedOverlay && state.selectedOverlay.kind === 'text') state.texts[state.selectedOverlay.idx].color = e.target.value;
    };
    body.querySelector('#colTxtBg').oninput = e => {
      if (state.selectedOverlay && state.selectedOverlay.kind === 'text') state.texts[state.selectedOverlay.idx].bg = e.target.value;
    };
    body.querySelector('#btnSrtImport').onclick = () => document.getElementById('inpSrtFile').click();
    body.querySelector('#btnDelSelText').onclick = () => { deleteSelectedOrActiveClip(); openDrawer('text'); };
  }
  else if (tool === 'watermark') {
    title.textContent = 'Watermark Settings';
    body.innerHTML = `
      <div class="d-row">
        <button type="button" id="btnDrawerRmWm" class="tool-chip gold">
          ${state.watermarkRemoved ? '✅ Watermark Removed for This Edit' : '🚫 Remove Watermark (Watch Short Ad)'}
        </button>
      </div>`;
    body.querySelector('#btnDrawerRmWm').onclick = () => {
      if (state.watermarkRemoved) return;
      requireUnlock('watermark', 'Remove VeloCut Pro Editor Watermark', () => {
        state.watermarkRemoved = true;
        updateWatermarkIndicators();
        openDrawer('watermark');
      });
    };
  }
  else if (tool === 'overlay') {
    title.textContent = 'Photo/Video Overlay & Stickers (Drag & Resize on Screen)';
    body.innerHTML = `
      <div class="d-row">
        <button type="button" id="btnPickPipMedia" class="tool-chip indigo">🖼 Add Photo / Video Overlay</button>
        ${['🔥', '👑', '⚡', '💯', '🎬', '❤️', '⭐'].map((st, i) =>
          `<button type="button" class="tool-chip" data-st="${st}" data-free="${i === 0}">${st}</button>`
        ).join('')}
        <button type="button" id="btnDelSelOv" class="tool-chip danger">🗑 Delete Selected</button>
      </div>
      ${state.pip.active ? `<div class="d-slider"><label>PiP Opacity</label><input type="range" id="rPipOp" min="0.1" max="1" step="0.05" value="${state.pip.opacity}"></div>` : ''}`;
    body.querySelector('#btnPickPipMedia').onclick = () => document.getElementById('inpPipFile').click();
    body.querySelectorAll('[data-st]').forEach(b => b.onclick = () => {
      const ch = b.dataset.st;
      const addS = () => {
        state.stickers.push({ char: ch, x: 0.5, y: 0.35, scale: 1 });
        state.selectedOverlay = { kind: 'sticker', idx: state.stickers.length - 1 };
        updateLayersSummary();
      };
      if (b.dataset.free === 'true') addS();
      else requireUnlock(`st_${ch}`, `Sticker ${ch}`, addS);
    });
    const opSl = body.querySelector('#rPipOp');
    if (opSl) opSl.oninput = e => state.pip.opacity = +e.target.value;
    body.querySelector('#btnDelSelOv').onclick = () => { deleteSelectedOrActiveClip(); openDrawer('overlay'); };
  }
  else if (tool === 'chroma') {
    title.textContent = 'Chroma Key (Green Screen Removal)';
    body.innerHTML = `
      <div class="d-row">
        <button type="button" id="btnChromaOn" class="tool-chip gold">${state.chroma.enabled ? '🟩 Chroma Key: ON' : '🟩 Enable Chroma Key 👑'}</button>
        <label class="tool-chip">Key Color <input type="color" id="cChroma" value="${state.chroma.color}"></label>
      </div>
      <div class="d-slider"><label>Color Tolerance</label><input type="range" id="rChromaSim" min="20" max="170" value="${state.chroma.sim}"></div>`;
    body.querySelector('#btnChromaOn').onclick = () => requireUnlock('chroma', 'Chroma Key Green Screen', () => { state.chroma.enabled = !state.chroma.enabled; openDrawer('chroma'); });
    body.querySelector('#cChroma').oninput = e => state.chroma.color = e.target.value;
    body.querySelector('#rChromaSim').oninput = e => state.chroma.sim = +e.target.value;
  }
  else if (tool === 'filters') {
    title.textContent = 'Color LUTs & Adjustments';
    body.innerHTML = `
      <div class="d-row">${LUT_FILTERS.map(f =>
        `<button type="button" class="tool-chip ${state.activeLut === f.id ? 'active' : ''}" data-lut="${f.id}">${f.name}</button>`
      ).join('')}</div>
      <div class="d-grid-2">
        <div class="d-slider"><label>Brightness</label><input type="range" id="rBr" min="50" max="150" value="${state.brightness}"></div>
        <div class="d-slider"><label>Contrast</label><input type="range" id="rCo" min="50" max="160" value="${state.contrast}"></div>
        <div class="d-slider"><label>Saturation</label><input type="range" id="rSa" min="0" max="200" value="${state.saturate}"></div>
      </div>`;
    body.querySelectorAll('[data-lut]').forEach(b => b.onclick = () => {
      const f = LUT_FILTERS.find(x => x.id === b.dataset.lut);
      if (f.free) { state.activeLut = f.id; openDrawer('filters'); }
      else requireUnlock(`lut_${f.id}`, f.name, () => { state.activeLut = f.id; openDrawer('filters'); });
    });
    body.querySelector('#rBr').oninput = e => state.brightness = +e.target.value;
    body.querySelector('#rCo').oninput = e => state.contrast = +e.target.value;
    body.querySelector('#rSa').oninput = e => state.saturate = +e.target.value;
  }
  else if (tool === 'fx') {
    title.textContent = 'Screen Effects & Transitions';
    body.innerHTML = `
      <div class="d-row">${FX_LIST.map(fx =>
        `<button type="button" class="tool-chip ${state.activeFx === fx.id ? 'active' : ''}" data-fx="${fx.id}">${fx.name}</button>`
      ).join('')}</div>
      <div class="d-row">${TRANSITIONS.map(t =>
        `<button type="button" class="tool-chip ${state.transition === t.id ? 'active' : ''}" data-tr="${t.id}">Trans: ${t.name}</button>`
      ).join('')}</div>`;
    body.querySelectorAll('[data-fx]').forEach(b => b.onclick = () => {
      const fx = FX_LIST.find(x => x.id === b.dataset.fx);
      if (fx.free) { state.activeFx = fx.id; openDrawer('fx'); }
      else requireUnlock(`fx_${fx.id}`, fx.name, () => { state.activeFx = fx.id; openDrawer('fx'); });
    });
    body.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => {
      const tr = TRANSITIONS.find(x => x.id === b.dataset.tr);
      if (tr.free) { state.transition = tr.id; openDrawer('fx'); }
      else requireUnlock(`tr_${tr.id}`, tr.name, () => { state.transition = tr.id; openDrawer('fx'); });
    });
  }
  else if (tool === 'audio') {
    title.textContent = 'Music, Sound FX & Voiceover';
    body.innerHTML = `
      <div class="d-row">
        <button type="button" id="btnPickMusic" class="tool-chip indigo">🎵 Import Music (MP3)</button>
        <button type="button" id="btnRecMic" class="tool-chip">🎙️ Record Voice</button>
        <button type="button" id="btnToggleMuteOrig" class="tool-chip">${state.origMuted ? '🔇 Original: MUTED' : '🔊 Original: ON'}</button>
      </div>
      <div class="d-row">
        <button type="button" class="tool-chip" data-sfx="pop">🫧 Pop SFX</button>
        <button type="button" class="tool-chip" data-sfx="whoosh">💨 Whoosh SFX</button>
        <button type="button" class="tool-chip" data-sfx="ding">🔔 Ding SFX</button>
        <button type="button" class="tool-chip" data-sfx="bass">🔊 Bass Drop</button>
      </div>
      <div class="d-grid-2">
        <div class="d-slider"><label>Video Vol</label><input type="range" id="rVolV" min="0" max="1" step="0.05" value="${state.origVol}"></div>
        <div class="d-slider"><label>Music Vol</label><input type="range" id="rVolB" min="0" max="1" step="0.05" value="${state.bgmVol}"></div>
      </div>`;
    body.querySelector('#btnPickMusic').onclick = () => document.getElementById('inpMusicFile').click();
    setupMicRecorder(body.querySelector('#btnRecMic'));
    body.querySelector('#btnToggleMuteOrig').onclick = () => {
      state.origMuted = !state.origMuted;
      if (vidGain) vidGain.gain.value = state.origMuted ? 0 : state.origVol;
      openDrawer('audio');
    };
    body.querySelectorAll('[data-sfx]').forEach(b => b.onclick = () => playAndAttachSfx(b.dataset.sfx, b.textContent));
    body.querySelector('#rVolV').oninput = e => { state.origVol = +e.target.value; if (vidGain && !state.origMuted) vidGain.gain.value = state.origVol; };
    body.querySelector('#rVolB').oninput = e => { state.bgmVol = +e.target.value; if (bgmGain) bgmGain.gain.value = state.bgmVol; };
  }
  else if (tool === 'speed') {
    title.textContent = 'Clip Speed';
    body.innerHTML = `<div class="d-row">${[0.25, 0.5, 1, 1.5, 2, 3, 4].map(s =>
      `<button type="button" class="tool-chip ${c.speed === s ? 'active' : ''}" data-sp="${s}">${s}x</button>`
    ).join('')}</div>`;
    body.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => {
      c.speed = +b.dataset.sp;
      if (c.type === 'video') videoEl.playbackRate = c.speed;
      openDrawer('speed');
    });
  }
  else if (tool === 'transform') {
    title.textContent = 'Rotate, Flip, Background & Freeze';
    body.innerHTML = `
      <div class="d-row">
        <button type="button" id="btnRot90" class="tool-chip">⟳ Rotate 90°</button>
        <button type="button" id="btnFlipH" class="tool-chip">⇄ Flip H</button>
        <button type="button" id="btnFlipV" class="tool-chip">⇅ Flip V</button>
        <button type="button" id="btnFreeze" class="tool-chip">❄️ Freeze Frame</button>
      </div>
      <div class="d-row">
        <button type="button" id="btnBgBlur" class="tool-chip ${state.bgMode === 'blur' ? 'active' : ''}">Blur BG</button>
        <button type="button" id="btnBgSolid" class="tool-chip ${state.bgMode === 'solid' ? 'active' : ''}">Solid BG</button>
        <label class="tool-chip">BG <input type="color" id="cBg" value="${state.bgColor}"></label>
      </div>
      <div class="d-slider"><label>Video Scale: ${c.zoom.toFixed(2)}x</label><input type="range" id="rClipZ" min="0.5" max="2.5" step="0.05" value="${c.zoom}"></div>`;
    body.querySelector('#btnRot90').onclick = () => c.rotate = (c.rotate + 90) % 360;
    body.querySelector('#btnFlipH').onclick = () => c.flipH = !c.flipH;
    body.querySelector('#btnFlipV').onclick = () => c.flipV = !c.flipV;
    body.querySelector('#btnFreeze').onclick = insertFreezeFrame;
    body.querySelector('#btnBgBlur').onclick = () => { state.bgMode = 'blur'; openDrawer('transform'); };
    body.querySelector('#btnBgSolid').onclick = () => { state.bgMode = 'solid'; openDrawer('transform'); };
    body.querySelector('#cBg').oninput = e => state.bgColor = e.target.value;
    body.querySelector('#rClipZ').oninput = e => c.zoom = +e.target.value;
  }
}

function insertFreezeFrame() {
  const prevSel = state.selectedOverlay;
  state.selectedOverlay = null;
  const c = getActiveClip();
  if (c) drawFrame(c, 0, 1);
  const url = canvas.toDataURL('image/png');
  state.selectedOverlay = prevSel;
  const img = new Image();
  img.onload = () => {
    state.clips.splice(state.activeClipIdx + 1, 0, {
      id: Date.now() + Math.random(), type: 'photo', name: 'Freeze', url, imgEl: img,
      duration: 3, start: 0, end: 3, speed: 1, rotate: 0, flipH: false, flipV: false, zoom: 1
    });
    renderTimelineClips();
    alert('❄️ 3-second Freeze Frame added to timeline!');
  };
  img.src = url;
}

// Built-in Sound Effects & Mic Recorder
async function playAndAttachSfx(type, label) {
  const sr = 44100, dur = 0.7;
  const off = new OfflineAudioContext(1, sr * dur, sr);
  const osc = off.createOscillator(), g = off.createGain();
  if (type === 'pop') { osc.frequency.setValueAtTime(220, 0); osc.frequency.exponentialRampToValueAtTime(680, 0.15); g.gain.setValueAtTime(0.8, 0); g.gain.exponentialRampToValueAtTime(0.01, 0.18); }
  else if (type === 'ding') { osc.type = 'triangle'; osc.frequency.setValueAtTime(1046, 0); g.gain.setValueAtTime(0.7, 0); g.gain.exponentialRampToValueAtTime(0.001, 0.65); }
  else if (type === 'whoosh') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(120, 0); osc.frequency.exponentialRampToValueAtTime(460, 0.35); g.gain.setValueAtTime(0.4, 0); g.gain.exponentialRampToValueAtTime(0.01, 0.65); }
  else { osc.frequency.setValueAtTime(140, 0); osc.frequency.exponentialRampToValueAtTime(40, 0.6); g.gain.setValueAtTime(0.9, 0); g.gain.exponentialRampToValueAtTime(0.01, 0.65); }
  osc.connect(g); g.connect(off.destination); osc.start(0); osc.stop(dur);
  const rendered = await off.startRendering();
  state.bgmUrl = URL.createObjectURL(makeWavBlob(rendered));
  state.bgmName = label;
  bgmEl.src = state.bgmUrl;
  bgmEl.play().catch(() => {});
  document.getElementById('lblAudioTrack').textContent = label;
}

function setupMicRecorder(btn) {
  let rec = null, chunks = [];
  btn.onclick = async () => {
    if (rec && rec.state === 'recording') { rec.stop(); btn.textContent = '🎙️ Record Voice'; return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunks = [];
      rec = new MediaRecorder(stream);
      rec.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
      rec.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        state.bgmUrl = URL.createObjectURL(new Blob(chunks, { type: 'audio/webm' }));
        state.bgmName = 'Voiceover.webm';
        bgmEl.src = state.bgmUrl;
        document.getElementById('lblAudioTrack').textContent = 'Voiceover';
      };
      rec.start();
      btn.textContent = '⏹ Stop Recording';
    } catch (e) { alert('Microphone permission is required for voice recording.'); }
  };
}

// 9. DIRECT CANVAS TOUCH: DRAG TO MOVE, CORNER ⤢ TO RESIZE, CORNER ✕ TO DELETE
function setupCanvasTouchControls() {
  let mode = null; // 'move' | 'resize'
  let startX = 0, startY = 0, initX = 0, initY = 0, initScale = 1;

  const getCanvasCoords = (e) => {
    const rect = canvas.getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    const cx = ((p.clientX - rect.left) / rect.width) * canvas.width;
    const cy = ((p.clientY - rect.top) / rect.height) * canvas.height;
    return { cx, cy, nx: cx / canvas.width, ny: cy / canvas.height };
  };

  const getSelectedObj = () => {
    const s = state.selectedOverlay;
    if (!s) return null;
    if (s.kind === 'text') return state.texts[s.idx];
    if (s.kind === 'sticker') return state.stickers[s.idx];
    if (s.kind === 'pip') return state.pip;
    return null;
  };

  const onDown = (e) => {
    const { cx, cy, nx, ny } = getCanvasCoords(e);

    // 1. Check if user tapped Delete (✕) or Resize (⤢) handle on currently selected item
    if (state.selectionHandles && state.selectedOverlay) {
      const h = state.selectionHandles;
      // Top-right ✕ delete handle
      if (Math.hypot(cx - (h.x + h.w), cy - h.y) < 36) {
        e.preventDefault();
        deleteSelectedOrActiveClip();
        return;
      }
      // Bottom-right ⤢ resize handle
      if (Math.hypot(cx - (h.x + h.w), cy - (h.y + h.h)) < 40) {
        e.preventDefault();
        const obj = getSelectedObj();
        if (obj) {
          mode = 'resize';
          startX = cx; startY = cy;
          initScale = obj.scale;
          return;
        }
      }
    }

    // 2. Otherwise check hit-test on Stickers, Texts, or PiP
    for (let i = state.stickers.length - 1; i >= 0; i--) {
      if (Math.hypot(nx - state.stickers[i].x, ny - state.stickers[i].y) < 0.1 * state.stickers[i].scale) {
        e.preventDefault();
        state.selectedOverlay = { kind: 'sticker', idx: i };
        mode = 'move'; startX = nx; startY = ny; initX = state.stickers[i].x; initY = state.stickers[i].y;
        return;
      }
    }
    for (let i = state.texts.length - 1; i >= 0; i--) {
      if (Math.abs(nx - state.texts[i].x) < 0.25 * state.texts[i].scale && Math.abs(ny - state.texts[i].y) < 0.08 * state.texts[i].scale) {
        e.preventDefault();
        state.selectedOverlay = { kind: 'text', idx: i };
        mode = 'move'; startX = nx; startY = ny; initX = state.texts[i].x; initY = state.texts[i].y;
        return;
      }
    }
    if (state.pip.active && Math.hypot(nx - state.pip.x, ny - state.pip.y) < 0.25 * (state.pip.scale / 0.42)) {
      e.preventDefault();
      state.selectedOverlay = { kind: 'pip', idx: 0 };
      mode = 'move'; startX = nx; startY = ny; initX = state.pip.x; initY = state.pip.y;
      return;
    }

    state.selectedOverlay = null;
    state.selectionHandles = null;
  };

  const onMove = (e) => {
    if (!mode) return;
    const obj = getSelectedObj();
    if (!obj) return;
    e.preventDefault();
    const { cx, cy, nx, ny } = getCanvasCoords(e);

    if (mode === 'move') {
      obj.x = Math.min(0.95, Math.max(0.05, initX + (nx - startX)));
      obj.y = Math.min(0.95, Math.max(0.05, initY + (ny - startY)));
    } else if (mode === 'resize') {
      const delta = ((cx - startX) + (cy - startY)) / 240;
      obj.scale = Math.min(2.8, Math.max(0.25, initScale + delta));
    }
  };

  const onUp = () => { mode = null; };
  canvas.addEventListener('mousedown', onDown); canvas.addEventListener('mousemove', onMove); window.addEventListener('mouseup', onUp);
  canvas.addEventListener('touchstart', onDown, { passive: false }); canvas.addEventListener('touchmove', onMove, { passive: false }); window.addEventListener('touchend', onUp);
}

// 10. PLAYBACK & SMOOTH RENDER ENGINE
function togglePlayPause() {
  initAudio();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  if (state.isPlaying) { pausePlayback(); return; }
  const c = getActiveClip();
  if (!c) return;
  state.isPlaying = true;
  state.lastTs = performance.now();
  document.getElementById('btnPlayPause').textContent = '❚❚';
  if (c.type === 'video') {
    if (videoEl.currentTime >= c.end || videoEl.currentTime < c.start) videoEl.currentTime = c.start;
    videoEl.play().catch(() => {});
  }
  if (state.pip.active && state.pip.type === 'video') pipVideoEl.play().catch(() => {});
  if (state.bgmUrl) { bgmEl.currentTime = 0; bgmEl.play().catch(() => {}); }
}

function pausePlayback() {
  state.isPlaying = false;
  videoEl.pause(); pipVideoEl.pause(); bgmEl.pause();
  document.getElementById('btnPlayPause').textContent = '▶';
}

function renderLoop(now) {
  if (!state.isEditorOpen) { requestAnimationFrame(renderLoop); return; }
  const dt = Math.min(0.1, (now - (state.lastTs || now)) / 1000);
  state.lastTs = now;
  const c = getActiveClip();

  if (c) {
    const dur = Math.max(0.1, c.end - c.start);
    let rel = 0;
    if (c.type === 'video') {
      rel = Math.max(0, videoEl.currentTime - c.start);
      if (state.isPlaying && videoEl.currentTime >= c.end) advanceClip();
    } else {
      if (state.isPlaying) {
        state.virtualTime += dt * c.speed;
        if (state.virtualTime >= dur) advanceClip();
      }
      rel = Math.min(dur, state.virtualTime);
    }
    document.getElementById('lblTimeNow').textContent = fmtTime(rel);
    document.getElementById('rngTimelineScrub').value = Math.min(100, (rel / dur) * 100);
    drawFrame(c, rel, dur);
  }
  requestAnimationFrame(renderLoop);
}

function advanceClip() {
  if (state.activeClipIdx < state.clips.length - 1) {
    loadClip(state.activeClipIdx + 1);
    const nxt = getActiveClip();
    if (nxt && nxt.type === 'video') videoEl.play().catch(() => {});
  } else {
    pausePlayback();
    const first = getActiveClip();
    if (first && first.type === 'video') videoEl.currentTime = first.start;
    state.virtualTime = 0;
  }
}

function drawFrame(c, rel, dur) {
  const cw = canvas.width, ch = canvas.height;
  const src = c.type === 'video' ? videoEl : c.imgEl;
  if (!src || (c.type === 'video' && videoEl.readyState < 2)) return;

  const mw = src.videoWidth || src.width || cw;
  const mh = src.videoHeight || src.height || ch;

  ctx.save();
  ctx.fillStyle = state.bgColor;
  ctx.fillRect(0, 0, cw, ch);

  if (state.bgMode === 'blur') {
    tinyBlurCtx.drawImage(src, 0, 0, 64, 64);
    ctx.save(); ctx.globalAlpha = 0.45; ctx.drawImage(tinyBlurCanvas, 0, 0, cw, ch); ctx.restore();
  }

  let tAlpha = 1, tScale = 1, tOffX = 0;
  if (state.transition !== 'none' && rel < 0.7) {
    const p = rel / 0.7;
    if (state.transition === 'fade') tAlpha = p;
    else if (state.transition === 'zoom') tScale = 0.75 + 0.25 * p;
    else if (state.transition === 'slide') tOffX = (1 - p) * cw;
  }

  const lut = LUT_FILTERS.find(l => l.id === state.activeLut);
  const lutCss = lut && lut.css !== 'none' ? lut.css : '';
  ctx.save();
  ctx.globalAlpha = tAlpha;
  ctx.filter = `${lutCss} brightness(${state.brightness}%) contrast(${state.contrast}%) saturate(${state.saturate}%)`.trim();
  ctx.translate(cw / 2 + tOffX, ch / 2);
  ctx.rotate((c.rotate * Math.PI) / 180);
  ctx.scale((c.flipH ? -1 : 1) * c.zoom * tScale, (c.flipV ? -1 : 1) * c.zoom * tScale);

  const isRot = c.rotate === 90 || c.rotate === 270;
  const fit = isRot ? Math.min(cw / mh, ch / mw) : Math.min(cw / mw, ch / mh);
  ctx.drawImage(src, -(mw * fit) / 2, -(mh * fit) / 2, mw * fit, mh * fit);
  ctx.restore();

  state.selectionHandles = null;

  // PiP Layer
  if (state.pip.active) {
    const pEl = state.pip.type === 'video' ? pipVideoEl : state.pip.imgEl;
    if (pEl && (state.pip.type === 'image' || pipVideoEl.readyState >= 2)) {
      const pw = pEl.videoWidth || pEl.width || 320, ph = pEl.videoHeight || pEl.height || 320;
      const tw = cw * state.pip.scale, th = (ph / pw) * tw;
      const px = state.pip.x * cw - tw / 2, py = state.pip.y * ch - th / 2;
      ctx.save();
      ctx.globalAlpha = state.pip.opacity;
      if (state.chroma.enabled) ctx.drawImage(applyChroma(pEl, pw, ph), px, py, tw, th);
      else ctx.drawImage(pEl, px, py, tw, th);
      ctx.restore();
      if (state.selectedOverlay && state.selectedOverlay.kind === 'pip') drawInteractiveBox(px, py, tw, th);
    }
  }

  // Screen FX
  drawFx(cw, ch);

  // Texts with Custom Fonts
  state.texts.forEach((t, idx) => {
    if (rel < t.start || rel > t.end) return;
    ctx.save();
    const px = t.x * cw, py = t.y * ch;
    const fz = Math.round(cw * 0.055 * t.scale);
    ctx.font = `700 ${fz}px "${t.font}", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(t.text).width + 36, h = fz * 1.55;
    ctx.fillStyle = t.bg;
    ctx.beginPath(); ctx.roundRect(px - w / 2, py - h / 2, w, h, 12); ctx.fill();
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, px, py);
    ctx.restore();
    if (state.selectedOverlay && state.selectedOverlay.kind === 'text' && state.selectedOverlay.idx === idx) {
      drawInteractiveBox(px - w / 2, py - h / 2, w, h);
    }
  });

  // Stickers
  state.stickers.forEach((s, idx) => {
    ctx.save();
    const px = s.x * cw, py = s.y * ch;
    const sz = Math.round(cw * 0.12 * s.scale);
    ctx.font = `${sz}px serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(s.char, px, py);
    ctx.restore();
    if (state.selectedOverlay && state.selectedOverlay.kind === 'sticker' && state.selectedOverlay.idx === idx) {
      drawInteractiveBox(px - sz * 0.6, py - sz * 0.6, sz * 1.2, sz * 1.2);
    }
  });

  // Default Watermark (Removed only when unlocked via Rewarded Ad)
  if (!state.watermarkRemoved) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.font = `700 ${Math.round(cw * 0.026)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText('VeloCut Pro Editor', cw - 18, ch - 18);
    ctx.restore();
  }

  ctx.restore();
}

// Draws Selection Box + Top-Right Delete (✕) + Bottom-Right Resize (⤢)
function drawInteractiveBox(x, y, w, h) {
  if (state.isExporting) return;
  state.selectionHandles = { x, y, w, h };
  ctx.save();
  ctx.strokeStyle = '#10B981';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(x, y, w, h);
  ctx.setLineDash([]);

  // Top-right Delete badge (✕)
  ctx.fillStyle = '#F43F5E';
  ctx.beginPath(); ctx.arc(x + w, y, 18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('✕', x + w, y + 1);

  // Bottom-right Resize badge (⤢)
  ctx.fillStyle = '#10B981';
  ctx.beginPath(); ctx.arc(x + w, y + h, 18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#06120E'; ctx.font = 'bold 18px sans-serif';
  ctx.fillText('⤢', x + w, y + h + 1);
  ctx.restore();
}

function applyChroma(el, sw, sh) {
  const pw = 240, ph = Math.max(135, Math.round((sh / sw) * pw));
  chromaCanvas.width = pw; chromaCanvas.height = ph;
  chromaCtx.drawImage(el, 0, 0, pw, ph);
  const img = chromaCtx.getImageData(0, 0, pw, ph);
  const d = img.data;
  const h = state.chroma.color;
  const kr = parseInt(h.slice(1, 3), 16), kg = parseInt(h.slice(3, 5), 16), kb = parseInt(h.slice(5, 7), 16);
  for (let i = 0; i < d.length; i += 4) {
    if (Math.hypot(d[i] - kr, d[i + 1] - kg, d[i + 2] - kb) < state.chroma.sim) d[i + 3] = 0;
  }
  chromaCtx.putImageData(img, 0, 0);
  return chromaCanvas;
}

function drawFx(cw, ch) {
  const fx = state.activeFx;
  if (fx === 'none') return;
  ctx.save();
  if (fx === 'glitch') { ctx.globalAlpha = 0.25; ctx.drawImage(canvas, (Math.random() - 0.5) * 16, 0, cw, ch); ctx.restore(); return; }
  if (fx === 'vhs') { ctx.fillStyle = 'rgba(255,255,255,0.06)'; for (let y = 0; y < ch; y += 6) ctx.fillRect(0, y, cw, 2); ctx.restore(); return; }
  if (fx === 'neon') { ctx.strokeStyle = '#10B981'; ctx.lineWidth = 12; ctx.strokeRect(14, 14, cw - 28, ch - 28); ctx.restore(); return; }
  particles.forEach(p => {
    p.y += p.speed; if (p.y > 1) p.y = 0;
    const px = p.x * cw, py = p.y * ch;
    if (fx === 'rain') { ctx.strokeStyle = 'rgba(186,230,253,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 4, py + 20); ctx.stroke(); }
    else if (fx === 'snow') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, p.r, 0, Math.PI * 2); ctx.fill(); }
    else if (fx === 'bokeh') { ctx.fillStyle = 'rgba(16,185,129,0.25)'; ctx.beginPath(); ctx.arc(px, py, p.r * 4, 0, Math.PI * 2); ctx.fill(); }
    else if (fx === 'sparks') { ctx.fillStyle = '#F59E0B'; ctx.beginPath(); ctx.arc(px, ch - py, p.r, 0, Math.PI * 2); ctx.fill(); }
  });
  ctx.restore();
}

// 11. EXPORT & DIRECT ANDROID GALLERY SAVE
function syncExportUI() {
  document.querySelectorAll('#expResGroup .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.res === state.exportRes));
  document.querySelectorAll('#expFpsGroup .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.fps === state.exportFps));
  document.getElementById('lblExpSummary').textContent = `${state.exportRes}p HD • ${state.exportFps} FPS`;
  document.getElementById('lblExpBitrate').textContent = `${state.exportBitrate.toFixed(1)} Mbps`;
  document.getElementById('lblExpWmStatus').textContent = state.watermarkRemoved
    ? 'Watermark: REMOVED 👑'
    : 'Watermark: VeloCut Pro Editor (ON)';
  document.getElementById('btnExpRemoveWm').textContent = state.watermarkRemoved ? 'Unlocked ✓' : 'Remove (Watch Ad)';

  const totalSec = state.clips.reduce((acc, c) => acc + (c.end - c.start), 0) || 4;
  const estMb = Math.max(0.5, (state.exportBitrate * totalSec) / 8).toFixed(1);
  document.getElementById('lblExpFileSize').textContent = `Estimated File Size: ~${estMb} MB • Locks reset after export`;
}

async function saveToDeviceGallery(blob, fileName, cleanMime) {
  if (window.AndroidGallerySaver && typeof window.AndroidGallerySaver.saveToGallery === 'function') {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = window.AndroidGallerySaver.saveToGallery(reader.result, fileName, cleanMime);
        resolve(res === 'OK');
      };
      reader.readAsDataURL(blob);
    });
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = fileName;
  a.click();
  return true;
}

function saveFrameToGallery() {
  const prevSel = state.selectedOverlay;
  state.selectedOverlay = null;
  const c = getActiveClip();
  if (c) drawFrame(c, 0, 1);

  canvas.toBlob(async (blob) => {
    state.selectedOverlay = prevSel;
    if (!blob) return;
    const saved = await saveToDeviceGallery(blob, `VeloCut_Frame_${Date.now()}.png`, 'image/png');
    resetAllLocks();
    if (saved) alert('📸 Frame saved to Phone Gallery (Pictures/VeloCut Pro Editor)!');
    AdManager.showInterstitial('Frame Saved');
  }, 'image/png');
}

async function exportVideoToGallery() {
  const c = getActiveClip();
  if (!c || state.isExporting || !AdManager.verifyOnline()) return;

  initAudio();
  if (audioCtx.state === 'suspended') await audioCtx.resume();
  state.isExporting = true;
  state.selectedOverlay = null;
  pausePlayback();

  const progBox = document.getElementById('expProgressBox');
  const progFill = document.getElementById('expProgressFill');
  const progLbl = document.getElementById('lblExpProgress');
  progBox.classList.remove('hidden');
  progFill.style.width = '5%';

  const fps = parseInt(state.exportFps, 10);
  const bps = Math.round(state.exportBitrate * 1000000);
  const stream = canvas.captureStream(fps);
  const combined = new MediaStream([...stream.getVideoTracks(), ...(exportDest ? exportDest.stream.getAudioTracks() : [])]);

  const rawMime = ['video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)) || 'video/webm';
  const cleanMime = rawMime.split(';')[0].trim();
  const ext = cleanMime.includes('mp4') ? 'mp4' : 'webm';

  const recorder = new MediaRecorder(combined, { mimeType: rawMime, videoBitsPerSecond: bps });
  const chunks = [];
  recorder.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };

  recorder.onstop = async () => {
    progLbl.textContent = 'Saving video to Phone Gallery...';
    const blob = new Blob(chunks, { type: cleanMime });
    const fileName = `VeloCut_${Date.now()}.${ext}`;
    const ok = await saveToDeviceGallery(blob, fileName, cleanMime);

    state.isExporting = false;
    progBox.classList.add('hidden');
    saveRecentProject();
    resetAllLocks(); // Re-lock Watermark & all PRO features after export!
    showScreen('screenEditor');
    if (ok) alert('✅ Video saved to your Phone Gallery (Movies/VeloCut Pro Editor)!');
    AdManager.showInterstitial('Export Complete • Locks Reset');
  };

  const dur = Math.max(0.3, c.end - c.start);
  recorder.start(200);

  if (c.type === 'video') {
    videoEl.currentTime = c.start;
    await videoEl.play();
    if (state.bgmUrl) { bgmEl.currentTime = 0; bgmEl.play().catch(() => {}); }
    const iv = setInterval(() => {
      const pct = Math.min(100, Math.round(((videoEl.currentTime - c.start) / dur) * 100));
      progFill.style.width = `${pct}%`;
      progLbl.textContent = `Rendering Video: ${pct}%`;
      if (videoEl.currentTime >= c.end || videoEl.ended) {
        clearInterval(iv);
        pausePlayback();
        recorder.stop();
      }
    }, 100);
  } else {
    state.isPlaying = true;
    state.virtualTime = 0;
    state.lastTs = performance.now();
    const iv2 = setInterval(() => {
      const pct = Math.min(100, Math.round((state.virtualTime / dur) * 100));
      progFill.style.width = `${pct}%`;
      progLbl.textContent = `Rendering Photo Video: ${pct}%`;
      if (state.virtualTime >= dur || !state.isPlaying) {
        clearInterval(iv2);
        pausePlayback();
        recorder.stop();
      }
    }, 100);
  }
}

// 12. RECENT PROJECTS & HELPERS
function saveRecentProject() {
  if (!state.clips.length) return;
  const list = JSON.parse(SafeStore.get('velocut_pro_recent', '[]'));
  list.unshift({
    title: `Project_${list.length + 1}`,
    ratio: state.aspectRatio,
    clips: state.clips.length,
    date: new Date().toLocaleDateString()
  });
  SafeStore.set('velocut_pro_recent', JSON.stringify(list.slice(0, 6)));
}

function renderRecentProjects() {
  const list = JSON.parse(SafeStore.get('velocut_pro_recent', '[]'));
  document.getElementById('recentCountText').textContent = `${list.length} Projects`;
  const box = document.getElementById('recentProjectsList');
  if (!list.length) return;
  box.innerHTML = list.map(p => `
    <div class="recent-item">
      <div><strong>${p.title}</strong><span>${p.ratio} • ${p.clips} Clip(s) • ${p.date}</span></div>
      <span class="status-chip">SAVED</span>
    </div>
  `).join('');
}

function loadImg(url) { return new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = url; }); }
function probeDur(url) { return new Promise(r => { const v = document.createElement('video'); v.preload = 'metadata'; v.onloadedmetadata = () => r(v.duration || 5); v.onerror = () => r(5); v.src = url; }); }
function fmtTime(sec) { const m = Math.floor(sec / 60).toString().padStart(2, '0'); const s = Math.floor(sec % 60).toString().padStart(2, '0'); return `${m}:${s}.${Math.floor((sec % 1) * 10)}`; }
function parseSrtText(raw) {
  return raw.trim().split(/\r?\n\r?\n/).map(b => {
    const l = b.split(/\r?\n/);
    if (l.length < 3 || !l[1].includes('-->')) return null;
    const [a, z] = l[1].split('-->');
    const toS = t => { const [h, m, s] = t.trim().split(',')[0].split(':').map(Number); return h * 3600 + m * 60 + s; };
    return { text: l.slice(2).join(' ').trim(), font: 'Plus Jakarta Sans', color: '#FFF', bg: '#10B981', x: 0.5, y: 0.78, scale: 1, start: toS(a), end: toS(z) };
  }).filter(Boolean);
}
function makeWavBlob(buffer) {
  const ch = buffer.numberOfChannels, sr = buffer.sampleRate, len = buffer.length * ch * 2 + 44;
  const out = new ArrayBuffer(len), v = new DataView(out);
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); v.setUint32(4, len - 8, true); ws(8, 'WAVE'); ws(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true);
  v.setUint16(34, 16, true); ws(36, 'data'); v.setUint32(40, len - 44, true);
  let off = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let c = 0; c < ch; c++) {
      const s = Math.max(-1, Math.min(1, buffer.getChannelData(c)[i]));
      v.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7FFF, true); off += 2;
    }
  }
  return new Blob([out], { type: 'audio/wav' });
}
