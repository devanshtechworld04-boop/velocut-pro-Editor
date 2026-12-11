/* ==========================================================================
   VELOCUT VN STUDIO — Complete VN Insert Menus + Sliders Export + Gallery Save
   ========================================================================== */

const ADMOB_CONFIG = {
  appId: 'ca-app-pub-5317235020851620~9004631084',
  appOpenId: 'ca-app-pub-3940256099942544/9257395921',
  bannerId: 'ca-app-pub-3940256099942544/6300978111',
  interstitialId: 'ca-app-pub-3940256099942544/1033173712',
  rewardedId: 'ca-app-pub-3940256099942544/5224354917',
  interstitialCooldownMs: 45000
};

// 1. HYBRID ADMOB MANAGER
const AdManager = {
  lastInterstitial: 0,
  isNative() {
    return !!(window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob);
  },
  verifyOnline() {
    if (navigator.onLine === false) {
      document.getElementById('offlineGateModal').classList.remove('hidden');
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
  async showInterstitial(title = 'Sponsor Break') {
    if (!this.verifyOnline()) return;
    const now = Date.now();
    if (now - this.lastInterstitial < ADMOB_CONFIG.interstitialCooldownMs) return;
    this.lastInterstitial = now;
    if (this.isNative()) {
      try {
        const { AdMob } = window.Capacitor.Plugins;
        await AdMob.prepareInterstitial({ adId: ADMOB_CONFIG.interstitialId });
        await AdMob.showInterstitial();
        return;
      } catch (e) {}
    }
    this.openModal('INTERSTITIAL AD', title, 'Sponsor break between studio actions.', 3, null);
  },
  async showRewarded(label, onUnlock) {
    if (!this.verifyOnline()) return;
    if (this.isNative()) {
      try {
        const { AdMob } = window.Capacitor.Plugins;
        await AdMob.prepareRewardVideoAd({ adId: ADMOB_CONFIG.rewardedId });
        const reward = await AdMob.showRewardVideoAd();
        if (reward && onUnlock) onUnlock();
        return;
      } catch (e) {
        alert('Ad could not load right now. Please check internet connection and retry.');
        return;
      }
    }
    this.openModal('REWARDED VIDEO AD', `Unlock: ${label}`, 'Watch this short ad to unlock this PRO feature for your current project.', 5, onUnlock);
  },
  openModal(badge, title, desc, sec, cb) {
    const m = document.getElementById('adSimModal');
    document.getElementById('adModalBadge').textContent = badge;
    document.getElementById('adModalTitle').textContent = title;
    document.getElementById('adModalDesc').textContent = desc;
    const tEl = document.getElementById('adModalTimer');
    const bEl = document.getElementById('adModalConfirmBtn');
    m.classList.remove('hidden');
    let left = sec;
    tEl.textContent = `${left}s`;
    bEl.disabled = true;
    bEl.textContent = `Please wait (${left}s)...`;
    const iv = setInterval(() => {
      left--;
      if (left > 0) {
        tEl.textContent = `${left}s`;
        bEl.textContent = `Please wait (${left}s)...`;
      } else {
        clearInterval(iv);
        tEl.textContent = 'READY';
        bEl.disabled = false;
        bEl.textContent = cb ? '🎁 Claim & Unlock Tool' : '✕ Close Ad';
        bEl.onclick = () => { m.classList.add('hidden'); if (cb) cb(); };
      }
    }, 1000);
  }
};

// Session Unlocks (Resets automatically after Save/Export!)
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
  state.mosaic.enabled = false;
  state.magnifier.enabled = false;
  state.mask = 'none';
  state.voiceFx = 'normal';
  state.beatSync = false;
  state.exportResIdx = 2; // 720p
  state.exportFpsIdx = 2; // 30fps
}

// 2. STOCKS, FILTERS, FX & TRANSITIONS DATA
const STOCK_ITEMS = [
  { id: 'stk1', type: 'photo', name: 'Midnight Black', c1: '#090A0F', c2: '#1E293B' },
  { id: 'stk2', type: 'photo', name: 'Studio White', c1: '#F8FAFC', c2: '#E2E8F0' },
  { id: 'stk3', type: 'photo', name: 'VN Royal Blue', c1: '#1D4ED8', c2: '#38BDF8' },
  { id: 'stk4', type: 'photo', name: 'Sunset Orange', c1: '#EA580C', c2: '#FACC15' },
  { id: 'stk5', type: 'photo', name: 'Emerald Teal', c1: '#059669', c2: '#2DD4BF' },
  { id: 'stk6', type: 'photo', name: 'Cyber Violet', c1: '#6D28D9', c2: '#EC4899' }
];

const LUT_FILTERS = [
  { id: 'none', name: 'Original (Free)', free: true, css: 'none' },
  { id: 'vivid', name: 'Vivid HDR 👑', free: false, css: 'contrast(118%) saturate(140%) brightness(104%)' },
  { id: 'teal', name: 'Teal & Orange 👑', free: false, css: 'contrast(122%) saturate(128%) hue-rotate(-14deg)' },
  { id: 'cyber', name: 'Cyberpunk 👑', free: false, css: 'contrast(130%) saturate(160%) hue-rotate(24deg)' },
  { id: 'golden', name: 'Golden Hour 👑', free: false, css: 'sepia(28%) saturate(142%) brightness(106%)' },
  { id: 'noir', name: 'Noir B&W 👑', free: false, css: 'grayscale(100%) contrast(138%)' },
  { id: 'vintage', name: 'Vintage 👑', free: false, css: 'sepia(40%) contrast(95%)' },
  { id: 'arctic', name: 'Arctic Cool 👑', free: false, css: 'hue-rotate(16deg) saturate(115%) brightness(106%)' }
];

const FX_PRESETS = [
  { id: 'none', name: 'None', free: true },
  { id: 'rain', name: '🌧 Rain (Free)', free: true },
  { id: 'bokeh', name: '✨ Bokeh 👑', free: false },
  { id: 'snow', name: '❄️ Snow 👑', free: false },
  { id: 'sparks', name: '🔥 Sparks 👑', free: false },
  { id: 'glitch', name: '🌈 Glitch 👑', free: false },
  { id: 'vhs', name: '📼 VHS 👑', free: false },
  { id: 'neon', name: '🟪 Neon Border 👑', free: false }
];

const TRANSITIONS = [
  { id: 'none', name: 'None', free: true },
  { id: 'fade', name: 'Dissolve (Free)', free: true },
  { id: 'black', name: 'Fade Black 👑', free: false },
  { id: 'white', name: 'Flash White 👑', free: false },
  { id: 'zoom', name: 'Zoom In 👑', free: false },
  { id: 'slide', name: 'Slide Left 👑', free: false }
];

const RES_STEPS = ['480p', '540p', '720p', '1080p'];
const FPS_STEPS = [24, 25, 30, 50, 60];

// 3. APPLICATION STATE
const state = {
  isEditorActive: false,
  pickerMode: 'all',
  pickerSubFilter: 'all',
  galleryPool: [],
  selectedIds: [],

  aspectRatio: 'Original',
  clips: [],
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

  bgMode: 'blur',
  bgColor: '#000000',
  borderSize: 0,
  borderColor: '#FFFFFF',
  opacity: 1,
  mask: 'none',

  captions: [],
  stickers: [],
  pip: { active: false, type: null, imgEl: null, x: 0.5, y: 0.5, scale: 0.42 },
  chroma: { enabled: false, color: '#00FF00', sim: 75 },
  mosaic: { enabled: false, x: 0.5, y: 0.4, size: 0.18 },
  magnifier: { enabled: false, x: 0.5, y: 0.5, radius: 0.16, zoom: 2.0 },
  teleprompter: { enabled: false, text: '', scrollY: 0 },
  selectedItem: null,

  bgmUrl: null,
  bgmName: '',
  origMuted: false,
  origVol: 1,
  bgmVol: 0.8,
  voiceFx: 'normal',
  denoise: false,
  beatSync: false,

  watermarkRemoved: false,
  exportMode: 'manual', // 'auto' | 'manual'
  exportResIdx: 2, // 720p
  exportFpsIdx: 2, // 30fps
  exportBitrate: 13.0,
  isExporting: false
};

const undoStack = [];
const redoStack = [];

// DOM & Fast Offscreen Canvas Setup
const videoEl = document.getElementById('masterVideoEl');
const pipVideoEl = document.getElementById('pipVideoEl');
const bgmEl = document.getElementById('bgmAudioEl');
const canvas = document.getElementById('previewCanvas');
const ctx = canvas.getContext('2d', { alpha: false });

const tinyBlurCanvas = document.createElement('canvas');
tinyBlurCanvas.width = 64;
tinyBlurCanvas.height = 64;
const tinyBlurCtx = tinyBlurCanvas.getContext('2d');

const chromaCanvas = document.createElement('canvas');
const chromaCtx = chromaCanvas.getContext('2d', { willReadFrequently: true });

const particles = Array.from({ length: 40 }, () => ({
  x: Math.random(), y: Math.random(), r: 2 + Math.random() * 4, speed: 0.005 + Math.random() * 0.01
}));

let audioCtx = null, vidSrc = null, bgmSrc = null, vidGain = null, bgmGain = null, filterNode = null, analyser = null, freqData = null, exportDest = null;

function initAudio() {
  if (audioCtx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  audioCtx = new AC();
  vidSrc = audioCtx.createMediaElementSource(videoEl);
  bgmSrc = audioCtx.createMediaElementSource(bgmEl);
  vidGain = audioCtx.createGain();
  bgmGain = audioCtx.createGain();
  filterNode = audioCtx.createBiquadFilter();
  filterNode.type = 'allpass';
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 64;
   freqData = new Uint8Array(analyser.frequencyBinCount);
  exportDest = audioCtx.createMediaStreamDestination();

  vidSrc.connect(filterNode);
  filterNode.connect(vidGain);
  bgmSrc.connect(bgmGain);
  vidGain.connect(analyser);
  bgmGain.connect(analyser);
  analyser.connect(audioCtx.destination);
  analyser.connect(exportDest);
}

// 4. SCREEN & INSERT MODAL HELPERS
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  state.isEditorActive = (id === 'vnEditorScreen');
}

function closeAllPopups() {
  document.getElementById('vnToolDrawer').classList.add('hidden');
  document.getElementById('vnInsertMusicModal').classList.add('hidden');
  document.getElementById('vnInsertTextModal').classList.add('hidden');
  document.getElementById('vnInsertOverlayModal').classList.add('hidden');
  document.querySelectorAll('.vn-dock-tool').forEach(b => b.classList.remove('active'));
}

function openInsertSheet(modalId) {
  closeAllPopups();
  document.getElementById(modalId).classList.remove('hidden');
}

// 5. BOOTSTRAP & EVENT WIRING
function initApp() {
  seedStocksIntoPool();
  bindAllButtons();
  setupCanvasTouchDrag();
  AdManager.init();
  requestAnimationFrame(renderLoop);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initApp);
else initApp();

function seedStocksIntoPool() {
  STOCK_ITEMS.forEach(s => {
    const c = document.createElement('canvas');
    c.width = 720; c.height = 1280;
    const gctx = c.getContext('2d');
    const gr = gctx.createLinearGradient(0, 0, 720, 1280);
    gr.addColorStop(0, s.c1); gr.addColorStop(1, s.c2);
    gctx.fillStyle = gr; gctx.fillRect(0, 0, 720, 1280);
    const dataUrl = c.toDataURL('image/jpeg', 0.85);
    const img = new Image();
    img.src = dataUrl;
    state.galleryPool.push({
      id: s.id, isStock: true, type: 'photo', name: s.name,
      url: dataUrl, thumb: dataUrl, imgEl: img, duration: 4
    });
  });
}

function bindAllButtons() {
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };

  on('vnRetryOnlineBtn', () => {
    if (navigator.onLine !== false) {
      document.getElementById('offlineGateModal').classList.add('hidden');
      AdManager.init();
    }
  });

  // HOME SCREEN
  on('vnHomeInfoBtn', () => alert('VN Studio Guide:\n1. Tap New Video & pick Videos/Photos.\n2. Tap Music, Subtitle, or Overlay tracks for Insert options.\n3. Drag Text, Stickers, or Photos directly on screen with your finger.\n4. Tap ↑ at top-right to Export & Save to Gallery!'));
  on('vnNativeTryBtn', () => AdManager.showInterstitial('Sponsored Creator Offer'));
  on('vnNewVideoBtn', () => openPicker('9:16', null));

  document.querySelectorAll('.vn-tool-tile, .vn-mini-tile, .vn-link-btn, .vn-tpl-card').forEach(el => {
    el.addEventListener('click', () => {
      openPicker(el.dataset.presetRatio || '9:16', el.dataset.openTool || null);
    });
  });

  // PICKER SCREEN
  on('vnPickerCloseBtn', () => showScreen('vnHomeScreen'));
  on('vnPickerGalleryBtn', () => document.getElementById('vnDeviceMediaInput').click());
  on('vnGalleryBannerTrigger', () => document.getElementById('vnDeviceMediaInput').click());

  document.getElementById('vnDeviceMediaInput').addEventListener('change', async (e) => {
    await handleDeviceImport(e.target.files);
    e.target.value = '';
  });

  document.querySelectorAll('.vn-mode-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const m = tab.dataset.mode;
      if (m === 'subtitle') {
        document.getElementById('vnPickerSrtInput').click();
        return;
      }
      document.querySelectorAll('.vn-mode-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      state.pickerMode = m;
      renderPickerGrid();
    });
  });

  document.getElementById('vnPickerSrtInput').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const subs = parseSrtText(await f.text());
    state.captions.push(...subs);
    alert(`Imported ${subs.length} subtitles!`);
  });

  document.querySelectorAll('.vn-subtab').forEach(st => {
    st.addEventListener('click', () => {
      document.querySelectorAll('.vn-subtab').forEach(x => x.classList.remove('active'));
      st.classList.add('active');
      state.pickerSubFilter = st.dataset.filter;
      renderPickerGrid();
    });
  });

  on('vnPickerNextBtn', () => {
    if (!state.selectedIds.length) return;
    buildClipsFromSelection();
    showScreen('vnEditorScreen');
    AdManager.showInterstitial('Project Loaded');
    if (state.pendingTool) {
      openToolDrawer(state.pendingTool);
      state.pendingTool = null;
    }
  });

  // EDITOR TOP & TRANSPORT
  on('vnEdBackBtn', () => {
    pausePlayback();
    closeAllPopups();
    resetAllLocks();
    showScreen('vnHomeScreen');
  });
  on('vnEdHelpBtn', () => alert('Tip: Drag Text, Stickers, PiP, Mosaic or Magnifier directly on the video screen with your finger!'));
  on('vnRatioDropdownBtn', () => openToolDrawer('ratio'));
  on('vnGridToggleBtn', () => document.getElementById('vnGridLines').classList.toggle('hidden'));
  on('vnEdSaveFrameTopBtn', () => saveCurrentFrameToGallery());
  on('vnCoverBtn', () => saveCurrentFrameToGallery());

  // OPEN VN EXPORT SCREEN WITH LIVE THUMBNAIL
  on('vnEdExportOpenBtn', () => {
    if (!AdManager.verifyOnline()) return;
    pausePlayback();
    closeAllPopups();
    const c = getActiveClip();
    if (c) drawVnCanvas(c, 0, Math.max(0.1, c.end - c.start), 0);
    document.getElementById('vnExpPreviewImg').src = canvas.toDataURL('image/jpeg', 0.85);
    syncExportScreenUI();
    showScreen('vnExportScreen');
  });

  on('vnPlayPauseBtn', togglePlayPause);
  on('vnPrevClipBtn', () => loadClip(Math.max(0, state.activeClipIdx - 1)));
  on('vnNextClipBtn', () => loadClip(Math.min(state.clips.length - 1, state.activeClipIdx + 1)));
  on('vnUndoBtn', () => { if (undoStack.length) { redoStack.push(JSON.stringify(state.captions)); state.captions = JSON.parse(undoStack.pop()); } });
  on('vnRedoBtn', () => { if (redoStack.length) { undoStack.push(JSON.stringify(state.captions)); state.captions = JSON.parse(redoStack.pop()); } });

  document.getElementById('vnTimelineScrubber').addEventListener('input', (e) => {
    const c = getActiveClip();
    if (!c) return;
    const dur = Math.max(0.1, c.end - c.start);
    const t = (parseFloat(e.target.value) / 100) * dur;
    if (c.type === 'video') videoEl.currentTime = c.start + t;
    else state.virtualTime = t;
  });

  // TIMELINE TRACKS -> OPEN VN "INSERT" POPUP SHEETS
  on('vnTrackMusicBtn', () => openInsertSheet('vnInsertMusicModal'));
  on('vnTrackMusicBar', () => openInsertSheet('vnInsertMusicModal'));
  on('vnTrackTextBtn', () => openInsertSheet('vnInsertTextModal'));
  on('vnTrackTextBar', () => openInsertSheet('vnInsertTextModal'));
  on('vnTrackPipBtn', () => openInsertSheet('vnInsertOverlayModal'));
  on('vnTrackPipBar', () => openInsertSheet('vnInsertOverlayModal'));
  on('vnAddMoreClipsBtn', () => openPicker(state.aspectRatio, null));

  document.querySelectorAll('[data-close-insert]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.dataset.closeInsert).classList.add('hidden');
    });
  });

  // INSERT POPUP 1 ACTIONS: MUSIC / SOUND FX / RECORD
  on('insMusicBtn', () => {
    closeAllPopups();
    document.getElementById('vnBgmFileInput').click();
  });
  on('insSfxBtn', () => {
    closeAllPopups();
    openToolDrawer('sfx');
  });
  on('insRecordBtn', () => {
    closeAllPopups();
    openToolDrawer('record');
  });

  // INSERT POPUP 2 ACTIONS: TEXT / SRT FILES
  on('insTextBtn', () => {
    closeAllPopups();
    openToolDrawer('captions');
  });
  on('insSrtBtn', () => {
    closeAllPopups();
    document.getElementById('vnEditorSrtInput').click();
  });

  // INSERT POPUP 3 ACTIONS: PHOTOS / ELEMENTS / TEXT
  on('insPhotosBtn', () => {
    closeAllPopups();
    document.getElementById('vnPipFileInput').click();
  });
  on('insElementsBtn', () => {
    closeAllPopups();
    openToolDrawer('overlay');
  });
  on('insOverlayTextBtn', () => {
    closeAllPopups();
    openToolDrawer('captions');
  });

  // BGM & PIP FILE HANDLERS
  document.getElementById('vnBgmFileInput').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (!f) return;
    state.bgmUrl = URL.createObjectURL(f);
    state.bgmName = f.name;
    bgmEl.src = state.bgmUrl;
    const lane = document.getElementById('vnTrackMusicBar');
    lane.textContent = `🎵 ${f.name}`;
    lane.classList.add('active-lane');
  });

  document.getElementById('vnEditorSrtInput').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const subs = parseSrtText(await f.text());
    state.captions.push(...subs);
    const lane = document.getElementById('vnTrackTextBar');
    lane.textContent = `𝐓 ${subs.length} SRT Subtitles Loaded`;
    lane.classList.add('active-lane');
  });

  document.getElementById('vnPipFileInput').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    state.pip.active = true;
    state.pip.x = 0.5; state.pip.y = 0.5;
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
    state.selectedItem = { kind: 'pip', idx: 0 };
    const lane = document.getElementById('vnTrackPipBar');
    lane.textContent = `🖼 Overlay: ${f.name.slice(0, 18)}`;
    lane.classList.add('active-lane');
    openToolDrawer('overlay');
  });

  on('vnMuteOrigBtn', () => {
    state.origMuted = !state.origMuted;
    document.getElementById('vnMuteOrigBtn').textContent = state.origMuted ? '🔇' : '🔊';
    document.getElementById('vnMuteStatusLane').textContent = state.origMuted ? 'Original Audio: MUTED' : 'Original Audio: ON (Tap speaker to mute)';
    if (vidGain) vidGain.gain.value = state.origMuted ? 0 : state.origVol;
  });

  // BOTTOM TOOL DOCK
  document.querySelectorAll('.vn-dock-tool').forEach(btn => {
    btn.addEventListener('click', () => {
      const tool = btn.dataset.tool;
      if (tool === 'split') { splitActiveClip(); return; }
      if (tool === 'delete') { deleteActiveClip(); return; }
      if (tool === 'rotate') { const c = getActiveClip(); if (c) c.rotate = (c.rotate + 90) % 360; return; }
      if (tool === 'mirror') { const c = getActiveClip(); if (c) c.flipH = !c.flipH; return; }
      if (tool === 'flip') { const c = getActiveClip(); if (c) c.flipV = !c.flipV; return; }
      if (tool === 'extract') { extractAudioToGallery(); return; }
      if (tool === 'freeze') { freezeCurrentFrame(); return; }
      if (tool === 'saveframe') { saveCurrentFrameToGallery(); return; }
      openToolDrawer(tool);
    });
  });

  on('vnDrawerDoneBtn', closeAllPopups);

  // EXPORT SCREEN CONTROLS (Auto/Manual + 3 Sliders)
  on('vnExportCloseBtn', () => { if (!state.isExporting) showScreen('vnEditorScreen'); });

  on('vnExpAutoBtn', () => {
    state.exportMode = 'auto';
    state.exportResIdx = 2; // 720p
    state.exportFpsIdx = 2; // 30fps
    state.exportBitrate = 8.0;
    syncExportScreenUI();
  });

  on('vnExpManualBtn', () => {
    state.exportMode = 'manual';
    syncExportScreenUI();
  });

  document.getElementById('vnExpResSlider').addEventListener('input', (e) => {
    const idx = parseInt(e.target.value, 10);
    if (idx === 3) { // 1080p
      e.target.value = state.exportResIdx;
      requireUnlock('1080p', '1080p Full HD Export', () => {
        state.exportResIdx = 3;
        syncExportScreenUI();
      });
    } else {
      state.exportResIdx = idx;
      syncExportScreenUI();
    }
  });

  document.getElementById('vnExpFpsSlider').addEventListener('input', (e) => {
    const idx = parseInt(e.target.value, 10);
    if (idx >= 3) { // 50 or 60 FPS
      e.target.value = state.exportFpsIdx;
      requireUnlock('60fps', `${FPS_STEPS[idx]} FPS Smooth Export`, () => {
        state.exportFpsIdx = idx;
        syncExportScreenUI();
      });
    } else {
      state.exportFpsIdx = idx;
      syncExportScreenUI();
    }
  });

  document.getElementById('vnExpBitrateSlider').addEventListener('input', (e) => {
    state.exportBitrate = parseFloat(e.target.value);
    syncExportScreenUI();
  });

  on('vnExpUnlockWmBtn', () => {
    requireUnlock('watermark', 'Remove Watermark', () => {
      state.watermarkRemoved = true;
      syncExportScreenUI();
    });
  });

  on('vnStartExportBtn', exportVideoToGallery);
}

