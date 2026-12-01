/*  ═══════════════════════════════════════════════════════════════
    DATA STORE — Shared between Public Portfolio & Admin Editor
    Uses localStorage with a publish/draft system.
    Auth powered by Supabase Auth (email/password).
    ═══════════════════════════════════════════════════════════════ */

const STORAGE_KEY = 'portfolio_data';
const DRAFT_KEY = 'portfolio_draft';
const MESSAGES_KEY = 'portfolio_messages';
const AUTH_KEY = 'portfolio_auth';
const SETTINGS_KEY = 'portfolio_settings';

/* ── Default Portfolio Data (Clean Empty Schema) ─────────────── */
function getDefaultData() {
  return {
    profile: {
      name: '',
      brandName: '',
      greeting: '',
      title: '',
      company: '',
      companyRole: '',
      heroTagline: '',
      heroSubtext: '',
      ctaLabel: 'Get in touch',
      bio: '',
      location: '',
      email: '',
      googleEmail: '',
      phone: '',
      education: '',
      status: '',
      statusActive: false,
      profileImage: '',
      resumeUrl: '',
      typingTexts: [],
      heroCards: []
    },
    about: {
      sectionTag: '',
      headline: '',
      ctaSubtext: '',
      trustedLabel: '',
      trustedBrands: [],
      showcaseMode: 'projects',
      showcaseImages: ['', '', ''],
      introduction: '',
      experience: '',
      interests: '',
      careerGoals: '',
      summary: '',
      stats: []
    },
    skills: [],
    projects: [],
    experience: [],
    education: [],
    certificates: [],
    achievements: [],
    socialLinks: {
      github: '',
      linkedin: '',
      instagram: '',
      youtube: '',
      twitter: '',
      facebook: '',
      website: '',
      custom: []
    },
    seo: {
      title: '',
      description: '',
      keywords: '',
      ogImage: '',
      twitterHandle: ''
    }
  };
}

const DESIGN_VERSION = '2.0-blaze-editorial';

const THEMES = [
  // ── Editorial & Dark Themes ──
  { id: 'blaze-orange-editorial', name: 'Blaze Orange Editorial', category: 'Editorial & Bold', preview: '#ff5500', mode: 'dark' },
  { id: 'ocean-blue-cyan', name: 'Ocean Blue & Cyan', category: 'Vibrant & Neon', preview: '#00f2fe', mode: 'dark' },
  { id: 'neon-blue-violet', name: 'Neon Blue & Violet', category: 'Cyberpunk', preview: '#a855f7', mode: 'dark' },
  { id: 'emerald-teal', name: 'Emerald & Teal', category: 'Vibrant & Neon', preview: '#00ff88', mode: 'dark' },
  { id: 'sunset-orange-coral', name: 'Sunset Orange & Coral', category: 'Warm & Energetic', preview: '#ff6b4a', mode: 'dark' },
  { id: 'purple-pink', name: 'Purple & Pink', category: 'Neon Glamour', preview: '#ec4899', mode: 'dark' },
  { id: 'aurora-green-blue', name: 'Aurora Green & Blue', category: 'Cosmic Nature', preview: '#22d3ee', mode: 'dark' },
  { id: 'royal-blue-gold', name: 'Royal Blue & Gold', category: 'Prestige & Luxury', preview: '#fbbf24', mode: 'dark' },
  { id: 'custom-multicolor-gradient', name: 'Custom Multicolor Gradient', category: 'Dynamic & Cosmic', preview: '#06b6d4', mode: 'dark' },
  // ── White & Light Themes ──
  { id: 'ivory-blaze-light', name: 'Ivory & Blaze Editorial', category: 'White & Editorial', preview: '#ff5500', mode: 'light' },
  { id: 'clean-white-minimal', name: 'Clean White & Slate', category: 'White & Minimal', preview: '#0284c7', mode: 'light' },
  { id: 'pearl-cyan-light', name: 'Pearl White & Deep Cyan', category: 'White & Vibrant', preview: '#0891b2', mode: 'light' },
  { id: 'emerald-mint-light', name: 'Emerald Mint & White', category: 'White & Fresh', preview: '#059669', mode: 'light' },
  { id: 'lavender-violet-light', name: 'Lavender & Royal Purple', category: 'White & Elegant', preview: '#7c3aed', mode: 'light' },
  { id: 'sunset-amber-light', name: 'Sunset Amber & Ivory', category: 'White & Warm', preview: '#d97706', mode: 'light' },
  { id: 'rose-gold-light', name: 'Rose Gold & Snow', category: 'White & Luxe', preview: '#e11d48', mode: 'light' }
];

