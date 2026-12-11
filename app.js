/* ==========================================================================
   VELOCUT STUDIO — Clean 5-Step KineMaster-Style Editor + Direct Finger Drag
   100% AdMob Monetized (No Subscriptions) • Auto Re-Lock on Save & Download
   ========================================================================== */

const ADMOB_CONFIG = {
  appId: 'ca-app-pub-5317235020851620~9004631084',
  appOpenId: 'ca-app-pub-3940256099942544/9257395921',
  bannerId: 'ca-app-pub-3940256099942544/6300978111',
  interstitialId: 'ca-app-pub-3940256099942544/1033173712',
  rewardedId: 'ca-app-pub-3940256099942544/5224354917',
  interstitialCooldownMs: 45000
};

// 1. HYBRID ADMOB MANAGER + ONLINE GATE
const AdManager = {
  lastInterstitialTime: 0,

  isNative() {
    return !!(window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob);
  },

  verifyOnline() {
    if (!navigator.onLine) {
      document.getElementById('offlineGateModal').classList.remove('hidden');
      return false;
    }
    return true;
  },

  async init() {
    if (!this.verifyOnline()) return;
    if (this.isNative()) {
      try {
        const { AdMob } = window.Capacitor.Plugins;
        await AdMob.initialize({ requestTrackingAuthorization: true });
        await AdMob.showBanner({ adId: ADMOB_CONFIG.bannerId, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0 });
        await AdMob.prepareInterstitial({ adId: ADMOB_CONFIG.appOpenId });
        await AdMob.showInterstitial();
      } catch (e) { console.warn('AdMob fallback:', e); }
    }
  },

  async showInterstitial(title = 'Sponsor Break') {
    if (!this.verifyOnline()) return;
    const now = Date.now();
    if (now - this.lastInterstitialTime < ADMOB_CONFIG.interstitialCooldownMs) return;
    this.lastInterstitialTime = now;

    if (this.isNative()) {
      try {
        const { AdMob } = window.Capacitor.Plugins;
        await AdMob.prepareInterstitial({ adId: ADMOB_CONFIG.interstitialId });
        await AdMob.showInterstitial();
        return;
      } catch (e) { console.warn('Interstitial fallback:', e); }
    }
    this.openModal('INTERSTITIAL AD', title, 'Sponsor break between editing steps.', 3, null);
  },

  async showRewarded(featureLabel, onUnlock) {
    if (!this.verifyOnline()) return;
    if (this.isNative()) {
      try {
        const { AdMob } = window.Capacitor.Plugins;
        await AdMob.prepareRewardVideoAd({ adId: ADMOB_CONFIG.rewardedId });
        const reward = await AdMob.showRewardVideoAd();
        if (reward && onUnlock) onUnlock();
        return;
      } catch (e) {
        alert('Ad could not load right now. Please check your internet connection and retry.');
        return;
      }
    }
    this.openModal('REWARDED VIDEO AD', `Unlock: ${featureLabel}`, 'Watch this short sponsor video to unlock this feature for your current project.', 5, onUnlock);
  },

  openModal(badge, title, desc, seconds, callback) {
    const modal = document.getElementById('adSimModal');
    document.getElementById('adModalBadge').textContent = badge;
    document.getElementById('adModalTitle').textContent = title;
    document.getElementById('adModalDesc').textContent = desc;
    const timerEl = document.getElementById('adModalTimer');
    const btnEl = document.getElementById('adModalConfirmBtn');
    modal.classList.remove('hidden');

    let left = seconds;
    timerEl.textContent = `${left}s`;
    btnEl.disabled = true;
    btnEl.textContent = `Please wait (${left}s)...`;

    const timer = setInterval(() => {
      left--;
      if (left > 0) {
        timerEl.textContent = `${left}s`;
        btnEl.textContent = `Please wait (${left}s)...`;
      } else {
        clearInterval(timer);
        timerEl.textContent = 'READY';
        btnEl.disabled = false;
        btnEl.textContent = callback ? '🎁 Claim & Unlock Tool' : '✕ Close Ad';
        btnEl.onclick = () => {
          modal.classList.add('hidden');
          if (callback) callback();
        };
      }
    }, 1000);
  }
};

// 2. SESSION FEATURE UNLOCKS (Auto-resets after Save or Download!)
const sessionUnlocks = new Set();

function requireUnlock(key, label, callback) {
  if (sessionUnlocks.has(key)) { callback(); return; }
  AdManager.showRewarded(label, () => {
    sessionUnlocks.add(key);
    callback();
  });
}

function resetAllFeatureLocks() {
  sessionUnlocks.clear();
  state.watermarkRemoved = false;
  state.chroma.enabled = false;
  state.cinemaBars = false;
  state.videoFade = false;
  state.beatSync = false;
  state.brushActive = false;
  state.activeLut = 'none';
  state.activeFx = 'none';
  state.transition.type = 'none';
  state.visualizer = 'none';
  state.voiceFx = 'normal';
  state.exportRes = '720';
  state.exportFps = '30';

  document.getElementById('selVoiceFx').value = 'normal';
  document.getElementById('selVisualizer').value = 'none';
  document.getElementById('selCaptionStyle').value = 'pill';
  document.getElementById('selPipBlend').value = 'source-over';
  document.getElementById('btnToggleChroma').textContent = '🟩 Chroma Key (Green Screen) 👑';
  document.getElementById('btnToggleBrush').textContent = '✏️ Activate Finger Brush 👑';
  renderLibraries();
  updateExportUI();
}

// 3. BUILT-IN ASSETS & EFFECT LIBRARIES
const BUILTIN_BACKDROPS = [
  { name: 'Obsidian Black', c1: '#090A0F', c2: '#1E293B' },
  { name: 'Pure White', c1: '#F8FAFC', c2: '#E2E8F0' },
  { name: 'Royal Sunset', c1: '#F97316', c2: '#DB2777' },
  { name: 'Ocean Breeze', c1: '#0284C7', c2: '#38BDF8' },
  { name: 'Neon Cyber', c1: '#7C3AED', c2: '#06B6D4' },
  { name: 'Emerald Mist', c1: '#059669', c2: '#34D399' },
  { name: 'Golden Sand', c1: '#D97706', c2: '#FDE047' },
  { name: 'Crimson Red', c1: '#DC2626', c2: '#7F1D1D' },
  { name: 'Midnight Blue', c1: '#1E1B4B', c2: '#312E81' }
];

const LUT_PRESETS = [
  { id: 'none', name: 'Original (Free)', free: true, swatch: 'linear-gradient(135deg,#334155,#64748B)', css: 'none' },
  { id: 'vivid', name: 'Vivid HDR 👑', free: false, swatch: 'linear-gradient(135deg,#EC4899,#F59E0B)', css: 'contrast(118%) saturate(142%) brightness(104%)' },
  { id: 'teal', name: 'Teal & Orange 👑', free: false, swatch: 'linear-gradient(135deg,#0D9488,#F97316)', css: 'contrast(122%) saturate(128%) hue-rotate(-14deg)' },
  { id: 'cyber', name: 'Cyberpunk 👑', free: false, swatch: 'linear-gradient(135deg,#7C3AED,#06B6D4)', css: 'contrast(132%) saturate(165%) hue-rotate(24deg)' },
  { id: 'golden', name: 'Golden Hour 👑', free: false, swatch: 'linear-gradient(135deg,#F59E0B,#FDE047)', css: 'sepia(28%) saturate(145%) brightness(107%)' },
  { id: 'portra', name: 'Kodak Portra 👑', free: false, swatch: 'linear-gradient(135deg,#FDBA74,#FDA4AF)', css: 'contrast(106%) saturate(114%) sepia(14%) brightness(104%)' },
  { id: 'velvia', name: 'Fuji Velvia 👑', free: false, swatch: 'linear-gradient(135deg,#10B981,#3B82F6)', css: 'contrast(124%) saturate(152%) brightness(98%)' },
  { id: 'bleach', name: 'Bleach Bypass 👑', free: false, swatch: 'linear-gradient(135deg,#475569,#94A3B8)', css: 'contrast(148%) saturate(55%) brightness(96%)' },
  { id: 'noir', name: 'Noir B&W 👑', free: false, swatch: 'linear-gradient(135deg,#09090B,#52525B)', css: 'grayscale(100%) contrast(140%)' },
  { id: 'silver', name: 'Silver Screen 👑', free: false, swatch: 'linear-gradient(135deg,#71717A,#E4E4E7)', css: 'grayscale(100%) contrast(112%) brightness(108%)' },
  { id: 'moody', name: 'Moody Dark 👑', free: false, swatch: 'linear-gradient(135deg,#1E1B4B,#312E81)', css: 'brightness(86%) contrast(128%) saturate(85%)' },
  { id: 'gotham', name: 'Gotham 👑', free: false, swatch: 'linear-gradient(135deg,#0F172A,#1E293B)', css: 'brightness(82%) contrast(135%) hue-rotate(185deg) saturate(70%)' },
  { id: 'arctic', name: 'Arctic Frost 👑', free: false, swatch: 'linear-gradient(135deg,#38BDF8,#BAE6FD)', css: 'hue-rotate(16deg) saturate(115%) brightness(108%)' },
  { id: 'emerald', name: 'Emerald 👑', free: false, swatch: 'linear-gradient(135deg,#065F46,#34D399)', css: 'hue-rotate(48deg) saturate(125%) contrast(112%)' },
  { id: 'sunset', name: 'Sunset Blaze 👑', free: false, swatch: 'linear-gradient(135deg,#DC2626,#FB923C)', css: 'sepia(34%) saturate(160%) hue-rotate(-10deg)' },
  { id: 'pastel', name: 'Pastel Dream 👑', free: false, swatch: 'linear-gradient(135deg,#F9A8D4,#C4B5FD)', css: 'contrast(90%) brightness(112%) saturate(118%)' },
  { id: 'vintage70', name: 'Vintage 70s 👑', free: false, swatch: 'linear-gradient(135deg,#92400E,#D97706)', css: 'sepia(45%) contrast(94%) brightness(102%)' },
  { id: 'sepia', name: 'Retro Sepia 👑', free: false, swatch: 'linear-gradient(135deg,#78350F,#B45309)', css: 'sepia(80%) contrast(108%)' },
  { id: 'highkey', name: 'High-Key 👑', free: false, swatch: 'linear-gradient(135deg,#E2E8F0,#FFFFFF)', css: 'brightness(120%) contrast(95%) saturate(105%)' },
  { id: 'anime', name: 'Anime Pop 👑', free: false, swatch: 'linear-gradient(135deg,#8B5CF6,#EC4899)', css: 'contrast(126%) saturate(175%) brightness(106%)' }
];