// 6. PICKER LOGIC
function openPicker(ratio, pendingTool) {
  if (!AdManager.verifyOnline()) return;
  state.aspectRatio = ratio;
  state.pendingTool = pendingTool;
  renderPickerGrid();
  renderSelectedStrip();
  showScreen('vnPickerScreen');
}

async function handleDeviceImport(fileList) {
  if (!fileList || !fileList.length) return;
  for (const f of Array.from(fileList)) {
    const url = URL.createObjectURL(f);
    const id = 'usr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    if (f.type.startsWith('image/')) {
      const img = await loadImg(url);
      state.galleryPool.unshift({ id, isStock: false, type: 'photo', name: f.name.slice(0, 12), url, thumb: url, imgEl: img, duration: 4 });
    } else {
      const dur = await probeDur(url);
      state.galleryPool.unshift({ id, isStock: false, type: 'video', name: f.name.slice(0, 12), url, thumb: '', imgEl: null, duration: dur });
    }
    state.selectedIds.push(id);
  }
  renderPickerGrid();
  renderSelectedStrip();
}

function renderPickerGrid() {
  const grid = document.getElementById('vnMediaGrid');
  grid.innerHTML = '';
  const items = state.galleryPool.filter(item => {
    if (state.pickerMode === 'stocks' && !item.isStock) return false;
    if (state.pickerSubFilter === 'video' && item.type !== 'video') return false;
    if (state.pickerSubFilter === 'photo' && item.type !== 'photo') return false;
    return true;
  });

  items.forEach(item => {
    const selIndex = state.selectedIds.indexOf(item.id);
    const card = document.createElement('div');
    card.className = `vn-footage-item ${selIndex !== -1 ? 'selected' : ''}`;
    card.innerHTML = `
      ${item.thumb ? `<img src="${item.thumb}" alt="" />` : ''}
      <span class="vn-footage-badge">${selIndex !== -1 ? selIndex + 1 : ''}</span>
      <span class="vn-footage-label">${item.type === 'video' ? '🎬 ' + item.duration.toFixed(1) + 's' : '🖼 ' + item.name}</span>
    `;
    card.addEventListener('click', () => {
      const idx = state.selectedIds.indexOf(item.id);
      if (idx === -1) state.selectedIds.push(item.id);
      else state.selectedIds.splice(idx, 1);
      renderPickerGrid();
      renderSelectedStrip();
    });
    grid.appendChild(card);
  });
}

