/* ==========================================================================
   VELOCUT PRO v4.0 — Cinema Studio Engine
   20 Color LUTs • 14 Live Screen FX • 14 Pro Transitions • Chroma Key
   Multi-Layer Blending • Voice Changer • Beat-Sync • Auto Re-Lock on Save/Export
   ========================================================================== */

const ADMOB_CONFIG = {
  appId: 'ca-app-pub-5317235020851620~9004631084',
  appOpenId: 'ca-app-pub-3940256099942544/9257395921',
  bannerId: 'ca-app-pub-3940256099942544/6300978111',
  interstitialId: 'ca-app-pub-3940256099942544/1033173712',
  rewardedId: 'ca-app-pub-3940256099942544/5224354917',
  interstitialCooldownMs: 45000
};

// 1. GOOGLE PLAY VIP SUBSCRIPTION MANAGER
const SubscriptionManager = {
  isVipSubscriber: localStorage.getItem('velocut_pro_vip') === 'true',

  isBillingPluginAvailable() {
    return !!(window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.NativePurchases);
  },

  async purchasePlan(productId) {
    if (this.isBillingPluginAvailable()) {
      try {
        const { NativePurchases } = window.Capacitor.Plugins;
        const result = await NativePurchases.purchaseProduct({ productIdentifier: productId, productType: 'subs' });
        if (result && result.transactionId) this.activateVip();
        return;
      } catch (err) {
        alert('Subscription cancelled or Google Play Billing unavailable.');
        return;
      }
    }
    if (confirm(`Activate VeloCut VIP Subscription (${productId})?`)) this.activateVip();
  },

  async restorePurchases() {
    if (this.isBillingPluginAvailable()) {
      try {
        await window.Capacitor.Plugins.NativePurchases.restorePurchases();
        alert('Purchases restored.');
      } catch (e) { alert('No active subscriptions found.'); }
    } else alert('Restore works on Google Play Store builds.');
  },

  activateVip() {
    this.isVipSubscriber = true;
    localStorage.setItem('velocut_pro_vip', 'true');
    state.watermarkRemoved = true;
    document.getElementById('proSubModal').classList.add('hidden');
    document.getElementById('vipBadgeHeader').textContent = 'VIP ACTIVE';
    document.getElementById('homeBannerSlot').classList.add('hidden');
    document.getElementById('editorBannerSlot').classList.add('hidden');
    document.getElementById('homeNativeAdCard').classList.add('hidden');
    updateWatermarkBadge();
    renderAllLibraries();
  }
};