const FX_LIST = [
  { id: 'none', name: 'None', free: true },
  { id: 'rain', name: '🌧 Rain (Free)', free: true },
  { id: 'bokeh', name: '✨ Bokeh 👑', free: false },
  { id: 'snow', name: '❄️ Snow 👑', free: false },
  { id: 'sparks', name: '🔥 Sparks 👑', free: false },
  { id: 'glitch', name: '🌈 RGB Glitch 👑', free: false },
  { id: 'chromatic', name: '🔮 Chromatic 👑', free: false },
  { id: 'mirror', name: '🪞 Mirror Twin 👑', free: false },
  { id: 'kaleido', name: '💠 Kaleido 👑', free: false },
  { id: 'vhs', name: '📼 VHS Lines 👑', free: false },
  { id: 'grain', name: '🎞 Film Grain 👑', free: false },
  { id: 'lightleak', name: '🌅 Light Leak 👑', free: false },
  { id: 'neonframe', name: '🟪 Neon Frame 👑', free: false },
  { id: 'speedlines', name: '⚡ Speed Lines 👑', free: false },
  { id: 'starfield', name: '🌌 Starfield 👑', free: false }
];

const TRANSITIONS_LIST = [
  { id: 'none', name: 'None', free: true },
  { id: 'fade', name: 'Crossfade (Free)', free: true },
  { id: 'dipblack', name: 'Dip Black 👑', free: false },
  { id: 'flash', name: 'Flash White 👑', free: false },
  { id: 'zoom', name: 'Zoom In 👑', free: false },
  { id: 'zoomout', name: 'Zoom Out 👑', free: false },
  { id: 'slide', name: 'Slide Left 👑', free: false },
  { id: 'slideright', name: 'Slide Right 👑', free: false },
  { id: 'slideup', name: 'Slide Up 👑', free: false },
  { id: 'slidedown', name: 'Slide Down 👑', free: false },
  { id: 'spin', name: 'Spin Swirl 👑', free: false },
  { id: 'wiperight', name: 'Wipe Right 👑', free: false },
  { id: 'iris', name: 'Radial Iris 👑', free: false },
  { id: 'blur', name: 'Blur Dissolve 👑', free: false },
  { id: 'glitchcut', name: 'Glitch Cut 👑', free: false }
];

// 4. APPLICATION STATE (With Direct Touch-Draggable Overlays)
const state = {
  projectName: 'My_Video_01',
  aspectRatio: '16:9',
  bgMode: 'blur',
  bgColor: '#000000',
  zoom: 1,
  clips: [], // { id, type: 'video'|'image', name, url, imgEl, duration, start, end, speed, rotate, flipH, flipV, panStart, panEnd }
  activeClipIndex: 0,
  isPlaying: false,
  virtualPlayTime: 0,
  lastFrameTs: 0,

  activeLut: 'none',
  activeFx: 'none',
  adjustments: { brightness: 100, contrast: 100, saturate: 100, warmth: 0 },
  transition: { type: 'none', duration: 0.7 },
  cinemaBars: false,
  videoFade: false,

  // Interactive Draggable Overlays (Every item has x, y in 0..1 normalized coordinates & scale!)
  pip: { active: false, type: null, name: '', imgEl: null, x: 0.5, y: 0.5, scale: 0.45, opacity: 1, blend: 'source-over' },
  chroma: { enabled: false, color: '#00FF00', similarity: 75, smoothness: 25 },
  captions: [], // { id, text, style, color, bg, start, end, x, y, scale }
  stickers: [], // { id, char, x, y, scale }
  logo: null,   // { imgEl, x, y, scale }
  selectedOverlay: null, // { kind: 'caption'|'sticker'|'pip'|'logo', index: number }

  brushActive: false,
  brushStrokes: [],

  bgmUrl: null,
  bgmName: '',
  voiceFx: 'normal',
  visualizer: 'none',
  beatSync: false,
  origVol: 1,
  bgmVol: 0.75,

  watermarkRemoved: false,
  exportRes: '720',
  exportFps: '30',
  exportBitrate: 5,
  isExporting: false
};

// Undo / Redo History
const undoStack = [];
const redoStack = [];

function saveUndoState() {
  undoStack.push(JSON.stringify({
    aspectRatio: state.aspectRatio, bgMode: state.bgMode, bgColor: state.bgColor,
    activeLut: state.activeLut, activeFx: state.activeFx,
    adjustments: { ...state.adjustments },
    captions: JSON.parse(JSON.stringify(state.captions)),
    stickers: JSON.parse(JSON.stringify(state.stickers)),
    brushStrokes: JSON.parse(JSON.stringify(state.brushStrokes))
  }));
  if (undoStack.length > 25) undoStack.shift();
  redoStack.length = 0;
}

function restoreStateSnapshot(str) {
  Object.assign(state, JSON.parse(str));
  applyAspectRatio(state.aspectRatio);
  renderLibraries();
}

// Media & Canvas Elements
const videoEl = document.getElementById('masterVideoEl');
const pipVideoEl = document.getElementById('pipVideoEl');
const bgmEl = document.getElementById('bgmAudioEl');
const canvas = document.getElementById('previewCanvas');
const ctx = canvas.getContext('2d');
const chromaCanvas = document.createElement('canvas');
const chromaCtx = chromaCanvas.getContext('2d', { willReadFrequently: true });

const particles = Array.from({ length: 50 }, () => ({
  x: Math.random(), y: Math.random(), r: 2 + Math.random() * 5,
  speed: 0.004 + Math.random() * 0.012, drift: (Math.random() - 0.5) * 0.004
}));

// Web Audio Routing
let audioCtx = null, vidSrc = null, bgmSrc = null, vidGain = null, bgmGain = null, bgmFilter = null, analyser = null, freqData = null, exportAudioDest = null;

function initAudioGraph() {
  if (audioCtx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  audioCtx = new AC();
  vidSrc = audioCtx.createMediaElementSource(videoEl);
  bgmSrc = audioCtx.createMediaElementSource(bgmEl);
  vidGain = audioCtx.createGain();
  bgmGain = audioCtx.createGain();
  bgmFilter = audioCtx.createBiquadFilter();
  bgmFilter.type = 'allpass';
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 64;
  freqData = new Uint8Array(analyser.frequencyBinCount);
  exportAudioDest = audioCtx.createMediaStreamDestination();

  vidSrc.connect(vidGain);
  bgmSrc.connect(bgmFilter);
  bgmFilter.connect(bgmGain);
  vidGain.connect(analyser);
  bgmGain.connect(analyser);
  analyser.connect(audioCtx.destination);
  analyser.connect(exportAudioDest);
}

// 5. NAVIGATION HELPER (Clean 5-Step Screen Switching)
function goToScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(screenId).classList.add('active');
}

function openToolSheet(paneId, titleText) {
  const sheet = document.getElementById('editorToolSheet');
  document.getElementById('sheetTitle').textContent = titleText;
  document.querySelectorAll('.sheet-pane').forEach(p => p.classList.add('hidden'));
  document.getElementById(paneId).classList.remove('hidden');
  sheet.classList.remove('hidden');
}

function closeToolSheet() {
  document.getElementById('editorToolSheet').classList.add('hidden');
}

// 6. INITIALIZATION
document.addEventListener('DOMContentLoaded', () => {
  AdManager.init();
  buildBuiltInAssetsGrid();
  renderLibraries();
  renderSavedProjects();
  setupTouchCanvasInteraction();
  bindAllEvents();
  requestAnimationFrame(mainRenderLoop);
});

window.addEventListener('online', () => {
  document.getElementById('offlineGateModal').classList.add('hidden');
});

function buildBuiltInAssetsGrid() {
  const grid = document.getElementById('builtInAssetsGrid');
  grid.innerHTML = '';
  BUILTIN_BACKDROPS.forEach(item => {
    const card = document.createElement('div');
    card.className = 'asset-swatch-card';
    card.style.background = `linear-gradient(135deg, ${item.c1}, ${item.c2})`;
    card.textContent = item.name;
    card.onclick = () => addBuiltInAssetToTimeline(item);
    grid.appendChild(card);
  });
}

function addBuiltInAssetToTimeline(item) {
  const off = document.createElement('canvas');
  off.width = 1280; off.height = 720;
  const octx = off.getContext('2d');
  const grad = octx.createLinearGradient(0, 0, 1280, 720);
  grad.addColorStop(0, item.c1);
  grad.addColorStop(1, item.c2);
  octx.fillStyle = grad;
  octx.fillRect(0, 0, 1280, 720);

  const img = new Image();
  const dur = parseFloat(document.getElementById('setupPhotoDur').value) || 4;
  img.onload = () => {
    state.clips.push({
      id: Date.now() + Math.random(),
      type: 'image',
      name: item.name,
      url: off.toDataURL('image/png'),
      imgEl: img,
      duration: dur,
      start: 0,
      end: dur,
      speed: 1,
      rotate: 0,
      flipH: false,
      flipV: false,
      panStart: 1,
      panEnd: 1.08
    });
    renderPickerTimeline();
  };
  img.src = off.toDataURL('image/png');
}