function renderSelectedStrip() {
  const count = state.selectedIds.length;
  document.getElementById('vnSelectedCountText').textContent = `Selected footage: ${count}`;
  const nextBtn = document.getElementById('vnPickerNextBtn');
  nextBtn.disabled = count === 0;

  const strip = document.getElementById('vnSelectedStrip');
  strip.innerHTML = '';
  state.selectedIds.forEach((id, i) => {
    const item = state.galleryPool.find(x => x.id === id);
    if (!item) return;
    const th = document.createElement('div');
    th.className = 'vn-sel-thumb';
    th.innerHTML = `
      ${item.thumb ? `<img src="${item.thumb}" />` : `<span>🎬</span>`}
      <span class="vn-sel-x">✕</span>
    `;
    th.addEventListener('click', () => {
      state.selectedIds.splice(i, 1);
      renderPickerGrid();
      renderSelectedStrip();
    });
    strip.appendChild(th);
  });
}

function buildClipsFromSelection() {
  state.clips = state.selectedIds.map(id => {
    const src = state.galleryPool.find(x => x.id === id);
    return {
      id: Date.now() + Math.random(),
      type: src.type,
      name: src.name,
      url: src.url,
       imgEl: src.imgEl,
      duration: src.duration,
      start: 0,
      end: src.duration,
      speed: 1,
      rotate: 0,
      flipH: false,
      flipV: false,
      zoom: 1,
      posX: 0,
      posY: 0,
      fadeIn: false,
      fadeOut: false,
      reverse: false
    };
  });
  setCanvasAspectRatio(state.aspectRatio);
  loadClip(0);
}

// 7. EDITOR TIMELINE & CLIP MANAGEMENT
function setCanvasAspectRatio(ratio) {
  state.aspectRatio = ratio;
  document.getElementById('vnCurrentRatioLabel').textContent = ratio;
  const map = {
    'Original': [720, 1280], '9:16': [720, 1280], '16:9': [1280, 720],
    '1:1': [1080, 1080], '4:5': [864, 1080], '2.35:1': [1280, 544]
  };
  const [w, h] = map[ratio] || [720, 1280];
  canvas.width = w;
  canvas.height = h;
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
  renderEditorClipsStrip();
}