// 2. ONLINE AD GATE & HYBRID ADMOB MANAGER
const AdManager = {
  lastInterstitialTime: 0,

  isCapacitorNative() {
    return !!(window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob);
  },

  verifyOnlineAdAccess() {
    if (SubscriptionManager.isVipSubscriber) return true;
    if (!navigator.onLine) {
      document.getElementById('offlineGateModal').classList.remove('hidden');
      return false;
    }
    return true;
  },

  async init() {
    if (SubscriptionManager.isVipSubscriber) { SubscriptionManager.activateVip(); return; }
    if (!this.verifyOnlineAdAccess()) return;
    if (this.isCapacitorNative()) {
      try {
        const { AdMob } = window.Capacitor.Plugins;
        await AdMob.initialize({ requestTrackingAuthorization: true });
        this.showBanner();
        this.showAppOpen();
      } catch (e) { console.warn('AdMob init fallback:', e); }
    }
  },

  async showBanner() {
    if (SubscriptionManager.isVipSubscriber || !this.isCapacitorNative()) return;
    await window.Capacitor.Plugins.AdMob.showBanner({ adId: ADMOB_CONFIG.bannerId, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0 });
  },

  async showAppOpen() {
    if (SubscriptionManager.isVipSubscriber || !this.isCapacitorNative()) return;
    const { AdMob } = window.Capacitor.Plugins;
    await AdMob.prepareInterstitial({ adId: ADMOB_CONFIG.appOpenId });
    await AdMob.showInterstitial();
  },

  async showInterstitial(reasonLabel = 'Studio Transition') {
    if (SubscriptionManager.isVipSubscriber || !this.verifyOnlineAdAccess()) return;
    const now = Date.now();
    if (now - this.lastInterstitialTime < ADMOB_CONFIG.interstitialCooldownMs) return;
    this.lastInterstitialTime = now;

    if (this.isCapacitorNative()) {
      try {
        const { AdMob } = window.Capacitor.Plugins;
        await AdMob.prepareInterstitial({ adId: ADMOB_CONFIG.interstitialId });
        await AdMob.showInterstitial();
        return;
      } catch (e) { console.warn('Interstitial fallback:', e); }
    }
    this.openAdModal('INTERSTITIAL AD', reasonLabel, 'Sponsor break between studio steps.', 3, null);
  },

  async showRewarded(featureName, onRewardUnlocked) {
    if (SubscriptionManager.isVipSubscriber) { if (onRewardUnlocked) onRewardUnlocked(); return; }
    if (!this.verifyOnlineAdAccess()) return;

    if (this.isCapacitorNative()) {
      try {
        const { AdMob } = window.Capacitor.Plugins;
        await AdMob.prepareRewardVideoAd({ adId: ADMOB_CONFIG.rewardedId });
        const reward = await AdMob.showRewardVideoAd();
        if (reward && onRewardUnlocked) onRewardUnlocked();
        return;
      } catch (e) {
        alert('Ad could not load. Please check internet connection and try again.');
        return;
      }
    }
    this.openAdModal('REWARDED VIDEO AD', `Unlock: ${featureName}`, 'Watch this sponsor video to unlock this PRO tool for your current project.', 5, onRewardUnlocked);
  },

  triggerNativeClick() { this.showInterstitial('Sponsored Studio Offer'); },

  openAdModal(badge, title, desc, seconds, callback) {
    const modal = document.getElementById('adSimModal');
    document.getElementById('adSimBadge').textContent = badge;
    document.getElementById('adSimTitle').textContent = title;
    document.getElementById('adSimDesc').textContent = desc;
    const timerEl = document.getElementById('adSimTimer');
    const btnEl = document.getElementById('adSimActionBtn');
    modal.classList.remove('hidden');

    let remaining = seconds;
    timerEl.textContent = `${remaining}s`;
    btnEl.disabled = true;
    btnEl.textContent = `Please wait (${remaining}s)...`;

    const interval = setInterval(() => {
      remaining--;
      if (remaining > 0) {
        timerEl.textContent = `${remaining}s`;
        btnEl.textContent = `Please wait (${remaining}s)...`;
      } else {
        clearInterval(interval);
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

// 3. EXPANDED LIBRARIES: 20 LUT FILTERS, 14 SCREEN FX, 14 PRO TRANSITIONS
const FILTER_PRESETS = [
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
  { id: 'gotham', name: 'Gotham Shadow 👑', free: false, swatch: 'linear-gradient(135deg,#0F172A,#1E293B)', css: 'brightness(82%) contrast(135%) hue-rotate(185deg) saturate(70%)' },
  { id: 'arctic', name: 'Arctic Frost 👑', free: false, swatch: 'linear-gradient(135deg,#38BDF8,#BAE6FD)', css: 'hue-rotate(16deg) saturate(115%) brightness(108%)' },
  { id: 'emerald', name: 'Emerald Forest 👑', free: false, swatch: 'linear-gradient(135deg,#065F46,#34D399)', css: 'hue-rotate(48deg) saturate(125%) contrast(112%)' },
  { id: 'sunset', name: 'Sunset Blaze 👑', free: false, swatch: 'linear-gradient(135deg,#DC2626,#FB923C)', css: 'sepia(34%) saturate(160%) hue-rotate(-10deg)' },
  { id: 'pastel', name: 'Pastel Dream 👑', free: false, swatch: 'linear-gradient(135deg,#F9A8D4,#C4B5FD)', css: 'contrast(90%) brightness(112%) saturate(118%)' },
  { id: 'vintage70', name: 'Vintage 1970s 👑', free: false, swatch: 'linear-gradient(135deg,#92400E,#D97706)', css: 'sepia(45%) contrast(94%) brightness(102%)' },
  { id: 'sepia', name: 'Retro Sepia 👑', free: false, swatch: 'linear-gradient(135deg,#78350F,#B45309)', css: 'sepia(80%) contrast(108%)' },
  { id: 'highkey', name: 'High-Key Glow 👑', free: false, swatch: 'linear-gradient(135deg,#E2E8F0,#FFFFFF)', css: 'brightness(120%) contrast(95%) saturate(105%)' },
  { id: 'anime', name: 'Anime Pop 👑', free: false, swatch: 'linear-gradient(135deg,#8B5CF6,#EC4899)', css: 'contrast(126%) saturate(175%) brightness(106%)' }
];

const SCREEN_FX_LIST = [
  { id: 'none', name: 'None', free: true },
  { id: 'rain', name: '🌧 Rain (Free)', free: true },
  { id: 'bokeh', name: '✨ Soft Bokeh 👑', free: false },
  { id: 'snow', name: '❄️ Snowfall 👑', free: false },
  { id: 'sparks', name: '🔥 Fire Sparks 👑', free: false },
  { id: 'glitch', name: '🌈 RGB Glitch 👑', free: false },
  { id: 'chromatic', name: '🔮 Chromatic 👑', free: false },
  { id: 'mirror', name: '🪞 Mirror Twin 👑', free: false },
  { id: 'kaleido', name: '💠 Kaleidoscope 👑', free: false },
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
  { id: 'dipblack', name: 'Dip to Black 👑', free: false },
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

// 4. SESSION UNLOCKS TRACKER (Auto Re-Locks on every Save or Export!)
const sessionUnlocks = new Set();

function requireFeatureUnlock(featureKey, label, onUnlocked) {
  if (SubscriptionManager.isVipSubscriber || sessionUnlocks.has(featureKey)) {
    onUnlocked();
    return;
  }
  AdManager.showRewarded(label, () => {
    sessionUnlocks.add(featureKey);
    onUnlocked();
  });
}

function resetAllFeatureLocks() {
  if (SubscriptionManager.isVipSubscriber) return;
  sessionUnlocks.clear();
  state.watermarkRemoved = false;
  state.chroma.enabled = false;
  state.cinemaBars = false;
  state.videoFade = false;
  state.beatSync = false;
  state.drawMode = false;
  state.activePreset = 'none';
  state.screenFx = 'none';
  state.transition.type = 'none';
  state.visualizer = 'none';
  state.voiceMode = 'normal';

  document.getElementById('exportResolution').value = '720';
  document.getElementById('exportFps').value = '30';
  document.getElementById('voiceChangerSelect').value = 'normal';
  document.getElementById('visualizerSelect').value = 'none';
  document.getElementById('textStyleSelect').value = 'pill';
  document.getElementById('pipBlendSelect').value = 'source-over';
  document.getElementById('toggleChromaBtn').textContent = '🟩 Enable Chroma Key 👑';
  document.getElementById('toggleDrawBtn').textContent = '🖌️ Enable Brush Draw 👑';
  updateWatermarkBadge();
  renderAllLibraries();
}

// 5. APPLICATION STATE
const state = {
  clips: [],
  activeClipIndex: 0,
  isPlaying: false,
  aspectRatio: '9:16',
  bgMode: 'blur',
  bgColor: '#07080C',
  zoom: 1,
  activePreset: 'none',
  screenFx: 'none',
  cinemaBars: false,
  videoFade: false,
  beatSync: false,
  drawMode: false,
  drawStrokes: [],
  adjustments: { brightness: 100, contrast: 100, saturate: 100, warmth: 0 },
  transition: { type: 'none', duration: 0.7 },
  pip: { active: false, type: null, name: '', imgEl: null, scale: 0.45, opacity: 1, x: 50, y: 50, blend: 'source-over' },
  chroma: { enabled: false, color: '#00FF00', similarity: 75, smoothness: 25 },
  captions: [],
  stickers: [],
  logoImg: null,
  bgmUrl: null,
  bgmName: '',
  voiceMode: 'normal',
  visualizer: 'none',
  origVol: 1,
  bgmVol: 0.7,
  watermarkRemoved: false,
  isExporting: false
};

const historyUndo = [];
const historyRedo = [];

function pushHistorySnapshot() {
  historyUndo.push(JSON.stringify({
    aspectRatio: state.aspectRatio, bgMode: state.bgMode, bgColor: state.bgColor,
    zoom: state.zoom, activePreset: state.activePreset, screenFx: state.screenFx,
    adjustments: { ...state.adjustments }, captions: state.captions, stickers: state.stickers
  }));
  if (historyUndo.length > 25) historyUndo.shift();
  historyRedo.length = 0;
}

function applySnapshot(snapStr) {
  Object.assign(state, JSON.parse(snapStr));
  setAspectRatio(state.aspectRatio);
  renderAllLibraries();
  updateOverlayTracksUI();
}

// DOM & Canvas References
const videoEl = document.getElementById('masterVideoEl');
const pipVideoEl = document.getElementById('pipVideoEl');
const bgmEl = document.getElementById('bgmAudioEl');
const canvas = document.getElementById('previewCanvas');
const ctx = canvas.getContext('2d');
const chromaCanvas = document.createElement('canvas');
const chromaCtx = chromaCanvas.getContext('2d', { willReadFrequently: true });

const particles = Array.from({ length: 55 }, () => ({
  x: Math.random(), y: Math.random(), r: 2 + Math.random() * 6,
  speed: 0.004 + Math.random() * 0.014, drift: (Math.random() - 0.5) * 0.004
}));

let audioCtx = null, videoSourceNode = null, bgmSourceNode = null;
let videoGainNode = null, bgmGainNode = null, bgmFilterNode = null;
let analyserNode = null, freqDataArray = null, exportAudioDest = null;

function initAudioGraph() {
  if (audioCtx) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  audioCtx = new AudioContextClass();
  videoSourceNode = audioCtx.createMediaElementSource(videoEl);
  bgmSourceNode = audioCtx.createMediaElementSource(bgmEl);
  videoGainNode = audioCtx.createGain();
  bgmGainNode = audioCtx.createGain();
  bgmFilterNode = audioCtx.createBiquadFilter();
  bgmFilterNode.type = 'allpass';
  analyserNode = audioCtx.createAnalyser();
  analyserNode.fftSize = 64;
  freqDataArray = new Uint8Array(analyserNode.frequencyBinCount);
  exportAudioDest = audioCtx.createMediaStreamDestination();

  videoSourceNode.connect(videoGainNode);
  bgmSourceNode.connect(bgmFilterNode);
  bgmFilterNode.connect(bgmGainNode);
  videoGainNode.connect(analyserNode);
  bgmGainNode.connect(analyserNode);
  analyserNode.connect(audioCtx.destination);
  analyserNode.connect(exportAudioDest);
}

// Initialization
document.addEventListener('DOMContentLoaded', () => {
  AdManager.init();
  renderAllLibraries();
  renderSavedDrafts();
  setupCanvasDrawing();
  bindUIEvents();
  requestAnimationFrame(renderPreviewLoop);
});

window.addEventListener('online', () => {
  document.getElementById('offlineGateModal').classList.add('hidden');
});

function renderAllLibraries() {
  renderFilterPresets();
  renderScreenFxList();
  renderTransitionsList();
}

function renderFilterPresets() {
  const row = document.getElementById('filterPresetsGrid');
  row.innerHTML = '';
  FILTER_PRESETS.forEach(f => {
    const card = document.createElement('div');
    card.className = `lut-card ${state.activePreset === f.id ? 'active' : ''}`;
    card.innerHTML = `<div class="lut-swatch" style="background:${f.swatch}"></div><span class="lut-name">${f.name}</span>`;
    card.onclick = () => {
      if (f.free) { state.activePreset = f.id; renderFilterPresets(); }
      else requireFeatureUnlock(`lut_${f.id}`, `Color LUT: ${f.name}`, () => { state.activePreset = f.id; renderFilterPresets(); });
    };
    row.appendChild(card);
  });
}

function renderScreenFxList() {
  const row = document.getElementById('screenFxGrid');
  row.innerHTML = '';
  SCREEN_FX_LIST.forEach(fx => {
    const btn = document.createElement('button');
    btn.className = `fx-btn ${state.screenFx === fx.id ? 'active' : ''}`;
    btn.textContent = fx.name;
    btn.onclick = () => {
      if (fx.free) { state.screenFx = fx.id; renderScreenFxList(); }
      else requireFeatureUnlock(`fx_${fx.id}`, `Screen FX: ${fx.name}`, () => { state.screenFx = fx.id; renderScreenFxList(); });
    };
    row.appendChild(btn);
  });
}

function renderTransitionsList() {
  const row = document.getElementById('transitionsGrid');
  row.innerHTML = '';
  TRANSITIONS_LIST.forEach(tr => {
    const btn = document.createElement('button');
    btn.className = `trans-btn ${state.transition.type === tr.id ? 'active' : ''}`;
    btn.textContent = tr.name;
    btn.onclick = () => {
      if (tr.free) { state.transition.type = tr.id; renderTransitionsList(); }
      else requireFeatureUnlock(`trans_${tr.id}`, `Transition: ${tr.name}`, () => { state.transition.type = tr.id; renderTransitionsList(); });
    };
    row.appendChild(btn);
  });
}

function bindUIEvents() {
  document.getElementById('retryConnectionBtn').addEventListener('click', () => {
    if (navigator.onLine) { document.getElementById('offlineGateModal').classList.add('hidden'); AdManager.init(); }
    else alert('Still offline. Please turn on Mobile Data or Wi-Fi.');
  });

  document.getElementById('openProPaywallBtn').addEventListener('click', () => document.getElementById('proSubModal').classList.remove('hidden'));
  document.getElementById('closeProSubModalBtn').addEventListener('click', () => document.getElementById('proSubModal').classList.add('hidden'));
  document.getElementById('buyMonthlySubBtn').addEventListener('click', () => SubscriptionManager.purchasePlan('velocut_pro_monthly'));
  document.getElementById('buyYearlySubBtn').addEventListener('click', () => SubscriptionManager.purchasePlan('velocut_pro_yearly'));
  document.getElementById('restoreSubBtn').addEventListener('click', () => SubscriptionManager.restorePurchases());
  document.getElementById('watchSessionAdBtn').addEventListener('click', () => {
    document.getElementById('proSubModal').classList.add('hidden');
    AdManager.showRewarded('Project Session VIP Pass', () => {
      ['1080p', '60fps', 'watermark', 'chroma', 'draw', 'cinema', 'fade', 'beatsync'].forEach(k => sessionUnlocks.add(k));
      FILTER_PRESETS.forEach(f => sessionUnlocks.add(`lut_${f.id}`));
      SCREEN_FX_LIST.forEach(fx => sessionUnlocks.add(`fx_${fx.id}`));
      TRANSITIONS_LIST.forEach(tr => sessionUnlocks.add(`trans_${tr.id}`));
      state.watermarkRemoved = true;
      updateWatermarkBadge();
      alert('👑 Session VIP Pass Unlocked for this project!');
    });
  });

  document.getElementById('heroUploadInput').addEventListener('change', (e) => {
    if (!AdManager.verifyOnlineAdAccess()) return;
    handleVideoFiles(e.target.files, '9:16');
  });
  document.getElementById('quickReelsBtn').addEventListener('click', () => triggerPresetUpload('9:16', 'panel-edit'));
  document.getElementById('quickYoutubeBtn').addEventListener('click', () => triggerPresetUpload('16:9', 'panel-edit'));
  document.getElementById('quickChromaBtn').addEventListener('click', () => triggerPresetUpload('9:16', 'panel-chroma'));
  document.getElementById('quickAudioBtn').addEventListener('click', () => triggerPresetUpload('9:16', 'panel-audio'));

  document.getElementById('backHomeBtn').addEventListener('click', () => {
    pausePlayback();
    saveProjectDraft();
    resetAllFeatureLocks();
    document.getElementById('editorScreen').classList.remove('active');
    document.getElementById('homeScreen').classList.add('active');
    renderSavedDrafts();
    AdManager.showInterstitial('Project Saved • PRO Locks Reset');
  });

  document.getElementById('undoBtn').addEventListener('click', () => {
    if (!historyUndo.length) return;
    historyRedo.push(JSON.stringify({ aspectRatio: state.aspectRatio, bgMode: state.bgMode, bgColor: state.bgColor, zoom: state.zoom, activePreset: state.activePreset, screenFx: state.screenFx, adjustments: { ...state.adjustments }, captions: state.captions, stickers: state.stickers }));
    applySnapshot(historyUndo.pop());
  });

  document.getElementById('redoBtn').addEventListener('click', () => {
    if (!historyRedo.length) return;
    historyUndo.push(JSON.stringify({ aspectRatio: state.aspectRatio, bgMode: state.bgMode, bgColor: state.bgColor, zoom: state.zoom, activePreset: state.activePreset, screenFx: state.screenFx, adjustments: { ...state.adjustments }, captions: state.captions, stickers: state.stickers }));
    applySnapshot(historyRedo.pop());
  });

  document.getElementById('grabThumbnailBtn').addEventListener('click', () => {
    if (!AdManager.verifyOnlineAdAccess()) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `${document.getElementById('projectTitleInput').value || 'Cover'}_HD.png`;
    a.click();
    resetAllFeatureLocks();
    AdManager.showInterstitial('Cover Saved • Session Locks Reset');
  });

  document.getElementById('exportResolution').addEventListener('change', (e) => {
    if (e.target.value === '1080') {
      e.target.value = '720';
      requireFeatureUnlock('1080p', '1080p Full HD Export', () => { e.target.value = '1080'; });
    }
  });

  document.getElementById('exportFps').addEventListener('change', (e) => {
    if (e.target.value === '60') {
      e.target.value = '30';
      requireFeatureUnlock('60fps', '60 FPS Smooth Export', () => { e.target.value = '60'; });
    }
  });

  document.getElementById('toggleGridBtn').addEventListener('click', () => document.getElementById('gridOverlay').classList.toggle('hidden'));
  document.getElementById('playPauseBtn').addEventListener('click', togglePlayback);
  document.getElementById('stepBackBtn').addEventListener('click', () => seekRelative(-0.5));
  document.getElementById('stepFwdBtn').addEventListener('click', () => seekRelative(0.5));
  document.getElementById('scrubberSlider').addEventListener('input', (e) => {
    const clip = getActiveClip();
    if (clip) videoEl.currentTime = clip.start + (parseFloat(e.target.value) / 100) * (clip.end - clip.start);
  });

  document.getElementById('addMoreInput').addEventListener('change', (e) => appendClips(e.target.files));
  document.getElementById('splitClipBtn').addEventListener('click', splitActiveClip);
  document.getElementById('dupClipBtn').addEventListener('click', duplicateActiveClip);
  document.getElementById('deleteClipBtn').addEventListener('click', deleteActiveClip);

  document.querySelectorAll('.tool-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tool-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tool-panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.panel).classList.add('active');
    });
  });

  // Edit Panel
  document.getElementById('trimStartSlider').addEventListener('input', (e) => {
    const clip = getActiveClip();
    if (!clip) return;
    const val = parseFloat(e.target.value);
    if (val < clip.end - 0.3) { clip.start = val; document.getElementById('trimStartVal').textContent = `${val.toFixed(1)}s`; videoEl.currentTime = val; }
  });
  document.getElementById('trimEndSlider').addEventListener('input', (e) => {
    const clip = getActiveClip();
    if (!clip) return;
    const val = parseFloat(e.target.value);
    if (val > clip.start + 0.3) { clip.end = val; document.getElementById('trimEndVal').textContent = `${val.toFixed(1)}s`; }
  });
  document.getElementById('panStartSlider').addEventListener('input', (e) => {
    const clip = getActiveClip();
    if (clip) { clip.panStart = parseFloat(e.target.value); document.getElementById('panStartVal').textContent = `${clip.panStart.toFixed(2)}x`; }
  });
  document.getElementById('panEndSlider').addEventListener('input', (e) => {
    const clip = getActiveClip();
    if (clip) { clip.panEnd = parseFloat(e.target.value); document.getElementById('panEndVal').textContent = `${clip.panEnd.toFixed(2)}x`; }
  });
  document.getElementById('speedSelect').addEventListener('change', (e) => {
    const clip = getActiveClip();
    if (clip) { clip.speed = parseFloat(e.target.value); videoEl.playbackRate = clip.speed; }
  });
  document.getElementById('rotateBtn').addEventListener('click', () => { const c = getActiveClip(); if (c) c.rotate = (c.rotate + 90) % 360; });
  document.getElementById('flipHBtn').addEventListener('click', () => { const c = getActiveClip(); if (c) c.flipH = !c.flipH; });

  document.getElementById('cinemaBarsBtn').addEventListener('click', (e) => {
    requireFeatureUnlock('cinema', 'Cinema 2.35:1 Letterbox Bars', () => {
      state.cinemaBars = !state.cinemaBars;
      e.target.classList.toggle('active-toggle', state.cinemaBars);
    });
  });

  document.getElementById('videoFadeBtn').addEventListener('click', (e) => {
    requireFeatureUnlock('fade', 'Smooth Video Fade-In/Out', () => {
      state.videoFade = !state.videoFade;
      e.target.classList.toggle('active-toggle', state.videoFade);
    });
  });

  // Layers & Blending
  document.getElementById('pipMediaInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    state.pip.active = true;
    state.pip.name = file.name.slice(0, 14);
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
    updateOverlayTracksUI();
  });

  document.getElementById('pipBlendSelect').addEventListener('change', (e) => {
    const mode = e.target.value;
    if (mode === 'source-over') { state.pip.blend = mode; return; }
    e.target.value = state.pip.blend;
    requireFeatureUnlock(`blend_${mode}`, `Blend Mode: ${mode.toUpperCase()}`, () => {
      e.target.value = mode;
      state.pip.blend = mode;
    });
  });

  document.getElementById('pipScaleSlider').addEventListener('input', (e) => { state.pip.scale = parseFloat(e.target.value); });
  document.getElementById('pipOpacitySlider').addEventListener('input', (e) => { state.pip.opacity = parseFloat(e.target.value); });
  document.getElementById('pipXSlider').addEventListener('input', (e) => { state.pip.x = parseInt(e.target.value, 10); });
  document.getElementById('pipYSlider').addEventListener('input', (e) => { state.pip.y = parseInt(e.target.value, 10); });
  document.getElementById('removePipBtn').addEventListener('click', () => { state.pip.active = false; pipVideoEl.pause(); updateOverlayTracksUI(); });

  // Chroma Key
  document.getElementById('toggleChromaBtn').addEventListener('click', () => {
    requireFeatureUnlock('chroma', 'Chroma Key Green Screen', () => {
      state.chroma.enabled = !state.chroma.enabled;
      document.getElementById('toggleChromaBtn').textContent = state.chroma.enabled ? '🟩 Chroma Key: ON' : '🟩 Enable Chroma Key 👑';
      document.getElementById('chromaStatusTag').textContent = state.chroma.enabled ? 'Green Screen Active!' : 'Chroma Key Off.';
    });
  });
  document.getElementById('chromaColorPicker').addEventListener('input', (e) => { state.chroma.color = e.target.value; });
  document.getElementById('chromaSimSlider').addEventListener('input', (e) => { state.chroma.similarity = parseInt(e.target.value, 10); });
  document.getElementById('chromaSmoothSlider').addEventListener('input', (e) => { state.chroma.smoothness = parseInt(e.target.value, 10); });

  // Canvas Ratio
  document.querySelectorAll('.ratio-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.ratio-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      setAspectRatio(btn.dataset.ratio);
    });
  });
  document.querySelectorAll('.bg-mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.bg-mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.bgMode = btn.dataset.bg;
    });
  });
  document.getElementById('bgColorPicker').addEventListener('input', (e) => { state.bgColor = e.target.value; });
  document.getElementById('zoomSlider').addEventListener('input', (e) => { state.zoom = parseFloat(e.target.value); });

  // Color Sliders
  ['brightness', 'contrast', 'saturate', 'warmth'].forEach(key => {
    document.getElementById(`${key}Slider`).addEventListener('input', (e) => {
      state.adjustments[key] = parseInt(e.target.value, 10);
    });
  });

  // Transition Duration & Stickers
  document.getElementById('transDurSlider').addEventListener('input', (e) => {
    state.transition.duration = parseFloat(e.target.value);
    document.getElementById('transDurVal').textContent = `${state.transition.duration.toFixed(1)}s`;
  });

  document.querySelectorAll('.sticker-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const char = btn.dataset.sticker;
      const addSt = () => state.stickers.push({ char, x: 50, y: 25 });
      if (btn.dataset.free === 'true') addSt();
      else requireFeatureUnlock(`sticker_${char}`, `PRO Sticker ${char}`, addSt);
    });
  });
  document.getElementById('clearStickersBtn').addEventListener('click', () => { state.stickers = []; });

  // Captions & Watermark
  document.getElementById('textStyleSelect').addEventListener('change', (e) => {
    const st = e.target.value;
    if (st === 'pill') return;
    e.target.value = 'pill';
    requireFeatureUnlock(`cap_${st}`, `Caption Style: ${st.toUpperCase()}`, () => { e.target.value = st; });
  });

  document.getElementById('capStartSlider').addEventListener('input', (e) => { document.getElementById('capStartVal').textContent = `${parseFloat(e.target.value).toFixed(1)}s`; });
  document.getElementById('capEndSlider').addEventListener('input', (e) => { document.getElementById('capEndVal').textContent = `${parseFloat(e.target.value).toFixed(1)}s`; });

  document.getElementById('addTextBtn').addEventListener('click', () => {
    const txt = document.getElementById('textInput').value.trim();
    if (!txt) return;
    pushHistorySnapshot();
    state.captions.push({
      text: txt, style: document.getElementById('textStyleSelect').value,
      color: document.getElementById('textColorPicker').value, accent: document.getElementById('textBgPicker').value,
      start: parseFloat(document.getElementById('capStartSlider').value), end: parseFloat(document.getElementById('capEndSlider').value),
      x: parseInt(document.getElementById('textXSlider').value, 10), y: parseInt(document.getElementById('textYSlider').value, 10)
    });
    document.getElementById('textInput').value = '';
    updateOverlayTracksUI();
  });

  document.getElementById('srtUploadInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const parsed = parseSrtSubtitles(await file.text());
    if (parsed.length) { state.captions.push(...parsed); updateOverlayTracksUI(); }
  });

  document.getElementById('clearTextsBtn').addEventListener('click', () => { state.captions = []; updateOverlayTracksUI(); });

  document.getElementById('logoUploadInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    requireFeatureUnlock('brand_logo', 'Custom Brand Logo', () => {
      const img = new Image();
      img.onload = () => { state.logoImg = img; };
      img.src = URL.createObjectURL(file);
    });
  });

  document.getElementById('removeWatermarkAdBtn').addEventListener('click', () => {
    requireFeatureUnlock('watermark', 'Remove Watermark', () => {
      state.watermarkRemoved = true;
      updateWatermarkBadge();
    });
  });

  // Brush Draw
  document.getElementById('toggleDrawBtn').addEventListener('click', () => {
    requireFeatureUnlock('draw', 'Freehand Brush Draw', () => {
      state.drawMode = !state.drawMode;
      document.getElementById('toggleDrawBtn').textContent = state.drawMode ? '🖌️ Brush: ON (Draw on Video)' : '🖌️ Enable Brush Draw 👑';
    });
  });
  document.getElementById('clearDrawBtn').addEventListener('click', () => { state.drawStrokes = []; });

  // Audio, Voice Changer & Visualizer
  document.getElementById('bgmUploadInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    state.bgmUrl = URL.createObjectURL(file);
    state.bgmName = file.name;
    bgmEl.src = state.bgmUrl;
    updateOverlayTracksUI();
  });

  setupVoiceoverRecorder();

  document.getElementById('voiceChangerSelect').addEventListener('change', (e) => {
    const mode = e.target.value;
    if (mode === 'normal') { state.voiceMode = mode; applyVoiceEffectToBgm(mode); return; }
    e.target.value = state.voiceMode;
    requireFeatureUnlock(`voice_${mode}`, `Voice Effect: ${mode.toUpperCase()}`, () => {
      e.target.value = mode;
      state.voiceMode = mode;
      applyVoiceEffectToBgm(mode);
    });
  });

  document.getElementById('visualizerSelect').addEventListener('change', (e) => {
    const vis = e.target.value;
    if (vis === 'none' || vis === 'bars') { state.visualizer = vis; return; }
    e.target.value = state.visualizer;
    requireFeatureUnlock(`vis_${vis}`, `Visualizer: ${vis.toUpperCase()}`, () => {
      e.target.value = vis;
      state.visualizer = vis;
    });
  });

  document.getElementById('beatSyncBtn').addEventListener('click', (e) => {
    requireFeatureUnlock('beatsync', 'Beat-Sync Auto Zoom Pulse', () => {
      state.beatSync = !state.beatSync;
      e.target.classList.toggle('active-toggle', state.beatSync);
    });
  });

  document.getElementById('origVolSlider').addEventListener('input', (e) => { state.origVol = parseFloat(e.target.value); if (videoGainNode) videoGainNode.gain.value = state.origVol; });
  document.getElementById('bgmVolSlider').addEventListener('input', (e) => { state.bgmVol = parseFloat(e.target.value); if (bgmGainNode) bgmGainNode.gain.value = state.bgmVol; });
  document.getElementById('extractAudioBtn').addEventListener('click', extractAudioAsWav);

  // Export Modal
  document.getElementById('openExportModalBtn').addEventListener('click', openExportModal);
  document.getElementById('closeExportModalBtn').addEventListener('click', () => {
    if (!state.isExporting) document.getElementById('exportModal').classList.add('hidden');
  });
  document.getElementById('startExportBtn').addEventListener('click', renderAndExportVideo);
}