function renderLibraries() {
  // 20 LUTs
  const lutRow = document.getElementById('lutLibraryRow');
  lutRow.innerHTML = '';
  LUT_PRESETS.forEach(l => {
    const el = document.createElement('div');
    el.className = `lut-pill ${state.activeLut === l.id ? 'active' : ''}`;
    el.innerHTML = `<div class="lut-color-bar" style="background:${l.swatch}"></div><span>${l.name}</span>`;
    el.onclick = () => {
      if (l.free) { state.activeLut = l.id; renderLibraries(); }
      else requireUnlock(`lut_${l.id}`, `Filter: ${l.name}`, () => { state.activeLut = l.id; renderLibraries(); });
    };
    lutRow.appendChild(el);
  });

  // 14 FX
  const fxRow = document.getElementById('fxLibraryRow');
  fxRow.innerHTML = '';
  FX_LIST.forEach(fx => {
    const btn = document.createElement('button');
    btn.className = `chip-btn ${state.activeFx === fx.id ? 'active' : ''}`;
    btn.textContent = fx.name;
    btn.onclick = () => {
      if (fx.free) { state.activeFx = fx.id; renderLibraries(); }
      else requireUnlock(`fx_${fx.id}`, `Effect: ${fx.name}`, () => { state.activeFx = fx.id; renderLibraries(); });
    };
    fxRow.appendChild(btn);
  });

  // 14 Transitions
  const trRow = document.getElementById('transLibraryRow');
  trRow.innerHTML = '';
  TRANSITIONS_LIST.forEach(tr => {
    const btn = document.createElement('button');
    btn.className = `chip-btn ${state.transition.type === tr.id ? 'active' : ''}`;
    btn.textContent = tr.name;
    btn.onclick = () => {
      if (tr.free) { state.transition.type = tr.id; renderLibraries(); }
      else requireUnlock(`tr_${tr.id}`, `Transition: ${tr.name}`, () => { state.transition.type = tr.id; renderLibraries(); });
    };
    trRow.appendChild(btn);
  });
}