function normalizeTheme(theme) {
  if (!theme) return 'blaze-orange-editorial';
  const t = String(theme).toLowerCase().trim();
  const ts = (typeof ThemeSystem !== 'undefined' ? ThemeSystem : (typeof window !== 'undefined' ? window.ThemeSystem : null));
  const list = (ts && ts.STARTER_THEMES) ? ts.STARTER_THEMES : THEMES;
  const found = list.find(item => item.id.toLowerCase() === t);
  return found ? found.id : 'blaze-orange-editorial';
}

function getDefaultSettings() {
  const ts = (typeof ThemeSystem !== 'undefined' ? ThemeSystem : (typeof window !== 'undefined' ? window.ThemeSystem : null));
  const starter = (ts && ts.getStarterTheme)
    ? ts.getStarterTheme('blaze-orange-editorial')
    : null;
  const defaultBgs = (ts && ts.getDefaultBackgrounds)
    ? ts.getDefaultBackgrounds()
    : {};

  return {
    designVersion: DESIGN_VERSION,
    theme: 'blaze-orange-editorial',
    activeTheme: starter,
    customThemes: [],
    backgrounds: defaultBgs,
    adminTheme: starter,
    primaryColor: '#ff5500',
    secondaryColor: '#ff7a33',
    glassOpacity: 0.92,
    blurIntensity: 18,
    borderRadius: 24,
    shadowStrength: 0.35,
    backgroundStyle: 'particles',
    particleDensity: 28,
    animationSpeed: 0.8,
    fontFamily: 'Plus Jakarta Sans',
    sectionSpacing: 96,
    animationIntensity: 'normal'
  };
}

/* ── Data Access Functions ──────────────────────────────────── */

function mergeWithDefaults(target, source) {
  const output = Array.isArray(target) ? [...target] : { ...(target || {}) };

  if (!source || typeof source !== 'object') {
    return output;
  }

  Object.keys(source).forEach((key) => {
    const sourceVal = source[key];
    const targetVal = output[key];

    if (Array.isArray(sourceVal)) {
      output[key] = [...sourceVal];
      return;
    }

    if (sourceVal && typeof sourceVal === 'object' && !Array.isArray(sourceVal)) {
      if (!targetVal || typeof targetVal !== 'object' || Array.isArray(targetVal)) {
        output[key] = mergeWithDefaults({}, sourceVal);
      } else {
        output[key] = mergeWithDefaults(targetVal, sourceVal);
      }
      return;
    }

    output[key] = sourceVal;
  });

  return output;
}