// Canvas Brush Drawing
function setupCanvasDrawing() {
  let drawing = false;
  const getCoords = (e) => {
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches ? e.touches[0] : e;
    return { x: (touch.clientX - rect.left) / rect.width, y: (touch.clientY - rect.top) / rect.height };
  };
  const startDraw = (e) => {
    if (!state.drawMode) return;
    drawing = true;
    state.drawStrokes.push({ color: document.getElementById('drawColorPicker').value, size: parseInt(document.getElementById('drawSizeSlider').value, 10), points: [getCoords(e)] });
  };
  const moveDraw = (e) => {
    if (!drawing || !state.drawMode) return;
    e.preventDefault();
    state.drawStrokes[state.drawStrokes.length - 1].points.push(getCoords(e));
  };
  const endDraw = () => { drawing = false; };
  canvas.addEventListener('mousedown', startDraw); canvas.addEventListener('mousemove', moveDraw); window.addEventListener('mouseup', endDraw);
  canvas.addEventListener('touchstart', startDraw, { passive: false }); canvas.addEventListener('touchmove', moveDraw, { passive: false }); window.addEventListener('touchend', endDraw);
}

function setupVoiceoverRecorder() {
  const btn = document.getElementById('recordVoiceBtn');
  let mediaRec = null, micChunks = [];
  btn.addEventListener('click', async () => {
    if (mediaRec && mediaRec.state === 'recording') {
      mediaRec.stop(); btn.classList.remove('recording'); btn.textContent = '🎙️ Rec Voice'; return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micChunks = [];
      mediaRec = new MediaRecorder(stream);
      mediaRec.ondataavailable = (e) => { if (e.data.size > 0) micChunks.push(e.data); };
      mediaRec.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        state.bgmUrl = URL.createObjectURL(new Blob(micChunks, { type: 'audio/webm' }));
        state.bgmName = 'Voiceover.webm';
        bgmEl.src = state.bgmUrl;
        applyVoiceEffectToBgm(state.voiceMode);
        updateOverlayTracksUI();
      };
      mediaRec.start(); btn.classList.add('recording'); btn.textContent = '⏹ Stop';
    } catch (err) { alert('Microphone permission needed for voiceover.'); }
  });
}