// 7. ALL EVENT WIRING (Every Button Tested & Connected)
function bindAllEvents() {
  document.getElementById('retryOnlineBtn').onclick = () => {
    if (navigator.onLine) { document.getElementById('offlineGateModal').classList.add('hidden'); AdManager.init(); }
    else alert('Still offline. Please enable Mobile Data or Wi-Fi.');
  };

  // STEP 1: HOME
  document.getElementById('createNewBtn').onclick = () => startNewProjectWizard('16:9');
  document.getElementById('navCreatePlus').onclick = () => startNewProjectWizard('16:9');
  document.getElementById('homeRatioQuickBtn').onclick = () => startNewProjectWizard('16:9');
  document.getElementById('navQuickReels').onclick = () => startNewProjectWizard('9:16');
  document.getElementById('navQuickYT').onclick = () => startNewProjectWizard('16:9');
  document.getElementById('navQuickAudio').onclick = () => startNewProjectWizard('1:1');
  document.getElementById('homeHelpBtn').onclick = () => {
    alert('How to Edit:\n1. Tap Create New & pick Aspect Ratio.\n2. Select Videos/Photos or Built-in Image Assets.\n3. Use the Right Wheel to add Text, PiP Layers, Effects & Audio.\n4. Drag any Text, Sticker or Photo directly on screen with your finger!');
  };

  // STEP 2: NEW PROJECT SETUP
  document.getElementById('closeSetupBtn').onclick = () => goToScreen('screenHome');
  document.querySelectorAll('.aspect-tile').forEach(tile => {
    tile.onclick = () => {
      document.querySelectorAll('.aspect-tile').forEach(t => t.classList.remove('active'));
      tile.classList.add('active');
      state.aspectRatio = tile.dataset.ratio;
    };
  });
  document.getElementById('toggleAdvancedBtn').onclick = () => {
    document.getElementById('advancedPanel').classList.toggle('hidden');
  };
  document.getElementById('quickImportTopBtn').onclick = () => {
    state.projectName = document.getElementById('setupProjectName').value.trim() || 'My_Video_01';
    state.bgMode = document.getElementById('setupBgMode').value;
    state.bgColor = document.getElementById('setupBgColor').value;
    goToScreen('screenMediaPicker');
    document.getElementById('deviceMediaInput').click();
  };
  document.getElementById('confirmCreateProjectBtn').onclick = () => {
    if (!AdManager.verifyOnline()) return;
    state.projectName = document.getElementById('setupProjectName').value.trim() || 'My_Video_01';
    state.bgMode = document.getElementById('setupBgMode').value;
    state.bgColor = document.getElementById('setupBgColor').value;
    renderPickerTimeline();
    goToScreen('screenMediaPicker');
  };

  // STEP 3: MEDIA & ASSETS PICKER
  document.getElementById('closePickerBtn').onclick = () => {
    if (state.clips.length > 0) enterStudioEditor();
    else goToScreen('screenProjectSetup');
  };
  document.getElementById('pickerDoneBtn').onclick = () => {
    if (!state.clips.length) {
      alert('Please select at least 1 video, photo, or built-in color asset first.');
      return;
    }
    enterStudioEditor();
    AdManager.showInterstitial('Studio Workspace Loaded');
  };
  document.getElementById('deviceMediaInput').onchange = async (e) => {
    await importFilesToTimeline(e.target.files);
    e.target.value = '';
  };

  // STEP 4: STUDIO EDITOR LEFT RAIL
  document.getElementById('edBackBtn').onclick = () => {
    pauseVideo();
    closeToolSheet();
    saveProjectToLocal();
    resetAllFeatureLocks();
    renderSavedProjects();
    goToScreen('screenHome');
    AdManager.showInterstitial('Project Saved • Locks Reset');
  };
  document.getElementById('edUndoBtn').onclick = () => {
    if (!undoStack.length) return;
    redoStack.push(JSON.stringify({ aspectRatio: state.aspectRatio, bgMode: state.bgMode, bgColor: state.bgColor, activeLut: state.activeLut, activeFx: state.activeFx, adjustments: { ...state.adjustments }, captions: state.captions, stickers: state.stickers, brushStrokes: state.brushStrokes }));
    restoreStateSnapshot(undoStack.pop());
  };
  document.getElementById('edRedoBtn').onclick = () => {
    if (!redoStack.length) return;
    undoStack.push(JSON.stringify({ aspectRatio: state.aspectRatio, bgMode: state.bgMode, bgColor: state.bgColor, activeLut: state.activeLut, activeFx: state.activeFx, adjustments: { ...state.adjustments }, captions: state.captions, stickers: state.stickers, brushStrokes: state.brushStrokes }));
    restoreStateSnapshot(redoStack.pop());
  };
  document.getElementById('edCoverBtn').onclick = saveCoverPng;
  document.getElementById('tlThumbnailCard').onclick = saveCoverPng;
  document.getElementById('edSettingsBtn').onclick = () => openToolSheet('sheet-canvas', 'Aspect Ratio & Background');
  document.getElementById('edGridBtn').onclick = () => document.getElementById('safeGridLines').classList.toggle('hidden');

  // STEP 4: CIRCULAR MEDIA WHEEL
  document.getElementById('wheelMediaBtn').onclick = () => {
    pauseVideo();
    closeToolSheet();
    renderPickerTimeline();
    goToScreen('screenMediaPicker');
  };
  document.getElementById('wheelLayerBtn').onclick = () => {
    document.getElementById('wheelMain').classList.add('hidden');
    document.getElementById('wheelLayer').classList.remove('hidden');
  };
  document.getElementById('layerBackBtn').onclick = () => {
    document.getElementById('wheelLayer').classList.add('hidden');
    document.getElementById('wheelMain').classList.remove('hidden');
  };
  document.getElementById('wheelFxBtn').onclick = () => openToolSheet('sheet-fx', 'Filters (20), Effects (14) & Transitions (14)');
  document.getElementById('wheelAudioBtn').onclick = () => openToolSheet('sheet-audio', 'Audio, Voice Changer & Beat Visualizer');
  setupVoiceRecorderButton();

  // Layer Sub-Wheel Buttons
  document.getElementById('layerMediaBtn').onclick = () => document.getElementById('pipOverlayInput').click();
  document.getElementById('pipOverlayInput').onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    state.pip.active = true;
    state.pip.name = file.name.slice(0, 14);
    state.pip.x = 0.5;
    state.pip.y = 0.5;
    if (file.type.startsWith('video/')) {
      state.pip.type = 'video';
      pipVideoEl.src = url;
      pipVideoEl.play().catch(() => {});
    } else {
      state.pip.type = 'image';
      const img = new Image();
      img.onload = () => { state.pip.imgEl = img; };
      img.src = url;
    }
    state.selectedOverlay = { kind: 'pip', index: 0 };
    openToolSheet('sheet-pip', 'PiP Layer, Blending & Chroma Key');
  };
  document.getElementById('layerEffectBtn').onclick = () => openToolSheet('sheet-fx', 'Live Screen Effects & LUTs');
  document.getElementById('layerTextBtn').onclick = () => openToolSheet('sheet-text', 'Draggable Text, Captions & Logo');
  document.getElementById('layerStickerBtn').onclick = () => openToolSheet('sheet-stickers', 'Draggable Stickers');
  document.getElementById('layerDrawBtn').onclick = () => openToolSheet('sheet-draw', 'Handwriting Finger Brush');

  document.getElementById('closeToolSheetBtn').onclick = closeToolSheet;
  document.getElementById('edPlayPauseBtn').onclick = togglePlayPause;
  document.getElementById('edScrubber').oninput = (e) => {
    const clip = getActiveClip();
    if (!clip) return;
    const dur = Math.max(0.1, clip.end - clip.start);
    const offset = (parseFloat(e.target.value) / 100) * dur;
    if (clip.type === 'video') videoEl.currentTime = clip.start + offset;
    else state.virtualPlayTime = offset;
  };

  // SHEET 1: CLIP CONTROLS
  document.getElementById('clipSplitBtn').onclick = splitCurrentClip;
  document.getElementById('clipCloneBtn').onclick = cloneCurrentClip;
  document.getElementById('clipDeleteBtn').onclick = deleteCurrentClip;
  document.getElementById('clipRotateBtn').onclick = () => { const c = getActiveClip(); if (c) c.rotate = (c.rotate + 90) % 360; };
  document.getElementById('clipFlipHBtn').onclick = () => { const c = getActiveClip(); if (c) c.flipH = !c.flipH; };
  document.getElementById('clipFlipVBtn').onclick = () => { const c = getActiveClip(); if (c) c.flipV = !c.flipV; };

  document.getElementById('rngTrimStart').oninput = (e) => {
    const c = getActiveClip();
    if (!c) return;
    const v = parseFloat(e.target.value);
    if (v < c.end - 0.3) { c.start = v; document.getElementById('lblTrimStart').textContent = `${v.toFixed(1)}s`; if (c.type === 'video') videoEl.currentTime = v; }
  };
  document.getElementById('rngTrimEnd').oninput = (e) => {
    const c = getActiveClip();
    if (!c) return;
    const v = parseFloat(e.target.value);
    if (v > c.start + 0.3) { c.end = v; document.getElementById('lblTrimEnd').textContent = `${v.toFixed(1)}s`; renderEditorTimeline(); }
  };
  document.getElementById('rngPanStart').oninput = (e) => {
    const c = getActiveClip();
    if (c) { c.panStart = parseFloat(e.target.value); document.getElementById('lblPanStart').textContent = `${c.panStart.toFixed(2)}x`; }
  };
  document.getElementById('rngPanEnd').oninput = (e) => {
    const c = getActiveClip();
    if (c) { c.panEnd = parseFloat(e.target.value); document.getElementById('lblPanEnd').textContent = `${c.panEnd.toFixed(2)}x`; }
  };
  document.getElementById('selClipSpeed').onchange = (e) => {
    const c = getActiveClip();
    if (c) { c.speed = parseFloat(e.target.value); if (c.type === 'video') videoEl.playbackRate = c.speed; }
  };
  document.getElementById('btnCinemaBars').onclick = (e) => {
    requireUnlock('cinema', 'Cinema 2.35:1 Bars', () => { state.cinemaBars = !state.cinemaBars; e.target.classList.toggle('active', state.cinemaBars); });
  };
  document.getElementById('btnVideoFade').onclick = (e) => {
    requireUnlock('fade', 'Smooth Video Fade In/Out', () => { state.videoFade = !state.videoFade; e.target.classList.toggle('active', state.videoFade); });
  };

  // SHEET 2: TEXT & LOGO (DRAGGABLE WITH FINGER)
  document.getElementById('selCaptionStyle').onchange = (e) => {
    const v = e.target.value;
    if (v === 'pill') return;
    e.target.value = 'pill';
    requireUnlock(`cap_${v}`, `Caption Style: ${v.toUpperCase()}`, () => { e.target.value = v; });
  };
  document.getElementById('rngCapStart').oninput = (e) => { document.getElementById('lblCapStart').textContent = `${parseFloat(e.target.value).toFixed(1)}s`; };
  document.getElementById('rngCapEnd').oninput = (e) => { document.getElementById('lblCapEnd').textContent = `${parseFloat(e.target.value).toFixed(1)}s`; };

  document.getElementById('btnAddCaption').onclick = () => {
    const txt = document.getElementById('inpCaptionText').value.trim();
    if (!txt) return;
    saveUndoState();
    state.captions.push({
      id: Date.now() + Math.random(),
      text: txt,
      style: document.getElementById('selCaptionStyle').value,
      color: document.getElementById('colCaptionText').value,
      bg: document.getElementById('colCaptionBg').value,
      start: parseFloat(document.getElementById('rngCapStart').value),
      end: parseFloat(document.getElementById('rngCapEnd').value),
      x: 0.5,
      y: 0.78,
      scale: 1
    });
    state.selectedOverlay = { kind: 'caption', index: state.captions.length - 1 };
    document.getElementById('inpCaptionText').value = '';
  };

  document.getElementById('inpSrtFile').onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const parsed = parseSrtFile(await f.text());
    if (parsed.length) { state.captions.push(...parsed); alert(`Added ${parsed.length} subtitles! Tap any text on screen to drag.`); }
  };

  document.getElementById('inpBrandLogo').onchange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    requireUnlock('logo', 'Draggable Brand Logo', () => {
      const img = new Image();
      img.onload = () => {
        state.logo = { imgEl: img, x: 0.82, y: 0.14, scale: 1 };
        state.selectedOverlay = { kind: 'logo', index: 0 };
      };
      img.src = URL.createObjectURL(f);
    });
  };

  document.getElementById('btnRemoveWatermark').onclick = () => {
    requireUnlock('watermark', 'Remove VeloCut Watermark', () => {
      state.watermarkRemoved = true;
      updateExportUI();
      alert('Watermark removed for this project!');
    });
  };

  document.getElementById('btnDeleteSelectedOverlay').onclick = deleteSelectedOverlayItem;

  // SHEET 3: PiP & CHROMA KEY
  document.getElementById('selPipBlend').onchange = (e) => {
    const m = e.target.value;
     if (m === 'source-over') { state.pip.blend = m; return; }
    e.target.value = state.pip.blend;
    requireUnlock(`blend_${m}`, `Blend Mode: ${m.toUpperCase()}`, () => { e.target.value = m; state.pip.blend = m; });
  };
  document.getElementById('btnToggleChroma').onclick = () => {
    requireUnlock('chroma', 'Chroma Key Green Screen', () => {
      state.chroma.enabled = !state.chroma.enabled;
      document.getElementById('btnToggleChroma').textContent = state.chroma.enabled ? '🟩 Chroma Key: ON' : '🟩 Chroma Key (Green Screen) 👑';
    });
  };
  document.getElementById('colChromaKey').oninput = (e) => { state.chroma.color = e.target.value; };
  document.getElementById('rngPipScale').oninput = (e) => { state.pip.scale = parseFloat(e.target.value); };
  document.getElementById('rngPipOpacity').oninput = (e) => { state.pip.opacity = parseFloat(e.target.value); };
  document.getElementById('rngChromaSim').oninput = (e) => { state.chroma.similarity = parseInt(e.target.value, 10); };
  document.getElementById('rngChromaSmooth').oninput = (e) => { state.chroma.smoothness = parseInt(e.target.value, 10); };
  document.getElementById('btnRemovePip').onclick = () => { state.pip.active = false; pipVideoEl.pause(); closeToolSheet(); };

  // SHEET 4: COLOR ADJUSTMENTS
  ['Bright', 'Contrast', 'Saturate', 'Warmth'].forEach(k => {
    const mapKey = { Bright: 'brightness', Contrast: 'contrast', Saturate: 'saturate', Warmth: 'warmth' }[k];
    document.getElementById(`rng${k}`).oninput = (e) => { state.adjustments[mapKey] = parseInt(e.target.value, 10); };
  });

  // SHEET 5: STICKERS (DRAGGABLE WITH FINGER)
  document.querySelectorAll('.sticker-tile').forEach(btn => {
    btn.onclick = () => {
      const char = btn.dataset.sticker;
      const add = () => {
        state.stickers.push({ id: Date.now() + Math.random(), char, x: 0.5, y: 0.35, scale: 1 });
        state.selectedOverlay = { kind: 'sticker', index: state.stickers.length - 1 };
      };
      if (btn.dataset.free === 'true') add();
      else requireUnlock(`st_${char}`, `Sticker ${char}`, add);
    };
  });
  document.getElementById('rngSelectedSize').oninput = (e) => {
    const val = parseFloat(e.target.value);
    const sel = state.selectedOverlay;
    if (!sel) return;
    if (sel.kind === 'caption' && state.captions[sel.index]) state.captions[sel.index].scale = val;
    if (sel.kind === 'sticker' && state.stickers[sel.index]) state.stickers[sel.index].scale = val;
    if (sel.kind === 'pip' && state.pip.active) state.pip.scale = val * 0.45;
    if (sel.kind === 'logo' && state.logo) state.logo.scale = val;
  };
  document.getElementById('btnClearStickers').onclick = () => { state.stickers = []; state.selectedOverlay = null; };

  // SHEET 6: HANDWRITING BRUSH
  document.getElementById('btnToggleBrush').onclick = () => {
    requireUnlock('brush', 'Finger Brush Drawing', () => {
      state.brushActive = !state.brushActive;
      document.getElementById('btnToggleBrush').textContent = state.brushActive ? '✏️ Brush: ON (Draw on Screen)' : '✏️ Activate Finger Brush 👑';
    });
  };
  document.getElementById('btnUndoBrush').onclick = () => { state.brushStrokes.pop(); };
  document.getElementById('btnClearBrush').onclick = () => { state.brushStrokes = []; };

  // SHEET 7: AUDIO, VOICE CHANGER & VISUALIZER
  document.getElementById('inpBgmAudio').onchange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    state.bgmUrl = URL.createObjectURL(f);
    state.bgmName = f.name;
    bgmEl.src = state.bgmUrl;
  };
  document.getElementById('selVoiceFx').onchange = (e) => {
    const v = e.target.value;
    if (v === 'normal') { state.voiceFx = v; applyVoiceEffect(v); return; }
    e.target.value = state.voiceFx;
    requireUnlock(`voice_${v}`, `Voice FX: ${v.toUpperCase()}`, () => { e.target.value = v; state.voiceFx = v; applyVoiceEffect(v); });
  };
  document.getElementById('selVisualizer').onchange = (e) => {
    const v = e.target.value;
    if (v === 'none' || v === 'bars') { state.visualizer = v; return; }
    e.target.value = state.visualizer;
    requireUnlock(`vis_${v}`, `Visualizer: ${v.toUpperCase()}`, () => { e.target.value = v; state.visualizer = v; });
  };
  document.getElementById('btnBeatSync').onclick = (e) => {
    requireUnlock('beatsync', 'Beat-Sync Auto Zoom', () => { state.beatSync = !state.beatSync; e.target.classList.toggle('active', state.beatSync); });
  };
  document.getElementById('rngOrigVol').oninput = (e) => { state.origVol = parseFloat(e.target.value); if (vidGain) vidGain.gain.value = state.origVol; };
  document.getElementById('rngBgmVol').oninput = (e) => { state.bgmVol = parseFloat(e.target.value); if (bgmGain) bgmGain.gain.value = state.bgmVol; };
  document.getElementById('btnExtractWav').onclick = extractClipAudioWav;

  // SHEET 8: RATIO & BG
  document.querySelectorAll('.ed-ratio-btn').forEach(b => {
    b.onclick = () => { applyAspectRatio(b.dataset.ratio); };
  });
  document.querySelectorAll('.ed-bg-btn').forEach(b => {
    b.onclick = () => {
      document.querySelectorAll('.ed-bg-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      state.bgMode = b.dataset.bg;
    };
  });
  document.getElementById('colEdBg').oninput = (e) => { state.bgColor = e.target.value; };
  document.getElementById('rngEdZoom').oninput = (e) => { state.zoom = parseFloat(e.target.value); };

  // STEP 5: EXPORT SCREEN
  document.getElementById('edExportOpenBtn').onclick = () => {
    if (!AdManager.verifyOnline()) return;
    pauseVideo();
    closeToolSheet();
    updateExportUI();
    goToScreen('screenExport');
  };
  document.getElementById('closeExportBtn').onclick = () => {
    if (!state.isExporting) goToScreen('screenEditor');
  };
  document.querySelectorAll('#expResList .wheel-opt').forEach(opt => {
    opt.onclick = () => {
      const res = opt.dataset.res;
      const selectRes = () => {
        state.exportRes = res;
        document.querySelectorAll('#expResList .wheel-opt').forEach(o => o.classList.toggle('active', o.dataset.res === res));
        updateExportUI();
      };
      if (res === '1080') requireUnlock('1080p', 'FHD 1080p Export', selectRes);
      else selectRes();
    };
  });
  document.querySelectorAll('#expFpsList .wheel-opt').forEach(opt => {
    opt.onclick = () => {
      const fps = opt.dataset.fps;
      const selectFps = () => {
        state.exportFps = fps;
        document.querySelectorAll('#expFpsList .wheel-opt').forEach(o => o.classList.toggle('active', o.dataset.fps === fps));
        updateExportUI();
      };
      if (fps === '60') requireUnlock('60fps', '60 FPS Smooth Export', selectFps);
      else selectFps();
    };
  });
  document.getElementById('expBitrateSlider').oninput = (e) => {
    state.exportBitrate = parseFloat(e.target.value);
    updateExportUI();
  };
  document.getElementById('expUnlockWmBtn').onclick = () => {
    requireUnlock('watermark', 'Remove Watermark', () => { state.watermarkRemoved = true; updateExportUI(); });
  };
  document.getElementById('startSaveVideoBtn').onclick = exportMasterVideo;
}