function renderEditorClipsStrip() {
  const strip = document.getElementById('vnMainClipsStrip');
  strip.innerHTML = '';
  state.clips.forEach((c, idx) => {
    const card = document.createElement('div');
    card.className = `vn-clip-card ${idx === state.activeClipIdx ? 'active' : ''}`;
    card.innerHTML = `
      <div class="vn-clip-card-top"><span>${(c.end - c.start).toFixed(2)}s</span><span>#${idx + 1}</span></div>
      <div class="vn-clip-wave"></div>
    `;
    card.addEventListener('click', () => loadClip(idx));
    strip.appendChild(card);

    if (idx < state.clips.length - 1) {
      const trBtn = document.createElement('button');
      trBtn.type = 'button';
      trBtn.className = 'vn-trans-join-btn';
      trBtn.textContent = '⇄';
      trBtn.addEventListener('click', () => openToolDrawer('transitions'));
      strip.appendChild(trBtn);
    }
  });
}

function splitActiveClip() {
  const c = getActiveClip();
  if (!c) return;
  const cur = c.type === 'video' ? videoEl.currentTime : c.start + state.virtualTime;
  if (cur <= c.start + 0.25 || cur >= c.end - 0.25) {
    alert('Move playhead to the middle of the clip before splitting.');
    return;
  }
  const second = { ...c, id: Date.now() + Math.random(), start: cur };
  c.end = cur;
  state.clips.splice(state.activeClipIdx + 1, 0, second);
  loadClip(state.activeClipIdx);
}

function deleteActiveClip() {
  if (state.clips.length <= 1) { alert('At least 1 clip is required.'); return; }
  state.clips.splice(state.activeClipIdx, 1);
  loadClip(Math.max(0, state.activeClipIdx - 1));
}

function freezeCurrentFrame() {
  const dataUrl = canvas.toDataURL('image/png');
  const img = new Image();
  img.onload = () => {
    state.clips.splice(state.activeClipIdx + 1, 0, {
      id: Date.now() + Math.random(), type: 'photo', name: 'Freeze',
      url: dataUrl, imgEl: img, duration: 3, start: 0, end: 3,
      speed: 1, rotate: 0, flipH: false, flipV: false, zoom: 1, posX: 0, posY: 0, fadeIn: false, fadeOut: false, reverse: false
    });
    renderEditorClipsStrip();
    alert('❄️ 3-second Freeze Frame inserted into timeline!');
  };
  img.src = dataUrl;
}