function applyVoiceEffectToBgm(mode) {
  initAudioGraph();
  bgmEl.playbackRate = 1.0; bgmFilterNode.type = 'allpass'; bgmFilterNode.frequency.value = 1000;
  if (mode === 'deep') { bgmEl.playbackRate = 0.82; bgmFilterNode.type = 'lowshelf'; bgmFilterNode.frequency.value = 220; bgmFilterNode.gain.value = 10; }
  else if (mode === 'chipmunk') { bgmEl.playbackRate = 1.32; bgmFilterNode.type = 'highshelf'; bgmFilterNode.frequency.value = 2500; bgmFilterNode.gain.value = 8; }
  else if (mode === 'robot') { bgmFilterNode.type = 'bandpass'; bgmFilterNode.frequency.value = 950; bgmFilterNode.Q.value = 6; }
  else if (mode === 'radio') { bgmFilterNode.type = 'highpass'; bgmFilterNode.frequency.value = 420; }
}

function parseSrtSubtitles(srt) {
  const blocks = srt.trim().split(/\r?\n\r?\n/);
  const out = [];
  const toSec = (t) => {
    const [hms, ms] = t.trim().split(',');
    const [h, m, s] = hms.split(':').map(Number);
    return h * 3600 + m * 60 + s + (parseInt(ms || '0', 10) / 1000);
  };
  for (const b of blocks) {
    const lines = b.split(/\r?\n/);
    if (lines.length >= 3 && lines[1].includes('-->')) {
      const [startStr, endStr] = lines[1].split('-->');
      out.push({ text: lines.slice(2).join(' ').trim(), style: 'pill', color: '#FFFFFF', accent: '#7C3AED', start: toSec(startStr), end: toSec(endStr), x: 50, y: 82 });
    }
  }
  return out;
}