// 8. DIRECT FINGER TOUCH DRAG & BRUSH ENGINE ON CANVAS
function setupTouchCanvasInteraction() {
  let activeDrag = false;
  let dragOffsetX = 0;
  let dragOffsetY = 0;
  let isDrawingStroke = false;

  const getNormPos = (e) => {
    const rect = canvas.getBoundingClientRect();
    const pt = e.touches ? e.touches[0] : e;
    return {
      nx: Math.min(0.98, Math.max(0.02, (pt.clientX - rect.left) / rect.width)),
      ny: Math.min(0.98, Math.max(0.02, (pt.clientY - rect.top) / rect.height))
    };
  };

  const hitTestOverlay = (nx, ny) => {
    // Check Stickers (topmost)
    for (let i = state.stickers.length - 1; i >= 0; i--) {
      const s = state.stickers[i];
      if (Math.hypot(nx - s.x, ny - s.y) < 0.09 * s.scale) return { kind: 'sticker', index: i, item: s };
    }
    // Check Captions
    for (let i = state.captions.length - 1; i >= 0; i--) {
      const c = state.captions[i];
      if (Math.abs(nx - c.x) < 0.22 * c.scale && Math.abs(ny - c.y) < 0.07 * c.scale) return { kind: 'caption', index: i, item: c };
    }
    // Check Brand Logo
    if (state.logo && Math.hypot(nx - state.logo.x, ny - state.logo.y) < 0.12 * state.logo.scale) {
      return { kind: 'logo', index: 0, item: state.logo };
    }
    // Check PiP Layer
    if (state.pip.active && Math.hypot(nx - state.pip.x, ny - state.pip.y) < 0.22 * state.pip.scale) {
      return { kind: 'pip', index: 0, item: state.pip };
    }
    return null;
  };

  const onPointerDown = (e) => {
    const { nx, ny } = getNormPos(e);
    if (state.brushActive) {
      isDrawingStroke = true;
      state.brushStrokes.push({
        color: document.getElementById('colBrush').value,
        size: parseInt(document.getElementById('rngBrushSize').value, 10),
        points: [{ x: nx, y: ny }]
      });
      return;
    }

    const hit = hitTestOverlay(nx, ny);
    if (hit) {
      e.preventDefault();
      state.selectedOverlay = { kind: hit.kind, index: hit.index };
      activeDrag = true;
      dragOffsetX = nx - hit.item.x;
      dragOffsetY = ny - hit.item.y;
    } else {
      state.selectedOverlay = null;
    }
  };

  const onPointerMove = (e) => {
    const { nx, ny } = getNormPos(e);
    if (isDrawingStroke && state.brushActive) {
      e.preventDefault();
      state.brushStrokes[state.brushStrokes.length - 1].points.push({ x: nx, y: ny });
      return;
    }
    if (!activeDrag || !state.selectedOverlay) return;
    e.preventDefault();
    const sel = state.selectedOverlay;
    let target = null;
    if (sel.kind === 'caption') target = state.captions[sel.index];
    else if (sel.kind === 'sticker') target = state.stickers[sel.index];
    else if (sel.kind === 'pip') target = state.pip;
    else if (sel.kind === 'logo') target = state.logo;

    if (target) {
      target.x = Math.min(0.95, Math.max(0.05, nx - dragOffsetX));
      target.y = Math.min(0.95, Math.max(0.05, ny - dragOffsetY));
    }
  };

  const onPointerUp = () => {
    activeDrag = false;
    isDrawingStroke = false;
  };

  canvas.addEventListener('mousedown', onPointerDown);
  canvas.addEventListener('mousemove', onPointerMove);
  window.addEventListener('mouseup', onPointerUp);
  canvas.addEventListener('touchstart', onPointerDown, { passive: false });
  canvas.addEventListener('touchmove', onPointerMove, { passive: false });
  window.addEventListener('touchend', onPointerUp);
}

function deleteSelectedOverlayItem() {
  const sel = state.selectedOverlay;
  if (!sel) return;
  if (sel.kind === 'caption') state.captions.splice(sel.index, 1);
  else if (sel.kind === 'sticker') state.stickers.splice(sel.index, 1);
  else if (sel.kind === 'pip') { state.pip.active = false; pipVideoEl.pause(); }
  else if (sel.kind === 'logo') state.logo = null;
  state.selectedOverlay = null;
}

// 9. PROJECT WORKFLOW & TIMELINE MANAGEMENT
function startNewProjectWizard(ratio) {
  if (!AdManager.verifyOnline()) return;
  state.clips = [];
  state.captions = [];
  state.stickers = [];
  state.brushStrokes = [];
  state.pip.active = false;
  state.logo = null;
  state.aspectRatio = ratio;
  document.querySelectorAll('.aspect-tile').forEach(t => t.classList.toggle('active', t.dataset.ratio === ratio));
  goToScreen('screenProjectSetup');
}

async function importFilesToTimeline(fileList) {
  if (!fileList || !fileList.length) return;
  const photoDur = parseFloat(document.getElementById('setupPhotoDur').value) || 4;
  for (const file of Array.from(fileList)) {
    const url = URL.createObjectURL(file);
    if (file.type.startsWith('image/')) {
      const img = await loadImageAsync(url);
      state.clips.push({
        id: Date.now() + Math.random(), type: 'image', name: file.name.slice(0, 12),
        url, imgEl: img, duration: photoDur, start: 0, end: photoDur,
        speed: 1, rotate: 0, flipH: false, flipV: false, panStart: 1, panEnd: 1.08
      });
    } else {
      const dur = await probeVideoDuration(url);
      state.clips.push({
        id: Date.now() + Math.random(), type: 'video', name: file.name.slice(0, 12),
        url, imgEl: null, duration: dur, start: 0, end: dur,
        speed: 1, rotate: 0, flipH: false, flipV: false, panStart: 1, panEnd: 1
      });
    }
  }
  renderPickerTimeline();
}

function loadImageAsync(url) {
  return new Promise(res => {
    const img = new Image();
    img.onload = () => res(img);
    img.src = url;
  });
}

function probeVideoDuration(url) {
  return new Promise(res => {
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.onloadedmetadata = () => res(v.duration || 5);
    v.onerror = () => res(5);
    v.src = url;
  });
}

function renderPickerTimeline() {
  const strip = document.getElementById('pickerTimelineStrip');
  const totalSec = state.clips.reduce((acc, c) => acc + (c.end - c.start), 0);
  document.getElementById('pickerTotalTime').textContent = fmtTime(totalSec);

  if (!state.clips.length) {
     strip.innerHTML = '<span class="empty-tl-msg">Select videos/photos from Phone Gallery or tap any Asset above</span>';
    return;
  }
  strip.innerHTML = '';
  state.clips.forEach((c, idx) => {
    const chip = document.createElement('div');
    chip.className = 'picked-clip-chip';
    chip.textContent = `${c.type === 'video' ? '🎬' : '🖼'} ${c.name} (${(c.end - c.start).toFixed(1)}s) ✕`;
    chip.onclick = () => { state.clips.splice(idx, 1); renderPickerTimeline(); };
    strip.appendChild(chip);
  });
}

function enterStudioEditor() {
  applyAspectRatio(state.aspectRatio);
  loadClipIntoEditor(0);
  renderEditorTimeline();
  goToScreen('screenEditor');
}

function applyAspectRatio(ratio) {
  state.aspectRatio = ratio;
  const dims = {
    '16:9': [1280, 720], '9:16': [720, 1280], '1:1': [1080, 1080],
    '4:3': [1024, 768], '3:4': [768, 1024], '4:5': [864, 1080], '2.35:1': [1280, 544]
  };
  const [w, h] = dims[ratio] || [1280, 720];
  canvas.width = w;
  canvas.height = h;
  document.getElementById('edRatioPill').textContent = ratio;
}

function getActiveClip() { return state.clips[state.activeClipIndex] || null; }