// 8. ALL VN TOOLS DRAWER BUILDER (Including Sound Fx & Mic Record)
function openToolDrawer(tool) {
  closeAllPopups();
  document.querySelectorAll('.vn-dock-tool').forEach(b => b.classList.toggle('active', b.dataset.tool === tool));
  const drawer = document.getElementById('vnToolDrawer');
  const title = document.getElementById('vnDrawerTitle');
  const body = document.getElementById('vnDrawerContent');
  drawer.classList.remove('hidden');
  const c = getActiveClip();

  if (tool === 'sfx') {
    title.textContent = 'Built-in Sound Effects (Zero Server)';
    const sfxList = [
      { id: 'pop', name: '🫧 Pop Bubble' },
      { id: 'ding', name: '🔔 Bell Ding' },
      { id: 'whoosh', name: '💨 Fast Whoosh' },
      { id: 'bass', name: '🔊 808 Bass Drop' },
      { id: 'laser', name: '⚡ Laser Zap' },
      { id: 'coin', name: '🪙 Retro Coin' }
    ];
    body.innerHTML = `<div class="drawer-row">${sfxList.map(s =>
      `<button type="button" class="d-chip blue" data-sfx="${s.id}">${s.name}</button>`
    ).join('')}</div>`;
    body.querySelectorAll('[data-sfx]').forEach(b => b.onclick = () => attachProceduralSfx(b.dataset.sfx, b.textContent));
  }
  else if (tool === 'record') {
    title.textContent = 'Voiceover Microphone Recorder';
    body.innerHTML = `<div class="drawer-row">
      <button type="button" id="btnStartVoiceRec" class="d-chip blue">🎙️ Start Recording Voiceover</button>
    </div>`;
    setupVoiceoverMic(body.querySelector('#btnStartVoiceRec'));
  }
  else if (tool === 'ratio') {
    title.textContent = 'Video Settings (Aspect Ratio)';
    body.innerHTML = `<div class="drawer-row">${['Original', '9:16', '1:1', '16:9', '4:5', '2.35:1'].map(r =>
      `<button type="button" class="d-chip ${state.aspectRatio === r ? 'active' : ''}" data-r="${r}">${r}</button>`
    ).join('')}</div>`;
    body.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { setCanvasAspectRatio(b.dataset.r); openToolDrawer('ratio'); });
  }
  else if (tool === 'filter') {
    title.textContent = 'Filter & Color Adjust';
    body.innerHTML = `
      <div class="drawer-row">${LUT_FILTERS.map(f =>
        `<button type="button" class="d-chip ${state.activeLut === f.id ? 'active' : ''}" data-lut="${f.id}">${f.name}</button>`
      ).join('')}</div>
      <div class="drawer-grid-2">
        <div class="drawer-slider"><label>Brightness</label><input type="range" id="slBright" min="50" max="150" value="${state.brightness}"></div>
        <div class="drawer-slider"><label>Contrast</label><input type="range" id="slCont" min="50" max="160" value="${state.contrast}"></div>
        <div class="drawer-slider"><label>Saturation</label><input type="range" id="slSat" min="0" max="200" value="${state.saturate}"></div>
      </div>`;
    body.querySelectorAll('[data-lut]').forEach(b => b.onclick = () => {
      const f = LUT_FILTERS.find(x => x.id === b.dataset.lut);
      if (f.free) { state.activeLut = f.id; openToolDrawer('filter'); }
      else requireUnlock(`lut_${f.id}`, f.name, () => { state.activeLut = f.id; openToolDrawer('filter'); });
    });
    body.querySelector('#slBright').oninput = e => state.brightness = +e.target.value;
    body.querySelector('#slCont').oninput = e => state.contrast = +e.target.value;
    body.querySelector('#slSat').oninput = e => state.saturate = +e.target.value;
  }
  else if (tool === 'trim' || tool === 'crop') {
    title.textContent = tool === 'crop' ? 'Crop & Trim Clip' : 'Trim Clip';
    body.innerHTML = `
      <div class="drawer-grid-2">
        <div class="drawer-slider"><label>Start: <b id="vTrimS">${c.start.toFixed(1)}s</b></label><input type="range" id="slTrimS" min="0" max="${c.duration}" step="0.1" value="${c.start}"></div>
        <div class="drawer-slider"><label>End: <b id="vTrimE">${c.end.toFixed(1)}s</b></label><input type="range" id="slTrimE" min="0.5" max="${c.duration}" step="0.1" value="${c.end}"></div>
      </div>`;
    body.querySelector('#slTrimS').oninput = e => {
      const v = +e.target.value;
      if (v < c.end - 0.3) { c.start = v; body.querySelector('#vTrimS').textContent = v.toFixed(1) + 's'; if (c.type === 'video') videoEl.currentTime = v; renderEditorClipsStrip(); }
    };
    body.querySelector('#slTrimE').oninput = e => {
      const v = +e.target.value;
      if (v > c.start + 0.3) { c.end = v; body.querySelector('#vTrimE').textContent = v.toFixed(1) + 's'; renderEditorClipsStrip(); }
    };
  }
  else if (tool === 'fx') {
    title.textContent = 'Visual Effects (FX)';
    body.innerHTML = `<div class="drawer-row">${FX_PRESETS.map(fx =>
      `<button type="button" class="d-chip ${state.activeFx === fx.id ? 'active' : ''}" data-fx="${fx.id}">${fx.name}</button>`
    ).join('')}</div>`;
    body.querySelectorAll('[data-fx]').forEach(b => b.onclick = () => {
      const fx = FX_PRESETS.find(x => x.id === b.dataset.fx);
      if (fx.free) { state.activeFx = fx.id; openToolDrawer('fx'); }
      else requireUnlock(`fx_${fx.id}`, fx.name, () => { state.activeFx = fx.id; openToolDrawer('fx'); });
    });
  }
  else if (tool === 'transitions') {
    title.textContent = 'Clip Transitions';
    body.innerHTML = `<div class="drawer-row">${TRANSITIONS.map(t =>
      `<button type="button" class="d-chip ${state.transition === t.id ? 'active' : ''}" data-tr="${t.id}">${t.name}</button>`
    ).join('')}</div>`;
    body.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => {
      const tr = TRANSITIONS.find(x => x.id === b.dataset.tr);
      if (tr.free) { state.transition = tr.id; openToolDrawer('transitions'); }
      else requireUnlock(`tr_${tr.id}`, tr.name, () => { state.transition = tr.id; openToolDrawer('transitions'); });
    });
  }
  else if (tool === 'cutout') {
    title.textContent = 'Cutout / Chroma Key (Green Screen)';
    body.innerHTML = `
      <div class="drawer-row">
        <button type="button" id="btnChromaToggle" class="d-chip gold">${state.chroma.enabled ? '🟩 Chroma Key: ON' : '🟩 Enable Chroma Key 👑'}</button>
        <label class="d-chip">Key Color <input type="color" id="colChroma" value="${state.chroma.color}"></label>
      </div>
      <div class="drawer-slider"><label>Similarity</label><input type="range" id="slChromaSim" min="20" max="170" value="${state.chroma.sim}"></div>`;
    body.querySelector('#btnChromaToggle').onclick = () => requireUnlock('chroma', 'Chroma Key Cutout', () => { state.chroma.enabled = !state.chroma.enabled; openToolDrawer('cutout'); });
    body.querySelector('#colChroma').oninput = e => state.chroma.color = e.target.value;
    body.querySelector('#slChromaSim').oninput = e => state.chroma.sim = +e.target.value;
  }
  else if (tool === 'quality') {
    title.textContent = 'Video Quality';
    body.innerHTML = `<div class="drawer-row">
      <button type="button" class="d-chip ${state.exportResIdx === 2 ? 'active' : ''}" id="q720">HD 720p (Free)</button>
      <button type="button" class="d-chip ${state.exportResIdx === 3 ? 'active' : ''}" id="q1080">FHD 1080p 👑</button>
    </div>`;
    body.querySelector('#q720').onclick = () => { state.exportResIdx = 2; openToolDrawer('quality'); };
    body.querySelector('#q1080').onclick = () => requireUnlock('1080p', 'FHD 1080p Quality', () => { state.exportResIdx = 3; openToolDrawer('quality'); });
  }
  else if (tool === 'speed') {
    title.textContent = 'Playback Speed';
    body.innerHTML = `<div class="drawer-row">${[0.25, 0.5, 1, 1.5, 2, 3, 4].map(s =>
      `<button type="button" class="d-chip ${c.speed === s ? 'active' : ''}" data-sp="${s}">${s}x</button>`
    ).join('')}</div>`;
    body.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => {
      c.speed = +b.dataset.sp;
      if (c.type === 'video') videoEl.playbackRate = c.speed;
      openToolDrawer('speed');
    });
  }
  else if (tool === 'volume' || tool === 'denoise') {
    title.textContent = tool === 'denoise' ? 'Audio Denoise & Volume' : 'Audio Volume Mixer';
    body.innerHTML = `
      <div class="drawer-grid-2">
        <div class="drawer-slider"><label>Video Volume</label><input type="range" id="slVolOrig" min="0" max="1" step="0.05" value="${state.origVol}"></div>
        <div class="drawer-slider"><label>BGM Volume</label><input type="range" id="slVolBgm" min="0" max="1" step="0.05" value="${state.bgmVol}"></div>
      </div>
      <button type="button" id="btnDenoiseToggle" class="d-chip ${state.denoise ? 'active' : ''}">🎙️ Voice Clarity / Denoise Filter</button>`;
    body.querySelector('#slVolOrig').oninput = e => { state.origVol = +e.target.value; if (vidGain) vidGain.gain.value = state.origVol; };
    body.querySelector('#slVolBgm').oninput = e => { state.bgmVol = +e.target.value; if (bgmGain) bgmGain.gain.value = state.bgmVol; };
    body.querySelector('#btnDenoiseToggle').onclick = () => {
      initAudio();
      state.denoise = !state.denoise;
      filterNode.type = state.denoise ? 'highpass' : 'allpass';
      filterNode.frequency.value = 180;
      openToolDrawer('denoise');
    };
  }
  else if (tool === 'fade') {
    title.textContent = 'Fade In / Fade Out';
    body.innerHTML = `<div class="drawer-row">
      <button type="button" id="btnFadeIn" class="d-chip ${c.fadeIn ? 'active' : ''}">Smooth Fade In (0.8s)</button>
      <button type="button" id="btnFadeOut" class="d-chip ${c.fadeOut ? 'active' : ''}">Smooth Fade Out (0.8s)</button>
    </div>`;
    body.querySelector('#btnFadeIn').onclick = () => { c.fadeIn = !c.fadeIn; openToolDrawer('fade'); };
    body.querySelector('#btnFadeOut').onclick = () => { c.fadeOut = !c.fadeOut; openToolDrawer('fade'); };
  }
  else if (tool === 'position' || tool === 'size' || tool === 'zoom') {
    title.textContent = 'Zoom, Size & Position';
    body.innerHTML = `
      <div class="drawer-slider"><label>Video Scale / Zoom: <b>${c.zoom.toFixed(2)}x</b></label><input type="range" id="slClipZoom" min="0.5" max="2.5" step="0.05" value="${c.zoom}"></div>
      <div class="drawer-grid-2">
        <div class="drawer-slider"><label>Offset X</label><input type="range" id="slPosX" min="-300" max="300" value="${c.posX}"></div>
        <div class="drawer-slider"><label>Offset Y</label><input type="range" id="slPosY" min="-300" max="300" value="${c.posY}"></div>
      </div>`;
    body.querySelector('#slClipZoom').oninput = e => c.zoom = +e.target.value;
    body.querySelector('#slPosX').oninput = e => c.posX = +e.target.value;
    body.querySelector('#slPosY').oninput = e => c.posY = +e.target.value;
  }
  else if (tool === 'fill' || tool === 'bg') {
    title.textContent = 'Background Fill';
    body.innerHTML = `<div class="drawer-row">
      <button type="button" id="bgBlur" class="d-chip ${state.bgMode === 'blur' ? 'active' : ''}">Blur Fill</button>
      <button type="button" id="bgSolid" class="d-chip ${state.bgMode === 'solid' ? 'active' : ''}">Solid Color</button>
      <label class="d-chip">Color <input type="color" id="colBg" value="${state.bgColor}"></label>
    </div>`;
    body.querySelector('#bgBlur').onclick = () => { state.bgMode = 'blur'; openToolDrawer('bg'); };
    body.querySelector('#bgSolid').onclick = () => { state.bgMode = 'solid'; openToolDrawer('bg'); };
    body.querySelector('#colBg').oninput = e => state.bgColor = e.target.value;
  }
  else if (tool === 'border') {
    title.textContent = 'Frame Border';
    body.innerHTML = `<div class="drawer-row">
      <div class="drawer-slider" style="flex:1"><label>Thickness: ${state.borderSize}px</label><input type="range" id="slBorder" min="0" max="40" value="${state.borderSize}"></div>
      <label class="d-chip">Color <input type="color" id="colBorder" value="${state.borderColor}"></label>
    </div>`;
    body.querySelector('#slBorder').oninput = e => state.borderSize = +e.target.value;
    body.querySelector('#colBorder').oninput = e => state.borderColor = e.target.value;
  }
  else if (tool === 'blur' || tool === 'mosaic') {
    title.textContent = 'Mosaic / Privacy Blur Box (Drag on Screen)';
    body.innerHTML = `
      <div class="drawer-row">
        <button type="button" id="btnMosaicToggle" class="d-chip blue">${state.mosaic.enabled ? '🏁 Mosaic Blur: ON' : '🏁 Add Draggable Blur Box'}</button>
        <div class="drawer-slider" style="flex:1"><label>Box Size</label><input type="range" id="slMosaicSize" min="0.08" max="0.45" step="0.02" value="${state.mosaic.size}"></div>
      </div>`;
    body.querySelector('#btnMosaicToggle').onclick = () => { state.mosaic.enabled = !state.mosaic.enabled; openToolDrawer('mosaic'); };
    body.querySelector('#slMosaicSize').oninput = e => state.mosaic.size = +e.target.value;
  }
  else if (tool === 'opacity') {
    title.textContent = 'Clip Opacity';
    body.innerHTML = `<div class="drawer-slider"><label>Opacity: ${Math.round(state.opacity * 100)}%</label><input type="range" id="slOpacity" min="0.1" max="1" step="0.05" value="${state.opacity}"></div>`;
    body.querySelector('#slOpacity').oninput = e => state.opacity = +e.target.value;
  }
  else if (tool === 'voice') {
    title.textContent = 'Voice Effects';
    body.innerHTML = `<div class="drawer-row">${[
      { id: 'normal', name: 'Normal (Free)', free: true },
      { id: 'deep', name: 'Deep Bass 👑', free: false },
      { id: 'chipmunk', name: 'Chipmunk 👑', free: false },
      { id: 'robot', name: 'Robot 👑', free: false }
    ].map(v => `<button type="button" class="d-chip ${state.voiceFx === v.id ? 'active' : ''}" data-vf="${v.id}">${v.name}</button>`).join('')}</div>`;
    body.querySelectorAll('[data-vf]').forEach(b => b.onclick = () => {
      const id = b.dataset.vf;
      const applyV = () => {
        initAudio();
        state.voiceFx = id;
        videoEl.playbackRate = id === 'deep' ? 0.85 : id === 'chipmunk' ? 1.28 : 1.0;
        filterNode.type = id === 'robot' ? 'bandpass' : 'allpass';
        filterNode.frequency.value = 900;
        openToolDrawer('voice');
      };
      if (id === 'normal') applyV();
      else requireUnlock(`vf_${id}`, `Voice FX: ${id.toUpperCase()}`, applyV);
    });
  }
  else if (tool === 'captions') {
    title.textContent = 'Text & Subtitles (Drag on Screen with Finger)';
    body.innerHTML = `
      <div class="drawer-row">
        <input type="text" id="inpVnText" class="d-input" placeholder="Enter text or subtitle..." maxlength="60">
        <button type="button" id="btnAddVnText" class="d-chip blue">＋ Add</button>
      </div>
      <div class="drawer-row">
        <label class="d-chip">Text <input type="color" id="colVnTxt" value="#FFFFFF"></label>
        <label class="d-chip">Box <input type="color" id="colVnBg" value="#2563EB"></label>
        <button type="button" id="btnImportSrtEd" class="d-chip">📄 SRT Files</button>
        <button type="button" id="btnClearVnTxt" class="d-chip">Clear</button>
      </div>`;
    body.querySelector('#btnAddVnText').onclick = () => {
      const t = body.querySelector('#inpVnText').value.trim();
      if (!t) return;
      undoStack.push(JSON.stringify(state.captions));
      state.captions.push({
        text: t, color: body.querySelector('#colVnTxt').value, bg: body.querySelector('#colVnBg').value,
        x: 0.5, y: 0.78, scale: 1, start: 0, end: 999
      });
      state.selectedItem = { kind: 'caption', idx: state.captions.length - 1 };
      const lane = document.getElementById('vnTrackTextBar');
      lane.textContent = `𝐓 ${state.captions.map(x => x.text).join(' • ')}`;
      lane.classList.add('active-lane');
      body.querySelector('#inpVnText').value = '';
    };
    body.querySelector('#btnImportSrtEd').onclick = () => document.getElementById('vnEditorSrtInput').click();
    body.querySelector('#btnClearVnTxt').onclick = () => { state.captions = []; document.getElementById('vnTrackTextBar').textContent = 'Tap to add subtitle'; };
  }
  else if (tool === 'magnifier') {
    title.textContent = 'Magnifier Lens (Drag Lens on Screen)';
    body.innerHTML = `<div class="drawer-row">
      <button type="button" id="btnMagToggle" class="d-chip gold">${state.magnifier.enabled ? '🔎 Magnifier: ON' : '🔎 Enable Magnifier Lens 👑'}</button>
      <div class="drawer-slider" style="flex:1"><label>Zoom Level</label><input type="range" id="slMagZoom" min="1.4" max="3.5" step="0.1" value="${state.magnifier.zoom}"></div>
    </div>`;
    body.querySelector('#btnMagToggle').onclick = () => requireUnlock('magnifier', 'Magnifier Lens', () => { state.magnifier.enabled = !state.magnifier.enabled; openToolDrawer('magnifier'); });
    body.querySelector('#slMagZoom').oninput = e => state.magnifier.zoom = +e.target.value;
  }
  else if (tool === 'mask') {
    title.textContent = 'Shape Mask';
    body.innerHTML = `<div class="drawer-row">${['none', 'circle', 'rect', 'split'].map(m =>
      `<button type="button" class="d-chip ${state.mask === m ? 'active' : ''}" data-mk="${m}">${m.toUpperCase()}</button>`
    ).join('')}</div>`;
    body.querySelectorAll('[data-mk]').forEach(b => b.onclick = () => { state.mask = b.dataset.mk; openToolDrawer('mask'); });
  }
  else if (tool === 'story') {
    title.textContent = 'Teleprompter / Story Script Overlay';
    body.innerHTML = `
      <div class="drawer-row">
        <input type="text" id="inpStoryTxt" class="d-input" placeholder="Paste script to scroll on screen..." value="${state.teleprompter.text}">
        <button type="button" id="btnStoryToggle" class="d-chip blue">${state.teleprompter.enabled ? 'Stop' : 'Start Scroll'}</button>
      </div>`;
    body.querySelector('#btnStoryToggle').onclick = () => {
      state.teleprompter.text = body.querySelector('#inpStoryTxt').value;
      state.teleprompter.enabled = !state.teleprompter.enabled;
      state.teleprompter.scrollY = 0;
      openToolDrawer('story');
    };
  }
  else if (tool === 'reverse') {
    title.textContent = 'Reverse Playback Mode';
    body.innerHTML = `<div class="drawer-row">
      <button type="button" id="btnRevToggle" class="d-chip ${c.reverse ? 'active' : ''}">${c.reverse ? '⏪ Reverse Playback: ON' : '⏪ Enable Reverse Playback'}</button>
    </div>`;
    body.querySelector('#btnRevToggle').onclick = () => { c.reverse = !c.reverse; openToolDrawer('reverse'); };
  }
  else if (tool === 'beatsync') {
    title.textContent = 'Auto Beat-Sync Zoom';
    body.innerHTML = `<div class="drawer-row">
      <button type="button" id="btnBeatToggle" class="d-chip gold">${state.beatSync ? '⚡ Beat-Sync: ON' : '⚡ Enable Auto Beat-Sync 👑'}</button>
    </div>`;
    body.querySelector('#btnBeatToggle').onclick = () => requireUnlock('beatsync', 'Auto Beat-Sync', () => { state.beatSync = !state.beatSync; openToolDrawer('beatsync'); });
  }
  else if (tool === 'overlay') {
    title.textContent = 'Elements, Stickers & Photos Overlay (Drag on Screen)';
    body.innerHTML = `
      <div class="drawer-row">
        <button type="button" id="btnImportPip" class="d-chip blue">🖼️ Add Photos / Video</button>
        ${['🔥', '👑', '⚡', '💯', '🎬', '❤️', '⭐', '🚀'].map((st, idx) =>
          `<button type="button" class="d-chip" data-st="${st}" data-free="${idx === 0}">${st}</button>`
        ).join('')}
      </div>`;
    body.querySelector('#btnImportPip').onclick = () => document.getElementById('vnPipFileInput').click();
    body.querySelectorAll('[data-st]').forEach(b => b.onclick = () => {
      const ch = b.dataset.st;
      const add = () => {
        state.stickers.push({ char: ch, x: 0.5, y: 0.35, scale: 1 });
        state.selectedItem = { kind: 'sticker', idx: state.stickers.length - 1 };
        const lane = document.getElementById('vnTrackPipBar');
        lane.textContent = `😎 Elements: ${state.stickers.map(s => s.char).join(' ')}`;
        lane.classList.add('active-lane');
      };
      if (b.dataset.free === 'true') add();
      else requireUnlock(`st_${ch}`, `Element ${ch}`, add);
    });
  }
}