function triggerPresetUpload(ratio, openPanel = 'panel-edit') {
  if (!AdManager.verifyOnlineAdAccess()) return;
  const input = document.getElementById('heroUploadInput');
  input.dataset.presetRatio = ratio;
  input.dataset.openPanel = openPanel;
  input.click();
}

async function handleVideoFiles(fileList, defaultRatio = '9:16') {
  if (!fileList || !fileList.length) return;
  const input = document.getElementById('heroUploadInput');
  const chosenRatio = input.dataset.presetRatio || defaultRatio;
  const targetPanel = input.dataset.openPanel || 'panel-edit';
  delete input.dataset.presetRatio; delete input.dataset.openPanel;

  state.clips = [];
  await appendClips(fileList);
  setAspectRatio(chosenRatio);
  document.querySelectorAll('.ratio-btn').forEach(b => b.classList.toggle('active', b.dataset.ratio === chosenRatio));
  document.getElementById('homeScreen').classList.remove('active');
  document.getElementById('editorScreen').classList.add('active');
  document.querySelectorAll('.tool-tab').forEach(t => t.classList.toggle('active', t.dataset.panel === targetPanel));
  document.querySelectorAll('.tool-panel').forEach(p => p.classList.toggle('active', p.id === targetPanel));
  AdManager.showInterstitial('New Studio Project Loaded');
}

async function appendClips(fileList) {
  for (const file of Array.from(fileList)) {
    const url = URL.createObjectURL(file);
    const duration = await probeVideoDuration(url);
    state.clips.push({ id: Date.now() + Math.random(), name: file.name.slice(0, 12), url, duration, start: 0, end: duration, speed: 1, rotate: 0, flipH: false, panStart: 1, panEnd: 1 });
  }
  loadClipIntoPlayer(state.clips.length - 1);
  renderTimelineClips();
}

function probeVideoDuration(url) {
  return new Promise((resolve) => {
    const temp = document.createElement('video');
    temp.preload = 'metadata';
    temp.onloadedmetadata = () => resolve(temp.duration || 5);
    temp.onerror = () => resolve(5);
    temp.src = url;
  });
}

function getActiveClip() { return state.clips[state.activeClipIndex] || null; }

function loadClipIntoPlayer(index) {
  if (index < 0 || index >= state.clips.length) return;
  state.activeClipIndex = index;
  const clip = state.clips[index];
  videoEl.src = clip.url; videoEl.currentTime = clip.start; videoEl.playbackRate = clip.speed;
  const sSlider = document.getElementById('trimStartSlider'), eSlider = document.getElementById('trimEndSlider');
  sSlider.max = clip.duration; eSlider.max = clip.duration;
  sSlider.value = clip.start; eSlider.value = clip.end;
  document.getElementById('trimStartVal').textContent = `${clip.start.toFixed(1)}s`;
  document.getElementById('trimEndVal').textContent = `${clip.end.toFixed(1)}s`;
  document.getElementById('activeClipBadge').textContent = `Clip ${index + 1}/${state.clips.length}`;
  renderTimelineClips();
}

function splitActiveClip() {
  const clip = getActiveClip();
  if (!clip) return;
  const cur = videoEl.currentTime;
  if (cur <= clip.start + 0.3 || cur >= clip.end - 0.3) return;
  const secondHalf = { ...clip, id: Date.now() + Math.random(), start: cur };
  clip.end = cur;
  state.clips.splice(state.activeClipIndex + 1, 0, secondHalf);
  loadClipIntoPlayer(state.activeClipIndex);
}

function duplicateActiveClip() {
  const clip = getActiveClip();
  if (clip) { state.clips.splice(state.activeClipIndex + 1, 0, { ...clip, id: Date.now() + Math.random() }); renderTimelineClips(); }
}

function deleteActiveClip() {
  if (state.clips.length <= 1) return;
  state.clips.splice(state.activeClipIndex, 1);
  loadClipIntoPlayer(Math.max(0, state.activeClipIndex - 1));
}

function renderTimelineClips() {
  const track = document.getElementById('timelineClipsTrack');
  track.innerHTML = '';
  state.clips.forEach((clip, idx) => {
    const el = document.createElement('div');
    el.className = `clip-block ${idx === state.activeClipIndex ? 'active' : ''}`;
    el.textContent = `#${idx + 1} ${clip.name} (${(clip.end - clip.start).toFixed(1)}s)`;
    el.onclick = () => loadClipIntoPlayer(idx);
    track.appendChild(el);
  });
}