function loadClipIntoEditor(index) {
  if (index < 0 || index >= state.clips.length) return;
  state.activeClipIndex = index;
  state.virtualPlayTime = 0;
  const clip = state.clips[index];
  if (clip.type === 'video') {
    videoEl.src = clip.url;
    videoEl.currentTime = clip.start;
    videoEl.playbackRate = clip.speed;
  }
  // Sync Clip Sheet Sliders
  const s1 = document.getElementById('rngTrimStart'), s2 = document.getElementById('rngTrimEnd');
  s1.max = clip.duration; s2.max = clip.duration;
  s1.value = clip.start; s2.value = clip.end;
  document.getElementById('lblTrimStart').textContent = `${clip.start.toFixed(1)}s`;
  document.getElementById('lblTrimEnd').textContent = `${clip.end.toFixed(1)}s`;
  document.getElementById('rngPanStart').value = clip.panStart;
  document.getElementById('rngPanEnd').value = clip.panEnd;
  document.getElementById('lblPanStart').textContent = `${clip.panStart.toFixed(2)}x`;
  document.getElementById('lblPanEnd').textContent = `${clip.panEnd.toFixed(2)}x`;
  document.getElementById('selClipSpeed').value = String(clip.speed);
  renderEditorTimeline();
}

function renderEditorTimeline() {
  const row = document.getElementById('edMainClipsRow');
  row.innerHTML = '';
  state.clips.forEach((c, idx) => {
    const el = document.createElement('div');
    el.className = `ed-clip-block ${idx === state.activeClipIndex ? 'active' : ''}`;
    el.innerHTML = `<span>#${idx + 1} ${c.name}</span><small>${(c.end - c.start).toFixed(1)}s • Tap to Edit</small>`;
    el.onclick = () => {
      loadClipIntoEditor(idx);
      openToolSheet('sheet-clip', `Clip #${idx + 1} — Trim, Split & Speed`);
    };
    row.appendChild(el);
  });
}

function splitCurrentClip() {
  const clip = getActiveClip();
  if (!clip) return;
  const cur = clip.type === 'video' ? videoEl.currentTime : clip.start + state.virtualPlayTime;
  if (cur <= clip.start + 0.3 || cur >= clip.end - 0.3) {
    alert('Move the red playhead to the middle of the clip before splitting.');
    return;
  }
  const second = { ...clip, id: Date.now() + Math.random(), start: cur };
  clip.end = cur;
  state.clips.splice(state.activeClipIndex + 1, 0, second);
  loadClipIntoEditor(state.activeClipIndex);
}

function cloneCurrentClip() {
  const clip = getActiveClip();
  if (!clip) return;
  state.clips.splice(state.activeClipIndex + 1, 0, { ...clip, id: Date.now() + Math.random() });
  renderEditorTimeline();
}

function deleteCurrentClip() {
  if (state.clips.length <= 1) { alert('At least 1 clip is required.'); return; }
  state.clips.splice(state.activeClipIndex, 1);
  loadClipIntoEditor(Math.max(0, state.activeClipIndex - 1));
}

// 10. PLAYBACK & REAL-TIME GPU CANVAS RENDERING
function togglePlayPause() {
  initAudioGraph();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  if (state.isPlaying) { pauseVideo(); return; }

  const clip = getActiveClip();
  if (!clip) return;
  state.isPlaying = true;
  state.lastFrameTs = performance.now();
  document.getElementById('edPlayPauseBtn').textContent = '❚❚';

  if (clip.type === 'video') {
    if (videoEl.currentTime >= clip.end || videoEl.currentTime < clip.start) videoEl.currentTime = clip.start;
    videoEl.play().catch(() => {});
  }
  if (state.pip.active && state.pip.type === 'video') pipVideoEl.play().catch(() => {});
  if (state.bgmUrl) { bgmEl.currentTime = 0; bgmEl.play().catch(() => {}); }
}

function pauseVideo() {
  state.isPlaying = false;
  videoEl.pause();
  pipVideoEl.pause();
  bgmEl.pause();
  document.getElementById('edPlayPauseBtn').textContent = '▶';
}

function mainRenderLoop(nowTs) {
  const dt = Math.min(0.1, (nowTs - (state.lastFrameTs || nowTs)) / 1000);
  state.lastFrameTs = nowTs;

  const clip = getActiveClip();
  if (clip) {
    const clipDur = Math.max(0.1, clip.end - clip.start);
    let relTime = 0;

    if (clip.type === 'video') {
      relTime = Math.max(0, videoEl.currentTime - clip.start);
      if (state.isPlaying && videoEl.currentTime >= clip.end) advanceOrStopClip();
    } else {
      if (state.isPlaying) {
        state.virtualPlayTime += dt * clip.speed;
        if (state.virtualPlayTime >= clipDur) advanceOrStopClip();
      }
      relTime = Math.min(clipDur, state.virtualPlayTime);
    }

    document.getElementById('edCurrentTime').textContent = fmtTime(relTime);
    document.getElementById('edTotalTime').textContent = fmtTime(clipDur);
    document.getElementById('edScrubber').value = Math.min(100, (relTime / clipDur) * 100);

    drawStudioFrame(clip, relTime, clipDur);
  }
  requestAnimationFrame(mainRenderLoop);
}

function advanceOrStopClip() {
  if (state.activeClipIndex < state.clips.length - 1) {
    loadClipIntoEditor(state.activeClipIndex + 1);
    const next = getActiveClip();
    if (next && next.type === 'video') videoEl.play().catch(() => {});
  } else {
    pauseVideo();
    const first = getActiveClip();
    if (first && first.type === 'video') videoEl.currentTime = first.start;
    state.virtualPlayTime = 0;
  }
}

function drawStudioFrame(clip, relTime, clipDur) {
  const cw = canvas.width, ch = canvas.height;
  const srcMedia = clip.type === 'video' ? videoEl : clip.imgEl;
  if (!srcMedia || (clip.type === 'video' && videoEl.readyState < 2)) return;

  const mw = srcMedia.videoWidth || srcMedia.width || cw;
  const mh = srcMedia.videoHeight || srcMedia.height || ch;

  ctx.save();
  ctx.clearRect(0, 0, cw, ch);

  // 1. Background Fill
  if (state.bgMode === 'blur') {
    ctx.save();
    ctx.filter = 'blur(26px) brightness(65%)';
    const sc = Math.max(cw / mw, ch / mh) * 1.1;
    ctx.drawImage(srcMedia, (cw - mw * sc) / 2, (ch - mh * sc) / 2, mw * sc, mh * sc);
    ctx.restore();
  } else {
    ctx.fillStyle = state.bgColor;
    ctx.fillRect(0, 0, cw, ch);
  }

  // 2. Beat-Sync & Transitions
  let beatScale = 1;
  if (state.beatSync && analyser && freqData) {
    analyser.getByteFrequencyData(freqData);
    const bass = (freqData[1] || 0) / 255;
    if (bass > 0.65) beatScale = 1 + (bass - 0.65) * 0.25;
  }

  let tAlpha = 1, tScale = 1, tOffX = 0, tOffY = 0, tRot = 0, tBlur = 0, flashA = 0, dipA = 0;
  const tr = state.transition.type;
  if (tr !== 'none' && relTime < state.transition.duration) {
    const p = Math.min(1, relTime / state.transition.duration);
    if (tr === 'fade') tAlpha = p;
    else if (tr === 'dipblack') dipA = 1 - p;
    else if (tr === 'flash') flashA = 1 - p;
    else if (tr === 'zoom') tScale = 0.72 + 0.28 * p;
    else if (tr === 'zoomout') tScale = 1.45 - 0.45 * p;
    else if (tr === 'slide') tOffX = (1 - p) * cw;
    else if (tr === 'slideright') tOffX = -(1 - p) * cw;
    else if (tr === 'slideup') tOffY = (1 - p) * ch;
    else if (tr === 'slidedown') tOffY = -(1 - p) * ch;
    else if (tr === 'spin') { tRot = (1 - p) * Math.PI; tScale = 0.2 + 0.8 * p; }
    else if (tr === 'blur') tBlur = (1 - p) * 20;
    else if (tr === 'glitchcut') tOffX = (Math.random() - 0.5) * 40 * (1 - p);
    else if (tr === 'wiperight') { ctx.beginPath(); ctx.rect(0, 0, cw * p, ch); ctx.clip(); }
    else if (tr === 'iris') { ctx.beginPath(); ctx.arc(cw / 2, ch / 2, Math.hypot(cw, ch) * 0.55 * p, 0, Math.PI * 2); ctx.clip(); }
  }

  const panScale = clip.panStart + (clip.panEnd - clip.panStart) * Math.min(1, relTime / clipDur);
  const totalScale = state.zoom * tScale * panScale * beatScale;

  // 3. Base Clip + Color LUT
  ctx.save();
  ctx.globalAlpha = tAlpha;
  ctx.filter = buildCssFilter(tBlur);
  ctx.translate(cw / 2 + tOffX, ch / 2 + tOffY);
  ctx.rotate((clip.rotate * Math.PI) / 180 + tRot);
  ctx.scale((clip.flipH ? -1 : 1) * totalScale, (clip.flipV ? -1 : 1) * totalScale);

  const isRot = clip.rotate === 90 || clip.rotate === 270;
  const fit = isRot ? Math.min(cw / mh, ch / mw) : Math.min(cw / mw, ch / mh);
  const dw = mw * fit, dh = mh * fit;
  ctx.drawImage(srcMedia, -dw / 2, -dh / 2, dw, dh);

  if (state.activeFx === 'mirror') { ctx.scale(-1, 1); ctx.drawImage(srcMedia, 0, -dh / 2, dw / 2, dh); }
  if (state.activeFx === 'kaleido') {
    ctx.save(); ctx.scale(-1, 1); ctx.globalAlpha = 0.5;
    ctx.drawImage(srcMedia, -dw / 2, -dh / 2, dw, dh);
    ctx.scale(1, -1); ctx.drawImage(srcMedia, -dw / 2, -dh / 2, dw, dh); ctx.restore();
  }
  ctx.restore();

  if (dipA > 0) { ctx.fillStyle = `rgba(0,0,0,${dipA})`; ctx.fillRect(0, 0, cw, ch); }
  if (flashA > 0) { ctx.fillStyle = `rgba(255,255,255,${flashA})`; ctx.fillRect(0, 0, cw, ch); }

  // 4. Draggable PiP Layer + Chroma Key
  if (state.pip.active) {
    const pEl = state.pip.type === 'video' ? pipVideoEl : state.pip.imgEl;
    if (pEl && (state.pip.type === 'image' || pipVideoEl.readyState >= 2)) {
      const pw = pEl.videoWidth || pEl.width || 320, ph = pEl.videoHeight || pEl.height || 320;
      const tw = cw * state.pip.scale, th = (ph / pw) * tw;
      const px = state.pip.x * cw - tw / 2, py = state.pip.y * ch - th / 2;
      ctx.save();
      ctx.globalAlpha = state.pip.opacity;
      ctx.globalCompositeOperation = state.pip.blend;
      if (state.chroma.enabled) ctx.drawImage(applyChromaFilter(pEl, pw, ph), px, py, tw, th);
      else ctx.drawImage(pEl, px, py, tw, th);
      ctx.restore();

      if (state.selectedOverlay && state.selectedOverlay.kind === 'pip') drawSelectionBox(px, py, tw, th);
    }
  }

  // 5. Screen FX
  renderScreenFx(cw, ch);

  // 6. Handwriting Brush Strokes
  state.brushStrokes.forEach(st => {
    if (st.points.length < 2) return;
    ctx.save();
    ctx.strokeStyle = st.color; ctx.lineWidth = st.size; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(st.points[0].x * cw, st.points[0].y * ch);
    for (let i = 1; i < st.points.length; i++) ctx.lineTo(st.points[i].x * cw, st.points[i].y * ch);
    ctx.stroke();
    ctx.restore();
  });

  // 7. Music Visualizer
  if (state.visualizer !== 'none' && analyser && freqData) {
    analyser.getByteFrequencyData(freqData);
    renderVisualizer(cw, ch, freqData);
  }

  // 8. Draggable Captions
  state.captions.forEach((cap, idx) => {
    if (relTime < cap.start || relTime > cap.end) return;
    ctx.save();
    const px = cap.x * cw, py = cap.y * ch;
    const fSize = Math.round(cw * 0.05 * cap.scale);
    ctx.font = `800 ${fSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const m = ctx.measureText(cap.text);
    const boxW = m.width + 36, boxH = fSize + 18;

    if (cap.style === 'pill' || cap.style === 'karaoke') {
      ctx.fillStyle = cap.bg;
      ctx.beginPath(); ctx.roundRect(px - boxW / 2, py - boxH / 2, boxW, boxH, 12); ctx.fill();
    } else if (cap.style === 'neon') { ctx.shadowColor = cap.bg; ctx.shadowBlur = 22; }
    if (cap.style === 'outline') { ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.strokeText(cap.text, px, py); }

    ctx.fillStyle = cap.color;
    ctx.fillText(cap.text, px, py);
    ctx.restore();

    if (state.selectedOverlay && state.selectedOverlay.kind === 'caption' && state.selectedOverlay.index === idx) {
      drawSelectionBox(px - boxW / 2, py - boxH / 2, boxW, boxH);
    }
  });

  // 9. Draggable Stickers
  state.stickers.forEach((s, idx) => {
    ctx.save();
    const px = s.x * cw, py = s.y * ch;
    const sz = Math.round(cw * 0.11 * s.scale);
    ctx.font = `${sz}px serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(s.char, px, py);
    ctx.restore();

    if (state.selectedOverlay && state.selectedOverlay.kind === 'sticker' && state.selectedOverlay.index === idx) {
      drawSelectionBox(px - sz * 0.6, py - sz * 0.6, sz * 1.2, sz * 1.2);
    }
  });

  // 10. Cinema Bars & Video Fade
  if (state.cinemaBars) {
    const bh = ch * 0.11;
     ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cw, bh); ctx.fillRect(0, ch - bh, cw, bh);
  }
  if (state.videoFade) {
    let a = 0;
    if (relTime < 0.8) a = 1 - relTime / 0.8;
    else if (clipDur - relTime < 0.8) a = 1 - (clipDur - relTime) / 0.8;
    if (a > 0) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, a)})`; ctx.fillRect(0, 0, cw, ch); }
  }

  // 11. Draggable Brand Logo or Default Watermark
  if (state.logo) {
    const lw = cw * 0.16 * state.logo.scale;
    const lh = (state.logo.imgEl.height / state.logo.imgEl.width) * lw;
    const lx = state.logo.x * cw - lw / 2, ly = state.logo.y * ch - lh / 2;
    ctx.drawImage(state.logo.imgEl, lx, ly, lw, lh);
    if (state.selectedOverlay && state.selectedOverlay.kind === 'logo') drawSelectionBox(lx, ly, lw, lh);
  } else if (!state.watermarkRemoved) {
    ctx.save();
    ctx.font = `700 ${Math.round(cw * 0.026)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.textAlign = 'right';
    ctx.fillText('VeloCut Studio', cw - 18, ch - 18);
    ctx.restore();
  }

  ctx.restore();
}