// Procedural Web Audio Sound Effects Generator (Zero Server Cost)
async function attachProceduralSfx(type, label) {
  const sr = 44100;
  const dur = 0.8;
  const offCtx = new OfflineAudioContext(1, sr * dur, sr);
  const osc = offCtx.createOscillator();
  const gain = offCtx.createGain();

  if (type === 'pop') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, 0);
    osc.frequency.exponentialRampToValueAtTime(680, 0.14);
    gain.gain.setValueAtTime(0.8, 0);
    gain.gain.exponentialRampToValueAtTime(0.01, 0.16);
  } else if (type === 'ding') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1046, 0);
    gain.gain.setValueAtTime(0.7, 0);
    gain.gain.exponentialRampToValueAtTime(0.001, 0.75);
  } else if (type === 'whoosh') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, 0);
    osc.frequency.exponentialRampToValueAtTime(480, 0.35);
    osc.frequency.exponentialRampToValueAtTime(90, 0.7);
    gain.gain.setValueAtTime(0.4, 0);
    gain.gain.exponentialRampToValueAtTime(0.01, 0.72);
  } else if (type === 'bass') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, 0);
    osc.frequency.exponentialRampToValueAtTime(38, 0.65);
    gain.gain.setValueAtTime(0.95, 0);
    gain.gain.exponentialRampToValueAtTime(0.01, 0.7);
  } else if (type === 'laser') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(900, 0);
    osc.frequency.exponentialRampToValueAtTime(140, 0.28);
    gain.gain.setValueAtTime(0.5, 0);
    gain.gain.exponentialRampToValueAtTime(0.01, 0.3);
  } else {
    osc.type = 'square';
    osc.frequency.setValueAtTime(987, 0);
    osc.frequency.setValueAtTime(1318, 0.08);
    gain.gain.setValueAtTime(0.4, 0);
    gain.gain.exponentialRampToValueAtTime(0.01, 0.4);
  }

  osc.connect(gain);
  gain.connect(offCtx.destination);
  osc.start(0);
  osc.stop(dur);

  const rendered = await offCtx.startRendering();
  const wavBlob = makeWavBlob(rendered);
  state.bgmUrl = URL.createObjectURL(wavBlob);
  state.bgmName = label;
  bgmEl.src = state.bgmUrl;
  bgmEl.play().catch(() => {});

  const lane = document.getElementById('vnTrackMusicBar');
  lane.textContent = `📊 SFX: ${label}`;
  lane.classList.add('active-lane');
}

// Voiceover Mic Recorder
function setupVoiceoverMic(btn) {
  let rec = null, chunks = [];
  btn.onclick = async () => {
    if (rec && rec.state === 'recording') {
      rec.stop();
      btn.textContent = '🎙️ Start Recording Voiceover';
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
        state.bgmName = 'Recorded_Voiceover.webm';
        bgmEl.src = state.bgmUrl;
        const lane = document.getElementById('vnTrackMusicBar');
        lane.textContent = '🎙️ Recorded Voiceover';
        lane.classList.add('active-lane');
        closeAllPopups();
      };
      rec.start();
      btn.textContent = '⏹ Stop Recording';
    } catch (e) {
      alert('Microphone permission is required to record voiceover.');
    }
  };
}