function updateOverlayTracksUI() {
  document.getElementById('timelinePipTrack').textContent = state.pip.active ? `🎞️ Layer: ${state.pip.name}` : 'No PiP / Chroma layer';
  document.getElementById('timelineTextTrack').textContent = state.captions.length ? state.captions.map(c => c.text).join(' • ') : 'No timed captions';
  document.getElementById('timelineBgmTrack').textContent = state.bgmName ? `🎵 ${state.bgmName} (${state.voiceMode})` : 'Original Audio Track';
}

function togglePlayback() {
  initAudioGraph();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  if (state.isPlaying) { pausePlayback(); }
  else {
    const clip = getActiveClip();
    if (!clip) return;
    if (videoEl.currentTime >= clip.end || videoEl.currentTime < clip.start) videoEl.currentTime = clip.start;
    videoEl.play();
    if (state.pip.active && state.pip.type === 'video') pipVideoEl.play().catch(() => {});
    if (state.bgmUrl) { bgmEl.currentTime = Math.max(0, videoEl.currentTime - clip.start); bgmEl.play().catch(() => {}); }
    state.isPlaying = true;
    document.getElementById('playPauseBtn').textContent = '❚❚';
  }
}

function pausePlayback() {
  videoEl.pause(); pipVideoEl.pause(); bgmEl.pause();
  state.isPlaying = false;
  document.getElementById('playPauseBtn').textContent = '▶';
}

function seekRelative(delta) {
  const clip = getActiveClip();
  if (clip) videoEl.currentTime = Math.min(clip.end, Math.max(clip.start, videoEl.currentTime + delta));
}

function setAspectRatio(ratio) {
  state.aspectRatio = ratio;
  const map = { '9:16': [720, 1280], '16:9': [1280, 720], '1:1': [1080, 1080], '4:5': [864, 1080] };
  const [w, h] = map[ratio] || [720, 1280];
  canvas.width = w; canvas.height = h;
  document.getElementById('aspectBadge').textContent = ratio;
}

function buildFilterString(extraBlurPx = 0) {
  const preset = FILTER_PRESETS.find(f => f.id === state.activePreset);
  const presetCss = preset && preset.css !== 'none' ? preset.css : '';
  const { brightness, contrast, saturate, warmth } = state.adjustments;
  const sepiaPct = warmth > 0 ? warmth : 0;
  const hueDeg = warmth < 0 ? warmth * 0.6 : 0;
  const blurStr = extraBlurPx > 0 ? `blur(${extraBlurPx.toFixed(1)}px)` : '';
  return `${presetCss} brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) sepia(${sepiaPct}%) hue-rotate(${hueDeg}deg) ${blurStr}`.trim();
}

function renderPreviewLoop() {
  const clip = getActiveClip();
  if (clip && videoEl.readyState >= 2) {
    if (state.isPlaying && videoEl.currentTime >= clip.end) {
      if (state.activeClipIndex < state.clips.length - 1) { loadClipIntoPlayer(state.activeClipIndex + 1); videoEl.play(); }
      else { pausePlayback(); videoEl.currentTime = clip.start; }
    }
    const relTime = Math.max(0, videoEl.currentTime - clip.start);
    const clipDur = Math.max(0.1, clip.end - clip.start);
    document.getElementById('currentTimeDisplay').textContent = formatTimecode(relTime);
    document.getElementById('totalTimeDisplay').textContent = formatTimecode(clipDur);
    document.getElementById('scrubberSlider').value = Math.min(100, (relTime / clipDur) * 100);

    // Live Stereo VU Meter update
    if (analyserNode && freqDataArray && state.isPlaying) {
      analyserNode.getByteFrequencyData(freqDataArray);
      const lvlL = Math.min(100, Math.round(((freqDataArray[2] || 0) / 255) * 100));
      const lvlR = Math.min(100, Math.round(((freqDataArray[5] || 0) / 255) * 100));
      document.getElementById('vuBarL').style.width = `${Math.max(10, lvlL)}%`;
      document.getElementById('vuBarR').style.width = `${Math.max(10, lvlR)}%`;
    } else {
      document.getElementById('vuBarL').style.width = '10%';
      document.getElementById('vuBarR').style.width = '10%';
    }

    drawCompositeFrame(clip, relTime, clipDur);
  }
  requestAnimationFrame(renderPreviewLoop);
}