function deduplicateData(d) {
  if (!d || typeof d !== 'object') return d;

  // Deduplicate skills by lowercase trimmed name
  if (Array.isArray(d.skills)) {
    const seen = new Set();
    d.skills = d.skills.filter(s => {
      const k = String(s.name || s.id || '').toLowerCase().trim();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  // Deduplicate projects by lowercase trimmed title
  if (Array.isArray(d.projects)) {
    const seen = new Set();
    d.projects = d.projects.filter(p => {
      const k = String(p.title || p.id || '').toLowerCase().trim();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  // Deduplicate experience by organization + position
  if (Array.isArray(d.experience)) {
    const seen = new Set();
    d.experience = d.experience.filter(e => {
      const k = (String(e.organization || '') + '::' + String(e.position || '')).toLowerCase().trim();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  // Deduplicate education by institution + degree
  if (Array.isArray(d.education)) {
    const seen = new Set();
    d.education = d.education.filter(e => {
      const k = (String(e.institution || '') + '::' + String(e.degree || '')).toLowerCase().trim();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  // Deduplicate certificates by name + organization
  if (Array.isArray(d.certificates)) {
    const seen = new Set();
    d.certificates = d.certificates.filter(c => {
      const k = (String(c.name || '') + '::' + String(c.organization || '')).toLowerCase().trim();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  // Deduplicate achievements by title
  if (Array.isArray(d.achievements)) {
    const seen = new Set();
    d.achievements = d.achievements.filter(a => {
      const k = String(a.title || a.id || '').toLowerCase().trim();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  // Deduplicate about stats by label
  if (d.about && Array.isArray(d.about.stats)) {
    const seen = new Set();
    d.about.stats = d.about.stats.filter(s => {
      const k = String(s.label || '').toLowerCase().trim();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  return d;
}

function getPublishedData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const fallback = getDefaultData();
    const data = raw ? mergeWithDefaults(fallback, JSON.parse(raw)) : fallback;
    return deduplicateData(data);
  } catch { return deduplicateData(getDefaultData()); }
}

function getDraftData() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    const fallback = getPublishedData();
    const data = raw ? mergeWithDefaults(fallback, JSON.parse(raw)) : fallback;
    return deduplicateData(data);
  } catch { return getPublishedData(); }
}

function _broadcastLiveSync(type, payload) {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel('portfolio_live_sync');
      ch.postMessage({ type, ...payload, timestamp: Date.now() });
      ch.close();
    }
  } catch (e) {}
}

function savePublishedData(data) {
  const normalized = deduplicateData(mergeWithDefaults(getDefaultData(), data || {}));
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    localStorage.setItem('portfolio_published', 'true');
    localStorage.setItem('portfolio_last_published', Date.now().toString());
  } catch (e) {
    console.warn('savePublishedData localStorage warning:', e);
  }
  _broadcastLiveSync('portfolio-data-updated', { data: normalized });
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent !== 'undefined') {
    window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: normalized }));
  }
}

function saveDraftData(data) {
  const normalized = deduplicateData(mergeWithDefaults(getPublishedData(), data || {}));
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(normalized));
  } catch (e) {
    console.warn('saveDraftData localStorage warning:', e);
  }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent !== 'undefined') {
    window.dispatchEvent(new CustomEvent('draft-updated', { detail: normalized }));
  }
}

function publishDraft() {
  const draft = getDraftData();
  savePublishedData(draft);
  return draft;
}

function discardDraft() {
  const published = getPublishedData();
  saveDraftData(published);
  return published;
}

function hasDraftChanges() {
  const pub = JSON.stringify(getPublishedData());
  const draft = JSON.stringify(getDraftData());
  return pub !== draft;
}

/* ── Settings ───────────────────────────────────────────────── */

function getSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const defaults = getDefaultSettings();
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (parsed.designVersion !== DESIGN_VERSION) {
      const migrated = {
        ...defaults,
        customThemes: Array.isArray(parsed.customThemes) ? parsed.customThemes : [],
        backgrounds: parsed.backgrounds && parsed.backgrounds.hero && parsed.backgrounds.hero.type && parsed.backgrounds.hero.type !== 'default'
          ? { ...defaults.backgrounds, hero: parsed.backgrounds.hero }
          : defaults.backgrounds,
        designVersion: DESIGN_VERSION
      };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(migrated));
        localStorage.setItem('portfolio-theme', 'dark');
      } catch (e) {}
      return migrated;
    }
    return { ...defaults, ...parsed };
  } catch { return getDefaultSettings(); }
}

function saveSettings(settings) {
  const payload = { ...settings, designVersion: DESIGN_VERSION };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(payload));
  } catch (e) {
    console.warn('saveSettings localStorage warning:', e);
  }
  _broadcastLiveSync('settings-updated', { settings: payload });
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent !== 'undefined') {
    window.dispatchEvent(new CustomEvent('settings-updated', { detail: payload }));
  }
}

/* ── Messages ───────────────────────────────────────────────── */