// 9. DIRECT FINGER DRAG ON CANVAS
function setupCanvasTouchDrag() {
  let dragging = false, offX = 0, offY = 0;

  const getNorm = e => {
    const r = canvas.getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    return {
      nx: Math.min(0.96, Math.max(0.04, (p.clientX - r.left) / r.width)),
      ny: Math.min(0.96, Math.max(0.04, (p.clientY - r.top) / r.height))
    };
  };

  const onDown = e => {
    const { nx, ny } = getNorm(e);
    if (state.mosaic.enabled && Math.hypot(nx - state.mosaic.x, ny - state.mosaic.y) < state.mosaic.size) {
      state.selectedItem = { kind: 'mosaic', idx: 0 }; dragging = true; offX = nx - state.mosaic.x; offY = ny - state.mosaic.y; return;
    }
    if (state.magnifier.enabled && Math.hypot(nx - state.magnifier.x, ny - state.magnifier.y) < state.magnifier.radius) {
      state.selectedItem = { kind: 'magnifier', idx: 0 }; dragging = true; offX = nx - state.magnifier.x; offY = ny - state.magnifier.y; return;
    }
    for (let i = state.stickers.length - 1; i >= 0; i--) {
      if (Math.hypot(nx - state.stickers[i].x, ny - state.stickers[i].y) < 0.1) {
        state.selectedItem = { kind: 'sticker', idx: i }; dragging = true; offX = nx - state.stickers[i].x; offY = ny - state.stickers[i].y; return;
      }
    }
    for (let i = state.captions.length - 1; i >= 0; i--) {
      if (Math.abs(nx - state.captions[i].x) < 0.25 && Math.abs(ny - state.captions[i].y) < 0.08) {
        state.selectedItem = { kind: 'caption', idx: i }; dragging = true; offX = nx - state.captions[i].x; offY = ny - state.captions[i].y; return;
      }
    }
    if (state.pip.active && Math.hypot(nx - state.pip.x, ny - state.pip.y) < 0.25) {
      state.selectedItem = { kind: 'pip', idx: 0 }; dragging = true; offX = nx - state.pip.x; offY = ny - state.pip.y; return;
    }
  };

  const onMove = e => {
    if (!dragging || !state.selectedItem) return;
    e.preventDefault();
    const { nx, ny } = getNorm(e);
    const s = state.selectedItem;
    let obj = null;
    if (s.kind === 'caption') obj = state.captions[s.idx];
    else if (s.kind === 'sticker') obj = state.stickers[s.idx];
    else if (s.kind === 'pip') obj = state.pip;
    else if (s.kind === 'mosaic') obj = state.mosaic;
    else if (s.kind === 'magnifier') obj = state.magnifier;
    if (obj) { obj.x = nx - offX; obj.y = ny - offY; }
  };

  const onUp = () => { dragging = false; };
  canvas.addEventListener('mousedown', onDown); canvas.addEventListener('mousemove', onMove); window.addEventListener('mouseup', onUp);
  canvas.addEventListener('touchstart', onDown, { passive: false }); canvas.addEventListener('touchmove', onMove, { passive: false }); window.addEventListener('touchend', onUp);
}

// 10. SMOOTH 60FPS RENDER LOOP
function togglePlayPause() {
  initAudio();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  if (state.isPlaying) { pausePlayback(); return; }
  const c = getActiveClip();
  if (!c) return;
  state.isPlaying = true;
  state.lastTs = performance.now();
  document.getElementById('vnPlayPauseBtn').textContent = '❚❚';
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
  document.getElementById('vnPlayPauseBtn').textContent = '▶';
}

function renderLoop(now) {
  if (!state.isEditorActive) {
    requestAnimationFrame(renderLoop);
    return;
  }

  const dt = Math.min(0.1, (now - (state.lastTs || now)) / 1000);
  state.lastTs = now;
  const c = getActiveClip();

  if (c) {
    const dur = Math.max(0.1, c.end - c.start);
    let rel = 0;
    if (c.type === 'video') {
      if (state.isPlaying && c.reverse) {
        videoEl.pause();
        videoEl.currentTime = Math.max(c.start, videoEl.currentTime - dt * c.speed);
        if (videoEl.currentTime <= c.start + 0.05) pausePlayback();
      }
      rel = Math.max(0, videoEl.currentTime - c.start);
      if (state.isPlaying && !c.reverse && videoEl.currentTime >= c.end) nextOrStop();
    } else {
      if (state.isPlaying) {
        state.virtualTime += dt * c.speed;
        if (state.virtualTime >= dur) nextOrStop();
      }
      rel = Math.min(dur, state.virtualTime);
    }

    document.getElementById('vnCurTime').textContent = rel.toFixed(2);
    document.getElementById('vnTotTime').textContent = dur.toFixed(2);
    document.getElementById('vnTimelineScrubber').value = Math.min(100, (rel / dur) * 100);

    drawVnCanvas(c, rel, dur, dt);
  }
  requestAnimationFrame(renderLoop);
}

function nextOrStop() {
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

function drawVnCanvas(c, rel, dur, dt) {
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
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.drawImage(tinyBlurCanvas, 0, 0, cw, ch);
    ctx.restore();
  }

  if (state.mask === 'circle') {
    ctx.beginPath(); ctx.arc(cw / 2, ch / 2, Math.min(cw, ch) * 0.42, 0, Math.PI * 2); ctx.clip();
  } else if (state.mask === 'rect') {
    ctx.beginPath(); ctx.roundRect(cw * 0.08, ch * 0.08, cw * 0.84, ch * 0.84, 40); ctx.clip();
  } else if (state.mask === 'split') {
    ctx.beginPath(); ctx.rect(0, ch * 0.2, cw, ch * 0.6); ctx.clip();
  }

  let beatZ = 1;
  if (state.beatSync && analyser && freqData) {
    analyser.getByteFrequencyData(freqData);
    const bass = (freqData[1] || 0) / 255;
    if (bass > 0.65) beatZ = 1 + (bass - 0.65) * 0.25;
  }

  let tAlpha = state.opacity, tScale = 1, tOffX = 0;
  if (state.transition !== 'none' && rel < 0.7) {
    const p = rel / 0.7;
    if (state.transition === 'fade') tAlpha *= p;
    else if (state.transition === 'zoom') tScale = 0.75 + 0.25 * p;
    else if (state.transition === 'slide') tOffX = (1 - p) * cw;
  }

  const lut = LUT_FILTERS.find(l => l.id === state.activeLut);
  const lutCss = lut && lut.css !== 'none' ? lut.css : '';
  ctx.save();
  ctx.globalAlpha = tAlpha;
  ctx.filter = `${lutCss} brightness(${state.brightness}%) contrast(${state.contrast}%) saturate(${state.saturate}%)`.trim();
  ctx.translate(cw / 2 + c.posX + tOffX, ch / 2 + c.posY);
  ctx.rotate((c.rotate * Math.PI) / 180);
  ctx.scale((c.flipH ? -1 : 1) * c.zoom * tScale * beatZ, (c.flipV ? -1 : 1) * c.zoom * tScale * beatZ);

  const isRot = c.rotate === 90 || c.rotate === 270;
  const fit = isRot ? Math.min(cw / mh, ch / mw) : Math.min(cw / mw, ch / mh);
  ctx.drawImage(src, -(mw * fit) / 2, -(mh * fit) / 2, mw * fit, mh * fit);
  ctx.restore();

  if (state.pip.active) {
    const pEl = state.pip.type === 'video' ? pipVideoEl : state.pip.imgEl;
    if (pEl && (state.pip.type === 'image' || pipVideoEl.readyState >= 2)) {
      const pw = pEl.videoWidth || pEl.width || 320, ph = pEl.videoHeight || pEl.height || 320;
      const tw = cw * state.pip.scale, th = (ph / pw) * tw;
      const px = state.pip.x * cw - tw / 2, py = state.pip.y * ch - th / 2;
      if (state.chroma.enabled) ctx.drawImage(runChroma(pEl, pw, ph), px, py, tw, th);
      else ctx.drawImage(pEl, px, py, tw, th);
    }
  }

  if (state.mosaic.enabled) {
    const mx = state.mosaic.x * cw, my = state.mosaic.y * ch, ms = cw * state.mosaic.size;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(mx - ms / 2, my - ms / 2, ms, ms);
    ctx.strokeStyle = '#3B82F6'; ctx.lineWidth = 3;
    ctx.strokeRect(mx - ms / 2, my - ms / 2, ms, ms);
    ctx.restore();
  }

  if (state.magnifier.enabled) {
    const gx = state.magnifier.x * cw, gy = state.magnifier.y * ch, gr = cw * state.magnifier.radius;
    ctx.save();
    ctx.beginPath(); ctx.arc(gx, gy, gr, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(canvas, gx - gr / state.magnifier.zoom, gy - gr / state.magnifier.zoom, (gr * 2) / state.magnifier.zoom, (gr * 2) / state.magnifier.zoom, gx - gr, gy - gr, gr * 2, gr * 2);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.stroke();
    ctx.restore();
  }

  drawFx(cw, ch);

  state.captions.forEach(cap => {
    if (rel < cap.start || rel > cap.end) return;
    ctx.save();
    const px = cap.x * cw, py = cap.y * ch;
    const fz = Math.round(cw * 0.05 * cap.scale);
    ctx.font = `800 ${fz}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(cap.text).width + 32;
    ctx.fillStyle = cap.bg;
    ctx.beginPath(); ctx.roundRect(px - w / 2, py - fz * 0.75, w, fz * 1.5, 10); ctx.fill();
    ctx.fillStyle = cap.color;
    ctx.fillText(cap.text, px, py);
    ctx.restore();
  });

  state.stickers.forEach(st => {
    ctx.save();
    ctx.font = `${Math.round(cw * 0.11 * st.scale)}px serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(st.char, st.x * cw, st.y * ch);
    ctx.restore();
  });

  if (state.teleprompter.enabled && state.teleprompter.text) {
    if (state.isPlaying) state.teleprompter.scrollY += dt * 45;
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(cw * 0.1, ch * 0.15, cw * 0.8, ch * 0.25);
    ctx.fillStyle = '#FACC15';
    ctx.font = `700 ${Math.round(cw * 0.04)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(state.teleprompter.text.slice(0, 32), cw / 2, ch * 0.28);
    ctx.restore();
  }

  if (state.borderSize > 0) {
    ctx.strokeStyle = state.borderColor;
    ctx.lineWidth = state.borderSize * 2;
    ctx.strokeRect(0, 0, cw, ch);
  }
  if ((c.fadeIn && rel < 0.8) || (c.fadeOut && dur - rel < 0.8)) {
    const a = c.fadeIn && rel < 0.8 ? 1 - rel / 0.8 : 1 - (dur - rel) / 0.8;
    ctx.fillStyle = `rgba(0,0,0,${Math.max(0, a)})`;
    ctx.fillRect(0, 0, cw, ch);
  }

  if (!state.watermarkRemoved) {
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = `700 ${Math.round(cw * 0.025)}px sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText('VeloCut VN', cw - 16, ch - 16);
  }

  ctx.restore();
}

function runChroma(el, sw, sh) {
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
  if (fx === 'neon') { ctx.strokeStyle = '#3B82F6'; ctx.lineWidth = 12; ctx.strokeRect(14, 14, cw - 28, ch - 28); ctx.restore(); return; }
  particles.forEach(p => {
    p.y += p.speed; if (p.y > 1) p.y = 0;
    const px = p.x * cw, py = p.y * ch;
    if (fx === 'rain') { ctx.strokeStyle = 'rgba(186,230,253,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 4, py + 20); ctx.stroke(); }
    else if (fx === 'snow') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, p.r, 0, Math.PI * 2); ctx.fill(); }
    else if (fx === 'bokeh') { ctx.fillStyle = 'rgba(59,130,246,0.25)'; ctx.beginPath(); ctx.arc(px, py, p.r * 4, 0, Math.PI * 2); ctx.fill(); }
    else if (fx === 'sparks') { ctx.fillStyle = '#F59E0B'; ctx.beginPath(); ctx.arc(px, ch - py, p.r, 0, Math.PI * 2); ctx.fill(); }
  });
  ctx.restore();
}