function drawCompositeFrame(clip, relTime, clipDur) {
  const cw = canvas.width, ch = canvas.height;
  const vw = videoEl.videoWidth || cw, vh = videoEl.videoHeight || ch;

  ctx.save();
  ctx.clearRect(0, 0, cw, ch);

  if (state.bgMode === 'blur') {
    ctx.save();
    ctx.filter = 'blur(26px) brightness(65%)';
    const coverScale = Math.max(cw / vw, ch / vh) * 1.1;
    ctx.drawImage(videoEl, (cw - vw * coverScale) / 2, (ch - vh * coverScale) / 2, vw * coverScale, vh * coverScale);
    ctx.restore();
  } else {
    ctx.fillStyle = state.bgColor;
    ctx.fillRect(0, 0, cw, ch);
  }

  let beatBoost = 1;
  if (state.beatSync && analyserNode && freqDataArray) {
    analyserNode.getByteFrequencyData(freqDataArray);
    const bass = (freqDataArray[1] || 0) / 255;
    if (bass > 0.65) beatBoost = 1 + (bass - 0.65) * 0.28;
  }

  // 14 Transitions Computation
  let transAlpha = 1, transScale = 1, transOffsetX = 0, transOffsetY = 0, transRot = 0, transBlur = 0;
  let flashOverlayAlpha = 0, dipBlackAlpha = 0;
  const trType = state.transition.type;
  if (trType !== 'none' && relTime < state.transition.duration) {
    const p = Math.min(1, relTime / state.transition.duration);
    if (trType === 'fade') transAlpha = p;
    else if (trType === 'dipblack') dipBlackAlpha = 1 - p;
    else if (trType === 'flash') flashOverlayAlpha = 1 - p;
    else if (trType === 'zoom') transScale = 0.72 + 0.28 * p;
    else if (trType === 'zoomout') transScale = 1.45 - 0.45 * p;
    else if (trType === 'slide') transOffsetX = (1 - p) * cw;
    else if (trType === 'slideright') transOffsetX = -(1 - p) * cw;
    else if (trType === 'slideup') transOffsetY = (1 - p) * ch;
    else if (trType === 'slidedown') transOffsetY = -(1 - p) * ch;
    else if (trType === 'spin') { transRot = (1 - p) * Math.PI; transScale = 0.2 + 0.8 * p; }
    else if (trType === 'blur') transBlur = (1 - p) * 20;
    else if (trType === 'glitchcut') transOffsetX = (Math.random() - 0.5) * 45 * (1 - p);
    else if (trType === 'wiperight') {
      ctx.beginPath(); ctx.rect(0, 0, cw * p, ch); ctx.clip();
    } else if (trType === 'iris') {
      ctx.beginPath(); ctx.arc(cw / 2, ch / 2, Math.hypot(cw, ch) * 0.55 * p, 0, Math.PI * 2); ctx.clip();
    }
  }

  const panZoomScale = clip.panStart + (clip.panEnd - clip.panStart) * Math.min(1, relTime / clipDur);
  const totalScale = state.zoom * transScale * panZoomScale * beatBoost;

  ctx.save();
  ctx.globalAlpha = transAlpha;
  ctx.filter = buildFilterString(transBlur);
  ctx.translate(cw / 2 + transOffsetX, ch / 2 + transOffsetY);
  ctx.rotate((clip.rotate * Math.PI) / 180 + transRot);
  ctx.scale((clip.flipH ? -1 : 1) * totalScale, totalScale);

  const isRotated = clip.rotate === 90 || clip.rotate === 270;
  const fitScale = isRotated ? Math.min(cw / vh, ch / vw) : Math.min(cw / vw, ch / vh);
  const drawW = vw * fitScale, drawH = vh * fitScale;
  ctx.drawImage(videoEl, -drawW / 2, -drawH / 2, drawW, drawH);

  // Mirror Twin FX
  if (state.screenFx === 'mirror') {
    ctx.scale(-1, 1);
    ctx.drawImage(videoEl, 0, -drawH / 2, drawW / 2, drawH);
  }
  // Kaleidoscope 4-Way FX
  if (state.screenFx === 'kaleido') {
    ctx.save();
    ctx.scale(-1, 1); ctx.globalAlpha = 0.5;
    ctx.drawImage(videoEl, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.scale(1, -1);
    ctx.drawImage(videoEl, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }
  ctx.restore();

  if (dipBlackAlpha > 0) { ctx.fillStyle = `rgba(0,0,0,${dipBlackAlpha})`; ctx.fillRect(0, 0, cw, ch); }
  if (flashOverlayAlpha > 0) { ctx.fillStyle = `rgba(255,255,255,${flashOverlayAlpha})`; ctx.fillRect(0, 0, cw, ch); }

  // PiP & Chroma Key
  if (state.pip.active) {
    const srcEl = state.pip.type === 'video' ? pipVideoEl : state.pip.imgEl;
    if (srcEl && (state.pip.type === 'image' || pipVideoEl.readyState >= 2)) {
      const sw = srcEl.videoWidth || srcEl.width || 320, sh = srcEl.videoHeight || srcEl.height || 320;
      const targetW = cw * state.pip.scale, targetH = (sh / sw) * targetW;
      const px = (state.pip.x / 100) * cw - targetW / 2, py = (state.pip.y / 100) * ch - targetH / 2;
      ctx.save();
      ctx.globalAlpha = state.pip.opacity;
      ctx.globalCompositeOperation = state.pip.blend;
      if (state.chroma.enabled) ctx.drawImage(renderChromaKeyLayer(srcEl, sw, sh), px, py, targetW, targetH);
      else ctx.drawImage(srcEl, px, py, targetW, targetH);
      ctx.restore();
    }
  }

  // 14 Live Screen Effects
  drawProceduralScreenFx(cw, ch);

  // Brush Strokes
  state.drawStrokes.forEach((stroke) => {
    if (stroke.points.length < 2) return;
    ctx.save();
    ctx.strokeStyle = stroke.color; ctx.lineWidth = stroke.size;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(stroke.points[0].x * cw, stroke.points[0].y * ch);
    for (let i = 1; i < stroke.points.length; i++) ctx.lineTo(stroke.points[i].x * cw, stroke.points[i].y * ch);
    ctx.stroke();
    ctx.restore();
  });

  // Visualizer
  if (state.visualizer !== 'none' && analyserNode && freqDataArray) {
    analyserNode.getByteFrequencyData(freqDataArray);
    drawAudioVisualizer(cw, ch, freqDataArray);
  }

  // Captions
  state.captions.forEach((cap) => {
    if (relTime < cap.start || relTime > cap.end) return;
    ctx.save();
    const px = (cap.x / 100) * cw, py = (cap.y / 100) * ch;
    const fontSize = Math.round(cw * 0.052);
    ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const metrics = ctx.measureText(cap.text);
    if (cap.style === 'pill' || cap.style === 'karaoke') {
      ctx.fillStyle = cap.accent;
      ctx.beginPath();
      ctx.roundRect(px - metrics.width / 2 - 20, py - fontSize / 2 - 8, metrics.width + 40, fontSize + 16, 12);
      ctx.fill();
    } else if (cap.style === 'neon') { ctx.shadowColor = cap.accent; ctx.shadowBlur = 22; }
    if (cap.style === 'outline') { ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.strokeText(cap.text, px, py); }
    ctx.fillStyle = cap.color;
    ctx.fillText(cap.text, px, py);
    ctx.restore();
  });

  // Stickers
  state.stickers.forEach((s) => {
    ctx.save();
    ctx.font = `${Math.round(cw * 0.11)}px serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(s.char, (s.x / 100) * cw, (s.y / 100) * ch);
    ctx.restore();
  });

  // Cinema 2.35:1 Bars
  if (state.cinemaBars) {
    const barH = ch * 0.11;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, cw, barH);
    ctx.fillRect(0, ch - barH, cw, barH);
  }

  // Smooth Video Fade-In / Fade-Out
  if (state.videoFade) {
    const fadeSec = 0.8;
    let alpha = 0;
    if (relTime < fadeSec) alpha = 1 - relTime / fadeSec;
    else if (clipDur - relTime < fadeSec) alpha = 1 - (clipDur - relTime) / fadeSec;
    if (alpha > 0) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, alpha)})`; ctx.fillRect(0, 0, cw, ch); }
  }

  // Watermark / Brand Logo
  if (state.logoImg) {
    const lw = cw * 0.16, lh = (state.logoImg.height / state.logoImg.width) * lw;
    ctx.globalAlpha = 0.85;
    ctx.drawImage(state.logoImg, cw - lw - 24, 24, lw, lh);
  } else if (!state.watermarkRemoved && !SubscriptionManager.isVipSubscriber) {
    ctx.save();
    ctx.font = `700 ${Math.round(cw * 0.026)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.textAlign = 'right';
    ctx.fillText('VeloCut Pro', cw - 18, ch - 18);
    ctx.restore();
  }

  ctx.restore();
}

function renderChromaKeyLayer(srcEl, sw, sh) {
  const procW = 320, procH = Math.max(180, Math.round((sh / sw) * procW));
  chromaCanvas.width = procW; chromaCanvas.height = procH;
  chromaCtx.drawImage(srcEl, 0, 0, procW, procH);
  const imgData = chromaCtx.getImageData(0, 0, procW, procH);
  const d = imgData.data;
  const hex = state.chroma.color;
  const kr = parseInt(hex.slice(1, 3), 16), kg = parseInt(hex.slice(3, 5), 16), kb = parseInt(hex.slice(5, 7), 16);
  const sim = state.chroma.similarity, smooth = state.chroma.smoothness;
  for (let i = 0; i < d.length; i += 4) {
    const dist = Math.hypot(d[i] - kr, d[i + 1] - kg, d[i + 2] - kb);
    if (dist < sim) d[i + 3] = 0;
    else if (dist < sim + smooth) d[i + 3] = Math.round(((dist - sim) / smooth) * 255);
  }
  chromaCtx.putImageData(imgData, 0, 0);
  return chromaCanvas;
}

// 14 Live Screen Effects Renderer
function drawProceduralScreenFx(cw, ch) {
  const fx = state.screenFx;
  if (fx === 'none' || fx === 'mirror' || fx === 'kaleido') return;
  ctx.save();

  if (fx === 'glitch') {
    ctx.globalAlpha = 0.28; ctx.globalCompositeOperation = 'screen';
    ctx.drawImage(canvas, (Math.random() - 0.5) * 18, 0, cw, ch);
    ctx.restore(); return;
  }
  if (fx === 'chromatic') {
    ctx.globalAlpha = 0.22; ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(canvas, 6, -3, cw, ch);
    ctx.restore(); return;
  }
  if (fx === 'vhs') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for (let y = 0; y < ch; y += 6) ctx.fillRect(0, y, cw, 2);
    ctx.restore(); return;
  }
  if (fx === 'grain') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    for (let i = 0; i < 160; i++) ctx.fillRect(Math.random() * cw, Math.random() * ch, 2, 2);
    ctx.restore(); return;
  }
  if (fx === 'lightleak') {
    const pulse = 0.35 + Math.sin(performance.now() / 450) * 0.15;
    const grad = ctx.createRadialGradient(cw * 0.9, ch * 0.15, 10, cw * 0.85, ch * 0.2, cw * 0.75);
    grad.addColorStop(0, `rgba(251, 146, 60, ${pulse})`);
    grad.addColorStop(0.5, `rgba(236, 72, 153, ${pulse * 0.5})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, cw, ch);
    ctx.restore(); return;
  }
  if (fx === 'neonframe') {
    ctx.strokeStyle = '#06B6D4'; ctx.shadowColor = '#7C3AED'; ctx.shadowBlur = 24; ctx.lineWidth = 10;
    ctx.strokeRect(16, 16, cw - 32, ch - 32);
    ctx.restore(); return;
  }
  if (fx === 'speedlines') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)'; ctx.lineWidth = 3;
    const cx = cw / 2, cy = ch / 2;
    for (let i = 0; i < 28; i++) {
      const ang = (i / 28) * Math.PI * 2 + (performance.now() / 500);
      const r1 = Math.min(cw, ch) * (0.34 + (i % 3) * 0.04);
      const r2 = Math.max(cw, ch) * 0.8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
      ctx.stroke();
    }
    ctx.restore(); return;
  }

  particles.forEach((p) => {
    p.y += p.speed; p.x += p.drift;
    if (p.y > 1) { p.y = 0; p.x = Math.random(); }
    const px = p.x * cw, py = p.y * ch;
    if (fx === 'rain') { ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 4, py + 22); ctx.stroke(); }
    else if (fx === 'snow') { ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'; ctx.beginPath(); ctx.arc(px, py, p.r * 0.8, 0, Math.PI * 2); ctx.fill(); }
    else if (fx === 'bokeh') { ctx.fillStyle = 'rgba(6, 182, 212, 0.24)'; ctx.beginPath(); ctx.arc(px, py, p.r * 3.8, 0, Math.PI * 2); ctx.fill(); }
    else if (fx === 'sparks') { ctx.fillStyle = 'rgba(245, 158, 11, 0.88)'; ctx.beginPath(); ctx.arc(px, ch - py, p.r * 0.7, 0, Math.PI * 2); ctx.fill(); }
    else if (fx === 'starfield') { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(px, py, 3, 3); }
  });
  ctx.restore();
}