function getMessages() {
  try {
    const raw = localStorage.getItem(MESSAGES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function addMessage(msg) {
  const messages = getMessages();
  const entry = {
    id: Date.now(),
    ...msg,
    date: new Date().toISOString(),
    read: false
  };
  messages.unshift(entry);
  try {
    localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
  } catch (e) {
    console.warn('addMessage localStorage warning:', e);
  }
  _broadcastLiveSync('new-message', { message: entry });
  return messages;
}

function markMessageRead(id) {
  const messages = getMessages();
  const m = messages.find(m => String(m.id) === String(id));
  if (m) m.read = true;
  localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
  return messages;
}

function deleteMessage(id) {
  let messages = getMessages();
  messages = messages.filter(m => String(m.id) !== String(id));
  localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
  return messages;
}

/* ── Auth — Supabase Auth ─────────────────────────────────── */

/**
 * Get the Supabase client instance.
 * Returns null if supabase-js is not loaded (e.g. on public site).
 */
function _getSupabase() {
  if (window._supabaseClient) return window._supabaseClient;
  if (typeof window.getSupabaseClient === 'function') {
    const client = window.getSupabaseClient();
    if (client) {
      window._supabaseClient = client;
      return client;
    }
  }
  if (window.supabase && window.supabase.createClient) {
    const SUPABASE_URL = 'https://pmnqgrrevcmzqebowjtq.supabase.co';
    const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBtbnFncnJldmNtenFlYm93anRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY0OTg3MDUsImV4cCI6MjEwMjA3NDcwNX0.fngIxxH80ZgaE7mNluchHhMA_nZlnbfCTulcFL8o494';
    window._supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    return window._supabaseClient;
  }
  return null;
}

/**
 * Sign in with email & password via Supabase Auth.
 * Returns { success, session?, error? }
 */
async function login(email, password) {
  const sb = _getSupabase();
  if (!sb) {
    return { success: false, error: 'Supabase client not available. Make sure supabase-js is loaded.' };
  }

  try {
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      return { success: false, error: error.message };
    }
    return {
      success: true,
      session: {
        email: data.user.email,
        name: data.user.user_metadata?.name || data.user.email,
        userId: data.user.id,
        accessToken: data.session.access_token,
        loggedIn: true,
        timestamp: Date.now()
      }
    };
  } catch (err) {
    return { success: false, error: err.message || 'Login failed' };
  }
}

/**
 * Sign out via Supabase Auth.
 */
async function logout() {
  const sb = _getSupabase();
  if (sb) {
    await sb.auth.signOut();
  }
}

/**
 * Get the current Supabase Auth session.
 * Returns the session object or null.
 */
async function getSession() {
  const sb = _getSupabase();
  if (!sb) return null;
  try {
    const { data } = await sb.auth.getSession();
    return data?.session || null;
  } catch {
    return null;
  }
}

/**
 * Check if user is authenticated via Supabase Auth.
 * Returns true if a valid session exists.
 */
async function isAuthenticated() {
  const session = await getSession();
  return !!session;
}

/**
 * Get the current authenticated user.
 * Returns the user object or null.
 */
async function getUser() {
  const sb = _getSupabase();
  if (!sb) return null;
  try {
    const { data } = await sb.auth.getUser();
    return data?.user || null;
  } catch {
    return null;
  }
}

/**
 * Update the admin's password (requires current session).
 */
async function updatePassword(newPassword) {
  const sb = _getSupabase();
  if (!sb) return { success: false, error: 'Supabase client not available' };

  try {
    const { error } = await sb.auth.updateUser({ password: newPassword });
    if (error) return { success: false, error: error.message };
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message || 'Password update failed' };
  }
}

/**
 * Update the admin's email (requires current session).
 */
async function updateEmail(newEmail) {
  const sb = _getSupabase();
  if (!sb) return { success: false, error: 'Supabase client not available' };

  try {
    const { error } = await sb.auth.updateUser({ email: newEmail });
    if (error) return { success: false, error: error.message };
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message || 'Email update failed' };
  }
}

/**
 * Listen for auth state changes.
 * callback(event, session) — event is 'SIGNED_IN', 'SIGNED_OUT', 'TOKEN_REFRESHED', etc.
 */
function onAuthStateChange(callback) {
  const sb = _getSupabase();
  if (!sb) return { data: { subscription: { unsubscribe: () => { } } } };
  return sb.auth.onAuthStateChange(callback);
}

/* ── Initialize default data if first visit ─────────────────── */