function drawSelectionBox(x, y, w, h) {
  if (state.isExporting) return;
  ctx.save();
  ctx.strokeStyle = '#06B6D4';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(x - 4, y - 4, w + 8, h + 8);
  ctx.restore();
}

function buildCssFilter(blurPx = 0) {
  const lut = LUT_PRESETS.find(l => l.id === state.activeLut);
  const lutCss = lut && lut.css !== 'none' ? lut.css : '';
  const { brightness, contrast, saturate, warmth } = state.adjustments;
  const sepia = warmth > 0 ? warmth : 0;
  const hue = warmth < 0 ? warmth * 0.6 : 0;
  const blur = blurPx > 0 ? `blur(${blurPx.toFixed(1)}px)` : '';
  return `${lutCss} brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) sepia(${sepia}%) hue-rotate(${hue}deg) ${blur}`.trim();
}

function applyChromaFilter(srcEl, sw, sh) {
  const pw = 320, ph = Math.max(180, Math.round((sh / sw) * pw));
  chromaCanvas.width = pw; chromaCanvas.height = ph;
  chromaCtx.drawImage(srcEl, 0, 0, pw, ph);
  const imgData = chromaCtx.getImageData(0, 0, pw, ph);
  const d = imgData.data;
  const hex = state.chroma.color;
  const kr = parseInt(hex.slice(1, 3), 16), kg = parseInt(hex.slice(3, 5), 16), kb = parseInt(hex.slice(5, 7), 16);
  const sim = state.chroma.similarity, sm = state.chroma.smoothness;
  for (let i = 0; i < d.length; i += 4) {
    const dist = Math.hypot(d[i] - kr, d[i + 1] - kg, d[i + 2] - kb);
    if (dist < sim) d[i + 3] = 0;
    else if (dist < sim + sm) d[i + 3] = Math.round(((dist - sim) / sm) * 255);
  }
  chromaCtx.putImageData(imgData, 0, 0);
  return chromaCanvas;
}

function renderScreenFx(cw, ch) {
  const fx = state.activeFx;
  if (fx === 'none' || fx === 'mirror' || fx === 'kaleido') return;
  ctx.save();
  if (fx === 'glitch') { ctx.globalAlpha = 0.28; ctx.globalCompositeOperation = 'screen'; ctx.drawImage(canvas, (Math.random() - 0.5) * 18, 0, cw, ch); ctx.restore(); return; }
  if (fx === 'chromatic') { ctx.globalAlpha = 0.22; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(canvas, 6, -3, cw, ch); ctx.restore(); return; }
  if (fx === 'vhs') { ctx.fillStyle = 'rgba(255,255,255,0.06)'; for (let y = 0; y < ch; y += 6) ctx.fillRect(0, y, cw, 2); ctx.restore(); return; }
  if (fx === 'grain') { ctx.fillStyle = 'rgba(255,255,255,0.14)'; for (let i = 0; i < 150; i++) ctx.fillRect(Math.random() * cw, Math.random() * ch, 2, 2); ctx.restore(); return; }
  if (fx === 'lightleak') {
    const g = ctx.createRadialGradient(cw * 0.85, ch * 0.2, 10, cw * 0.85, ch * 0.2, cw * 0.7);
    g.addColorStop(0, 'rgba(251,146,60,0.38)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch); ctx.restore(); return;
  }
  if (fx === 'neonframe') { ctx.strokeStyle = '#06B6D4'; ctx.shadowColor = '#7C3AED'; ctx.shadowBlur = 20; ctx.lineWidth = 10; ctx.strokeRect(16, 16, cw - 32, ch - 32); ctx.restore(); return; }
  if (fx === 'speedlines') {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 3;
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + performance.now() / 500;
      ctx.beginPath(); ctx.moveTo(cw / 2 + Math.cos(ang) * cw * 0.3, ch / 2 + Math.sin(ang) * ch * 0.3);
      ctx.lineTo(cw / 2 + Math.cos(ang) * cw, ch / 2 + Math.sin(ang) * ch); ctx.stroke();
    }
    ctx.restore(); return;
  }
  particles.forEach(p => {
    p.y += p.speed; p.x += p.drift;
    if (p.y > 1) { p.y = 0; p.x = Math.random(); }
    const px = p.x * cw, py = p.y * ch;
    if (fx === 'rain') { ctx.strokeStyle = 'rgba(186,230,253,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 4, py + 22); ctx.stroke(); }
    else if (fx === 'snow') { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(px, py, p.r * 0.8, 0, Math.PI * 2); ctx.fill(); }
    else if (fx === 'bokeh') { ctx.fillStyle = 'rgba(6,182,212,0.25)'; ctx.beginPath(); ctx.arc(px, py, p.r * 3.5, 0, Math.PI * 2); ctx.fill(); }
    else if (fx === 'sparks') { ctx.fillStyle = 'rgba(245,158,11,0.88)'; ctx.beginPath(); ctx.arc(px, ch - py, p.r * 0.7, 0, Math.PI * 2); ctx.fill(); }
    else if (fx === 'starfield') { ctx.fillStyle = '#fff'; ctx.fillRect(px, py, 3, 3); }
  });
  ctx.restore();
}

function renderVisualizer(cw, ch, data) {
  ctx.save();
  const bars = 24, bw = (cw * 0.8) / bars, sx = cw * 0.1, by = ch * 0.91;
  if (state.visualizer === 'bars') {
    for (let i = 0; i < bars; i++) {
      const h = Math.max(8, ((data[i] || 10) / 255) * (ch * 0.12));
      ctx.fillStyle = i % 2 === 0 ? '#06B6D4' : '#FF3B30';
      ctx.fillRect(sx + i * bw, by - h, bw * 0.65, h);
    }
  } else if (state.visualizer === 'wave') {
    ctx.strokeStyle = '#06B6D4'; ctx.lineWidth = 4; ctx.beginPath();
    for (let i = 0; i < bars; i++) {
      const x = sx + i * bw, y = by - ((data[i] || 10) / 255) * (ch * 0.1);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  } else if (state.visualizer === 'circle') {
    const cx = cw / 2, cy = ch / 2, r = Math.min(cw, ch) * 0.18;
    ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 3;
    for (let i = 0; i < bars; i++) {
      const a = (i / bars) * Math.PI * 2, len = r + ((data[i] || 10) / 255) * 60;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len); ctx.stroke();
    }
  }
  ctx.restore();
}

// 11. VOICEOVER RECORDER, SRT PARSER & WAV EXTRACTOR
function setupVoiceRecorderButton() {
  const btn = document.getElementById('wheelRecBtn');
  let rec = null, chunks = [];
  btn.onclick = async () => {
    if (rec && rec.state === 'recording') {
      rec.stop();
      btn.querySelector('small').textContent = 'REC';
      return;
    }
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
        applyVoiceEffect(state.voiceFx);
        alert('Voiceover recorded! Open Audio wheel to apply Voice Changer effects.');
      };
      rec.start();
      btn.querySelector('small').textContent = 'STOP';
    } catch (e) { alert('Microphone permission is needed to record voiceover.'); }
  };
}