function drawAudioVisualizer(cw, ch, data) {
  ctx.save();
  const bars = 24, barW = (cw * 0.8) / bars, startX = cw * 0.1, baseY = ch * 0.91;
  if (state.visualizer === 'bars') {
    for (let i = 0; i < bars; i++) {
      const h = Math.max(8, ((data[i] || 10) / 255) * (ch * 0.12));
      ctx.fillStyle = i % 2 === 0 ? '#06B6D4' : '#7C3AED';
      ctx.fillRect(startX + i * barW, baseY - h, barW * 0.65, h);
    }
  } else if (state.visualizer === 'wave') {
    ctx.strokeStyle = '#06B6D4'; ctx.lineWidth = 4; ctx.beginPath();
    for (let i = 0; i < bars; i++) {
      const x = startX + i * barW, y = baseY - ((data[i] || 10) / 255) * (ch * 0.1);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  } else if (state.visualizer === 'circle') {
    const cx = cw / 2, cy = ch / 2, baseR = Math.min(cw, ch) * 0.18;
    ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 3;
    for (let i = 0; i < bars; i++) {
      const ang = (i / bars) * Math.PI * 2;
      const len = baseR + ((data[i] || 10) / 255) * 60;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * baseR, cy + Math.sin(ang) * baseR);
      ctx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function updateWatermarkBadge() {
  const badge = document.getElementById('watermarkStatusBadge');
  const off = state.watermarkRemoved || SubscriptionManager.isVipSubscriber;
  badge.textContent = off ? 'WM: OFF 👑' : 'WM: ON';
  badge.className = off ? 'meta-pill ok' : 'meta-pill warn';
}

function openExportModal() {
  if (!AdManager.verifyOnlineAdAccess()) return;
  document.getElementById('sumRes').textContent = `${document.getElementById('exportResolution').value}p HD`;
  document.getElementById('sumFps').textContent = `${document.getElementById('exportFps').value} FPS`;
  document.getElementById('sumWm').textContent = (state.watermarkRemoved || SubscriptionManager.isVipSubscriber) ? 'Removed (PRO)' : 'Standard';
  document.getElementById('exportProgressBox').classList.add('hidden');
  document.getElementById('exportModal').classList.remove('hidden');
}

async function renderAndExportVideo() {
  const clip = getActiveClip();
  if (!clip || state.isExporting || !AdManager.verifyOnlineAdAccess()) return;

  initAudioGraph();
  if (audioCtx.state === 'suspended') await audioCtx.resume();
  state.isExporting = true;
  pausePlayback();

  const progressBox = document.getElementById('exportProgressBox');
  const progressBar = document.getElementById('exportProgressBar');
  const statusText = document.getElementById('exportStatusText');
  progressBox.classList.remove('hidden');
  progressBar.style.width = '5%';

  const fps = parseInt(document.getElementById('exportFps').value, 10);
  const canvasStream = canvas.captureStream(fps);
  const combinedStream = new MediaStream([...canvasStream.getVideoTracks(), ...(exportAudioDest ? exportAudioDest.stream.getAudioTracks() : [])]);

  const mimeCandidates = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9,opus', 'video/webm'];
  const selectedMime = mimeCandidates.find(m => MediaRecorder.isTypeSupported(m)) || '';
  const recorder = selectedMime ? new MediaRecorder(combinedStream, { mimeType: selectedMime, videoBitsPerSecond: 5500000 }) : new MediaRecorder(combinedStream);

  const chunks = [];
  recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };

  recorder.onstop = () => {
    const ext = selectedMime.includes('mp4') ? 'mp4' : 'webm';
    const blob = new Blob(chunks, { type: selectedMime || 'video/webm' });
    const title = (document.getElementById('projectTitleInput').value || 'VeloCut_Master').replace(/[^a-z0-9_-]/gi, '_');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${title}.${ext}`;
    a.click();

    state.isExporting = false;
    document.getElementById('exportModal').classList.add('hidden');
    resetAllFeatureLocks();
    AdManager.showInterstitial('Video Exported • PRO Locks Reset');
  };

  videoEl.currentTime = clip.start;
  if (state.pip.active && state.pip.type === 'video') pipVideoEl.currentTime = 0;
  if (state.bgmUrl) bgmEl.currentTime = 0;

  recorder.start(200);
  await videoEl.play();
  if (state.pip.active && state.pip.type === 'video') pipVideoEl.play().catch(() => {});
  if (state.bgmUrl) bgmEl.play().catch(() => {});

  const totalDur = Math.max(0.2, clip.end - clip.start);
  const poll = setInterval(() => {
    const elapsed = Math.max(0, videoEl.currentTime - clip.start);
    const pct = Math.min(100, Math.round((elapsed / totalDur) * 100));
    progressBar.style.width = `${pct}%`;
    statusText.textContent = `Rendering Frame Stream: ${pct}%`;
    if (videoEl.currentTime >= clip.end || videoEl.ended) {
      clearInterval(poll);
      pausePlayback();
      recorder.stop();
    }
  }, 100);
}

async function extractAudioAsWav() {
  const clip = getActiveClip();
  if (!clip) return;
  try {
    const resp = await fetch(clip.url);
    const audioBuf = await new (window.AudioContext || window.webkitAudioContext)().decodeAudioData(await resp.arrayBuffer());
    const wavBlob = audioBufferToWavBlob(audioBuf);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(wavBlob);
    a.download = `${clip.name}_audio.wav`;
    a.click();
    resetAllFeatureLocks();
    AdManager.showInterstitial('WAV Audio Saved • Locks Reset');
  } catch (err) { alert('Audio extraction requires a video containing an audio track.'); }
}

function audioBufferToWavBlob(buffer) {
  const numCh = buffer.numberOfChannels, sampleRate = buffer.sampleRate, length = buffer.length * numCh * 2 + 44;
  const out = new ArrayBuffer(length), view = new DataView(out);
  const writeStr = (o, s) => { for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); };
  writeStr(0, 'RIFF'); view.setUint32(4, length - 8, true); writeStr(8, 'WAVE');
  writeStr(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
  view.setUint16(22, numCh, true); view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numCh * 2, true); view.setUint16(32, numCh * 2, true);
  view.setUint16(34, 16, true); writeStr(36, 'data'); view.setUint32(40, length - 44, true);
  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numCh; ch++) {
      const s = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      offset += 2;
    }
  }
  return new Blob([out], { type: 'audio/wav' });
}

function saveProjectDraft() {
  if (!state.clips.length) return;
  const drafts = JSON.parse(localStorage.getItem('velocut_drafts') || '[]');
  const title = document.getElementById('projectTitleInput').value || 'Studio_01';
  drafts.unshift({ title, ratio: state.aspectRatio, clipsCount: state.clips.length, updatedAt: new Date().toLocaleDateString() });
  localStorage.setItem('velocut_drafts', JSON.stringify(drafts.slice(0, 8)));
}

function renderSavedDrafts() {
  const drafts = JSON.parse(localStorage.getItem('velocut_drafts') || '[]');
  document.getElementById('draftCountBadge').textContent = `${drafts.length} Saved`;
  const container = document.getElementById('projectsList');
  if (!drafts.length) return;
  container.innerHTML = drafts.map(d => `<div class="draft-item"><div><strong>${d.title}</strong><span>${d.ratio} • ${d.clipsCount} Clip(s) • ${d.updatedAt}</span></div><span class="meta-pill">SAVED</span></div>`).join('');
}

function formatTimecode(sec) {
  const m = Math.floor(sec / 60).toString().padStart(2, '0');
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  const ms = Math.floor((sec % 1) * 10);
  return `${m}:${s}.${ms}`;
             }