function initializeData() {
  if (!localStorage.getItem(STORAGE_KEY)) {
    savePublishedData(getDefaultData());
  }
  if (!localStorage.getItem(DRAFT_KEY)) {
    saveDraftData(getDefaultData());
  }
  if (!localStorage.getItem(SETTINGS_KEY)) {
    saveSettings(getDefaultSettings());
  }
}

// Auto-initialize
initializeData();

function loadActiveTheme() {
  if (typeof window !== 'undefined' && (window.ThemeEngine || window.ThemeSystem)) {
    const engine = window.ThemeEngine || window.ThemeSystem;
    return engine.getActiveTheme();
  }
  return getDefaultSettings();
}

function applyTheme(themeConfig, targetDoc) {
  if (typeof window !== 'undefined' && (window.ThemeEngine || window.ThemeSystem)) {
    const engine = window.ThemeEngine || window.ThemeSystem;
    return engine.applyTheme(themeConfig, targetDoc);
  }
}

function previewTheme(themeConfig, targetDoc) {
  if (typeof window !== 'undefined' && (window.ThemeEngine || window.ThemeSystem)) {
    const engine = window.ThemeEngine || window.ThemeSystem;
    return engine.applyTheme(themeConfig, targetDoc);
  }
}

function saveTheme(themeConfig) {
  if (typeof window !== 'undefined' && window.SupabaseData && window.SupabaseData.saveThemeToSupabase) {
    return window.SupabaseData.saveThemeToSupabase(themeConfig);
  }
  return Promise.resolve({ success: true, localOnly: true });
}

function activateTheme(themeOrId) {
  if (typeof window !== 'undefined' && (window.ThemeEngine || window.ThemeSystem)) {
    const engine = window.ThemeEngine || window.ThemeSystem;
    if (typeof themeOrId === 'string') {
      const themes = engine.getSavedThemes();
      const match = themes.find(t => t.id === themeOrId);
      if (match) return engine.setActiveThemeLocally(match);
    }
    return engine.setActiveThemeLocally(themeOrId);
  }
}

function saveCustomTheme(name, themeConfig) {
  if (typeof window !== 'undefined' && (window.ThemeEngine || window.ThemeSystem)) {
    const engine = window.ThemeEngine || window.ThemeSystem;
    return engine.createCustomTheme(name, themeConfig);
  }
}

function resetTheme() {
  if (typeof window !== 'undefined' && (window.ThemeEngine || window.ThemeSystem)) {
    const engine = window.ThemeEngine || window.ThemeSystem;
    const defaultTheme = engine.getDefaultTheme();
    return engine.setActiveThemeLocally(defaultTheme);
  }
}

function exportTheme(themeConfig) {
  if (typeof window !== 'undefined' && (window.ThemeEngine || window.ThemeSystem)) {
    const engine = window.ThemeEngine || window.ThemeSystem;
    return engine.exportThemeJson(themeConfig);
  }
}

function importTheme(fileOrJson) {
  if (typeof window !== 'undefined' && (window.ThemeEngine || window.ThemeSystem)) {
    const engine = window.ThemeEngine || window.ThemeSystem;
    return engine.validateImportedTheme(fileOrJson);
  }
}

function syncThemeAcrossInterfaces() {
  const active = loadActiveTheme();
  applyTheme(active);
}

/* ── Export ──────────────────────────────────────────────────── */
window.PortfolioStore = {
  getPublishedData,
  getDraftData,
  savePublishedData,
  saveDraftData,
  publishDraft,
  discardDraft,
  hasDraftChanges,
  getSettings,
  saveSettings,
  getMessages,
  addMessage,
  markMessageRead,
  deleteMessage,
  login,
  logout,
  getSession,
  isAuthenticated,
  getUser,
  updatePassword,
  updateEmail,
  onAuthStateChange,
  getDefaultData,
  getDefaultSettings,
  initializeData,
  loadActiveTheme,
  applyTheme,
  previewTheme,
  saveTheme,
  activateTheme,
  saveCustomTheme,
  resetTheme,
  exportTheme,
  importTheme,
  syncThemeAcrossInterfaces,
  deduplicateData
};