// 11. EXPORT SCREEN UI SYNC & DIRECT SAVE TO PHONE GALLERY
function syncExportScreenUI() {
  const isAuto = state.exportMode === 'auto';
  document.getElementById('vnExpAutoBtn').classList.toggle('active', isAuto);
  document.getElementById('vnExpManualBtn').classList.toggle('active', !isAuto);

  const resSlider = document.getElementById('vnExpResSlider');
  const fpsSlider = document.getElementById('vnExpFpsSlider');
  const bitSlider = document.getElementById('vnExpBitrateSlider');

  resSlider.disabled = isAuto;
  fpsSlider.disabled = isAuto;
  bitSlider.disabled = isAuto;

  resSlider.value = state.exportResIdx;
  fpsSlider.value = state.exportFpsIdx;
  bitSlider.value = state.exportBitrate;

  const resStr = RES_STEPS[state.exportResIdx];
  const fpsNum = FPS_STEPS[state.exportFpsIdx];
  document.getElementById('vnExpSummarySub').textContent = `${resStr} / ${fpsNum}fps`;
  document.getElementById('vnExpBitratePill').textContent = state.exportBitrate.toFixed(1);
  document.getElementById('vnExpWmLabel').textContent = state.watermarkRemoved ? 'Watermark: Removed 👑' : 'Watermark: ON (Free)';

  const totalSec = state.clips.reduce((acc, c) => acc + (c.end - c.start), 0) || 4;
  const estMb = Math.max(0.5, (state.exportBitrate * totalSec) / 8).toFixed(2);
  document.getElementById('vnExpSizeText').innerHTML = `Estimated File Size &nbsp;<strong>${estMb} MB</strong>`;
}

async function saveBlobToPhoneGallery(blob, fileName, mimeType) {
  if (window.AndroidGallerySaver && typeof window.AndroidGallerySaver.saveToGallery === 'function') {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
         const res = window.AndroidGallerySaver.saveToGallery(reader.result, fileName, mimeType);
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

function saveCurrentFrameToGallery() {
  canvas.toBlob(async (blob) => {
    if (!blob) return;
    const ok = await saveBlobToPhoneGallery(blob, `VeloCut_Frame_${Date.now()}.png`, 'image/png');
    resetAllLocks();
    if (ok) alert('📸 Saved to your Phone Gallery (Pictures/VeloCut)!');
    AdManager.showInterstitial('Frame Saved to Gallery');
  }, 'image/png');
}

async function extractAudioToGallery() {
  const c = getActiveClip();
  if (!c || c.type !== 'video') { alert('Select a video clip first.'); return; }
  try {
    const resp = await fetch(c.url);
    const buf = await new (window.AudioContext || window.webkitAudioContext)().decodeAudioData(await resp.arrayBuffer());
    const wav = makeWavBlob(buf);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(wav);
    a.download = `VeloCut_Audio_${Date.now()}.wav`;
    a.click();
    alert('🎵 Audio extracted as WAV!');
  } catch (e) { alert('Audio extraction requires a video with audio.'); }
}

async function exportVideoToGallery() {
  const c = getActiveClip();
  if (!c || state.isExporting || !AdManager.verifyOnline()) return;

  initAudio();
  if (audioCtx.state === 'suspended') await audioCtx.resume();
  state.isExporting = true;
  pausePlayback();

  const progArea = document.getElementById('vnExpProgressArea');
  const progBar = document.getElementById('vnExpProgBar');
  const progTxt = document.getElementById('vnExpProgText');
  progArea.classList.remove('hidden');
  progBar.style.width = '5%';

  const fps = FPS_STEPS[state.exportFpsIdx];
  const bps = Math.round(state.exportBitrate * 1000000);
  const stream = canvas.captureStream(fps);
  const combined = new MediaStream([...stream.getVideoTracks(), ...(exportDest ? exportDest.stream.getAudioTracks() : [])]);

  const mime = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)) || 'video/webm';
  const recorder = new MediaRecorder(combined, { mimeType: mime, videoBitsPerSecond: bps });
  const chunks = [];
  recorder.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };

  recorder.onstop = async () => {
    progTxt.textContent = 'Saving directly to Phone Gallery...';
    const ext = mime.includes('mp4') ? 'mp4' : 'webm';
    const blob = new Blob(chunks, { type: mime });
    const fileName = `VeloCut_${Date.now()}.${ext}`;
    const saved = await saveBlobToPhoneGallery(blob, fileName, mime);

    state.isExporting = false;
    progArea.classList.add('hidden');
    resetAllLocks();
    showScreen('vnEditorScreen');
    if (saved) alert('✅ Video Saved Directly to your Phone Gallery (Movies/VeloCut)!');
    AdManager.showInterstitial('Video Saved to Gallery');
  };

  const dur = Math.max(0.3, c.end - c.start);
  recorder.start(200);

  if (c.type === 'video') {
    videoEl.currentTime = c.start;
    await videoEl.play();
    if (state.bgmUrl) { bgmEl.currentTime = 0; bgmEl.play().catch(() => {}); }
    const iv = setInterval(() => {
      const pct = Math.min(100, Math.round(((videoEl.currentTime - c.start) / dur) * 100));
      progBar.style.width = `${pct}%`;
      progTxt.textContent = `Rendering Video: ${pct}%`;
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
      progBar.style.width = `${pct}%`;
      progTxt.textContent = `Rendering Photo Video: ${pct}%`;
      if (state.virtualTime >= dur || !state.isPlaying) {
        clearInterval(iv2);
        pausePlayback();
        recorder.stop();
      }
    }, 100);
  }
}

// Helpers
function loadImg(url) { return new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = url; }); }
function probeDur(url) { return new Promise(r => { const v = document.createElement('video'); v.preload = 'metadata'; v.onloadedmetadata = () => r(v.duration || 5); v.onerror = () => r(5); v.src = url; }); }
function parseSrtText(raw) {
  return raw.trim().split(/\r?\n\r?\n/).map(b => {
    const lines = b.split(/\r?\n/);
    if (lines.length < 3 || !lines[1].includes('-->')) return null;
    const [a, z] = lines[1].split('-->');
    const toS = t => { const [h, m, s] = t.trim().split(',')[0].split(':').map(Number); return h * 3600 + m * 60 + s; };
    return { text: lines.slice(2).join(' ').trim(), color: '#FFF', bg: '#2563EB', x: 0.5, y: 0.8, scale: 1, start: toS(a), end: toS(z) };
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