function applyVoiceEffect(mode) {
  initAudioGraph();
  bgmEl.playbackRate = 1.0; bgmFilter.type = 'allpass'; bgmFilter.frequency.value = 1000;
  if (mode === 'deep') { bgmEl.playbackRate = 0.82; bgmFilter.type = 'lowshelf'; bgmFilter.frequency.value = 220; bgmFilter.gain.value = 10; }
  else if (mode === 'chipmunk') { bgmEl.playbackRate = 1.32; bgmFilter.type = 'highshelf'; bgmFilter.frequency.value = 2500; bgmFilter.gain.value = 8; }
  else if (mode === 'robot') { bgmFilter.type = 'bandpass'; bgmFilter.frequency.value = 950; bgmFilter.Q.value = 6; }
  else if (mode === 'radio') { bgmFilter.type = 'highpass'; bgmFilter.frequency.value = 420; }
}

function parseSrtFile(raw) {
  const blocks = raw.trim().split(/\r?\n\r?\n/);
  const out = [];
  const toSec = t => {
    const [hms, ms] = t.trim().split(',');
    const [h, m, s] = hms.split(':').map(Number);
    return h * 3600 + m * 60 + s + (parseInt(ms || '0', 10) / 1000);
  };
  for (const b of blocks) {
    const lines = b.split(/\r?\n/);
    if (lines.length >= 3 && lines[1].includes('-->')) {
      const [s1, s2] = lines[1].split('-->');
      out.push({ id: Date.now() + Math.random(), text: lines.slice(2).join(' ').trim(), style: 'pill', color: '#FFFFFF', bg: '#E11D48', start: toSec(s1), end: toSec(s2), x: 0.5, y: 0.82, scale: 1 });
    }
  }
  return out;
}

async function extractClipAudioWav() {
  const clip = getActiveClip();
  if (!clip || clip.type !== 'video') { alert('Select a video clip first.'); return; }
  try {
    const resp = await fetch(clip.url);
    const buf = await new (window.AudioContext || window.webkitAudioContext)().decodeAudioData(await resp.arrayBuffer());
    const wav = audioBufferToWav(buf);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(wav);
    a.download = `${clip.name}_audio.wav`;
    a.click();
    resetAllFeatureLocks();
    AdManager.showInterstitial('WAV Audio Saved • Locks Reset');
  } catch (e) { alert('Could not extract audio from this video.'); }
}

function audioBufferToWav(buffer) {
  const numCh = buffer.numberOfChannels, sr = buffer.sampleRate, len = buffer.length * numCh * 2 + 44;
  const out = new ArrayBuffer(len), view = new DataView(out);
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); view.setUint32(4, len - 8, true); ws(8, 'WAVE');
  ws(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
  view.setUint16(22, numCh, true); view.setUint32(24, sr, true);
  view.setUint32(28, sr * numCh * 2, true); view.setUint16(32, numCh * 2, true);
  view.setUint16(34, 16, true); ws(36, 'data'); view.setUint32(40, len - 44, true);
  let off = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numCh; ch++) {
      const s = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      off += 2;
    }
  }
  return new Blob([out], { type: 'audio/wav' });
}

// 12. EXPORT MASTER VIDEO & COVER PNG (AUTO RE-LOCK ON SAVE)
function saveCoverPng() {
  if (!AdManager.verifyOnline()) return;
  const prevSel = state.selectedOverlay;
  state.selectedOverlay = null;
  const clip = getActiveClip();
  if (clip) drawStudioFrame(clip, 0, Math.max(0.1, clip.end - clip.start));

  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `${state.projectName}_Cover.png`;
  a.click();

  state.selectedOverlay = prevSel;
  resetAllFeatureLocks();
  AdManager.showInterstitial('Cover Saved • Session Locks Reset');
}

function updateExportUI() {
  document.getElementById('expBitrateLabel').textContent = `Bitrate: ${state.exportBitrate.toFixed(2)} Mbps`;
  const totalSec = state.clips.reduce((acc, c) => acc + (c.end - c.start), 0) || 5;
  const estMb = Math.max(1, Math.round((state.exportBitrate * totalSec) / 8));
  document.getElementById('expSizeEstimate').textContent = `Estimated size: ~${estMb} MB • Session unlocks reset after save`;
  document.getElementById('expWatermarkStatus').textContent = state.watermarkRemoved ? 'Watermark: Removed 👑' : 'Watermark: Included (Free)';
}

async function exportMasterVideo() {
  const clip = getActiveClip();
  if (!clip || state.isExporting || !AdManager.verifyOnline()) return;

  initAudioGraph();
  if (audioCtx.state === 'suspended') await audioCtx.resume();
  state.isExporting = true;
  state.selectedOverlay = null;
  pauseVideo();

  const progWrap = document.getElementById('expProgressWrap');
  const progBar = document.getElementById('expProgressBar');
  const progLbl = document.getElementById('expProgressLabel');
  progWrap.classList.remove('hidden');
  progBar.style.width = '5%';

  const fps = parseInt(state.exportFps, 10);
  const bps = Math.round(state.exportBitrate * 1000000);
  const stream = canvas.captureStream(fps);
  const combined = new MediaStream([...stream.getVideoTracks(), ...(exportAudioDest ? exportAudioDest.stream.getAudioTracks() : [])]);

  const mimes = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9,opus', 'video/webm'];
  const mime = mimes.find(m => MediaRecorder.isTypeSupported(m)) || '';
  const recorder = mime ? new MediaRecorder(combined, { mimeType: mime, videoBitsPerSecond: bps }) : new MediaRecorder(combined);

  const chunks = [];
  recorder.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };
  recorder.onstop = () => {
    const ext = mime.includes('mp4') ? 'mp4' : 'webm';
    const blob = new Blob(chunks, { type: mime || 'video/webm' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${state.projectName.replace(/[^a-z0-9_-]/gi, '_')}.${ext}`;
    a.click();

    state.isExporting = false;
    progWrap.classList.add('hidden');
    resetAllFeatureLocks();
    goToScreen('screenEditor');
    AdManager.showInterstitial('Video Downloaded • PRO Locks Reset');
  };

  const totalDur = Math.max(0.3, clip.end - clip.start);
  recorder.start(200);

  if (clip.type === 'video') {
    videoEl.currentTime = clip.start;
    await videoEl.play();
    if (state.bgmUrl) { bgmEl.currentTime = 0; bgmEl.play().catch(() => {}); }
    const poll = setInterval(() => {
      const elap = Math.max(0, videoEl.currentTime - clip.start);
      const pct = Math.min(100, Math.round((elap / totalDur) * 100));
      progBar.style.width = `${pct}%`;
      progLbl.textContent = `Rendering Video: ${pct}%`;
      if (videoEl.currentTime >= clip.end || videoEl.ended) {
        clearInterval(poll);
        pauseVideo();
        recorder.stop();
      }
    }, 100);
  } else {
    state.isPlaying = true;
    state.virtualPlayTime = 0;
    state.lastFrameTs = performance.now();
    if (state.bgmUrl) { bgmEl.currentTime = 0; bgmEl.play().catch(() => {}); }
    const pollImg = setInterval(() => {
      const pct = Math.min(100, Math.round((state.virtualPlayTime / totalDur) * 100));
      progBar.style.width = `${pct}%`;
      progLbl.textContent = `Rendering Image Video: ${pct}%`;
      if (state.virtualPlayTime >= totalDur || !state.isPlaying) {
        clearInterval(pollImg);
        pauseVideo();
        recorder.stop();
      }
    }, 100);
  }
}

// 13. LOCAL DRAFTS & FORMATTING
function saveProjectToLocal() {
  if (!state.clips.length) return;
  const list = JSON.parse(localStorage.getItem('velocut_clean_drafts') || '[]');
  list.unshift({
    name: state.projectName,
    ratio: state.aspectRatio,
    count: state.clips.length,
    date: new Date().toLocaleDateString()
  });
  localStorage.setItem('velocut_clean_drafts', JSON.stringify(list.slice(0, 10)));
}

function renderSavedProjects() {
  const list = JSON.parse(localStorage.getItem('velocut_clean_drafts') || '[]');
  document.getElementById('savedCountText').textContent = `${list.length} Saved`;
  const box = document.getElementById('homeProjectsList');
  const empty = document.getElementById('homeEmptyState');
  if (!list.length) {
    box.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');
  box.innerHTML = list.map(d => `
    <div class="project-card-item">
      <div><strong>${d.name}</strong><span>${d.ratio} • ${d.count} Clip(s) • ${d.date}</span></div>
      <span class="dark-badge">SAVED</span>
    </div>
  `).join('');
}

function fmtTime(sec) {
  const m = Math.floor(sec / 60).toString().padStart(2, '0');
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  const ms = Math.floor((sec % 1) * 10);
  return `${m}:${s}.${ms}`;
   
