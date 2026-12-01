/* ═══════════════════════════════════════════════════════════════
   ADMIN DASHBOARD — Main Application
   Auth powered by Supabase Auth (email/password)
   ═══════════════════════════════════════════════════════════════ */

(function() {
  const store = window.PortfolioStore;
  let draft, settings, currentPage = 'dashboard';

  /* ── Init ──────────────────────────────────────────────────── */
  async function init() {
    // Check for existing Supabase session
    const isAuthed = await store.isAuthenticated();
    
    // Hide loading screen
    document.getElementById('loadingScreen').style.display = 'none';
    
    if (isAuthed) {
      showDashboard();
    } else {
      showLogin();
    }
    
    setupAuth();
    setupSidebar();
    setupTopbar();
    lucide.createIcons();

    // Listen for auth state changes (token refresh, sign out from another tab, etc.)
    store.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        showLogin();
      } else if (event === 'TOKEN_REFRESHED' && session) {
        // Session refreshed, stay logged in
      }
    });

    // Real-time incoming message listeners (cross-tab + background cloud poll)
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel('portfolio_live_sync');
        ch.addEventListener('message', (e) => {
          if (e.data && e.data.type === 'new-message') {
            updateMsgCount(true);
            if (currentPage === 'messages') {
              renderPage('messages');
            }
          }
        });
      }
    } catch (e) {}

    window.addEventListener('storage', (e) => {
      if (e.key === 'portfolio_messages') {
        updateMsgCount(true);
        if (currentPage === 'messages') {
          renderPage('messages');
        }
      }
    });

    setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      const dash = document.getElementById('dashboard');
      if (dash && dash.style.display !== 'none') {
        updateMsgCount(true);
      }
    }, 6000);
  }

  /* ── Auth ──────────────────────────────────────────────────── */
  function setupAuth() {
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value.trim();
      const pass = document.getElementById('loginPassword').value;
      const errorEl = document.getElementById('loginError');
      const submitBtn = document.getElementById('loginSubmitBtn');

      // Show loading state
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="auth-loading-spinner-inline"></span> Signing in...';
      errorEl.textContent = '';

      const result = await store.login(email, pass);
      
      if (result.success) {
        showDashboard();
        showToast('Welcome back! 🎉', 'success');
      } else {
        // Map common Supabase error messages to user-friendly text
        let errorMsg = result.error;
        if (errorMsg.includes('Invalid login credentials')) {
          errorMsg = 'Invalid email or password';
        } else if (errorMsg.includes('Email not confirmed')) {
          errorMsg = 'Please confirm your email address first';
        } else if (errorMsg.includes('Too many requests')) {
          errorMsg = 'Too many login attempts. Please wait a moment.';
        }
        errorEl.textContent = errorMsg;
      }

      // Reset button state
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i data-lucide="log-in" class="btn-icon"></i> Sign In';
      lucide.createIcons();
    });

    document.getElementById('logoutBtn').addEventListener('click', async () => {
      await store.logout();
      showLogin();
      showToast('Signed out successfully', 'info');
    });
  }

  function showLogin() {
    document.getElementById('loginScreen').style.display = 'flex';
    document.getElementById('dashboard').style.display = 'none';
    document.getElementById('loadingScreen').style.display = 'none';
    // Clear any previous error
    document.getElementById('loginError').textContent = '';
    document.getElementById('loginPassword').value = '';
  }

  async function showDashboard() {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('dashboard').style.display = 'flex';
    document.getElementById('loadingScreen').style.display = 'none';
    
    // Load data from Supabase (permanent storage) first
    if (window.SupabaseData) {
      try {
        const sbResult = await window.SupabaseData.fetchAllDataForAdmin();
        if (sbResult && sbResult.data) {
          draft = sbResult.data;
          settings = sbResult.settings || store.getSettings();
          // Sync to localStorage
          store.saveDraftData(draft);
          store.savePublishedData(draft);
          store.saveSettings(settings);
          console.log('✅ Admin: Loaded data from Supabase');
        } else {
          draft = store.getDraftData();
          settings = store.getSettings();
          console.log('ℹ️ No data in Supabase yet, using local defaults');
        }
      } catch (err) {
        console.warn('⚠️ Supabase load failed, using local data:', err);
        draft = store.getDraftData();
        settings = store.getSettings();
      }
    } else {
      draft = store.getDraftData();
      settings = store.getSettings();
    }
    
    if (window.ThemeSystem && typeof window.ThemeSystem.applyThemeToDocument === 'function') {
      const adminTheme = window.ThemeSystem.getAdminTheme(settings);
      window.ThemeSystem.applyThemeToDocument(adminTheme, document, 'admin');
    }

    navigateTo('dashboard');
    updateMsgCount();
  }

  /* ── Sidebar Navigation ────────────────────────────────────── */
  function setupSidebar() {
    document.getElementById('sidebarNav').addEventListener('click', e => {
      const link = e.target.closest('.sidebar-link');
      if (!link || link.classList.contains('logout-btn')) return;
      e.preventDefault();
      const page = link.dataset.page;
      navigateTo(page);
    });

    const toggle = document.getElementById('sidebarToggle');
    toggle.addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('open');
    });
  }

  function resolveMediaUrl(url) {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('/')) {
      return url;
    }
    if (url.startsWith('assets/')) {
      const isDist = !window.location.pathname.includes('admin-site');
      return isDist ? `../${url}` : `../../public-site/${url}`;
    }
    return url;
  }

  function navigateTo(page) {
    currentPage = page;
    document.querySelectorAll('.sidebar-link').forEach(l => {
      const p = l.dataset.page;
      const isMatch = (p === page) || (page === 'media' && p === 'medialibrary') || (page === 'medialibrary' && p === 'media');
      l.classList.toggle('active', isMatch);
    });
    document.getElementById('sidebar').classList.remove('open');

    const titles = {
      dashboard: 'Dashboard', profile: 'Profile Editor', about: 'About Editor',
      skills: 'Skills Editor', projects: 'Projects Editor', experience: 'Experience Editor',
      education: 'Education Editor', certificates: 'Certificates Editor', achievements: 'Achievements Editor',
      resume: 'Resume Manager', social: 'Social Links', messages: 'Messages',
      seo: 'SEO Settings', design: 'Design Studio', settings: 'Settings',
      media: 'Media Library', medialibrary: 'Media Library'
    };
    document.getElementById('pageTitle').textContent = titles[page] || page;
    renderPage(page);
    lucide.createIcons();
  }

  let _cloudSyncInFlight = false;
  let _cloudSyncPending = false;
  let _cloudSyncWaiters = [];

  function setCloudSyncState(state, text, titleText) {
    const badge = document.getElementById('cloudSyncBadge');
    const label = document.getElementById('cloudSyncLabel');
    if (badge) {
      badge.classList.remove('syncing', 'error');
      if (state === 'syncing') badge.classList.add('syncing');
      if (state === 'error') badge.classList.add('error');
      if (titleText) badge.title = titleText;
    }
    if (label && text) label.textContent = text;
  }

  function broadcastLiveUpdate({ includeSettings = true } = {}) {
    const pubData = store.getPublishedData();
    const pubTheme = (window.ThemeSystem && window.ThemeSystem.getPublicTheme)
      ? window.ThemeSystem.getPublicTheme(settings)
      : (settings.activeTheme || null);
    const isLight = pubTheme && window.ThemeSystem && window.ThemeSystem.isThemeLight && window.ThemeSystem.isThemeLight(pubTheme);
    const themeMode = isLight ? 'light' : 'dark';

    try {
      localStorage.setItem('portfolio_published', 'true');
      localStorage.setItem('portfolio_last_published', Date.now().toString());
      if (includeSettings) localStorage.setItem('portfolio-theme', themeMode);
      localStorage.setItem('portfolio_local_dirty', 'true');
    } catch (e) {}

    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel('portfolio_live_sync');
        ch.postMessage({
          type: 'full-sync',
          data: pubData,
          settings: settings,
          theme: pubTheme,
          themeMode,
          timestamp: Date.now()
        });
        ch.close();
      }
    } catch (e) {}

    window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: pubData }));
    if (includeSettings) {
      window.dispatchEvent(new CustomEvent('settings-updated', { detail: settings }));
      window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: themeMode } }));
    }

    const frames = document.querySelectorAll('iframe');
    frames.forEach(f => {
      try {
        if (f.contentWindow) {
          f.contentWindow.postMessage({ type: 'portfolio-data-updated', data: pubData }, '*');
          if (includeSettings) {
            f.contentWindow.postMessage({ type: 'settings-updated', settings: settings }, '*');
            if (pubTheme) f.contentWindow.postMessage({ type: 'apply-theme', theme: pubTheme, settings: settings }, '*');
          }
        }
      } catch (e) {}
    });
  }

  function syncCloudRealtime({ notifyOnError = true } = {}) {
    if (!window.SupabaseData || typeof window.SupabaseData.publishToSupabase !== 'function') {
      return Promise.resolve({ success: false, skipped: true });
    }
    return new Promise((resolve) => {
      _cloudSyncWaiters.push(resolve);
      if (_cloudSyncInFlight) {
        _cloudSyncPending = true;
        return;
      }

      const runSyncLoop = async () => {
        _cloudSyncInFlight = true;
        setCloudSyncState('syncing', 'Syncing...', 'Uploading real-time changes to cloud database');
        let lastResult = { success: true };

        try {
          do {
            _cloudSyncPending = false;
            try {
              const res = await window.SupabaseData.publishToSupabase(draft, settings);
              lastResult = res || { success: false, error: 'Empty cloud response' };
              if (lastResult.success) {
                if (lastResult.profileId && !draft._profileId) {
                  draft._profileId = lastResult.profileId;
                  store.saveDraftData(draft);
                  store.savePublishedData(draft);
                }
                if (lastResult.updatedAt) {
                  try {
                    localStorage.setItem('portfolio_remote_updated_at', String(new Date(lastResult.updatedAt).getTime()));
                    localStorage.setItem('portfolio_local_dirty', 'false');
                  } catch (e) {}
                }
                setCloudSyncState('ready', 'Cloud Live ✓', 'Synced to Supabase cloud at ' + new Date().toLocaleTimeString());
              } else {
                const errMsg = lastResult.error || 'Cloud write failed';
                setCloudSyncState('error', 'Sync Error', errMsg);
                console.warn('Supabase publish notice:', errMsg);
                if (notifyOnError) {
                  showToast('Saved locally; cloud sync warning: ' + errMsg, 'warning');
                }
              }
            } catch (err) {
              lastResult = { success: false, error: err.message || 'Network error' };
              setCloudSyncState('error', 'Sync Offline', lastResult.error);
              console.warn('Supabase network error (saved locally):', err);
              if (notifyOnError) {
                showToast('Saved locally (cloud offline: ' + lastResult.error + ')', 'warning');
              }
            }
          } while (_cloudSyncPending);
        } finally {
          _cloudSyncInFlight = false;
          const waiters = _cloudSyncWaiters.splice(0, _cloudSyncWaiters.length);
          waiters.forEach(fn => fn(lastResult));
        }
      };

      runSyncLoop();
    });
  }

  /* ── Topbar ────────────────────────────────────────────────── */
  function setupTopbar() {
    document.getElementById('publishBtn').addEventListener('click', async () => {
      const btn = document.getElementById('publishBtn');
      const prevHtml = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = '<i data-lucide="loader" class="btn-icon"></i> Publishing...';
      lucide.createIcons();

      store.publishDraft();
      store.saveSettings(settings);
      updateDraftIndicator();
      broadcastLiveUpdate({ includeSettings: true });
      refreshPreview();

      showToast('Applied locally — syncing to cloud... ⚡', 'info');
      const result = await syncCloudRealtime({ notifyOnError: false });
      btn.disabled = false;
      btn.innerHTML = prevHtml;
      lucide.createIcons();

      if (result && result.success) {
        showToast('Published live & synced to portfolio cloud! 🚀', 'success');
      } else if (result && result.error) {
        showToast('Published locally, cloud sync failed: ' + result.error, 'warning');
      }
    });

    document.getElementById('previewBtn').addEventListener('click', () => {
      const panel = document.getElementById('previewPanel');
      panel.style.display = panel.style.display === 'none' ? 'flex' : 'none';
      refreshPreview();
    });

    document.getElementById('previewClose').addEventListener('click', () => {
      document.getElementById('previewPanel').style.display = 'none';
    });
  }

  function updateDraftIndicator() {
    document.getElementById('draftIndicator').style.display = store.hasDraftChanges() ? 'flex' : 'none';
  }

  function refreshPreview() {
    const panel = document.getElementById('previewPanel');
    const frame = document.getElementById('previewFrame');
    if (frame && panel && panel.style.display !== 'none') {
      frame.contentWindow.location.reload();
    }
  }

  function saveDraft(options = {}) {
    store.saveDraftData(draft);
    // Instant live sync: publish to local store + BroadcastChannel + iframes + Supabase cloud
    store.savePublishedData(draft);
    broadcastLiveUpdate({ includeSettings: false });
    updateDraftIndicator();

    const promise = syncCloudRealtime({ notifyOnError: true });
    if (!options.quietToast) {
      showToast(options.toastMessage || 'Saved & live synced to portfolio! ✨', 'success');
    }
    return promise;
  }

  let _lastUnreadMsgCount = null;
  async function updateMsgCount(notifyIfIncreased = false) {
    let localMsgs = store.getMessages();
    let msgs = [...localMsgs];
    // Fetch from Supabase and merge count
    if (window.SupabaseData) {
      try {
        const sbMsgs = await window.SupabaseData.fetchMessagesFromDB(draft && draft._profileId);
        if (Array.isArray(sbMsgs) && sbMsgs.length > 0) {
          const map = new Map();
          localMsgs.forEach(m => map.set(String(m.id || m.date), m));
          sbMsgs.forEach(m => map.set(String(m.id || m.date), m));
          msgs = Array.from(map.values());
        }
      } catch(e) { /* fall through to localStorage */ }
    }
    const unread = msgs.filter(m => !m.read).length;
    if (notifyIfIncreased && _lastUnreadMsgCount !== null && unread > _lastUnreadMsgCount) {
      showToast('New portfolio message received! 📬', 'info');
      if (currentPage === 'messages') {
        renderPage('messages');
      }
    }
    _lastUnreadMsgCount = unread;
    const badge = document.getElementById('msgCount');
    if (badge) {
      badge.textContent = unread;
      badge.style.display = unread > 0 ? 'inline' : 'none';
    }
  }

  window._testEmailDelivery = async (emailOverride) => {
    const target = (emailOverride || (draft && draft.profile && (draft.profile.googleEmail || draft.profile.email)) || '').trim();
    if (!target) {
      showToast('Enter a Gmail / Email address first, then test delivery.', 'warning');
      return;
    }
    if (window.location.protocol === 'file:') {
      showToast('Email relay test must be run from an http/https hosted URL (not file://).', 'warning');
      return;
    }
    showToast(`Sending test / activation ping to ${target}...`, 'info');
    try {
      const response = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(target)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          name: 'Portfolio Studio Verification',
          email: target,
          _subject: '[Portfolio] Email Delivery Test & Activation Check',
          message: 'This is a real-time email delivery test from your Portfolio Admin Studio.',
          _captcha: 'false',
          _template: 'table'
        })
      });
      const resJson = await response.json().catch(() => ({}));
      if (response.ok && (resJson.success === 'true' || resJson.success === true)) {
        showToast(`Email sent to ${target}! Check your Gmail / Mail app (and Spam if first test). ✉️`, 'success');
      } else {
        const msg = resJson.message || `HTTP ${response.status}`;
        if (/activat/i.test(msg)) {
          showToast(`Activation email sent to ${target} — open your Mail app (check Spam too) and click "Activate Form"!`, 'warning');
        } else {
          showToast(`Email relay notice for ${target}: ${msg}`, 'warning');
        }
      }
    } catch (err) {
      showToast('Network/CORS blocked test email request: ' + (err.message || 'Unknown error'), 'error');
    }
  };

  /* ── Page Router ───────────────────────────────────────────── */
  function renderPage(page) {
    const el = document.getElementById('pageContent');
    draft = store.getDraftData();
    const renderers = {
      dashboard: renderDashboard, profile: renderProfile, about: renderAbout,
      skills: renderSkills, projects: renderProjects, experience: renderExperience,
      education: renderEducation, certificates: renderCertificates, achievements: renderAchievements,
      resume: renderResume, social: renderSocial, messages: renderMessages,
      seo: renderSEO, design: renderDesign, settings: renderSettings,
      media: renderMediaLibrary, medialibrary: renderMediaLibrary
    };
    if (renderers[page]) renderers[page](el);
    lucide.createIcons();
  }

  /* ── Dashboard Page ────────────────────────────────────────── */
  function renderDashboard(el) {
    const msgs = store.getMessages();
    const p = draft.profile || {};
    const a = draft.about || {};
    const activeThemeName = (settings && settings.activeTheme && settings.activeTheme.name) || 'Blaze Orange Editorial';
    el.innerHTML = `
      <div class="admin-hero-banner">
        <div>
          <div class="admin-hero-banner-eyebrow">${esc(p.greeting || 'Portfolio Studio')} · ${esc(activeThemeName)}</div>
          <h2 class="admin-hero-banner-title">${esc(p.title || p.name || 'Your Portfolio')}</h2>
          <p class="admin-hero-banner-sub">${esc([p.name, a.headline].filter(Boolean).join(' · ') || 'Manage your content, media, and theme in real time')}</p>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" style="background:rgba(255,255,255,0.14);border-color:rgba(255,255,255,0.28);color:#fff;" onclick="document.querySelector('[data-page=profile]').click()">
            <i data-lucide="sparkles" class="btn-icon"></i> Edit Hero
          </button>
          <button class="btn btn-secondary btn-sm" style="background:rgba(255,255,255,0.14);border-color:rgba(255,255,255,0.28);color:#fff;" onclick="document.querySelector('[data-page=about]').click()">
            <i data-lucide="layout-grid" class="btn-icon"></i> Edit Showcase
          </button>
          <button class="btn btn-primary btn-sm" style="background:#ffffff;color:#0a0a0a;" onclick="document.getElementById('previewBtn').click()">
            <i data-lucide="eye" class="btn-icon"></i> Live Preview
          </button>
        </div>
      </div>

      <div class="dash-grid">
        <div class="dash-card" onclick="document.querySelector('[data-page=skills]').click()">
          <i data-lucide="code-2" class="dash-card-icon"></i>
          <div class="dash-card-number">${draft.skills.length}</div>
          <div class="dash-card-label">Skills</div>
        </div>
        <div class="dash-card" onclick="document.querySelector('[data-page=projects]').click()">
          <i data-lucide="folder-open" class="dash-card-icon"></i>
          <div class="dash-card-number">${draft.projects.length}</div>
          <div class="dash-card-label">Projects</div>
        </div>
        <div class="dash-card" onclick="document.querySelector('[data-page=certificates]').click()">
          <i data-lucide="award" class="dash-card-icon"></i>
          <div class="dash-card-number">${draft.certificates.length}</div>
          <div class="dash-card-label">Certificates</div>
        </div>
        <div class="dash-card" onclick="document.querySelector('[data-page=messages]').click()">
          <i data-lucide="inbox" class="dash-card-icon"></i>
          <div class="dash-card-number">${msgs.filter(m=>!m.read).length}</div>
          <div class="dash-card-label">Unread Messages</div>
        </div>
        <div class="dash-card" onclick="document.querySelector('[data-page=achievements]').click()">
          <i data-lucide="trophy" class="dash-card-icon"></i>
          <div class="dash-card-number">${draft.achievements.length}</div>
          <div class="dash-card-label">Achievements</div>
        </div>
        <div class="dash-card" onclick="document.querySelector('[data-page=experience]').click()">
          <i data-lucide="briefcase" class="dash-card-icon"></i>
          <div class="dash-card-number">${draft.experience.length}</div>
          <div class="dash-card-label">Experience</div>
        </div>
      </div>
      <div class="glass-card" style="margin-top:8px;">
        <h3 style="margin-bottom:12px;font-size:1rem;">Quick Actions</h3>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" onclick="document.querySelector('[data-page=profile]').click()">
            <i data-lucide="user" class="btn-icon"></i> Edit Profile
          </button>
          <button class="btn btn-secondary btn-sm" onclick="document.querySelector('[data-page=design]').click()">
            <i data-lucide="palette" class="btn-icon"></i> Design Studio
          </button>
          <button class="btn btn-secondary btn-sm" onclick="document.getElementById('previewBtn').click()">
            <i data-lucide="eye" class="btn-icon"></i> Preview Site
          </button>
        </div>
      </div>`;
  }

  /* ── Profile Editor ────────────────────────────────────────── */
  function renderProfile(el) {
    const p = draft.profile;
    el.innerHTML = `
      <div class="glass-card editor-section">
        <div class="editor-section-title"><i data-lucide="user"></i> Profile &amp; Hero Editorial Information</div>
        <div class="form-row"><div class="form-group"><label>Full Name</label><input id="pName" value="${esc(p.name)}"></div>
        <div class="form-group"><label>Brand Wordmark (Navbar &amp; Footer)</label><input id="pBrandName" value="${esc(p.brandName||'')}" placeholder="e.g. Portfolio."></div></div>
        <div class="form-row"><div class="form-group"><label>Hero Greeting Eyebrow</label><input id="pGreeting" value="${esc(p.greeting||'')}" placeholder="e.g. Hey, I'm a"></div>
        <div class="form-group"><label>Hero Display Title</label><input id="pTitle" value="${esc(p.title)}" placeholder="e.g. Product Designer"></div></div>
        <div class="form-row"><div class="form-group"><label>Hero Lead Quote (Right Column)</label><input id="pHeroTagline" value="${esc(p.heroTagline||'')}" placeholder="Optional headline quote"></div>
        <div class="form-group"><label>Primary CTA Button Label</label><input id="pCtaLabel" value="${esc(p.ctaLabel||'Get in touch')}" placeholder="e.g. Get in touch"></div></div>
        <div class="form-group"><label>Hero Subtext (Right Column)</label><textarea id="pHeroSubtext" rows="2" placeholder="Optional supporting introduction">${esc(p.heroSubtext||'')}</textarea></div>
        <div class="form-row"><div class="form-group"><label>Company</label><input id="pCompany" value="${esc(p.company)}"></div>
        <div class="form-group"><label>Company Role</label><input id="pRole" value="${esc(p.companyRole)}"></div></div>
        <div class="form-row"><div class="form-group"><label>Display Email</label><input id="pEmail" value="${esc(p.email)}" placeholder="Public display email"></div>
        <div class="form-group"><label>Google / Gmail Address (for Contact Form Delivery)</label>
          <div style="display:flex;gap:8px;align-items:center;">
            <input id="pGoogleEmail" value="${esc(p.googleEmail||p.email||'')}" placeholder="your.google.email@gmail.com" style="flex:1;">
            <button type="button" class="btn btn-secondary btn-sm" id="profileTestEmailBtn" title="Test & activate real-time email delivery"><i data-lucide="send" style="width:13px;height:13px;"></i> Test Email</button>
          </div>
        </div></div>
        <div class="form-row"><div class="form-group"><label>Phone</label><input id="pPhone" value="${esc(p.phone)}"></div>
        <div class="form-group"><label>Location</label><input id="pLocation" value="${esc(p.location)}"></div></div>
        <div class="form-group"><label>Education</label><input id="pEdu" value="${esc(p.education)}"></div>
        <div class="form-group"><label>Biography</label><textarea id="pBio" rows="4">${esc(p.bio)}</textarea></div>
        <div class="form-row"><div class="form-group"><label>Status Text</label><input id="pStatus" value="${esc(p.status)}"></div>
        <div class="form-group"><label>Status Active</label><select id="pStatusActive"><option value="true" ${p.statusActive?'selected':''}>Active</option><option value="false" ${!p.statusActive?'selected':''}>Hidden</option></select></div></div>
        <div class="form-group" id="profileImagePickerMount"></div>
        <div class="editorial-subbox">
          <label style="font-weight:700;display:flex;align-items:center;gap:8px;margin-bottom:8px;">
            <span>Hero Top Section Background (Image or Video)</span>
            <span style="font-size:0.72rem;padding:2px 10px;border-radius:12px;background:var(--accent-glow);color:var(--accent-primary);font-weight:700;">Behind Editorial Hero</span>
          </label>
          <p style="font-size:0.78rem;color:var(--text-muted);margin-bottom:10px;">Optional: Override the default Blaze Orange hero gradient with a custom background image or video.</p>
          <div id="heroBgProfileMount"></div>
        </div>
        <div class="form-group" style="margin-top:16px;"><label>Typing Texts (comma separated)</label><input id="pTyping" value="${esc((p.typingTexts||[]).join(', '))}"></div>
        <div class="form-group"><label>Hero #01–#04 Numbered Pillars (comma separated, up to 4)</label><input id="pCards" value="${esc((p.heroCards||[]).join(', '))}"></div>
        <div class="form-actions">
          <button class="btn btn-secondary" onclick="window._discardDraft()">Discard</button>
          <button class="btn btn-primary" onclick="window._saveProfile()"><i data-lucide="save" class="btn-icon"></i> Save Draft</button>
        </div>
      </div>`;

    if (window.MediaManager) {
      const picker = window.MediaManager.createMediaPicker({
        label: 'Hero Portrait / Avatar Photo',
        type: 'image',
        value: p.profileImage || '',
        autoRemoveBg: true,
        allowBgRemovalToggle: true,
        placeholder: 'Upload or choose your portrait photo (auto-removes background & syncs centered in Hero)',
        onChange: (url, item) => {
          draft.profile.profileImage = url;
          let msg = 'Hero portrait uploaded & synced live! ✨';
          if (item && item.bgRemoved) {
            msg = item.storageError
              ? `Background removed & synced locally (cloud notice: ${item.storageError})`
              : 'Portrait background removed & synced live! ✨';
          } else if (item && item.storageError) {
            msg = `Hero portrait synced locally (cloud storage notice: ${item.storageError})`;
          }
          saveDraft({ toastMessage: msg });
        }
      });
      const mount = el.querySelector('#profileImagePickerMount');
      if (mount) {
        mount.innerHTML = '';
        mount.appendChild(picker);
      }

      if (!settings.backgrounds) settings.backgrounds = {};
      if (!settings.backgrounds.hero) {
        settings.backgrounds.hero = { type: 'default', url: '', overlay: true, overlayOpacity: 0.65, blur: 0 };
      }
      const heroBg = settings.backgrounds.hero;
      const heroPicker = window.MediaManager.createMediaPicker({
        label: 'Hero Background Image / Video',
        type: 'any',
        value: heroBg.url || heroBg.imageUrl || heroBg.videoUrl || '',
        placeholder: 'Upload background image or video (MP4/WebM), or paste URL',
        onChange: (url) => {
          heroBg.url = url;
          if (url && (url.match(/\.(mp4|webm)(\?.*)?$/i) || url.startsWith('data:video'))) {
            heroBg.type = 'video';
            heroBg.videoUrl = url;
          } else if (url) {
            heroBg.type = 'image';
            heroBg.imageUrl = url;
          } else {
            heroBg.type = 'default';
          }
          store.saveSettings(settings);
          broadcastLiveUpdate({ includeSettings: true });
          updateDraftIndicator();
          syncCloudRealtime({ notifyOnError: true });
          showToast('Hero background uploaded & synced live! ✨', 'success');
        }
      });
      const heroMount = el.querySelector('#heroBgProfileMount');
      if (heroMount) {
        heroMount.innerHTML = '';
        heroMount.appendChild(heroPicker);
      }
    }
    
    const testEmailBtn = el.querySelector('#profileTestEmailBtn');
    if (testEmailBtn) {
      testEmailBtn.addEventListener('click', () => {
        window._testEmailDelivery(v('pGoogleEmail') || v('pEmail'));
      });
    }

    window._saveProfile = () => {
      draft.profile.name = v('pName');
      draft.profile.brandName = v('pBrandName');
      draft.profile.greeting = v('pGreeting');
      draft.profile.title = v('pTitle');
      draft.profile.heroTagline = v('pHeroTagline');
      draft.profile.heroSubtext = v('pHeroSubtext');
      draft.profile.ctaLabel = v('pCtaLabel') || 'Get in touch';
      draft.profile.company = v('pCompany'); draft.profile.companyRole = v('pRole');
      draft.profile.email = v('pEmail'); draft.profile.googleEmail = v('pGoogleEmail');
      draft.profile.phone = v('pPhone');
      draft.profile.location = v('pLocation'); draft.profile.education = v('pEdu');
      draft.profile.bio = v('pBio'); draft.profile.status = v('pStatus');
      draft.profile.statusActive = v('pStatusActive') === 'true';
      draft.profile.typingTexts = v('pTyping').split(',').map(s=>s.trim()).filter(Boolean);
      draft.profile.heroCards = v('pCards').split(',').map(s=>s.trim()).filter(Boolean);
      saveDraft();
    };
  }

  /* ── About & Editorial Showcase Editor ─────────────────────── */
  function renderAbout(el) {
    const a = draft.about;
    if (!Array.isArray(a.trustedBrands)) {
      a.trustedBrands = [];
    }
    if (!Array.isArray(a.showcaseImages)) a.showcaseImages = ['', '', ''];
    const showcaseMode = a.showcaseMode || 'projects';

    el.innerHTML = `
      <div class="glass-card editor-section">
        <div class="editor-section-title"><i data-lucide="layout-template"></i> Editorial Showcase &amp; About Header</div>
        <div class="form-row">
          <div class="form-group"><label>Section Eyebrow</label><input id="aSectionTag" value="${esc(a.sectionTag||'')}" placeholder="e.g. Behind the Designs"></div>
          <div class="form-group"><label>CTA Micro-Caption</label><input id="aCtaSubtext" value="${esc(a.ctaSubtext||'')}" placeholder="e.g. Let's work together"></div>
        </div>
        <div class="form-group"><label>Editorial Headline</label><input id="aHeadline" value="${esc(a.headline||'')}" placeholder="e.g. About Me"></div>
        <div class="form-group"><label>Introduction (Right Editorial Paragraph)</label><textarea id="aIntro" rows="3">${esc(a.introduction)}</textarea></div>
        <div class="form-row">
          <div class="form-group"><label>Leadership / Experience Summary</label><textarea id="aExp" rows="2">${esc(a.experience)}</textarea></div>
          <div class="form-group"><label>Core Tech / Interests</label><input id="aInt" value="${esc(a.interests)}"></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>Mission / Career Goals</label><textarea id="aGoal" rows="2">${esc(a.careerGoals)}</textarea></div>
          <div class="form-group"><label>Professional Summary</label><input id="aSum" value="${esc(a.summary)}"></div>
        </div>
      </div>

      <div class="glass-card editor-section" style="margin-top:20px;">
        <div class="editor-section-title"><i data-lucide="award"></i> Trusted Brands &amp; Ventures Strip</div>
        <div class="form-group" style="margin-bottom:16px;">
          <label>Trusted Strip Caption</label>
          <input id="aTrustedLabel" value="${esc(a.trustedLabel||'')}" placeholder="e.g. Trusted by">
        </div>
        <div id="trustedBrandsEditor">
          ${(a.trustedBrands||[]).map((b, i) => `
            <div class="item-row">
              <div class="item-info" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
                <input style="flex:1;min-width:160px;" value="${esc(b.name)}" class="trusted-name-input" data-i="${i}" placeholder="Brand / Stack Name">
                <select style="width:160px;" class="trusted-icon-input" data-i="${i}">
                  <option value="ring" ${b.icon==='ring'?'selected':''}>Ring Mark</option>
                  <option value="hourglass" ${b.icon==='hourglass'?'selected':''}>Hourglass Mark</option>
                  <option value="halfcircle" ${b.icon==='halfcircle'?'selected':''}>Half-Moon Mark</option>
                  <option value="circles" ${b.icon==='circles'?'selected':''}>Dual Circles</option>
                  <option value="spark" ${b.icon==='spark'?'selected':''}>Spark Emblem</option>
                  <option value="layers" ${b.icon==='layers'?'selected':''}>Layers Stack</option>
                </select>
              </div>
              <button class="item-btn delete" onclick="window._delTrustedBrand(${i})" title="Remove"><i data-lucide="trash-2"></i></button>
            </div>
          `).join('')}
        </div>
        <button class="btn btn-secondary btn-sm" style="margin-top:12px;" onclick="window._addTrustedBrand()"><i data-lucide="plus" class="btn-icon"></i> Add Brand</button>
      </div>

      <div class="glass-card editor-section" style="margin-top:20px;">
        <div class="editor-section-title"><i data-lucide="images"></i> 3-Card Visual Showcase Strip</div>
        <div class="form-group">
          <label>Showcase Source</label>
          <select id="aShowcaseMode">
            <option value="projects" ${showcaseMode==='projects'?'selected':''}>Automatic — Top 3 Featured Projects</option>
            <option value="custom" ${showcaseMode==='custom'?'selected':''}>Custom — Upload 3 Showcase Cards</option>
          </select>
        </div>
        <div id="customShowcaseMounts" style="display:${showcaseMode==='custom'?'grid':'none'};grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;margin-top:14px;">
          <div id="showcasePicker0"></div>
          <div id="showcasePicker1"></div>
          <div id="showcasePicker2"></div>
        </div>
      </div>

      <div class="glass-card editor-section" style="margin-top:20px;">
        <div class="editor-section-title"><i data-lucide="bar-chart-3"></i> Statistics</div>
        <div id="statsEditor">${(a.stats||[]).map((s,i)=>`
          <div class="item-row">
            <div class="item-info" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <input style="width:160px" value="${esc(s.label)}" class="stat-label-input" data-i="${i}" placeholder="Label">
              <input style="width:70px" type="number" value="${s.value}" class="stat-value-input" data-i="${i}" placeholder="Value">
              <input style="width:90px" value="${esc(s.icon)}" class="stat-icon-input" data-i="${i}" placeholder="Icon">
            </div>
            <button class="item-btn delete" onclick="window._delStat(${i})"><i data-lucide="trash-2"></i></button>
          </div>`).join('')}</div>
        <button class="btn btn-secondary btn-sm" style="margin-top:12px;" onclick="window._addStat()"><i data-lucide="plus" class="btn-icon"></i> Add Stat</button>
        <div class="form-actions">
          <button class="btn btn-secondary" onclick="window._discardDraft()">Discard</button>
          <button class="btn btn-primary" onclick="window._saveAbout()"><i data-lucide="save" class="btn-icon"></i> Save Draft</button>
        </div>
      </div>`;

    const modeSelect = el.querySelector('#aShowcaseMode');
    const customWrap = el.querySelector('#customShowcaseMounts');
    if (modeSelect && customWrap) {
      modeSelect.addEventListener('change', () => {
        draft.about.showcaseMode = modeSelect.value;
        customWrap.style.display = modeSelect.value === 'custom' ? 'grid' : 'none';
        saveDraft({ toastMessage: `Showcase mode switched to "${modeSelect.value}" & synced live!` });
      });
    }

    if (window.MediaManager) {
      [0, 1, 2].forEach(idx => {
        const mount = el.querySelector(`#showcasePicker${idx}`);
        if (mount) {
          const picker = window.MediaManager.createMediaPicker({
            label: `Showcase Card #0${idx + 1}`,
            type: 'image',
            value: (a.showcaseImages && a.showcaseImages[idx]) || '',
            onChange: (url) => {
              if (!Array.isArray(draft.about.showcaseImages)) draft.about.showcaseImages = ['', '', ''];
              draft.about.showcaseImages[idx] = url;
              saveDraft({ toastMessage: `Showcase card #0${idx + 1} uploaded & synced live! ✨` });
            }
          });
          mount.appendChild(picker);
        }
      });
    }

    window._saveAbout = () => {
      draft.about.sectionTag = v('aSectionTag');
      draft.about.headline = v('aHeadline');
      draft.about.ctaSubtext = v('aCtaSubtext');
      draft.about.trustedLabel = v('aTrustedLabel');
      draft.about.showcaseMode = v('aShowcaseMode') || 'projects';
      draft.about.introduction = v('aIntro'); draft.about.experience = v('aExp');
      draft.about.interests = v('aInt'); draft.about.careerGoals = v('aGoal');
      draft.about.summary = v('aSum');
      draft.about.trustedBrands = [...document.querySelectorAll('.trusted-name-input')].map((inp, i) => ({
        name: inp.value.trim(),
        icon: (document.querySelectorAll('.trusted-icon-input')[i] && document.querySelectorAll('.trusted-icon-input')[i].value) || 'ring'
      })).filter(b => b.name);
      draft.about.stats = [...document.querySelectorAll('.stat-label-input')].map((el,i) => ({
        label: el.value, value: parseInt(document.querySelectorAll('.stat-value-input')[i].value)||0,
        icon: document.querySelectorAll('.stat-icon-input')[i].value
      }));
      saveDraft();
    };
    window._addTrustedBrand = () => { draft.about.trustedBrands.push({ name: 'New Partner', icon: 'spark' }); store.saveDraftData(draft); renderAbout(document.getElementById('pageContent')); lucide.createIcons(); };
    window._delTrustedBrand = (i) => { draft.about.trustedBrands.splice(i, 1); store.saveDraftData(draft); renderAbout(document.getElementById('pageContent')); lucide.createIcons(); };
    window._addStat = () => { draft.about.stats.push({label:'New Stat',value:0,icon:'star'}); store.saveDraftData(draft); renderAbout(document.getElementById('pageContent')); lucide.createIcons(); };
    window._delStat = (i) => { draft.about.stats.splice(i,1); store.saveDraftData(draft); renderAbout(document.getElementById('pageContent')); lucide.createIcons(); };
  }

  /* ── Skills Editor ─────────────────────────────────────────── */
  function renderSkills(el) {
    el.innerHTML = `
      <div class="glass-card editor-section">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
          <div class="editor-section-title" style="margin:0;"><i data-lucide="code-2"></i> Skills</div>
          <button class="btn btn-primary btn-sm" onclick="window._addSkill()"><i data-lucide="plus" class="btn-icon"></i> Add Skill</button>
        </div>
        <div class="item-list" id="skillsList">
          ${draft.skills.map(s => `
            <div class="item-row">
              <span class="item-icon">${s.icon||'⚡'}</span>
              <div class="item-info">
                <div class="item-name">${esc(s.name)}</div>
                <div class="item-meta">${s.category} · ${s.percentage}%</div>
              </div>
              <div class="item-actions">
                <button class="item-btn" onclick="window._editSkill('${s.id}')"><i data-lucide="pencil"></i></button>
                <button class="item-btn delete" onclick="window._delSkill('${s.id}')"><i data-lucide="trash-2"></i></button>
              </div>
            </div>`).join('')}
          ${draft.skills.length===0?'<div class="empty-state"><i data-lucide="code-2" class="empty-state-icon"></i><p>No skills yet</p></div>':''}
        </div>
      </div>`;

    window._addSkill = () => openSkillModal();
    window._editSkill = (id) => openSkillModal(draft.skills.find(s=>String(s.id)===String(id)));
    window._delSkill = (id) => { draft.skills = draft.skills.filter(s=>String(s.id)!==String(id)); saveDraft(); renderSkills(el); lucide.createIcons(); };
  }

  function openSkillModal(skill) {
    const isEdit = !!skill;
    const s = skill || { id: Date.now(), name:'', category:'Programming', percentage:50, icon:'⚡' };
    showModal(`${isEdit?'Edit':'Add'} Skill`, `
      <div class="form-group"><label>Name</label><input id="skName" value="${esc(s.name)}"></div>
      <div class="form-row">
        <div class="form-group"><label>Category</label>
          <select id="skCat"><option ${s.category==='Programming'?'selected':''}>Programming</option><option ${s.category==='Web Development'?'selected':''}>Web Development</option><option ${s.category==='Database'?'selected':''}>Database</option><option ${s.category==='AI / Data'?'selected':''}>AI / Data</option><option ${s.category==='Tools'?'selected':''}>Tools</option></select>
        </div>
        <div class="form-group"><label>Percentage</label><input type="number" id="skPct" value="${s.percentage}" min="0" max="100"></div>
      </div>
      <div class="form-group"><label>Icon (emoji)</label><input id="skIcon" value="${esc(s.icon)}"></div>
    `, () => {
      s.name = v('skName'); s.category = v('skCat'); s.percentage = parseInt(v('skPct'))||0; s.icon = v('skIcon');
      if (!isEdit) draft.skills.push(s); saveDraft(); renderSkills(document.getElementById('pageContent')); lucide.createIcons();
    });
  }

  /* ── Projects Editor ───────────────────────────────────────── */
  function renderProjects(el) {
    el.innerHTML = `
      <div class="glass-card editor-section">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
          <div class="editor-section-title" style="margin:0;"><i data-lucide="folder-open"></i> Projects</div>
          <button class="btn btn-primary btn-sm" onclick="window._addProject()"><i data-lucide="plus" class="btn-icon"></i> Add Project</button>
        </div>
        <div class="item-list">
          ${draft.projects.map(p => {
            const fallback = window.MediaManager ? window.MediaManager.getFallbackImage(p.title) : '';
            return `
              <div class="item-row" style="display:flex;align-items:center;gap:14px;">
                <div style="width:60px;height:42px;border-radius:6px;overflow:hidden;background:#050c1a;border:1px solid var(--glass-border);flex-shrink:0;">
                  <img src="${resolveMediaUrl(p.image) || fallback}" style="width:100%;height:100%;object-fit:cover;" onerror="this.onerror=null;this.src='${fallback}';">
                </div>
                <div class="item-info" style="flex:1;">
                  <div class="item-name" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <span>${esc(p.title)}</span>
                    ${p.isFeatured !== false ? '<span style="background:rgba(255,215,0,0.15);color:#ffd700;font-size:0.7rem;padding:2px 6px;border-radius:4px;border:1px solid rgba(255,215,0,0.3);font-weight:700;">★ Featured</span>' : ''}
                    ${p.videoUrl ? '<span style="background:rgba(0,242,254,0.15);color:#00f2fe;font-size:0.7rem;padding:2px 6px;border-radius:4px;border:1px solid rgba(0,242,254,0.3);font-weight:700;">▶ Video</span>' : ''}
                    ${(p.additionalImages && p.additionalImages.length > 0) ? `<span style="background:rgba(255,255,255,0.08);color:var(--text-secondary);font-size:0.7rem;padding:2px 6px;border-radius:4px;">+${p.additionalImages.length} photos</span>` : ''}
                  </div>
                  <div class="item-meta">${p.category || 'Web'} · ${p.status || 'Active'} · ${(p.technologies||[]).join(', ')}</div>
                </div>
                <div class="item-actions">
                  <button class="item-btn" onclick="window._editProject('${p.id}')"><i data-lucide="pencil"></i></button>
                  <button class="item-btn delete" onclick="window._delProject('${p.id}')"><i data-lucide="trash-2"></i></button>
                </div>
              </div>`;
          }).join('')}
          ${draft.projects.length===0?'<div class="empty-state"><p>No projects yet. Click Add Project to create your first portfolio showcase.</p></div>':''}
        </div>
      </div>`;

    window._addProject = () => openProjectModal();
    window._editProject = (id) => openProjectModal(draft.projects.find(p=>String(p.id)===String(id)));
    window._delProject = (id) => { 
      if (!confirm('Are you sure you want to delete this project?')) return;
      draft.projects = draft.projects.filter(p=>String(p.id)!==String(id)); 
      saveDraft(); 
      renderProjects(el); 
      lucide.createIcons(); 
    };
  }

  function openProjectModal(proj) {
    const isEdit = !!proj;
    const p = proj ? JSON.parse(JSON.stringify(proj)) : {
      id: Date.now(),
      title: '',
      shortDescription: '',
      description: '',
      image: '',
      videoUrl: '',
      videoPoster: '',
      additionalImages: [],
      technologies: [],
      githubUrl: '',
      liveUrl: '',
      category: 'Web',
      status: 'Active',
      isFeatured: true,
      order: draft.projects.length + 1
    };

    if (!Array.isArray(p.additionalImages)) p.additionalImages = [];
    if (!Array.isArray(p.technologies)) p.technologies = [];

    const categories = ['Web', 'AI', 'Mobile', 'Software', 'Full Stack', 'Cloud & DevOps', 'Cybersecurity'];
    const isCustomCat = p.category && !categories.includes(p.category);

    const bodyHtml = `
      <div class="project-editor-grid">
        <!-- Form Column -->
        <div class="project-editor-form">
          <div class="form-group">
            <label>Project Title *</label>
            <input id="prTitle" value="${esc(p.title)}" placeholder="e.g. AI-Powered Workflow Automator">
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>Category</label>
              <select id="prCat">
                ${categories.map(c => `<option value="${c}" ${p.category === c ? 'selected' : ''}>${c}</option>`).join('')}
                <option value="__custom__" ${isCustomCat ? 'selected' : ''}>Custom Category...</option>
              </select>
            </div>
            <div class="form-group" id="prCustomCatWrap" style="${isCustomCat ? '' : 'display:none;'}">
              <label>Custom Category Name</label>
              <input id="prCustomCat" value="${esc(isCustomCat ? p.category : '')}" placeholder="e.g. Data Science">
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>Status</label>
              <select id="prStatus">
                <option ${p.status==='Active'?'selected':''}>Active</option>
                <option ${p.status==='Completed'?'selected':''}>Completed</option>
                <option ${p.status==='In Progress'?'selected':''}>In Progress</option>
                <option ${p.status==='Draft'?'selected':''}>Draft</option>
              </select>
            </div>
            <div class="form-group">
              <label>Display Order</label>
              <input type="number" id="prOrder" value="${p.order || 1}" min="1">
            </div>
          </div>

          <div class="form-group" style="display:flex;align-items:center;gap:10px;margin-top:4px;">
            <input type="checkbox" id="prFeatured" style="width:18px;height:18px;" ${p.isFeatured !== false ? 'checked' : ''}>
            <label for="prFeatured" style="margin:0;cursor:pointer;font-weight:600;color:var(--text-primary);">
              Feature on Homepage (★ Featured Badge)
            </label>
          </div>

          <div class="form-group">
            <label>Short Description (Displays on Project Card)</label>
            <textarea id="prShortDesc" rows="2" placeholder="Brief summary of what this project does...">${esc(p.shortDescription || p.description)}</textarea>
          </div>

          <div class="form-group">
            <label>Full Detailed Description (Displays in Project Detail Modal)</label>
            <textarea id="prDesc" rows="4" placeholder="Comprehensive project details, architectural choices, features, and key learnings...">${esc(p.description)}</textarea>
          </div>

          <div class="form-group">
            <label>Technologies Used (comma separated)</label>
            <input id="prTech" value="${(p.technologies||[]).join(', ')}" placeholder="e.g. React, Python, FastAPI, Supabase">
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>GitHub Code URL</label>
              <input id="prGH" value="${esc(p.githubUrl||'')}" placeholder="https://github.com/username/project">
            </div>
            <div class="form-group">
              <label>Live Demo / Launch URL</label>
              <input id="prLive" value="${esc(p.liveUrl||'')}" placeholder="https://myproject.com">
            </div>
          </div>

          <!-- Media: Quick Preset Covers -->
          <div class="form-group">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <label style="margin:0;">Preset Covers (Instant 1-Click)</label>
              <span style="font-size:0.75rem;color:var(--accent-primary);">Vector SVGs</span>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(130px, 1fr));gap:6px;">
              <button type="button" class="btn btn-secondary btn-sm pr-preset-btn ${p.image==='assets/projects/ai-platform.svg'?'btn-primary':''}" data-cover="assets/projects/ai-platform.svg">
                <i data-lucide="cpu" style="width:13px;height:13px;"></i> AI Platform
              </button>
              <button type="button" class="btn btn-secondary btn-sm pr-preset-btn ${p.image==='assets/projects/agent-system.svg'?'btn-primary':''}" data-cover="assets/projects/agent-system.svg">
                <i data-lucide="bot" style="width:13px;height:13px;"></i> Agent System
              </button>
              <button type="button" class="btn btn-secondary btn-sm pr-preset-btn ${p.image==='assets/projects/saas-dashboard.svg'?'btn-primary':''}" data-cover="assets/projects/saas-dashboard.svg">
                <i data-lucide="layout-dashboard" style="width:13px;height:13px;"></i> SaaS Dashboard
              </button>
              <button type="button" class="btn btn-secondary btn-sm pr-preset-btn ${p.image==='assets/projects/mobile-assistant.svg'?'btn-primary':''}" data-cover="assets/projects/mobile-assistant.svg">
                <i data-lucide="smartphone" style="width:13px;height:13px;"></i> Mobile App
              </button>
            </div>
          </div>

          <!-- Media: Project Thumbnail Picker -->
          <div class="form-group" id="prThumbPickerMount"></div>

          <!-- Media: Project Video Preview Picker -->
          <div class="form-group" id="prVideoPickerMount"></div>

          <!-- Media: Video Poster Picker -->
          <div class="form-group" id="prPosterPickerMount"></div>

          <!-- Additional Gallery Images -->
          <div class="form-group">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <label style="margin:0;">Gallery Screenshots (Optional)</label>
              <button type="button" class="btn btn-secondary btn-sm" id="prAddGalleryBtn" style="padding:4px 10px;font-size:0.75rem;">
                <i data-lucide="plus" style="width:14px;height:14px;"></i> Add Screenshot
              </button>
            </div>
            <div class="gallery-thumbs-list" id="prGalleryThumbs"></div>
          </div>
        </div>

        <!-- Live Preview Column -->
        <div class="project-live-preview-box">
          <div style="font-size:0.78rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px;display:flex;align-items:center;gap:6px;">
            <i data-lucide="eye" style="width:14px;height:14px;"></i> Live Card Preview
          </div>
          <div id="prLiveCardContainer"></div>
        </div>
      </div>
    `;

    showModal(`${isEdit ? 'Edit' : 'Add'} Project`, bodyHtml, () => {
      // Save handler
      const catSelect = v('prCat');
      const cat = catSelect === '__custom__' ? (v('prCustomCat').trim() || 'General') : catSelect;
      p.title = v('prTitle').trim() || 'Untitled Project';
      p.shortDescription = v('prShortDesc').trim();
      p.description = v('prDesc').trim() || p.shortDescription;
      p.category = cat;
      p.status = v('prStatus');
      p.order = parseInt(v('prOrder')) || 1;
      p.isFeatured = document.getElementById('prFeatured') ? document.getElementById('prFeatured').checked : true;
      p.technologies = v('prTech').split(',').map(s=>s.trim()).filter(Boolean);
      p.githubUrl = v('prGH').trim();
      p.liveUrl = v('prLive').trim();

      if (!isEdit) {
        draft.projects.push(p);
      } else {
        const idx = draft.projects.findIndex(item => String(item.id) === String(p.id));
        if (idx !== -1) draft.projects[idx] = p;
      }

      saveDraft();
      renderProjects(document.getElementById('pageContent'));
      lucide.createIcons();
    }, { isLarge: true });

    // Category custom toggle
    const catSelect = document.getElementById('prCat');
    const customCatWrap = document.getElementById('prCustomCatWrap');
    if (catSelect && customCatWrap) {
      catSelect.addEventListener('change', () => {
        customCatWrap.style.display = catSelect.value === '__custom__' ? 'block' : 'none';
        updateLiveCard();
      });
    }

    // Mount Media Pickers
    if (window.MediaManager) {
      // 1. Thumbnail
      const thumbPicker = window.MediaManager.createMediaPicker({
        label: 'Project Thumbnail Image (Card Cover)',
        type: 'image',
        value: p.image || '',
        placeholder: 'Upload thumbnail image or pick from library',
        onChange: (url) => {
          p.image = url;
          updateLiveCard();
        }
      });
      const thumbMount = document.getElementById('prThumbPickerMount');
      if (thumbMount) thumbMount.appendChild(thumbPicker);

      // Preset cover button click handlers
      document.querySelectorAll('.pr-preset-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          const coverUrl = btn.dataset.cover;
          p.image = coverUrl;
          if (thumbPicker && thumbPicker.setValue) {
            thumbPicker.setValue(coverUrl);
          }
          document.querySelectorAll('.pr-preset-btn').forEach(b => b.classList.remove('btn-primary'));
          btn.classList.add('btn-primary');
          updateLiveCard();
          showToast('Project cover updated! 🎨', 'info');
        });
      });

      // 2. Video Preview
      const videoPicker = window.MediaManager.createMediaPicker({
        label: 'Optional Project Preview Video (MP4 / WebM)',
        type: 'video',
        value: p.videoUrl || '',
        placeholder: 'Upload demo video or pick from library',
        onChange: (url) => {
          p.videoUrl = url;
          updateLiveCard();
        }
      });
      const videoMount = document.getElementById('prVideoPickerMount');
      if (videoMount) videoMount.appendChild(videoPicker);

      // 3. Video Poster
      const posterPicker = window.MediaManager.createMediaPicker({
        label: 'Video Poster / Cover Image (Optional)',
        type: 'image',
        value: p.videoPoster || '',
        placeholder: 'Upload poster image for video',
        onChange: (url) => {
          p.videoPoster = url;
          updateLiveCard();
        }
      });
      const posterMount = document.getElementById('prPosterPickerMount');
      if (posterMount) posterMount.appendChild(posterPicker);
    }

    // Render Gallery Thumbnails
    function renderGalleryList() {
      const cont = document.getElementById('prGalleryThumbs');
      if (!cont) return;
      if (!p.additionalImages || p.additionalImages.length === 0) {
        cont.innerHTML = '<span style="font-size:0.75rem;color:var(--text-muted);">No additional screenshots added yet.</span>';
        return;
      }
      cont.innerHTML = p.additionalImages.map((img, i) => `
        <div class="gallery-thumb-item">
          <img src="${img}" alt="Screenshot ${i+1}">
          <button type="button" class="gallery-thumb-del" onclick="window._removePrGalleryItem(${i})">×</button>
        </div>
      `).join('');
    }

    window._removePrGalleryItem = (idx) => {
      p.additionalImages.splice(idx, 1);
      renderGalleryList();
      updateLiveCard();
    };

    const addGalleryBtn = document.getElementById('prAddGalleryBtn');
    if (addGalleryBtn && window.MediaManager) {
      addGalleryBtn.addEventListener('click', () => {
        window.MediaManager.openLibraryPickerModal('image', (chosenUrl) => {
          if (chosenUrl) {
            p.additionalImages.push(chosenUrl);
            renderGalleryList();
            updateLiveCard();
          }
        });
      });
    }

    renderGalleryList();

    // Live Card Renderer
    function updateLiveCard() {
      const container = document.getElementById('prLiveCardContainer');
      if (!container) return;

      const title = v('prTitle') || p.title || 'Project Title';
      const catVal = v('prCat');
      const cat = catVal === '__custom__' ? (v('prCustomCat') || 'Custom') : (catVal || p.category || 'Web');
      const shortDesc = v('prShortDesc') || p.shortDescription || 'Short description will appear here...';
      const techList = (v('prTech') ? v('prTech').split(',').map(s=>s.trim()).filter(Boolean) : (p.technologies || []));
      const isFeatured = document.getElementById('prFeatured') ? document.getElementById('prFeatured').checked : p.isFeatured;
      const status = v('prStatus') || p.status || 'Active';
      const fallback = window.MediaManager ? window.MediaManager.getFallbackImage(title) : '';
      const displayImg = resolveMediaUrl(p.image) || fallback;

      container.innerHTML = `
        <div class="project-card" style="box-shadow:none;border:1px solid var(--glass-border);">
          <div class="project-image" style="position:relative;height:160px;overflow:hidden;background:#050c1a;">
            ${isFeatured !== false ? '<span class="project-featured-badge" style="position:absolute;top:10px;left:10px;z-index:2;background:rgba(255,215,0,0.2);color:#ffd700;padding:2px 8px;border-radius:12px;font-size:0.7rem;font-weight:700;backdrop-filter:blur(8px);">★ Featured</span>' : ''}
            <span class="project-status" style="position:absolute;top:10px;right:10px;z-index:2;background:rgba(0,0,0,0.6);padding:2px 8px;border-radius:12px;font-size:0.7rem;color:#00ff88;">${status}</span>
            <img src="${displayImg}" alt="${title}" style="width:100%;height:100%;object-fit:cover;" onerror="this.onerror=null;this.src='${fallback}';">
            ${p.videoUrl ? '<span style="position:absolute;bottom:8px;right:8px;z-index:2;background:rgba(0,0,0,0.7);color:#00f2fe;font-size:0.7rem;padding:3px 8px;border-radius:10px;font-weight:700;">▶ Video Preview</span>' : ''}
          </div>
          <div class="project-body" style="padding:14px;">
            <span class="project-category" style="font-size:0.72rem;color:var(--accent-primary);text-transform:uppercase;font-weight:700;letter-spacing:1px;">${cat}</span>
            <h3 class="project-title" style="font-size:1.1rem;margin:4px 0 8px 0;font-weight:700;color:var(--text-primary);">${title}</h3>
            <p class="project-desc" style="font-size:0.8rem;color:var(--text-secondary);line-height:1.4;margin-bottom:10px;">${shortDesc}</p>
            <div class="project-tech" style="display:flex;gap:6px;flex-wrap:wrap;">
              ${techList.slice(0, 4).map(t => `<span class="tech-tag" style="font-size:0.7rem;padding:2px 8px;border-radius:12px;background:rgba(255,255,255,0.06);color:var(--text-secondary);">${t}</span>`).join('')}
              ${techList.length > 4 ? `<span style="font-size:0.7rem;color:var(--text-muted);">+${techList.length - 4} more</span>` : ''}
            </div>
          </div>
        </div>
      `;
    }

    ['prTitle', 'prShortDesc', 'prDesc', 'prTech', 'prCustomCat'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', updateLiveCard);
    });
    ['prCat', 'prStatus', 'prFeatured'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', updateLiveCard);
    });

    updateLiveCard();
    lucide.createIcons();
  }

  /* ── Experience Editor ─────────────────────────────────────── */
  function renderExperience(el) { 
    renderListEditor(el, 'experience', 'Experience', 'briefcase', 
      ['organization','position','startDate','endDate','description','location','technologies','image'], 
      (e)=>`${e.position} at ${e.organization}`, 
      (e)=>`${e.startDate} — ${e.endDate || 'Present'}`
    ); 
  }

  /* ── Education Editor ──────────────────────────────────────── */
  function renderEducation(el) { 
    renderListEditor(el, 'education', 'Education', 'graduation-cap', 
      ['institution','degree','department','startYear','endYear','description','grade','image'], 
      (e)=>`${e.degree} — ${e.department}`, 
      (e)=>`${e.institution} · ${e.startYear}-${e.endYear}`
    ); 
  }

  /* ── Certificates Editor ───────────────────────────────────── */
  function renderCertificates(el) { 
    renderListEditor(el, 'certificates', 'Certificates', 'award', 
      ['name','organization','date','credentialId','credentialUrl','image'], 
      (e)=>e.name, 
      (e)=>`${e.organization} · ${e.date}`
    ); 
  }

  /* ── Achievements Editor ───────────────────────────────────── */
  function renderAchievements(el) { 
    renderListEditor(el, 'achievements', 'Achievements', 'trophy', 
      ['title','description','category','date','icon','image'], 
      (e)=>e.title, 
      (e)=>`${e.category} · ${e.date}`
    ); 
  }

  function renderListEditor(el, key, label, icon, fields, nameGetter, metaGetter) {
    const items = draft[key] || [];
    el.innerHTML = `
      <div class="glass-card editor-section">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
          <div class="editor-section-title" style="margin:0;"><i data-lucide="${icon}"></i> ${label}</div>
          <button class="btn btn-primary btn-sm" onclick="window._addItem()"><i data-lucide="plus" class="btn-icon"></i> Add ${label.replace(/s$/,'')}</button>
        </div>
        <div class="item-list">
          ${items.map(item => `
            <div class="item-row" style="display:flex;align-items:center;gap:14px;">
              ${item.image ? `
                <div style="width:52px;height:52px;border-radius:8px;overflow:hidden;background:#050c1a;border:1px solid var(--glass-border);flex-shrink:0;display:flex;align-items:center;justify-content:center;">
                  <img src="${resolveMediaUrl(item.image)}" alt="Thumbnail" style="width:100%;height:100%;object-fit:cover;" onerror="this.onerror=null;this.parentElement.innerHTML='<span style=\\'font-size:1.5rem;\\'>📄</span>';">
                </div>
              ` : (item.icon ? `<span class="item-icon">${item.icon}</span>` : `<div style="width:52px;height:52px;border-radius:8px;background:rgba(0,242,254,0.08);border:1px solid var(--glass-border);display:flex;align-items:center;justify-content:center;color:var(--accent-primary);flex-shrink:0;"><i data-lucide="${icon}"></i></div>`)}
              <div class="item-info" style="flex:1;">
                <div class="item-name" style="font-weight:700;">${esc(nameGetter(item))}</div>
                <div class="item-meta" style="color:var(--text-secondary);font-size:0.8rem;">${esc(metaGetter(item))}</div>
              </div>
              <div class="item-actions">
                <button class="item-btn" onclick="window._editItem('${item.id}')"><i data-lucide="pencil"></i></button>
                <button class="item-btn delete" onclick="window._deleteItem('${item.id}')"><i data-lucide="trash-2"></i></button>
              </div>
            </div>
          `).join('')}
          ${items.length === 0 ? `<div class="empty-state"><p>No ${label.toLowerCase()} yet. Click Add ${label.replace(/s$/,'')} to create an entry.</p></div>` : ''}
        </div>
      </div>`;

    window._addItem = () => openGenericModal(key, fields, label);
    window._editItem = (id) => openGenericModal(key, fields, label, items.find(i=>String(i.id)===String(id)));
    window._deleteItem = (id) => { 
      if (!confirm(`Are you sure you want to delete this ${label.replace(/s$/,'').toLowerCase()}?`)) return;
      draft[key] = draft[key].filter(i=>String(i.id)!==String(id)); 
      saveDraft(); 
      renderPage(currentPage); 
      lucide.createIcons(); 
    };
  }

  function openGenericModal(key, fields, label, item) {
    const isEdit = !!item;
    const obj = item ? JSON.parse(JSON.stringify(item)) : { id: Date.now(), order: (draft[key]||[]).length+1 };
    fields.forEach(f => { if (obj[f] === undefined) obj[f] = ''; });

    const formHtml = fields.map(f => {
      const lbl = f.replace(/([A-Z])/g,' $1').replace(/^./,s=>s.toUpperCase());
      const isTextarea = ['description','bio'].includes(f);
      if (f === 'image') {
        return `
          <div class="form-group">
            <label style="font-weight:600;margin-bottom:8px;display:block;">${lbl} (Upload Image or Video / Logo)</label>
            <div id="genImagePickerMount"></div>
          </div>
        `;
      }
      if (f === 'technologies') {
        const valStr = Array.isArray(obj.technologies) ? obj.technologies.join(', ') : (obj.technologies || '');
        return `
          <div class="form-group">
            <label>Technologies Used (comma-separated)</label>
            <input id="gen_technologies" value="${esc(valStr)}" placeholder="e.g. AI / ML, Python, React, Next.js">
          </div>
        `;
      }
      return `
        <div class="form-group">
          <label>${lbl}</label>
          ${isTextarea ? `<textarea id="gen_${f}" rows="3">${esc(obj[f])}</textarea>` : `<input id="gen_${f}" value="${esc(obj[f]||'')}">`}
        </div>
      `;
    }).join('');

    showModal(`${isEdit?'Edit':'Add'} ${label.replace(/s$/,'')}`, formHtml, () => {
      fields.forEach(f => { 
        if (f === 'image') {
          // obj.image set by picker callback
        } else if (f === 'technologies') {
          const techInput = document.getElementById('gen_technologies');
          obj.technologies = techInput ? techInput.value.split(',').map(s=>s.trim()).filter(Boolean) : [];
        } else {
          obj[f] = v('gen_'+f); 
        }
      });
      if (!isEdit) { 
        if (!draft[key]) draft[key] = []; 
        draft[key].push(obj); 
      } else {
        const idx = draft[key].findIndex(i => String(i.id) === String(obj.id));
        if (idx !== -1) draft[key][idx] = obj;
      }
      saveDraft(); 
      renderPage(currentPage); 
      lucide.createIcons();
    });

    if (fields.includes('image') && window.MediaManager) {
      setTimeout(() => {
        const mount = document.getElementById('genImagePickerMount');
        if (mount) {
          const picker = window.MediaManager.createMediaPicker({
            label: `${label} Media (Image or Video)`,
            type: 'any',
            value: obj.image || '',
            placeholder: `Upload ${label.toLowerCase()} image or video, pick from library, or paste URL`,
            onChange: (url) => { obj.image = url; }
          });
          mount.innerHTML = '';
          mount.appendChild(picker);
        }
      }, 50);
    }
  }

  /* ── Resume ────────────────────────────────────────────────── */
  function renderResume(el) {
    const hasResume = !!(draft.profile.resumeUrl);
    el.innerHTML = `
      <div class="glass-card editor-section">
        <div class="editor-section-title"><i data-lucide="file-text"></i> Resume Manager</div>
        
        <div class="resume-status-badge ${hasResume ? 'active' : ''}" style="display:flex;align-items:center;gap:8px;padding:12px 16px;border-radius:8px;background:${hasResume?'rgba(0,255,136,0.1)':'rgba(255,255,255,0.03)'};border:1px solid ${hasResume?'rgba(0,255,136,0.3)':'var(--glass-border)'};margin-bottom:20px;">
          <i data-lucide="${hasResume ? 'check-circle' : 'file-text'}" style="color:${hasResume?'#00ff88':'var(--text-muted)'};"></i>
          <span style="font-size:0.85rem;font-weight:600;color:${hasResume?'#00ff88':'var(--text-secondary)'};">
            ${hasResume ? 'Custom Resume Document Active' : 'Dynamic HTML / Interactive Resume Active'}
          </span>
        </div>

        <div class="resume-upload-zone" onclick="document.getElementById('resumeFileInput').click()" style="border:2px dashed rgba(0,242,254,0.3);padding:32px;text-align:center;border-radius:12px;background:rgba(0,242,254,0.02);cursor:pointer;transition:var(--transition-fast);">
          <i data-lucide="upload-cloud" class="resume-upload-icon" style="width:48px;height:48px;color:var(--accent-primary);margin-bottom:12px;"></i>
          <p style="font-weight:700;font-size:1rem;margin-bottom:6px;color:var(--text-primary);">Upload Resume File (PDF / DOCX)</p>
          <p style="font-size:0.82rem;color:var(--text-muted);">Click to browse files or drag and drop your updated resume document</p>
          <input type="file" id="resumeFileInput" accept=".pdf,.doc,.docx" style="display:none" onchange="window._handleResumeUpload(event)">
        </div>

        <div class="form-actions" style="display:flex;gap:12px;flex-wrap:wrap;margin-top:20px;">
          ${hasResume ? `
            <a href="${draft.profile.resumeUrl}" target="_blank" rel="noopener" class="btn btn-primary">
              <i data-lucide="external-link" class="btn-icon"></i> Preview / Download Active Resume
            </a>
            <button class="btn btn-danger" onclick="window._clearResume()">
              <i data-lucide="trash-2" class="btn-icon"></i> Remove Custom Resume (Revert to Dynamic HTML)
            </button>
          ` : `
            <button class="btn btn-secondary" onclick="document.getElementById('resumeFileInput').click()">
              <i data-lucide="upload" class="btn-icon"></i> Select Resume File
            </button>
          `}
        </div>
      </div>`;

    if (typeof lucide !== 'undefined' && typeof lucide.createIcons === 'function') lucide.createIcons();
    window._clearResume = () => {
      if (!confirm('Revert to the dynamic HTML portfolio resume?')) return;
      draft.profile.resumeUrl = '';
      saveDraft();
      showToast('Custom resume removed. Portfolio will generate dynamic interactive resume.', 'info');
      renderResume(el);
    };

    window._handleResumeUpload = (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      if (file.size > 15 * 1024 * 1024) {
        showToast('Resume file is too large (maximum size is 15MB)', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        draft.profile.resumeUrl = e.target.result;
        saveDraft();
        showToast(`Resume "${file.name}" uploaded successfully! 🎉`, 'success');
        renderResume(el);
      };
      reader.readAsDataURL(file);
    };
  }

  /* ── Social Links ──────────────────────────────────────────── */
  function renderSocial(el) {
    const s = draft.socialLinks;
    const links = ['github','linkedin','instagram','youtube','twitter','facebook','website'];
    el.innerHTML = `
      <div class="glass-card editor-section">
        <div class="editor-section-title"><i data-lucide="share-2"></i> Social Links</div>
        ${links.map(l=>`<div class="form-group"><label>${l.charAt(0).toUpperCase()+l.slice(1)}</label><input id="social_${l}" value="${esc(s[l]||'')}"></div>`).join('')}
        <div class="form-actions">
          <button class="btn btn-primary" onclick="window._saveSocial()"><i data-lucide="save" class="btn-icon"></i> Save Draft</button>
        </div>
      </div>`;
    if (typeof lucide !== 'undefined' && typeof lucide.createIcons === 'function') lucide.createIcons();
    window._saveSocial = () => { links.forEach(l=>{draft.socialLinks[l]=v('social_'+l);}); saveDraft(); };
  }

  /* ── Messages ──────────────────────────────────────────────── */
  async function renderMessages(el) {
    // 1. Get messages from local store
    let localMsgs = store.getMessages() || [];
    let msgs = [...localMsgs];

    // 2. Fetch from Supabase and synchronize/merge
    if (window.SupabaseData) {
      try {
        const sbMsgs = await window.SupabaseData.fetchMessagesFromDB(draft._profileId);
        if (Array.isArray(sbMsgs) && sbMsgs.length > 0) {
          const map = new Map();
          localMsgs.forEach(m => map.set(String(m.id || m.date), m));
          sbMsgs.forEach(m => map.set(String(m.id || m.date), m));
          msgs = Array.from(map.values()).sort((a, b) => new Date(b.date) - new Date(a.date));
        }
      } catch(e) {
        console.warn('Supabase messages sync notice:', e);
      }
    }
    
    const configuredDeliveryEmail = (draft.profile && (draft.profile.googleEmail || draft.profile.email) || '').trim();
    const authUser = store.getUser ? await store.getUser().catch(() => null) : null;
    const authEmail = (authUser && authUser.email) || '';

    el.innerHTML = `
      <div class="glass-card editor-section" style="margin-bottom:16px;padding:16px 20px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div>
            <div style="font-size:0.85rem;font-weight:700;color:var(--text-primary);display:flex;align-items:center;gap:8px;">
              <i data-lucide="mail" style="width:16px;height:16px;color:var(--accent-primary);"></i>
              Email App Delivery (Gmail / Mail)
            </div>
            <div style="font-size:0.78rem;color:var(--text-muted);margin-top:4px;">
              ${configuredDeliveryEmail
                ? `Forwarding contact messages to <strong style="color:var(--text-primary);">${esc(configuredDeliveryEmail)}</strong> (requires 1-time FormSubmit "Activate Form" click in Inbox/Spam).`
                : 'No delivery email set yet — messages only save to Admin Inbox until you set your email.'}
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${!configuredDeliveryEmail && authEmail ? `
              <button class="btn btn-primary btn-sm" id="msgUseAuthEmailBtn"><i data-lucide="check" class="btn-icon"></i> Use ${esc(authEmail)}</button>
            ` : ''}
            ${configuredDeliveryEmail ? `
              <button class="btn btn-secondary btn-sm" onclick="window._testEmailDelivery()"><i data-lucide="send" class="btn-icon"></i> Test / Activate Email</button>
            ` : `
              <button class="btn btn-secondary btn-sm" onclick="document.querySelector('[data-page=profile]').click()"><i data-lucide="settings" class="btn-icon"></i> Set Email in Profile</button>
            `}
          </div>
        </div>
      </div>

      <div class="glass-card editor-section">
        <div class="editor-section-title"><i data-lucide="inbox"></i> Messages Inbox (${msgs.length})</div>
        <div class="messages-list">
          ${msgs.map(m=>`
            <div class="message-row ${m.read?'':'unread'}" onclick="window._openMsg('${m.id}')">
              <div class="message-indicator"></div>
              <div class="message-body">
                <div class="message-name">${esc(m.name || 'Anonymous Visitor')}</div>
                <div class="message-email">${esc(m.email || 'No email')}</div>
                <div class="message-preview">${esc(m.message || 'No content')}</div>
              </div>
              <div class="message-meta">
                <div class="message-date">${new Date(m.date).toLocaleDateString()} ${new Date(m.date).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</div>
                <button class="item-btn delete" title="Delete message" onclick="event.stopPropagation();window._delMsg('${m.id}')">
                  <i data-lucide="trash-2"></i>
                </button>
              </div>
            </div>`).join('')}
          ${msgs.length===0?'<div class="empty-state"><i data-lucide="inbox" class="empty-state-icon"></i><p>No messages received yet. When visitors message you, they will appear here and in your Google Email!</p></div>':''}
        </div>
      </div>`;

    if (typeof lucide !== 'undefined' && typeof lucide.createIcons === 'function') lucide.createIcons();

    const useAuthEmailBtn = el.querySelector('#msgUseAuthEmailBtn');
    if (useAuthEmailBtn && authEmail) {
      useAuthEmailBtn.addEventListener('click', async () => {
        draft.profile.googleEmail = authEmail;
        if (!draft.profile.email) draft.profile.email = authEmail;
        await saveDraft({ toastMessage: `Enabled email delivery to ${authEmail} & synced live! ✨` });
        await renderMessages(el);
      });
    }

    // Store msgs reference for modal access
    window._currentMsgs = msgs;

    window._openMsg = async (id) => {
      store.markMessageRead(id); 
      if (window.SupabaseData && typeof window.SupabaseData.markMessageReadInDB === 'function') {
        try { await window.SupabaseData.markMessageReadInDB(id); } catch(e){}
      }
      updateMsgCount();
      const m = (window._currentMsgs || []).find(x => String(x.id) === String(id));
      if (m) {
        m.read = true;
        showModal('Message Details', `
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div><strong style="color:var(--text-primary)">From:</strong> <span style="color:var(--accent-primary);font-weight:700;">${esc(m.name)}</span> &lt;<a href="mailto:${esc(m.email)}" style="color:var(--accent-secondary)">${esc(m.email)}</a>&gt;</div>
            <div style="color:var(--text-muted);font-size:0.8rem;"><i data-lucide="clock" style="width:12px;height:12px;display:inline-block;vertical-align:middle;margin-right:4px;"></i>${new Date(m.date).toLocaleString()}</div>
            <hr style="border:none;border-top:1px solid var(--glass-border);margin:8px 0;">
            <div style="white-space:pre-wrap;line-height:1.6;color:var(--text-secondary);background:rgba(255,255,255,0.03);padding:14px;border-radius:8px;border:1px solid var(--glass-border);">${esc(m.message)}</div>
            <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:12px;">
              <a href="mailto:${esc(m.email)}?subject=Re:%20Portfolio%20Inquiry" class="btn btn-primary"><i data-lucide="reply" class="btn-icon"></i> Reply via Email</a>
              <button class="btn btn-danger" onclick="closeModal();window._delMsg('${m.id}')"><i data-lucide="trash-2" class="btn-icon"></i> Delete</button>
            </div>
          </div>
        `);
      }
      await renderMessages(el);
    };

    window._delMsg = async (id) => { 
      if (!confirm('Are you sure you want to permanently delete this message?')) return;
      store.deleteMessage(id); 
      if (window.SupabaseData && typeof window.SupabaseData.deleteMessageFromDB === 'function') {
        try { await window.SupabaseData.deleteMessageFromDB(id); } catch(e){}
      }
      showToast('Message deleted permanently', 'info');
      updateMsgCount();
      await renderMessages(el);
    };
  }

  /* ── SEO ────────────────────────────────────────────────────── */
  function renderSEO(el) {
    const s = draft.seo;
    el.innerHTML = `
      <div class="glass-card editor-section">
        <div class="editor-section-title"><i data-lucide="search"></i> SEO Settings</div>
        <div class="form-group"><label>Page Title</label><input id="seoTitle" value="${esc(s.title)}"></div>
        <div class="form-group"><label>Meta Description</label><textarea id="seoDesc" rows="3">${esc(s.description)}</textarea></div>
        <div class="form-group"><label>Keywords</label><input id="seoKeywords" value="${esc(s.keywords||'')}"></div>
        <div class="form-group"><label>OG Image URL</label><input id="seoOG" value="${esc(s.ogImage||'')}"></div>
        <div class="form-actions">
          <button class="btn btn-primary" onclick="window._saveSEO()"><i data-lucide="save" class="btn-icon"></i> Save Draft</button>
        </div>
      </div>`;
    window._saveSEO = () => { draft.seo.title=v('seoTitle'); draft.seo.description=v('seoDesc'); draft.seo.keywords=v('seoKeywords'); draft.seo.ogImage=v('seoOG'); saveDraft(); };
  }

  /* ── Media Library Page ─────────────────────────────────────── */
  function renderMediaLibrary(el) {
    if (!window.MediaManager) {
      el.innerHTML = `<div class="glass-card editor-section"><p>Media Manager is loading...</p></div>`;
      return;
    }

    let currentFilter = 'all'; // all, image, video, in-use, unused
    let searchQuery = '';
    let viewMode = 'grid'; // grid, list

    function buildLibraryView() {
      const allMedia = window.MediaManager.getAllMedia();
      const inUseList = allMedia.filter(m => window.MediaManager.isMediaInUse(m.url, draft).inUse);
      const unusedList = allMedia.filter(m => !window.MediaManager.isMediaInUse(m.url, draft).inUse);
      const imageList = allMedia.filter(m => m.type === 'image');
      const videoList = allMedia.filter(m => m.type === 'video');

      // Filtered items
      let filtered = allMedia;
      if (currentFilter === 'image') filtered = imageList;
      else if (currentFilter === 'video') filtered = videoList;
      else if (currentFilter === 'in-use') filtered = inUseList;
      else if (currentFilter === 'unused') filtered = unusedList;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        filtered = filtered.filter(m => (m.name || '').toLowerCase().includes(q) || (m.type || '').toLowerCase().includes(q));
      }

      el.innerHTML = `
        <div class="glass-card editor-section">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:12px;">
            <div class="editor-section-title" style="margin:0;"><i data-lucide="image"></i> Media Library (${allMedia.length} assets)</div>
            <div style="display:flex;gap:8px;">
              <button class="btn btn-primary btn-sm" id="mediaLibUploadBtn">
                <i data-lucide="upload-cloud" class="btn-icon"></i> Upload New Media
              </button>
              <input type="file" id="mediaLibMultiInput" multiple accept="image/*,video/*" style="display:none;">
            </div>
          </div>

          <!-- Drag and Drop Dropzone -->
          <div class="media-lib-upload-dropzone" id="mediaLibDropzone">
            <div class="media-lib-dropzone-content">
              <i data-lucide="upload-cloud" class="media-lib-dropzone-icon"></i>
              <div>
                <p style="font-weight:700;font-size:0.95rem;margin-bottom:4px;color:var(--text-primary);">
                  Drag & Drop Files Here, or Click to Browse
                </p>
                <p style="font-size:0.8rem;color:var(--text-muted);">
                  Supports JPG, PNG, WebP, GIF, SVG (up to 15MB) and MP4, WebM (up to 50MB). Upload multiple files at once.
                </p>
              </div>
            </div>
            <div class="media-picker-progress" id="mediaLibGlobalProgress">
              <div class="media-picker-progress-fill" id="mediaLibGlobalProgressFill"></div>
            </div>
          </div>

          <!-- Toolbar -->
          <div class="media-lib-toolbar">
            <div class="media-lib-filters">
              <button class="media-lib-filter-btn ${currentFilter==='all'?'active':''}" data-filter="all">All (${allMedia.length})</button>
              <button class="media-lib-filter-btn ${currentFilter==='image'?'active':''}" data-filter="image">Images (${imageList.length})</button>
              <button class="media-lib-filter-btn ${currentFilter==='video'?'active':''}" data-filter="video">Videos (${videoList.length})</button>
              <button class="media-lib-filter-btn ${currentFilter==='in-use'?'active':''}" data-filter="in-use">In Use (${inUseList.length})</button>
              <button class="media-lib-filter-btn ${currentFilter==='unused'?'active':''}" data-filter="unused">Unused (${unusedList.length})</button>
            </div>

            <div style="display:flex;gap:10px;align-items:center;">
              <div class="media-lib-search-box">
                <i data-lucide="search"></i>
                <input type="text" id="mediaLibSearchInput" placeholder="Search files by name..." value="${esc(searchQuery)}">
              </div>
              <div style="display:flex;gap:4px;background:rgba(255,255,255,0.05);padding:3px;border-radius:6px;border:1px solid var(--glass-border);">
                <button class="btn btn-sm ${viewMode==='grid'?'btn-primary':'btn-secondary'}" id="mediaLibGridModeBtn" style="padding:4px 8px;" title="Grid View"><i data-lucide="grid" style="width:14px;height:14px;"></i></button>
                <button class="btn btn-sm ${viewMode==='list'?'btn-primary':'btn-secondary'}" id="mediaLibListModeBtn" style="padding:4px 8px;" title="List View"><i data-lucide="list" style="width:14px;height:14px;"></i></button>
              </div>
            </div>
          </div>

          <!-- Items Container -->
          <div id="mediaLibContainer">
            ${filtered.length === 0 ? `
              <div class="empty-state" style="padding:40px 20px;">
                <i data-lucide="image" class="empty-state-icon"></i>
                <p style="font-weight:600;margin-bottom:6px;">No media assets found</p>
                <p style="font-size:0.8rem;color:var(--text-muted);">Try uploading new images or videos, or adjust your filter.</p>
              </div>
            ` : (viewMode === 'grid' ? `
              <div class="media-lib-grid">
                ${filtered.map(m => {
                  const usage = window.MediaManager.isMediaInUse(m.url, draft);
                  return `
                    <div class="media-lib-card" data-url="${m.url}">
                      <div class="media-lib-card-thumb">
                        <span class="media-badge-tag">${m.type || 'IMG'}</span>
                        ${usage.inUse ? `<span class="media-in-use-tag" title="${usage.locations.join(', ')}">In Use (${usage.count})</span>` : ''}
                        ${m.type === 'video' ? `
                          <video src="${resolveMediaUrl(m.url)}" preload="metadata" style="width:100%;height:100%;object-fit:cover;"></video>
                          <span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.3);color:#fff;"><i data-lucide="play" style="width:24px;height:24px;"></i></span>
                        ` : `
                          <img src="${resolveMediaUrl(m.url)}" alt="${esc(m.name)}" loading="lazy" onerror="this.onerror=null;this.src='${window.MediaManager.getFallbackImage(m.name)}';">
                        `}
                      </div>
                      <div class="media-lib-card-body">
                        <div class="media-lib-card-name" title="${esc(m.name)}">${esc(m.name)}</div>
                        <div class="media-lib-card-meta">
                          <span>${m.size ? window.MediaManager.formatBytes(m.size) : 'External'}</span>
                          <span>${m.dimensions ? `${m.dimensions.width}x${m.dimensions.height}` : ''}</span>
                        </div>
                      </div>
                      <div class="media-lib-card-actions">
                        <button type="button" onclick="window._previewMediaAsset('${m.id}')" title="Preview Asset">
                          <i data-lucide="eye" style="width:14px;height:14px;"></i> Preview
                        </button>
                        <button type="button" class="btn-danger" onclick="window._deleteMediaAsset('${m.id}')" title="Delete Asset">
                          <i data-lucide="trash-2" style="width:14px;height:14px;"></i>
                        </button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : `
              <table class="media-lib-table">
                <thead>
                  <tr>
                    <th>Asset</th>
                    <th>Filename</th>
                    <th>Type</th>
                    <th>Size</th>
                    <th>Dimensions</th>
                    <th>Usage</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered.map(m => {
                    const usage = window.MediaManager.isMediaInUse(m.url, draft);
                    return `
                      <tr>
                        <td>
                          ${m.type === 'video' ? `
                            <div style="position:relative;width:48px;height:36px;border-radius:4px;overflow:hidden;background:#000;">
                              <video src="${resolveMediaUrl(m.url)}" style="width:100%;height:100%;object-fit:cover;"></video>
                              <span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;"><i data-lucide="play" style="width:12px;height:12px;"></i></span>
                            </div>
                          ` : `
                            <img src="${resolveMediaUrl(m.url)}" class="media-lib-table-thumb" alt="${esc(m.name)}" onerror="this.onerror=null;this.src='${window.MediaManager.getFallbackImage(m.name)}';">
                          `}
                        </td>
                        <td><strong style="color:var(--text-primary);">${esc(m.name)}</strong></td>
                        <td><span class="media-badge-tag" style="position:static;">${m.type}</span></td>
                        <td>${m.size ? window.MediaManager.formatBytes(m.size) : '—'}</td>
                        <td>${m.dimensions ? `${m.dimensions.width}×${m.dimensions.height}` : '—'}</td>
                        <td>
                          ${usage.inUse ? `<span style="color:#00ff88;font-weight:700;font-size:0.75rem;">Used in: ${usage.locations.join(', ')}</span>` : `<span style="color:var(--text-muted);font-size:0.75rem;">Unused</span>`}
                        </td>
                        <td>
                          <button type="button" class="item-btn" onclick="window._previewMediaAsset('${m.id}')" title="Preview"><i data-lucide="eye"></i></button>
                          <button type="button" class="item-btn delete" onclick="window._deleteMediaAsset('${m.id}')" title="Delete"><i data-lucide="trash-2"></i></button>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            `)}
          </div>
        </div>
      `;

      // Event Wire-up
      const multiInput = el.querySelector('#mediaLibMultiInput');
      const uploadBtn = el.querySelector('#mediaLibUploadBtn');
      const dropzone = el.querySelector('#mediaLibDropzone');

      if (uploadBtn && multiInput) {
        uploadBtn.addEventListener('click', () => multiInput.click());
      }
      if (dropzone && multiInput) {
        dropzone.addEventListener('click', () => multiInput.click());
        dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
        dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
        dropzone.addEventListener('drop', (e) => {
          e.preventDefault();
          dropzone.classList.remove('dragover');
          if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleBatchUpload(e.dataTransfer.files);
          }
        });
      }
      if (multiInput) {
        multiInput.addEventListener('change', (e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleBatchUpload(e.target.files);
          }
        });
      }

      // Filter Buttons
      el.querySelectorAll('.media-lib-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          currentFilter = btn.dataset.filter;
          buildLibraryView();
        });
      });

      // Search Box
      const searchBox = el.querySelector('#mediaLibSearchInput');
      if (searchBox) {
        searchBox.addEventListener('input', (e) => {
          searchQuery = e.target.value;
          buildLibraryView();
          const newSearch = el.querySelector('#mediaLibSearchInput');
          if (newSearch) {
            newSearch.focus();
            newSearch.selectionStart = newSearch.selectionEnd = newSearch.value.length;
          }
        });
      }

      // View Mode Buttons
      const gridBtn = el.querySelector('#mediaLibGridModeBtn');
      const listBtn = el.querySelector('#mediaLibListModeBtn');
      if (gridBtn) gridBtn.addEventListener('click', () => { viewMode = 'grid'; buildLibraryView(); });
      if (listBtn) listBtn.addEventListener('click', () => { viewMode = 'list'; buildLibraryView(); });

      lucide.createIcons();
    }

    // Batch Upload handler
    async function handleBatchUpload(fileList) {
      const progressBar = el.querySelector('#mediaLibGlobalProgress');
      const progressFill = el.querySelector('#mediaLibGlobalProgressFill');
      if (progressBar) progressBar.classList.add('active');

      try {
        const results = await window.MediaManager.uploadFiles(fileList, (progress) => {
          if (progressFill) progressFill.style.width = `${progress}%`;
        });
        const cloudCount = results.filter(r => r.storageMethod === 'supabase-storage').length;
        const firstErr = (results.find(r => r.storageError) || {}).storageError || '';
        if (cloudCount === results.length) {
          showToast(`Uploaded ${results.length} file(s) to Cloud Media Library! 🚀`, 'success');
        } else {
          showToast(`Added ${results.length} file(s) locally${firstErr ? ' (cloud bucket notice: ' + firstErr + ')' : ''}`, 'warning');
        }
        buildLibraryView();
      } catch (err) {
        showToast(`Upload failed: ${err.message}`, 'error');
      } finally {
        if (progressBar) {
          setTimeout(() => {
            progressBar.classList.remove('active');
            if (progressFill) progressFill.style.width = '0%';
          }, 600);
        }
      }
    }

    // Global Handlers
    window._previewMediaAsset = (id) => {
      const all = window.MediaManager.getAllMedia();
      const item = all.find(m => String(m.id) === String(id));
      if (!item) return;

      const usage = window.MediaManager.isMediaInUse(item.url, draft);
      const isVid = item.type === 'video';

      showModal(`Asset Details: ${item.name}`, `
        <div style="display:flex;flex-direction:column;gap:16px;">
          <div style="width:100%;max-height:360px;background:#000;border-radius:8px;overflow:hidden;display:flex;align-items:center;justify-content:center;">
            ${isVid ? `
              <video src="${resolveMediaUrl(item.url)}" controls autoplay playsinline style="max-width:100%;max-height:360px;"></video>
            ` : `
              <img src="${resolveMediaUrl(item.url)}" alt="${esc(item.name)}" style="max-width:100%;max-height:360px;object-fit:contain;">
            `}
          </div>
          <div class="auth-info-card">
            <div class="auth-info-row">
              <span class="auth-info-label">Filename</span>
              <span class="auth-info-value">${esc(item.name)}</span>
            </div>
            <div class="auth-info-row">
              <span class="auth-info-label">Type & Format</span>
              <span class="auth-info-value">${item.type.toUpperCase()} (${(item.format||'').toUpperCase()})</span>
            </div>
            <div class="auth-info-row">
              <span class="auth-info-label">File Size</span>
              <span class="auth-info-value">${item.size ? window.MediaManager.formatBytes(item.size) : 'External'}</span>
            </div>
            <div class="auth-info-row">
              <span class="auth-info-label">Dimensions</span>
              <span class="auth-info-value">${item.dimensions ? `${item.dimensions.width} × ${item.dimensions.height} px` : 'N/A'}</span>
            </div>
            <div class="auth-info-row">
              <span class="auth-info-label">Usage Status</span>
              <span class="auth-info-value" style="color:${usage.inUse?'#00ff88':'var(--text-muted)'};font-weight:700;">
                ${usage.inUse ? `Used in: ${usage.locations.join(', ')}` : 'Not currently in use'}
              </span>
            </div>
          </div>
        </div>
      `);
    };

    window._deleteMediaAsset = (id) => {
      const all = window.MediaManager.getAllMedia();
      const item = all.find(m => String(m.id) === String(id));
      if (!item) return;

      const usage = window.MediaManager.isMediaInUse(item.url, draft);
      if (usage.inUse) {
        const confirmDelete = confirm(
          `⚠️ CAUTION: "${item.name}" is currently used in:\n\n• ${usage.locations.join('\n• ')}\n\nDeleting it may cause broken visuals on those sections. Are you sure you want to delete this media asset?`
        );
        if (!confirmDelete) return;
      } else {
        if (!confirm(`Permanently delete "${item.name}" from your media library?`)) return;
      }

      window.MediaManager.deleteMedia(item.url);
      showToast('Media asset removed from library', 'info');
      buildLibraryView();
    };

    buildLibraryView();
  }

  /* ── Advanced Design Studio ─────────────────────────────────── */
  function renderDesign(el) {
    if (!window.ThemeSystem) {
      el.innerHTML = `<div class="glass-card editor-section"><p>Design Studio is loading theme system...</p></div>`;
      return;
    }

    // State
    let targetScope = 'public'; // 'public', 'admin', 'login'
    let activeTab = 'presets'; // 'presets', 'colors', 'typography', 'effects', 'backgrounds'
    let currentDevice = 'desktop'; // 'desktop' (laptop), 'tablet', 'mobile'
    let unsavedChanges = false;

    function getTargetTheme() {
      if (targetScope === 'admin') return window.ThemeSystem.getAdminTheme(settings);
      if (targetScope === 'login') return settings.loginTheme || window.ThemeSystem.getAdminTheme(settings);
      return window.ThemeSystem.getPublicTheme(settings);
    }

    function setTargetTheme(newTheme) {
      if (targetScope === 'admin') {
        settings.adminTheme = newTheme;
        if (window.ThemeSystem && window.ThemeSystem.applyThemeToDocument) {
          window.ThemeSystem.applyThemeToDocument(newTheme, document, 'admin');
        }
      } else if (targetScope === 'login') {
        settings.loginTheme = newTheme;
      } else {
        settings.activeTheme = newTheme;
        if (newTheme.id) settings.theme = newTheme.id;
        const isLight = window.ThemeSystem && window.ThemeSystem.isThemeLight && window.ThemeSystem.isThemeLight(newTheme);
        settings.themeMode = isLight ? 'light' : 'dark';
        try {
          localStorage.setItem('portfolio_published', 'true');
          localStorage.setItem('portfolio-theme', isLight ? 'light' : 'dark');
        } catch (e) {}
      }
      // Auto-save settings to store right away so preview iframe and public site immediately receive it!
      store.saveSettings(settings);
      unsavedChanges = false;
      window.dispatchEvent(new CustomEvent('settings-updated', { detail: settings }));
      window.dispatchEvent(new CustomEvent('theme-changed', { detail: { theme: newTheme } }));

      // Broadcast postMessage to all child iframes and windows for zero-latency live sync
      const frames = document.querySelectorAll('iframe');
      frames.forEach(f => {
        try {
          if (f.contentWindow) {
            f.contentWindow.postMessage({ type: 'apply-theme', theme: newTheme, settings: settings }, '*');
            f.contentWindow.postMessage({ type: 'settings-updated', settings: settings }, '*');
          }
        } catch (e) {}
      });

      updateStudioPreview();
      updateUnsavedIndicator();
    }

    function updateUnsavedIndicator() {
      const badge = el.querySelector('#studioUnsavedBadge');
      if (badge) badge.style.display = unsavedChanges ? 'inline-flex' : 'none';
    }

    function extractHexColor(colorStr) {
      if (!colorStr) return '#ff5500';
      const str = String(colorStr).trim();
      if (str.startsWith('#')) {
        if (str.length >= 7) return str.substring(0, 7);
        if (str.length === 4) return '#' + str[1] + str[1] + str[2] + str[2] + str[3] + str[3];
        return str;
      }
      const match = str.match(/rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
      if (match) {
        const r = parseInt(match[1]).toString(16).padStart(2, '0');
        const g = parseInt(match[2]).toString(16).padStart(2, '0');
        const b = parseInt(match[3]).toString(16).padStart(2, '0');
        return `#${r}${g}${b}`;
      }
      return '#ff5500';
    }

    function renderDeviceChassisHtml(device, src) {
      if (device === 'mobile') {
        return `
          <div class="mobile-device-chassis">
            <div class="mobile-speaker-island">
              <div class="island-camera"></div>
              <div class="island-speaker"></div>
            </div>
            <div class="mobile-screen-bezel">
              <iframe id="studioPreviewIframe" src="${src}" title="Mobile Preview"></iframe>
            </div>
            <div class="mobile-home-bar"></div>
          </div>
        `;
      }
      if (device === 'tablet') {
        return `
          <div class="tablet-device-chassis">
            <div class="tablet-camera-dot"></div>
            <div class="tablet-screen-bezel">
              <iframe id="studioPreviewIframe" src="${src}" title="Tablet Preview"></iframe>
            </div>
          </div>
        `;
      }
      // Laptop / Desktop (1200px Mockup)
      return `
        <div class="laptop-device-chassis">
          <div class="laptop-browser-bar">
            <div class="browser-dots">
              <span class="bdot red"></span>
              <span class="bdot yellow"></span>
              <span class="bdot green"></span>
            </div>
            <div class="browser-address-pill">
              <i data-lucide="lock" style="width:11px;height:11px;"></i>
              <span>https://magendra-portfolio.vercel.app/</span>
            </div>
            <div style="width:40px;"></div>
          </div>
          <div class="laptop-screen-bezel">
            <iframe id="studioPreviewIframe" src="${src}" title="Laptop Preview"></iframe>
          </div>
        </div>
      `;
    }

    let presetFilter = 'all';

    function buildStudioView() {
      const currentTheme = getTargetTheme();
      const tc = currentTheme.tokens || currentTheme.colors || {};
      const starterThemes = window.ThemeSystem.STARTER_THEMES;
      const customThemes = settings.customThemes || [];
      const backgrounds = settings.backgrounds || {};
      const isThemeLight = window.ThemeSystem && window.ThemeSystem.isThemeLight && window.ThemeSystem.isThemeLight(currentTheme);

      const isDist = !window.location.pathname.includes('admin-site');
      const publicUrl = isDist ? '../index.html' : '../../public-site/index.html';
      const previewSrc = targetScope === 'public' ? publicUrl : 'index.html';

      el.innerHTML = `
        <!-- Design Studio Master Header Banner -->
        <div class="studio-active-banner">
          <div class="studio-banner-left">
            <div class="studio-active-badge">
              <span class="studio-active-dot"></span>
              <span class="studio-target-label">${targetScope==='public'?'Live Public Portfolio':'Admin Dashboard'} Target</span>
            </div>
            <div class="studio-banner-title-row">
              <h3 class="studio-active-theme-name">${esc(currentTheme.name || 'Custom Theme')}</h3>
              <span class="studio-theme-category-pill">${esc(currentTheme.category || 'Theme')}</span>
              <span class="studio-mode-pill ${isThemeLight ? 'light' : 'dark'}">
                ${isThemeLight ? '☀️ Light Mode' : '🌙 Dark Mode'}
              </span>
            </div>
            <div class="studio-banner-swatches">
              <span class="studio-swatch-circle" style="background:${tc.accentPrimary || '#ff5500'};" title="Primary Accent: ${tc.accentPrimary}"></span>
              <span class="studio-swatch-circle" style="background:${tc.accentSecondary || '#ff7a33'};" title="Secondary Accent: ${tc.accentSecondary}"></span>
              <span class="studio-swatch-circle" style="background:${tc.pageBg || '#0a0a0a'};" title="Page Background: ${tc.pageBg}"></span>
              <span class="studio-swatch-circle" style="background:${tc.cardBg || 'rgba(20,20,22,0.92)'};" title="Card Surface: ${tc.cardBg}"></span>
            </div>
          </div>
          <div class="studio-banner-right">
            <button type="button" class="btn btn-primary studio-publish-btn-hero" id="studioPublishLiveBtn">
              <i data-lucide="upload-cloud" class="btn-icon"></i>
              <span>🚀 Apply & Publish to Live Portfolio</span>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" id="studioSyncPaletteBtn" title="Synchronize brand palette across public and admin designs">
              <i data-lucide="refresh-cw" style="width:13px;height:13px;"></i> Sync Palette
            </button>
          </div>
        </div>

        <div class="design-studio-target-bar">
          <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
            <strong style="font-size:0.82rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px;">Customization Target:</strong>
            <div class="design-target-tabs">
              <button class="design-target-btn ${targetScope==='public'?'active':''}" data-target="public">Public Portfolio</button>
              <button class="design-target-btn ${targetScope==='admin'?'active':''}" data-target="admin">Admin Dashboard</button>
              <button class="design-target-btn ${targetScope==='login'?'active':''}" data-target="login">Admin Login</button>
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <span id="studioUnsavedBadge" style="display:${unsavedChanges?'inline-flex':'none'};align-items:center;gap:4px;background:rgba(255,184,77,0.15);color:#ffb84d;font-size:0.75rem;padding:3px 10px;border-radius:12px;font-weight:700;">
              ● Unsaved Changes
            </span>
          </div>
        </div>

        <div class="design-studio-layout">
          <!-- Left Column: Studio Controls -->
          <div class="glass-card editor-section" style="margin:0;">

            <!-- Quick Color Customizer Panel (Easy 1-Click Changes) -->
            <div class="quick-color-panel">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
                <div>
                  <h4 style="font-size:0.95rem;font-weight:700;color:var(--text-primary);margin:0;display:flex;align-items:center;gap:6px;">
                    <i data-lucide="palette" style="width:16px;height:16px;color:var(--accent-primary);"></i> Quick Color Studio
                  </h4>
                  <p style="font-size:0.75rem;color:var(--text-muted);margin:2px 0 0 0;">1-click theme palettes or fine-tune core live colors in real-time</p>
                </div>
                <button type="button" class="btn btn-primary btn-sm" id="quickSaveColorBtn">
                  <i data-lucide="check" style="width:13px;height:13px;"></i> Apply & Save
                </button>
              </div>

              <!-- 1-Click Color Presets -->
              <div style="margin-bottom:14px;">
                <label style="font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;color:var(--text-secondary);display:block;margin-bottom:8px;">
                  1-Click Theme Palettes
                </label>
                <div class="quick-palettes-list">
                  <button type="button" class="quick-palette-btn" data-palette="blaze">
                    <div class="palette-dots">
                      <span style="background:#ff5500;"></span>
                      <span style="background:#ff7a33;"></span>
                      <span style="background:#0a0a0a;border:1px solid rgba(255,255,255,0.2);"></span>
                    </div>
                    <span>Blaze Editorial</span>
                  </button>
                  <button type="button" class="quick-palette-btn" data-palette="cyan">
                    <div class="palette-dots">
                      <span style="background:#00f2fe;"></span>
                      <span style="background:#4facfe;"></span>
                      <span style="background:#081226;border:1px solid rgba(255,255,255,0.2);"></span>
                    </div>
                    <span>Cyber Cyan</span>
                  </button>
                  <button type="button" class="quick-palette-btn" data-palette="emerald">
                    <div class="palette-dots">
                      <span style="background:#00ff88;"></span>
                      <span style="background:#10b981;"></span>
                      <span style="background:#061a14;border:1px solid rgba(255,255,255,0.2);"></span>
                    </div>
                    <span>Emerald Tech</span>
                  </button>
                  <button type="button" class="quick-palette-btn" data-palette="violet">
                    <div class="palette-dots">
                      <span style="background:#a855f7;"></span>
                      <span style="background:#ec4899;"></span>
                      <span style="background:#0f0728;border:1px solid rgba(255,255,255,0.2);"></span>
                    </div>
                    <span>Electric Violet</span>
                  </button>
                  <button type="button" class="quick-palette-btn" data-palette="sunset">
                    <div class="palette-dots">
                      <span style="background:#ff7e5f;"></span>
                      <span style="background:#feb47b;"></span>
                      <span style="background:#1a0f0a;border:1px solid rgba(255,255,255,0.2);"></span>
                    </div>
                    <span>Sunset Ember</span>
                  </button>
                  <button type="button" class="quick-palette-btn" data-palette="gold">
                    <div class="palette-dots">
                      <span style="background:#ffd700;"></span>
                      <span style="background:#f59e0b;"></span>
                      <span style="background:#141005;border:1px solid rgba(255,255,255,0.2);"></span>
                    </div>
                    <span>Royal Gold</span>
                  </button>
                  <button type="button" class="quick-palette-btn" data-palette="white">
                    <div class="palette-dots">
                      <span style="background:#ff5500;"></span>
                      <span style="background:#52525b;"></span>
                      <span style="background:#f6f5f3;border:1px solid rgba(0,0,0,0.2);"></span>
                    </div>
                    <span>Editorial Ivory</span>
                  </button>
                </div>
              </div>

              <!-- 5 Core Live Color Pickers -->
              <div>
                <label style="font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;color:var(--text-secondary);display:block;margin-bottom:8px;">
                  Core Live Colors (Real-Time Broadcast)
                </label>
                <div class="quick-color-pickers-grid">
                  <div class="quick-picker-card">
                    <div class="quick-picker-label">Primary Accent</div>
                    <div class="quick-picker-input-wrap">
                      <input type="color" id="qcPrimary" value="${extractHexColor(tc.accentPrimary || '#ff5500')}">
                      <input type="text" id="qcPrimaryHex" value="${tc.accentPrimary || '#ff5500'}">
                    </div>
                  </div>
                  <div class="quick-picker-card">
                    <div class="quick-picker-label">Secondary Accent</div>
                    <div class="quick-picker-input-wrap">
                      <input type="color" id="qcSecondary" value="${extractHexColor(tc.accentSecondary || '#ff7a33')}">
                      <input type="text" id="qcSecondaryHex" value="${tc.accentSecondary || '#ff7a33'}">
                    </div>
                  </div>
                  <div class="quick-picker-card">
                    <div class="quick-picker-label">Page Background</div>
                    <div class="quick-picker-input-wrap">
                      <input type="color" id="qcBg" value="${extractHexColor(tc.pageBg || tc.bgPrimary || '#0a0a0a')}">
                      <input type="text" id="qcBgHex" value="${extractHexColor(tc.pageBg || tc.bgPrimary || '#0a0a0a')}">
                    </div>
                  </div>
                  <div class="quick-picker-card">
                    <div class="quick-picker-label">Card Surface</div>
                    <div class="quick-picker-input-wrap">
                      <input type="color" id="qcCard" value="${extractHexColor(tc.cardBg || tc.surfaceCard || '#141416')}">
                      <input type="text" id="qcCardHex" value="${extractHexColor(tc.cardBg || tc.surfaceCard || '#141416')}">
                    </div>
                  </div>
                  <div class="quick-picker-card">
                    <div class="quick-picker-label">Text Color</div>
                    <div class="quick-picker-input-wrap">
                      <input type="color" id="qcText" value="${extractHexColor(tc.textPrimary || '#ffffff')}">
                      <input type="text" id="qcTextHex" value="${extractHexColor(tc.textPrimary || '#ffffff')}">
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Modern Tab Navigation for Studio Modules -->
            <div class="design-nav-tabs" style="margin-top:20px;">
              <div class="design-nav-tab ${activeTab==='presets'?'active':''}" data-tab="presets">
                <i data-lucide="sparkles" style="width:14px;height:14px;vertical-align:-2px;margin-right:4px;"></i> Themes & Presets
              </div>
              <div class="design-nav-tab ${activeTab==='colors'?'active':''}" data-tab="colors">
                <i data-lucide="palette" style="width:14px;height:14px;vertical-align:-2px;margin-right:4px;"></i> Brand Colors (20+)
              </div>
              <div class="design-nav-tab ${activeTab==='typography'?'active':''}" data-tab="typography">
                <i data-lucide="type" style="width:14px;height:14px;vertical-align:-2px;margin-right:4px;"></i> Typography & Fonts
              </div>
              <div class="design-nav-tab ${activeTab==='effects'?'active':''}" data-tab="effects">
                <i data-lucide="sparkle" style="width:14px;height:14px;vertical-align:-2px;margin-right:4px;"></i> Geometry & Effects
              </div>
              <div class="design-nav-tab ${activeTab==='backgrounds'?'active':''}" data-tab="backgrounds">
                <i data-lucide="video" style="width:14px;height:14px;vertical-align:-2px;margin-right:4px;"></i> Hero Top Background
              </div>
            </div>

            <!-- Tab Content -->
            <div id="studioTabContent">
              ${activeTab === 'presets' ? renderPresetsTab(currentTheme, starterThemes, customThemes) : ''}
              ${activeTab === 'colors' ? renderColorsTab(currentTheme) : ''}
              ${activeTab === 'typography' ? renderTypographyTab(currentTheme) : ''}
              ${activeTab === 'effects' ? renderEffectsTab(currentTheme) : ''}
              ${activeTab === 'backgrounds' ? renderBackgroundsTab(backgrounds) : ''}
            </div>

            <!-- Studio Action Bar -->
            <div class="studio-action-buttons" style="margin-top:24px;border-radius:8px;">
              <button class="btn btn-primary" id="studioSaveThemeBtn">
                <i data-lucide="save" class="btn-icon"></i> Save Theme
              </button>
              <button class="btn btn-secondary" id="studioSaveAsBtn">
                <i data-lucide="copy" class="btn-icon"></i> Save As New Theme
              </button>
              <button class="btn btn-secondary" id="studioResetBtn">
                <i data-lucide="rotate-ccw" class="btn-icon"></i> Reset Changes
              </button>
              <button class="btn btn-outline" id="studioRestoreDefaultsBtn">
                <i data-lucide="refresh-ccw" class="btn-icon"></i> Restore Defaults
              </button>
            </div>
          </div>

          <!-- Right Column: Interactive Live Preview with Realistic Device Chassis -->
          <div class="studio-preview-box">
            <div class="studio-preview-topbar">
              <div class="device-switch-group">
                <button type="button" class="device-btn ${currentDevice==='desktop'?'active':''}" data-device="desktop">
                  <i data-lucide="laptop" style="width:14px;height:14px;"></i> Laptop (1200px)
                </button>
                <button type="button" class="device-btn ${currentDevice==='tablet'?'active':''}" data-device="tablet">
                  <i data-lucide="tablet" style="width:14px;height:14px;"></i> Tablet (768px)
                </button>
                <button type="button" class="device-btn ${currentDevice==='mobile'?'active':''}" data-device="mobile">
                  <i data-lucide="smartphone" style="width:14px;height:14px;"></i> Mobile (375px)
                </button>
              </div>

              <div style="display:flex;gap:8px;align-items:center;">
                <button class="btn btn-sm btn-secondary" id="studioReloadPreviewBtn" title="Reload Preview Frame">
                  <i data-lucide="rotate-cw" style="width:12px;height:12px;"></i>
                </button>
                <a href="${targetScope==='public'?(isDist?'../index.html':'../../public-site/index.html'):'index.html'}" target="_blank" rel="noopener" class="btn btn-sm btn-secondary" title="Open in New Tab">
                  <i data-lucide="external-link" style="width:12px;height:12px;"></i>
                </a>
              </div>
            </div>

            <div class="device-stage" id="deviceStage">
              ${renderDeviceChassisHtml(currentDevice, previewSrc)}
            </div>
          </div>
        </div>
      `;

      // Master 1-Click Publish to Live Portfolio Button
      const livePublishBtn = el.querySelector('#studioPublishLiveBtn');
      if (livePublishBtn) {
        livePublishBtn.addEventListener('click', async () => {
          store.saveSettings(settings);
          store.savePublishedData(draft);
          store.publishDraft();
          broadcastLiveUpdate({ includeSettings: true });

          livePublishBtn.disabled = true;
          livePublishBtn.innerHTML = '<i data-lucide="loader" class="btn-icon"></i> Syncing Cloud...';
          lucide.createIcons();

          const res = await syncCloudRealtime({ notifyOnError: false });
          livePublishBtn.disabled = false;
          livePublishBtn.innerHTML = res && res.success
            ? '<i data-lucide="check-circle-2" class="btn-icon"></i> Live Applied! ✓'
            : '<i data-lucide="alert-triangle" class="btn-icon"></i> Applied Locally';
          lucide.createIcons();
          setTimeout(() => {
            livePublishBtn.innerHTML = '<i data-lucide="upload-cloud" class="btn-icon"></i> 🚀 Apply & Publish to Live Portfolio';
            lucide.createIcons();
          }, 2200);

          if (res && res.success) {
            showToast('Theme & portfolio changes published live to cloud! 🚀✨', 'success');
          } else if (res && res.error) {
            showToast('Applied locally; cloud sync error: ' + res.error, 'warning');
          }
        });
      }

      // Target Switcher
      el.querySelectorAll('.design-target-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          targetScope = btn.dataset.target;
          buildStudioView();
          setTimeout(updateStudioPreview, 300);
        });
      });

      // Navigation Tabs
      el.querySelectorAll('.design-nav-tab').forEach(tab => {
        tab.addEventListener('click', () => {
          activeTab = tab.dataset.tab;
          buildStudioView();
          setTimeout(updateStudioPreview, 100);
        });
      });

      // Device Switcher (Laptop / Tablet / Mobile)
      el.querySelectorAll('.device-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          currentDevice = btn.dataset.device;
          el.querySelectorAll('.device-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          const stage = el.querySelector('#deviceStage');
          if (stage) {
            stage.innerHTML = renderDeviceChassisHtml(currentDevice, previewSrc);
            lucide.createIcons();
            setTimeout(updateStudioPreview, 150);
          }
        });
      });

      // Sync Palette
      const syncBtn = el.querySelector('#studioSyncPaletteBtn');
      if (syncBtn) {
        syncBtn.addEventListener('click', () => {
          const pub = window.ThemeSystem.getPublicTheme(settings);
          const adm = window.ThemeSystem.getAdminTheme(settings);
          window.ThemeSystem.syncBrandColors(pub, adm);
          settings.adminTheme = adm;
          unsavedChanges = true;
          updateUnsavedIndicator();
          showToast('Synchronized brand palette across Public and Admin themes! 🎨', 'success');
          buildStudioView();
        });
      }

      // Actions
      const saveBtn = el.querySelector('#studioSaveThemeBtn');
      if (saveBtn) {
        saveBtn.addEventListener('click', () => {
          store.saveSettings(settings);
          broadcastLiveUpdate({ includeSettings: true });
          syncCloudRealtime({ notifyOnError: true });
          unsavedChanges = false;
          updateUnsavedIndicator();
          showToast('Theme settings saved & synced live! ✨', 'success');
        });
      }

      const saveAsBtn = el.querySelector('#studioSaveAsBtn');
      if (saveAsBtn) {
        saveAsBtn.addEventListener('click', () => {
          const themeName = prompt('Enter a name for your new custom theme:');
          if (!themeName || !themeName.trim()) return;
          const current = getTargetTheme();
          const newTheme = JSON.parse(JSON.stringify(current));
          newTheme.id = 'custom-' + Date.now();
          newTheme.name = themeName.trim();
          newTheme.isCustom = true;
          window.ThemeSystem.saveCustomTheme(settings, newTheme);
          setTargetTheme(newTheme);
          store.saveSettings(settings);
          showToast(`Saved new custom theme "${themeName}"! 🎉`, 'success');
          buildStudioView();
        });
      }

      const resetBtn = el.querySelector('#studioResetBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          settings = store.getSettings();
          unsavedChanges = false;
          updateUnsavedIndicator();
          showToast('Reset unsaved design changes.', 'info');
          buildStudioView();
        });
      }

      const restoreDefaultsBtn = el.querySelector('#studioRestoreDefaultsBtn');
      if (restoreDefaultsBtn) {
        restoreDefaultsBtn.addEventListener('click', () => {
          if (!confirm('Restore default colorful theme presets?')) return;
          const def = store.getDefaultSettings();
          settings = def;
          unsavedChanges = true;
          updateUnsavedIndicator();
          showToast('Restored defaults. Click Publish to save permanently.', 'info');
          buildStudioView();
        });
      }

      const reloadFrameBtn = el.querySelector('#studioReloadPreviewBtn');
      if (reloadFrameBtn) {
        reloadFrameBtn.addEventListener('click', () => {
          const iframe = el.querySelector('#studioPreviewIframe');
          if (iframe) iframe.contentWindow.location.reload();
        });
      }

      // Wire Quick Colors and Palettes
      wireQuickColors();

      // Wire tab-specific controls
      if (activeTab === 'presets') wirePresetsTab();
      else if (activeTab === 'colors') wireColorsTab();
      else if (activeTab === 'typography') wireTypographyTab();
      else if (activeTab === 'effects') wireEffectsTab();
      else if (activeTab === 'backgrounds') wireBackgroundsTab();

      lucide.createIcons();
      setTimeout(updateStudioPreview, 250);
    }

    function wireQuickColors() {
      const palettes = {
        blaze: {
          accentPrimary: '#ff5500',
          accentSecondary: '#ff7a33',
          pageBg: '#0a0a0a',
          secondaryBg: '#141416',
          cardBg: 'rgba(20, 20, 22, 0.92)',
          textPrimary: '#ffffff',
          textSecondary: '#e4e4e7',
          borderColor: 'rgba(255, 255, 255, 0.09)',
          accentGlow: 'rgba(255, 85, 0, 0.35)',
          heroGradient: 'radial-gradient(ellipse 95% 85% at 32% 18%, #ff5e00 0%, #e63900 38%, #6d1407 74%, #120604 100%)'
        },
        cyan: {
          accentPrimary: '#00f2fe',
          accentSecondary: '#4facfe',
          pageBg: '#081226',
          secondaryBg: '#0d1b38',
          cardBg: 'rgba(13, 27, 56, 0.62)',
          textPrimary: '#f0f9ff',
          textSecondary: '#94a3b8',
          borderColor: 'rgba(0, 242, 254, 0.22)',
          accentGlow: 'rgba(0, 242, 254, 0.35)',
          heroGradient: ''
        },
        emerald: {
          accentPrimary: '#00ff88',
          accentSecondary: '#10b981',
          pageBg: '#04140e',
          secondaryBg: '#07261b',
          cardBg: 'rgba(7, 38, 27, 0.62)',
          textPrimary: '#f0fdf4',
          textSecondary: '#a7f3d0',
          borderColor: 'rgba(0, 255, 136, 0.25)',
          accentGlow: 'rgba(0, 255, 136, 0.4)',
          heroGradient: ''
        },
        violet: {
          accentPrimary: '#a855f7',
          accentSecondary: '#ec4899',
          pageBg: '#0b0618',
          secondaryBg: '#170c32',
          cardBg: 'rgba(23, 12, 50, 0.62)',
          textPrimary: '#faf5ff',
          textSecondary: '#d8b4fe',
          borderColor: 'rgba(168, 85, 247, 0.25)',
          accentGlow: 'rgba(168, 85, 247, 0.4)',
          heroGradient: ''
        },
        sunset: {
          accentPrimary: '#ff7e5f',
          accentSecondary: '#feb47b',
          pageBg: '#140905',
          secondaryBg: '#26130b',
          cardBg: 'rgba(38, 19, 11, 0.62)',
          textPrimary: '#fff7ed',
          textSecondary: '#fed7aa',
          borderColor: 'rgba(255, 126, 95, 0.25)',
          accentGlow: 'rgba(255, 126, 95, 0.4)',
          heroGradient: ''
        },
        gold: {
          accentPrimary: '#ffd700',
          accentSecondary: '#f59e0b',
          pageBg: '#120e03',
          secondaryBg: '#231c07',
          cardBg: 'rgba(35, 28, 7, 0.62)',
          textPrimary: '#fefce8',
          textSecondary: '#fef08a',
          borderColor: 'rgba(255, 215, 0, 0.25)',
          accentGlow: 'rgba(255, 215, 0, 0.4)',
          heroGradient: ''
        },
        white: {
          accentPrimary: '#ff5500',
          accentSecondary: '#e63900',
          pageBg: '#f6f5f3',
          secondaryBg: '#eceae6',
          cardBg: 'rgba(255, 255, 255, 0.94)',
          textPrimary: '#0a0a0a',
          textSecondary: '#52525b',
          borderColor: 'rgba(10, 10, 10, 0.1)',
          accentGlow: 'rgba(255, 85, 0, 0.2)',
          heroGradient: 'radial-gradient(ellipse 95% 85% at 32% 18%, #ff5e00 0%, #e63900 42%, #7d1908 78%, #1d0905 100%)'
        }
      };

      el.querySelectorAll('.quick-palette-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const palKey = btn.dataset.palette;
          const pal = palettes[palKey];
          if (!pal) return;

          const theme = getTargetTheme();
          if (!theme.tokens) theme.tokens = {};
          if (!theme.colors) theme.colors = theme.tokens;

          Object.keys(pal).forEach(k => {
            theme.tokens[k] = pal[k];
            theme.colors[k] = pal[k];
          });

          theme.colors.bgPrimary = pal.pageBg;
          theme.colors.surfaceCard = pal.cardBg;
          theme.colors.glowColor = pal.accentGlow;

          setTargetTheme(theme);
          buildStudioView();
          showToast(`Applied ${btn.textContent.trim()} palette! 🎨`, 'success');
        });
      });

      function wireQuickPair(colorId, hexId, updateCallback) {
        const colEl = el.querySelector(`#${colorId}`);
        const hexEl = el.querySelector(`#${hexId}`);
        if (colEl && hexEl) {
          colEl.addEventListener('input', (e) => {
            hexEl.value = e.target.value;
            updateCallback(e.target.value);
          });
          hexEl.addEventListener('input', (e) => {
            if (e.target.value.length === 7 && e.target.value.startsWith('#')) {
              colEl.value = e.target.value;
            }
            updateCallback(e.target.value);
          });
        }
      }

      wireQuickPair('qcPrimary', 'qcPrimaryHex', (val) => {
        const theme = getTargetTheme();
        if (!theme.tokens) theme.tokens = {};
        if (!theme.colors) theme.colors = theme.tokens;
        theme.tokens.accentPrimary = val;
        theme.colors.accentPrimary = val;
        theme.tokens.buttonPrimaryBg = val;
        theme.colors.btnPrimaryBg = val;
        theme.tokens.accentGlow = val + '66';
        theme.colors.glowColor = val + '66';
        setTargetTheme(theme);
      });

      wireQuickPair('qcSecondary', 'qcSecondaryHex', (val) => {
        const theme = getTargetTheme();
        if (!theme.tokens) theme.tokens = {};
        if (!theme.colors) theme.colors = theme.tokens;
        theme.tokens.accentSecondary = val;
        theme.colors.accentSecondary = val;
        theme.tokens.gradientEnd = val;
        setTargetTheme(theme);
      });

      wireQuickPair('qcBg', 'qcBgHex', (val) => {
        const theme = getTargetTheme();
        if (!theme.tokens) theme.tokens = {};
        if (!theme.colors) theme.colors = theme.tokens;
        theme.tokens.pageBg = val;
        theme.colors.pageBg = val;
        theme.colors.bgPrimary = val;
        setTargetTheme(theme);
      });

      wireQuickPair('qcCard', 'qcCardHex', (val) => {
        const theme = getTargetTheme();
        if (!theme.tokens) theme.tokens = {};
        if (!theme.colors) theme.colors = theme.tokens;
        theme.tokens.cardBg = val;
        theme.colors.cardBg = val;
        theme.colors.surfaceCard = val;
        setTargetTheme(theme);
      });

      wireQuickPair('qcText', 'qcTextHex', (val) => {
        const theme = getTargetTheme();
        if (!theme.tokens) theme.tokens = {};
        if (!theme.colors) theme.colors = theme.tokens;
        theme.tokens.textPrimary = val;
        theme.colors.textPrimary = val;
        setTargetTheme(theme);
      });

      const quickSaveBtn = el.querySelector('#quickSaveColorBtn');
      if (quickSaveBtn) {
        quickSaveBtn.addEventListener('click', () => {
          store.saveSettings(settings);
          unsavedChanges = false;
          updateUnsavedIndicator();
          showToast('Theme colors saved locally! Click Publish to apply permanently 🚀', 'success');
        });
      }
    }

    /* ── Tab Renderers ── */
    function renderPresetsTab(currentTheme, starters, customs) {
      const darkStarters = starters.filter(st => !(window.ThemeSystem && window.ThemeSystem.isThemeLight && window.ThemeSystem.isThemeLight(st)));
      const lightStarters = starters.filter(st => (window.ThemeSystem && window.ThemeSystem.isThemeLight && window.ThemeSystem.isThemeLight(st)));

      let displayedList = starters;
      if (presetFilter === 'dark') displayedList = darkStarters;
      else if (presetFilter === 'light') displayedList = lightStarters;

      function renderGrid(list) {
        return `
          <div class="theme-presets-grid-pro">
            ${list.map(st => {
              const isLight = window.ThemeSystem && window.ThemeSystem.isThemeLight && window.ThemeSystem.isThemeLight(st);
              const prim = (st.preview && st.preview.primary) || (st.tokens && st.tokens.accentPrimary) || '#00f2fe';
              const sec = (st.preview && st.preview.secondary) || (st.tokens && st.tokens.accentSecondary) || '#4facfe';
              const bg = (st.preview && st.preview.bg) || (st.tokens && st.tokens.pageBg) || '#081226';
              const cardBg = isLight ? 'rgba(255, 255, 255, 0.68)' : 'rgba(13, 27, 56, 0.65)';
              const isActive = st.id === currentTheme.id;

              return `
                <div class="theme-preset-card-pro ${isActive ? 'active' : ''}" data-starter-id="${st.id}">
                  <div class="theme-card-banner" style="background:linear-gradient(135deg, ${prim} 0%, ${sec} 100%);">
                    <span class="theme-card-mode-badge">${isLight ? '☀️ Light' : '🌙 Dark'}</span>
                    ${isActive ? '<span class="theme-active-tag"><i data-lucide="check" style="width:12px;height:12px;"></i> Active</span>' : ''}
                  </div>
                  <div class="theme-card-mockup" style="background:${bg};">
                    <div class="theme-card-mockup-header" style="background:${isLight ? ('linear-gradient(135deg, ' + prim + ' 0%, ' + sec + ' 100%)') : 'rgba(0,0,0,0.5)'};">
                      <span class="mock-dot" style="background:${prim};"></span>
                      <span class="mock-bar"></span>
                    </div>
                    <div class="theme-card-mockup-body" style="background:${cardBg}; border:1px solid ${isLight ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.15)'};">
                      <div class="mock-line-title" style="background:${isLight ? '#0f172a' : '#ffffff'};"></div>
                      <div class="mock-line-sub" style="background:${isLight ? '#475569' : '#94a3b8'};"></div>
                      <div class="mock-btn" style="background:linear-gradient(135deg, ${prim} 0%, ${sec} 100%);"></div>
                    </div>
                  </div>
                  <div class="theme-card-footer">
                    <div class="theme-card-title-group">
                      <span class="theme-card-name">${st.name}</span>
                      <span class="theme-card-cat">${st.category || 'Theme'}</span>
                    </div>
                    ${isActive ? '<span class="theme-card-active-check"><i data-lucide="check-circle-2" style="width:14px;height:14px;"></i></span>' : '<span class="theme-card-click-apply">Apply</span>'}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;
      }

      return `
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:10px;">
            <div>
              <h4 style="font-size:0.95rem;margin:0 0 4px 0;color:var(--text-primary);display:flex;align-items:center;gap:6px;">
                <i data-lucide="palette" style="width:16px;height:16px;color:var(--accent-primary);"></i> Curated Theme Library (${starters.length})
              </h4>
              <p style="font-size:0.78rem;color:var(--text-muted);margin:0;">
                Click any theme to instantly apply it to your portfolio with real-time preview.
              </p>
            </div>
            
            <!-- Category Filter Chips -->
            <div class="theme-presets-filter-bar">
              <button type="button" class="theme-filter-chip ${presetFilter==='all'?'active':''}" data-filter="all">All (${starters.length})</button>
              <button type="button" class="theme-filter-chip ${presetFilter==='dark'?'active':''}" data-filter="dark">🌙 Dark (${darkStarters.length})</button>
              <button type="button" class="theme-filter-chip ${presetFilter==='light'?'active':''}" data-filter="light">☀️ Light (${lightStarters.length})</button>
            </div>
          </div>

          ${renderGrid(displayedList)}

          ${customs.length > 0 ? `
            <h4 style="font-size:0.9rem;margin:28px 0 12px 0;color:var(--text-primary);display:flex;align-items:center;gap:6px;">
              <i data-lucide="bookmark" style="width:16px;height:16px;color:var(--accent-secondary);"></i> Your Saved Custom Themes (${customs.length})
            </h4>
            <div class="theme-presets-grid-pro">
              ${customs.map(ct => `
                <div class="theme-preset-card-pro ${ct.id === currentTheme.id ? 'active' : ''}" data-custom-id="${ct.id}">
                  <div class="theme-card-banner" style="background:linear-gradient(135deg, ${ct.tokens.accentPrimary} 0%, ${ct.tokens.accentSecondary} 100%);">
                    <span class="theme-card-mode-badge">Custom</span>
                    ${ct.id === currentTheme.id ? '<span class="theme-active-tag">Active</span>' : ''}
                  </div>
                  <div class="theme-card-mockup" style="background:${ct.tokens.pageBg};">
                    <div class="theme-card-mockup-header" style="background:rgba(0,0,0,0.5);">
                      <span class="mock-dot" style="background:${ct.tokens.accentPrimary};"></span>
                      <span class="mock-bar"></span>
                    </div>
                    <div class="theme-card-mockup-body" style="background:${ct.tokens.cardBg || 'rgba(13,27,56,0.65)'}; border:1px solid rgba(255,255,255,0.15);">
                      <div class="mock-line-title" style="background:#fff;"></div>
                      <div class="mock-line-sub" style="background:#94a3b8;"></div>
                      <div class="mock-btn" style="background:linear-gradient(135deg, ${ct.tokens.accentPrimary} 0%, ${ct.tokens.accentSecondary} 100%);"></div>
                    </div>
                  </div>
                  <div class="theme-card-footer">
                    <div class="theme-card-title-group">
                      <span class="theme-card-name">${ct.name}</span>
                      <span class="theme-card-cat">Custom Theme</span>
                    </div>
                    <button class="item-btn delete" onclick="event.stopPropagation();window._delCustomTheme('${ct.id}')" title="Delete theme">
                      <i data-lucide="trash-2" style="width:12px;height:12px;"></i>
                    </button>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `;
    }

    function wirePresetsTab() {
      // Wire filter chips
      el.querySelectorAll('.theme-filter-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          presetFilter = btn.dataset.filter;
          buildStudioView();
        });
      });

      el.querySelectorAll('[data-starter-id]').forEach(card => {
        card.addEventListener('click', () => {
          const id = card.dataset.starterId;
          const starter = window.ThemeSystem.STARTER_THEMES.find(s => s.id === id);
          if (starter) {
            setTargetTheme(JSON.parse(JSON.stringify(starter)));
            buildStudioView();
            showToast(`Theme "${starter.name}" activated! 🎨`, 'success');
          }
        });
      });

      el.querySelectorAll('[data-custom-id]').forEach(card => {
        card.addEventListener('click', () => {
          const id = card.dataset.customId;
          const custom = (settings.customThemes || []).find(c => c.id === id);
          if (custom) {
            setTargetTheme(JSON.parse(JSON.stringify(custom)));
            buildStudioView();
            showToast(`Custom theme "${custom.name}" activated! 🎨`, 'success');
          }
        });
      });

      window._delCustomTheme = (id) => {
        if (!confirm('Delete this saved custom theme?')) return;
        window.ThemeSystem.deleteCustomTheme(settings, id);
        showToast('Custom theme deleted', 'info');
        buildStudioView();
      };
    }

    function renderColorsTab(theme) {
      const t = theme.tokens;
      const groups = [
        {
          title: 'Backgrounds & Frosted Surfaces',
          items: [
            { key: 'pageBg', label: 'Main Background' },
            { key: 'bgSecondary', label: 'Secondary Background' },
            { key: 'cardBg', label: 'Frosted Card Surface' },
            { key: 'modalBg', label: 'Modal / Dialog Acrylic' }
          ]
        },
        {
          title: 'Accents & Neon Glow',
          items: [
            { key: 'accentPrimary', label: 'Primary Accent' },
            { key: 'accentSecondary', label: 'Secondary Accent' },
            { key: 'gradientStart', label: 'Gradient Start' },
            { key: 'gradientEnd', label: 'Gradient End' },
            { key: 'accentGlow', label: 'Neon Glow Color' }
          ]
        },
        {
          title: 'Typography & Text Colors',
          items: [
            { key: 'textPrimary', label: 'Headings & Titles' },
            { key: 'textSecondary', label: 'Body Text' },
            { key: 'textMuted', label: 'Muted Text' },
            { key: 'linkColor', label: 'Links & Active Icons' }
          ]
        },
        {
          title: 'Buttons & Controls',
          items: [
            { key: 'buttonPrimaryBg', label: 'Primary Button BG' },
            { key: 'buttonPrimaryText', label: 'Primary Button Text' },
            { key: 'buttonHover', label: 'Button Hover BG' },
            { key: 'buttonSecondaryBg', label: 'Secondary Button BG' },
            { key: 'buttonSecondaryText', label: 'Secondary Button Text' }
          ]
        },
        {
          title: 'Navigation & Borders',
          items: [
            { key: 'navBg', label: 'Navigation Bar BG' },
            { key: 'sidebarBg', label: 'Sidebar BG' },
            { key: 'navActive', label: 'Active Nav Link' },
            { key: 'borderColor', label: 'Borders & Dividers' },
            { key: 'shadowColor', label: 'Drop Shadow Color' }
          ]
        }
      ];

      return `
        <div>
          <p style="font-size:0.8rem;color:var(--text-muted);margin-bottom:20px;">
            Customize every single color property with live preview. Changes broadcast to the live preview frame instantly.
          </p>

          ${groups.map(g => `
            <div style="margin-bottom:22px;">
              <h5 style="font-size:0.82rem;font-weight:700;color:var(--accent-primary);text-transform:uppercase;letter-spacing:1px;margin-bottom:10px;">
                ${g.title}
              </h5>
              <div class="color-picker-grid">
                ${g.items.map(item => {
                  let val = t[item.key] || '#ffffff';
                  let hexVal = val;
                  if (val.startsWith('rgba') || val.startsWith('rgb')) {
                    hexVal = extractHexColor(val);
                  }
                  return `
                    <div class="color-picker-item">
                      <span class="color-picker-label">${item.label}</span>
                      <div class="color-input-combo">
                        <input type="color" data-color-key="${item.key}" value="${hexVal.length===7?hexVal:'#00f2fe'}">
                        <input type="text" data-hex-key="${item.key}" value="${esc(val)}">
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    function wireColorsTab() {
      el.querySelectorAll('[data-color-key]').forEach(picker => {
        picker.addEventListener('input', (e) => {
          const key = picker.dataset.colorKey;
          const hexInput = el.querySelector(`[data-hex-key="${key}"]`);
          if (hexInput) hexInput.value = e.target.value;
          updateToken(key, e.target.value);
        });
      });

      el.querySelectorAll('[data-hex-key]').forEach(hexInput => {
        hexInput.addEventListener('input', (e) => {
          const key = hexInput.dataset.hexKey;
          const picker = el.querySelector(`[data-color-key="${key}"]`);
          if (picker && e.target.value.length === 7 && e.target.value.startsWith('#')) {
            picker.value = e.target.value;
          }
          updateToken(key, e.target.value);
        });
      });

      function updateToken(key, val) {
        const theme = getTargetTheme();
        if (!theme.tokens) theme.tokens = {};
        if (!theme.colors) theme.colors = theme.tokens;
        theme.tokens[key] = val;
        theme.colors[key] = val;
        // Keep aliases synchronized
        if (key === 'pageBg') theme.colors.pageBg = val;
        if (key === 'bgSecondary') theme.colors.secondaryBg = val;
        if (key === 'secondaryBg') theme.colors.bgSecondary = val;
        if (key === 'buttonPrimaryBg') theme.colors.btnPrimaryBg = val;
        if (key === 'btnPrimaryBg') theme.colors.buttonPrimaryBg = val;
        if (key === 'accentGlow') theme.colors.glowColor = val;
        if (key === 'glowColor') theme.colors.accentGlow = val;
        setTargetTheme(theme);
      }
    }

    function renderTypographyTab(theme) {
      const f = theme.typography || {};
      const fonts = ['Plus Jakarta Sans', 'Inter', 'Outfit', 'Space Grotesk', 'JetBrains Mono', 'Roboto', 'system-ui'];
      const currentFont = f.fontFamily || 'Plus Jakarta Sans';

      return `
        <div class="studio-tab-pane">
          <div style="background:rgba(255,255,255,0.02);border:1px solid var(--glass-border);border-radius:12px;padding:16px 20px;margin-bottom:20px;">
            <h5 style="margin:0 0 6px 0;font-size:0.95rem;font-weight:700;color:var(--text-primary);display:flex;align-items:center;gap:8px;">
              <i data-lucide="type" style="width:18px;height:18px;color:var(--accent-primary);"></i>
              Typography & Font Stack
            </h5>
            <p style="margin:0;font-size:0.8rem;color:var(--text-muted);line-height:1.5;">
              Choose curated Google typography and configure harmonious scale across headings, body copy, and UI components.
            </p>
          </div>

          <!-- Font Family Selector & Specimen Preview -->
          <div class="form-group" style="margin-bottom:20px;">
            <label style="font-size:0.82rem;font-weight:700;color:var(--text-secondary);text-transform:uppercase;letter-spacing:0.8px;display:block;margin-bottom:8px;">
              Primary Font Family
            </label>
            <select id="studioFontFamily" style="width:100%;padding:10px 14px;background:rgba(0,0,0,0.3);border:1px solid var(--glass-border);border-radius:8px;color:var(--text-primary);font-size:0.9rem;font-weight:600;">
              ${fonts.map(font => `<option value="${font}" ${currentFont === font ? 'selected' : ''}>${font} — Modern Sans & Tech</option>`).join('')}
            </select>
          </div>

          <!-- Live Font Specimen Card -->
          <div class="font-specimen-card" id="studioFontSpecimen" style="font-family:'${currentFont}', sans-serif;background:rgba(255,255,255,0.03);border:1px solid var(--glass-border);border-radius:12px;padding:20px;margin-bottom:24px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;border-bottom:1px solid rgba(255,255,255,0.06);padding-bottom:8px;">
              <span style="font-size:0.72rem;font-weight:700;color:var(--accent-primary);text-transform:uppercase;letter-spacing:1px;">Active Specimen Preview</span>
              <span id="specimenFontName" style="font-size:0.75rem;color:var(--text-muted);font-family:var(--font-mono);">${currentFont}</span>
            </div>
            <h3 style="margin:0 0 8px 0;font-size:1.4rem;font-weight:800;color:var(--text-primary);letter-spacing:-0.5px;">
              ${esc((draft.profile && draft.profile.name) || 'Your Portfolio Name')}
            </h3>
            <p style="margin:0 0 12px 0;font-size:0.95rem;font-weight:600;color:var(--accent-primary);">
              ${esc((draft.profile && draft.profile.title) || 'Your Role / Headline')}
            </p>
            <p style="margin:0 0 14px 0;font-size:0.85rem;color:var(--text-secondary);line-height:1.6;">
              The quick brown fox jumps over the lazy dog — live typography and hierarchy specimen for your editorial portfolio.
            </p>
            <div style="font-size:0.8rem;color:var(--text-muted);background:rgba(0,0,0,0.25);padding:8px 12px;border-radius:6px;font-family:var(--font-mono);">
              0123456789 • ABCDEFGHIJKLMNOPQRSTUVWXYZ • abcdefghijklmnopqrstuvwxyz
            </div>
          </div>

          <!-- Font Scaling & Layout Sliders -->
          <h5 style="font-size:0.82rem;font-weight:700;color:var(--accent-secondary);text-transform:uppercase;letter-spacing:1px;margin:24px 0 12px 0;">
            Scale & Layout Dimensions
          </h5>
          <div class="form-row">
            <div class="form-group">
              <label>Base Font Size: <span id="studioFontSizeVal">${f.baseSize || '15px'}</span></label>
              <input type="range" id="studioFontSize" min="13" max="20" value="${parseInt(f.baseSize) || 15}">
            </div>
            <div class="form-group">
              <label>Section Vertical Spacing: <span id="studioSpacingVal">${settings.sectionSpacing || 100}px</span></label>
              <input type="range" id="studioSpacing" min="40" max="160" value="${settings.sectionSpacing || 100}">
            </div>
          </div>
        </div>
      `;
    }

    function wireTypographyTab() {
      const fontSelect = el.querySelector('#studioFontFamily');
      const specimen = el.querySelector('#studioFontSpecimen');
      const specimenName = el.querySelector('#specimenFontName');

      if (fontSelect) {
        fontSelect.addEventListener('change', (e) => {
          const val = e.target.value;
          const theme = getTargetTheme();
          if (!theme.typography) theme.typography = {};
          theme.typography.fontFamily = val;
          if (specimen) specimen.style.fontFamily = `'${val}', sans-serif`;
          if (specimenName) specimenName.textContent = val;
          setTargetTheme(theme);
        });
      }

      function wireSlider(id, unit, callback) {
        const slider = el.querySelector(`#${id}`);
        const valEl = el.querySelector(`#${id}Val`);
        if (slider) {
          slider.addEventListener('input', (e) => {
            const val = e.target.value + unit;
            if (valEl) valEl.textContent = val;
            callback(e.target.value);
          });
        }
      }

      wireSlider('studioFontSize', 'px', (v) => {
        const theme = getTargetTheme();
        if (!theme.typography) theme.typography = {};
        theme.typography.baseSize = v + 'px';
        setTargetTheme(theme);
      });

      wireSlider('studioSpacing', 'px', (v) => {
        settings.sectionSpacing = parseInt(v);
        unsavedChanges = true;
        updateStudioPreview();
      });
    }

    function renderEffectsTab(theme) {
      const eff = theme.effects || {};
      const cardRadius = eff.cardBorderRadius || '16px';
      const btnRadius = eff.buttonBorderRadius || '12px';
      const blurVal = eff.glassBlur || '20px';
      const opacityVal = eff.glassOpacity !== undefined ? eff.glassOpacity : 0.08;
      const glowVal = eff.glowIntensity !== undefined ? eff.glowIntensity : 0.5;

      return `
        <div class="studio-tab-pane">
          <div style="background:rgba(255,255,255,0.02);border:1px solid var(--glass-border);border-radius:12px;padding:16px 20px;margin-bottom:20px;">
            <h5 style="margin:0 0 6px 0;font-size:0.95rem;font-weight:700;color:var(--text-primary);display:flex;align-items:center;gap:8px;">
              <i data-lucide="sparkle" style="width:18px;height:18px;color:var(--accent-secondary);"></i>
              Geometry, Glassmorphism & Cyber Glow
            </h5>
            <p style="margin:0;font-size:0.8rem;color:var(--text-muted);line-height:1.5;">
              Control physical curvatures, backdrop blur diffusion, glass surface opacity, and luminous glow intensity across your portfolio.
            </p>
          </div>

          <!-- Live Interactive Geometry & Glass Preview Specimen -->
          <div class="effects-specimen-wrapper" style="margin-bottom:24px;position:relative;padding:30px;background:radial-gradient(circle at 50% 50%, rgba(255,85,0,0.16) 0%, rgba(10,10,10,0.96) 100%);border:1px solid var(--glass-border);border-radius:14px;overflow:hidden;text-align:center;">
            <div id="effectsSpecimenCard" style="display:inline-block;text-align:left;max-width:380px;width:100%;background:rgba(20,20,22,${opacityVal});backdrop-filter:blur(${blurVal});-webkit-backdrop-filter:blur(${blurVal});border:1px solid rgba(255,85,0,0.35);border-radius:${cardRadius};padding:20px;box-shadow:0 8px 32px rgba(0,0,0,0.45), 0 0 ${parseInt(glowVal*30)}px rgba(255,85,0,${glowVal*0.45});transition:all 0.15s ease;">
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
                <span style="width:12px;height:12px;border-radius:50%;background:var(--accent-primary);display:inline-block;box-shadow:0 0 10px var(--accent-primary);"></span>
                <strong style="color:var(--text-primary);font-size:0.9rem;">Interactive Editorial Card</strong>
              </div>
              <p style="margin:0 0 16px 0;font-size:0.8rem;color:var(--text-secondary);line-height:1.5;">
                This specimen dynamically reflects your active card border radius, backdrop blur, opacity, and button curvature in real-time.
              </p>
              <div style="display:flex;gap:10px;align-items:center;">
                <button type="button" id="effectsSpecimenBtn" class="btn btn-primary btn-sm" style="border-radius:${btnRadius};box-shadow:0 0 ${parseInt(glowVal*20)}px rgba(255,85,0,${glowVal*0.5});">
                  <i data-lucide="sparkles" style="width:12px;height:12px;margin-right:4px;"></i> Live Button
                </button>
                <span style="font-size:0.75rem;color:var(--text-muted);font-family:var(--font-mono);">Radius: ${btnRadius}</span>
              </div>
            </div>
          </div>

          <h5 style="font-size:0.82rem;font-weight:700;color:var(--accent-primary);text-transform:uppercase;letter-spacing:1px;margin:0 0 12px 0;">
            Card & Button Geometry
          </h5>
          <div class="form-row">
            <div class="form-group">
              <label>Card Border Radius: <span id="studioCardRadiusVal">${cardRadius}</span></label>
              <input type="range" id="studioCardRadius" min="0" max="32" value="${parseInt(cardRadius) || 16}">
            </div>
            <div class="form-group">
              <label>Button Border Radius: <span id="studioBtnRadiusVal">${btnRadius}</span></label>
              <input type="range" id="studioBtnRadius" min="0" max="32" value="${parseInt(btnRadius) || 12}">
            </div>
          </div>

          <h5 style="font-size:0.82rem;font-weight:700;color:var(--accent-secondary);text-transform:uppercase;letter-spacing:1px;margin:24px 0 12px 0;">
            Glassmorphism & Glow Diffusion
          </h5>
          <div class="form-row">
            <div class="form-group">
              <label>Glassmorphism Blur: <span id="studioBlurVal">${blurVal}</span></label>
              <input type="range" id="studioBlur" min="0" max="40" value="${parseInt(blurVal) || 20}">
            </div>
            <div class="form-group">
              <label>Glass Opacity: <span id="studioGlassOpacityVal">${opacityVal}</span></label>
              <input type="range" id="studioGlassOpacity" min="0" max="0.35" step="0.01" value="${opacityVal}">
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>Cyber Glow Intensity: <span id="studioGlowVal">${glowVal}</span></label>
              <input type="range" id="studioGlow" min="0" max="1" step="0.05" value="${glowVal}">
            </div>
          </div>
        </div>
      `;
    }

    function wireEffectsTab() {
      const cardEl = el.querySelector('#effectsSpecimenCard');
      const btnEl = el.querySelector('#effectsSpecimenBtn');

      function wireSlider(id, unit, callback) {
        const slider = el.querySelector(`#${id}`);
        const valEl = el.querySelector(`#${id}Val`);
        if (slider) {
          slider.addEventListener('input', (e) => {
            const val = e.target.value + unit;
            if (valEl) valEl.textContent = val;
            callback(e.target.value);
          });
        }
      }

      wireSlider('studioCardRadius', 'px', (v) => {
        const theme = getTargetTheme();
        if (!theme.effects) theme.effects = {};
        theme.effects.cardBorderRadius = v + 'px';
        if (cardEl) cardEl.style.borderRadius = v + 'px';
        setTargetTheme(theme);
      });

      wireSlider('studioBtnRadius', 'px', (v) => {
        const theme = getTargetTheme();
        if (!theme.effects) theme.effects = {};
        theme.effects.buttonBorderRadius = v + 'px';
        if (btnEl) btnEl.style.borderRadius = v + 'px';
        setTargetTheme(theme);
      });

      wireSlider('studioBlur', 'px', (v) => {
        const theme = getTargetTheme();
        if (!theme.effects) theme.effects = {};
        theme.effects.glassBlur = v + 'px';
        if (cardEl) {
          cardEl.style.backdropFilter = `blur(${v}px)`;
          cardEl.style.webkitBackdropFilter = `blur(${v}px)`;
        }
        setTargetTheme(theme);
      });

      wireSlider('studioGlassOpacity', '', (v) => {
        const theme = getTargetTheme();
        if (!theme.effects) theme.effects = {};
        theme.effects.glassOpacity = parseFloat(v);
        settings.glassOpacity = parseFloat(v);
        if (cardEl) cardEl.style.background = `rgba(13,27,56,${v})`;
        setTargetTheme(theme);
      });

      wireSlider('studioGlow', '', (v) => {
        const theme = getTargetTheme();
        if (!theme.effects) theme.effects = {};
        theme.effects.glowIntensity = parseFloat(v);
        if (cardEl) {
          cardEl.style.boxShadow = `0 8px 32px rgba(0,0,0,0.4), 0 0 ${parseInt(v*30)}px rgba(0,242,254,${v*0.5})`;
        }
        setTargetTheme(theme);
      });
    }

    function renderBackgroundsTab(backgrounds) {
      if (!settings.backgrounds) settings.backgrounds = {};
      const heroBg = settings.backgrounds.hero || { 
        type: 'default', 
        url: '', 
        poster: '', 
        overlay: true, 
        overlayColor: '#000000', 
        overlayOpacity: 0.65, 
        blur: 0, 
        fit: 'cover' 
      };

      const heroType = heroBg.type || 'default';
      const hasBgImage = heroType === 'image' && !!heroBg.url;
      const hasBgVideo = heroType === 'video' && !!heroBg.url;

      return `
        <div class="hero-bg-studio-container">
          <div style="background:rgba(255,85,0,0.06);border:1px solid rgba(255,85,0,0.28);border-radius:12px;padding:16px 20px;margin-bottom:20px;">
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
              <span style="font-size:1.4rem;">🎬</span>
              <h3 style="margin:0;font-size:1.05rem;font-weight:700;color:var(--text-primary);">Hero Top Background Studio (Starting My Detail)</h3>
            </div>
            <p style="font-size:0.83rem;color:var(--text-secondary);line-height:1.5;margin:0;">
              Add a high-definition background image or video <strong>only to the top of your portfolio (Hero section)</strong> where your profile photo, name, and introduction appear. All subsequent sections (About, Skills, Projects, Experience, Certificates, Contact) automatically maintain clean, high-performance, theme-matched surfaces.
            </p>
          </div>

          <!-- Section Panel for Hero -->
          <div class="section-bg-panel" style="border:1px solid var(--glass-border);border-radius:12px;padding:20px;background:var(--card-bg);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:10px;">
              <div>
                <span style="font-weight:700;font-size:0.95rem;color:var(--text-primary);display:block;">Hero Background Type</span>
                <span style="font-size:0.78rem;color:var(--text-muted);">Choose how the top of your portfolio looks</span>
              </div>
              <div class="bg-type-pills" style="margin:0;">
                <button type="button" class="bg-type-pill ${heroType==='default'?'active':''}" data-hero-type="default">
                  <i data-lucide="sparkles" style="width:13px;height:13px;vertical-align:-2px;margin-right:4px;"></i> Theme Default
                </button>
                <button type="button" class="bg-type-pill ${heroType==='image'?'active':''}" data-hero-type="image">
                  <i data-lucide="image" style="width:13px;height:13px;vertical-align:-2px;margin-right:4px;"></i> Background Image
                </button>
                <button type="button" class="bg-type-pill ${heroType==='video'?'active':''}" data-hero-type="video">
                  <i data-lucide="video" style="width:13px;height:13px;vertical-align:-2px;margin-right:4px;"></i> Background Video
                </button>
                <button type="button" class="bg-type-pill ${heroType==='color'?'active':''}" data-hero-type="color">
                  <i data-lucide="palette" style="width:13px;height:13px;vertical-align:-2px;margin-right:4px;"></i> Solid Color
                </button>
              </div>
            </div>

            <!-- Default info -->
            ${heroType === 'default' ? `
              <div style="padding:24px;border:1px dashed rgba(255,255,255,0.12);border-radius:10px;text-align:center;background:rgba(255,255,255,0.02);margin-top:12px;">
                <i data-lucide="layers" style="width:36px;height:36px;color:var(--accent-primary);margin-bottom:8px;"></i>
                <p style="font-size:0.88rem;color:var(--text-primary);font-weight:600;margin-bottom:4px;">Default Theme Ambient Active</p>
                <p style="font-size:0.8rem;color:var(--text-muted);margin:0;">The top Hero section currently renders the ambient radiant mesh gradient from your active color palette.</p>
              </div>
            ` : ''}

            <!-- Solid Color Controls -->
            ${heroType === 'color' ? `
              <div class="form-group" style="margin-top:16px;">
                <label>Hero Top Background Color</label>
                <div class="color-input-combo">
                  <input type="color" id="heroBgColor" value="${heroBg.color||'#0a0a0a'}">
                  <input type="text" id="heroBgColorHex" value="${heroBg.color||'#0a0a0a'}">
                </div>
              </div>
            ` : ''}

            <!-- Image Background Controls -->
            ${heroType === 'image' ? `
              <div style="margin-top:16px;">
                <div id="heroBgImagePickerMount"></div>
                <div class="form-row" style="margin-top:14px;">
                  <div class="form-group">
                    <label>Image Fit & Position</label>
                    <select id="heroBgFit">
                      <option value="cover" ${heroBg.fit==='cover'?'selected':''}>Cover (Fill entire top hero)</option>
                      <option value="contain" ${heroBg.fit==='contain'?'selected':''}>Contain (Scale to fit)</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label>Background Blur: <span id="heroBgBlurVal">${heroBg.blur||0}px</span></label>
                    <input type="range" id="heroBgBlur" min="0" max="30" value="${heroBg.blur||0}">
                  </div>
                </div>
              </div>
            ` : ''}

            <!-- Video Background Controls -->
            ${heroType === 'video' ? `
              <div style="margin-top:16px;">
                <div id="heroBgVideoPickerMount"></div>
                <div style="margin-top:14px;" id="heroBgPosterPickerMount"></div>
                
                <div class="form-row" style="margin-top:14px;">
                  <div class="form-group">
                    <label>Video Blur: <span id="heroBgVidBlurVal">${heroBg.blur||0}px</span></label>
                    <input type="range" id="heroBgVidBlur" min="0" max="30" value="${heroBg.blur||0}">
                  </div>
                  <div class="form-group" style="display:flex;align-items:center;padding-top:20px;">
                    <span style="font-size:0.75rem;color:var(--accent-primary);"><i data-lucide="info" style="width:13px;height:13px;vertical-align:-2px;margin-right:4px;"></i> Automatically loops, autoplays muted, & plays inline for 100% mobile browser compatibility.</span>
                  </div>
                </div>
              </div>
            ` : ''}

            <!-- Translucent Dark Overlay Controls (For Image & Video) -->
            ${(heroType === 'image' || heroType === 'video') ? `
              <div style="background:rgba(0,0,0,0.3);border:1px solid var(--glass-border);border-radius:10px;padding:16px;margin-top:16px;">
                <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;">
                  <input type="checkbox" id="heroBgOverlayToggle" ${heroBg.overlay!==false?'checked':''}>
                  <label for="heroBgOverlayToggle" style="margin:0;font-weight:700;font-size:0.85rem;color:var(--text-primary);cursor:pointer;">
                    Enable Dark Translucent Overlay (Recommended for crystal-clear text readability)
                  </label>
                </div>

                <div class="form-row">
                  <div class="form-group">
                    <label>Overlay Color</label>
                    <div class="color-input-combo">
                      <input type="color" id="heroBgOverlayColor" value="${heroBg.overlayColor||'#000000'}">
                      <input type="text" id="heroBgOverlayColorHex" value="${heroBg.overlayColor||'#000000'}">
                    </div>
                  </div>
                  <div class="form-group">
                    <label>Overlay Opacity: <span id="heroBgOpacityVal">${Math.round((heroBg.overlayOpacity!==undefined?heroBg.overlayOpacity:0.65)*100)}%</span></label>
                    <input type="range" id="heroBgOverlayOpacity" min="0" max="1" step="0.05" value="${heroBg.overlayOpacity!==undefined?heroBg.overlayOpacity:0.65}">
                  </div>
                </div>
              </div>
            ` : ''}

            <!-- Live Hero Section Mini Preview -->
            <div style="margin-top:24px;padding-top:16px;border-top:1px solid rgba(255,255,255,0.08);">
              <label style="font-size:0.75rem;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;color:var(--text-secondary);display:block;margin-bottom:10px;">
                Top Hero Mini Live Preview
              </label>
              
              <div style="position:relative;height:180px;border-radius:16px;overflow:hidden;border:1px solid var(--glass-border);background:radial-gradient(ellipse 95% 85% at 32% 18%, #ff5e00 0%, #e63900 38%, #6d1407 74%, #120604 100%);display:flex;align-items:center;justify-content:center;text-align:center;padding:20px;">
                ${hasBgVideo ? `
                  <video src="${resolveMediaUrl(heroBg.url)}" autoplay loop muted playsinline style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;z-index:1;${heroBg.blur ? `filter:blur(${heroBg.blur}px);` : ''}"></video>
                ` : (hasBgImage ? `
                  <div style="position:absolute;top:0;left:0;width:100%;height:100%;background-image:url('${resolveMediaUrl(heroBg.url)}');background-size:${heroBg.fit||'cover'};background-position:center;z-index:1;${heroBg.blur ? `filter:blur(${heroBg.blur}px);transform:scale(1.05);` : ''}"></div>
                ` : '')}

                ${(hasBgVideo || hasBgImage) && heroBg.overlay !== false ? `
                  <div style="position:absolute;top:0;left:0;width:100%;height:100%;background-color:${heroBg.overlayColor||'#000000'};opacity:${heroBg.overlayOpacity!==undefined?heroBg.overlayOpacity:0.65};z-index:2;"></div>
                ` : ''}

                <div style="position:relative;z-index:3;max-width:400px;">
                  ${draft.profile.profileImage ? `
                    <div style="width:48px;height:48px;border-radius:50%;border:2px solid #ffffff;overflow:hidden;margin:0 auto 8px;background:rgba(0,0,0,0.4);">
                      <img src="${resolveMediaUrl(draft.profile.profileImage)}" alt="Avatar" style="width:100%;height:100%;object-fit:cover;" onerror="this.onerror=null;this.src='${window.MediaManager ? window.MediaManager.getFallbackImage('Avatar') : ''}';">
                    </div>
                  ` : ''}
                  <h4 style="margin:0 0 4px;font-size:1.1rem;font-weight:800;color:#fff;">${esc(draft.profile.name || 'Portfolio Preview')}</h4>
                  <p style="margin:0;font-size:0.75rem;color:var(--accent-primary);font-weight:600;">${esc(draft.profile.title || 'Hero Background Preview')}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    function wireBackgroundsTab() {
      if (!settings.backgrounds) settings.backgrounds = {};
      if (!settings.backgrounds.hero) {
        settings.backgrounds.hero = { 
          type: 'default', 
          url: '', 
          poster: '', 
          overlay: true, 
          overlayColor: '#000000', 
          overlayOpacity: 0.65, 
          blur: 0, 
          fit: 'cover' 
        };
      }
      const hero = settings.backgrounds.hero;

      // Ensure other sections don't have clashing background configs
      ['about','skills','projects','experience','certificates','resume','contact'].forEach(s => {
        if (!settings.backgrounds[s]) settings.backgrounds[s] = { type: 'default' };
      });

      // Hero Type Pills
      el.querySelectorAll('[data-hero-type]').forEach(btn => {
        btn.addEventListener('click', () => {
          hero.type = btn.dataset.heroType;
          unsavedChanges = true;
          updateUnsavedIndicator();
          updateStudioPreview();
          buildStudioView();
        });
      });

      // Mount image picker
      if (hero.type === 'image' && window.MediaManager) {
        const mount = el.querySelector('#heroBgImagePickerMount');
        if (mount) {
          const picker = window.MediaManager.createMediaPicker({
            label: 'Hero Top Background Image',
            type: 'image',
            value: hero.url || hero.imageUrl || '',
            placeholder: 'Upload hero background image or pick from library',
            onChange: (url) => {
              hero.url = url;
              hero.imageUrl = url;
              unsavedChanges = true;
              updateUnsavedIndicator();
              updateStudioPreview();
              buildStudioView();
            }
          });
          mount.innerHTML = '';
          mount.appendChild(picker);
        }

        const fitSelect = el.querySelector('#heroBgFit');
        if (fitSelect) {
          fitSelect.addEventListener('change', (e) => {
            hero.fit = e.target.value;
            unsavedChanges = true;
            updateUnsavedIndicator();
            updateStudioPreview();
          });
        }

        const blurInput = el.querySelector('#heroBgBlur');
        if (blurInput) {
          blurInput.addEventListener('input', (e) => {
            hero.blur = parseInt(e.target.value) || 0;
            const valEl = el.querySelector('#heroBgBlurVal');
            if (valEl) valEl.textContent = `${hero.blur}px`;
            unsavedChanges = true;
            updateUnsavedIndicator();
            updateStudioPreview();
          });
        }
      }

      // Mount video picker
      if (hero.type === 'video' && window.MediaManager) {
        const vidMount = el.querySelector('#heroBgVideoPickerMount');
        if (vidMount) {
          const vidPicker = window.MediaManager.createMediaPicker({
            label: 'Hero Top Background Video (MP4 / WebM)',
            type: 'video',
            value: hero.url || hero.videoUrl || '',
            placeholder: 'Upload hero video or pick from library',
            onChange: (url) => {
              hero.url = url;
              hero.videoUrl = url;
              unsavedChanges = true;
              updateUnsavedIndicator();
              updateStudioPreview();
              buildStudioView();
            }
          });
          vidMount.innerHTML = '';
          vidMount.appendChild(vidPicker);
        }

        const postMount = el.querySelector('#heroBgPosterPickerMount');
        if (postMount) {
          const postPicker = window.MediaManager.createMediaPicker({
            label: 'Video Poster / Static Thumbnail Image (Optional)',
            type: 'image',
            value: hero.poster || hero.videoPoster || '',
            placeholder: 'Upload optional poster image for fast mobile render',
            onChange: (url) => {
              hero.poster = url;
              hero.videoPoster = url;
              unsavedChanges = true;
              updateUnsavedIndicator();
              updateStudioPreview();
            }
          });
          postMount.innerHTML = '';
          postMount.appendChild(postPicker);
        }

        const vidBlurInput = el.querySelector('#heroBgVidBlur');
        if (vidBlurInput) {
          vidBlurInput.addEventListener('input', (e) => {
            hero.blur = parseInt(e.target.value) || 0;
            const valEl = el.querySelector('#heroBgVidBlurVal');
            if (valEl) valEl.textContent = `${hero.blur}px`;
            unsavedChanges = true;
            updateUnsavedIndicator();
            updateStudioPreview();
          });
        }
      }

      // Solid color inputs
      const colInput = el.querySelector('#heroBgColor');
      const hexInput = el.querySelector('#heroBgColorHex');
      if (colInput) {
        colInput.addEventListener('input', (e) => {
          hero.color = e.target.value;
          if (hexInput) hexInput.value = e.target.value;
          unsavedChanges = true;
          updateUnsavedIndicator();
          updateStudioPreview();
        });
      }
      if (hexInput) {
        hexInput.addEventListener('input', (e) => {
          hero.color = e.target.value;
          if (colInput) colInput.value = e.target.value;
          unsavedChanges = true;
          updateUnsavedIndicator();
          updateStudioPreview();
        });
      }

      // Overlay controls
      const overlayCheck = el.querySelector('#heroBgOverlayToggle');
      if (overlayCheck) {
        overlayCheck.addEventListener('change', (e) => {
          hero.overlay = e.target.checked;
          unsavedChanges = true;
          updateUnsavedIndicator();
          updateStudioPreview();
        });
      }

      const overlayCol = el.querySelector('#heroBgOverlayColor');
      const overlayColHex = el.querySelector('#heroBgOverlayColorHex');
      if (overlayCol) {
        overlayCol.addEventListener('input', (e) => {
          hero.overlayColor = e.target.value;
          if (overlayColHex) overlayColHex.value = e.target.value;
          unsavedChanges = true;
          updateUnsavedIndicator();
          updateStudioPreview();
        });
      }

      const overlayOp = el.querySelector('#heroBgOverlayOpacity');
      if (overlayOp) {
        overlayOp.addEventListener('input', (e) => {
          hero.overlayOpacity = parseFloat(e.target.value);
          const valEl = el.querySelector('#heroBgOpacityVal');
          if (valEl) valEl.textContent = `${Math.round(hero.overlayOpacity * 100)}%`;
          unsavedChanges = true;
          updateUnsavedIndicator();
          updateStudioPreview();
        });
      }
    }

    // Live Iframe Updater
    function updateStudioPreview() {
      const iframe = el.querySelector('#studioPreviewIframe');
      if (!iframe || !iframe.contentDocument) return;

      try {
        const theme = getTargetTheme();
        const doc = iframe.contentDocument;

        // Apply theme tokens
        window.ThemeSystem.applyThemeToDocument(theme, doc, targetScope === 'public' ? 'public' : 'admin');

        // Apply custom backgrounds if previewing public site
        if (targetScope === 'public' && settings.backgrounds) {
          Object.keys(settings.backgrounds).forEach(sec => {
            window.ThemeSystem.applySectionBackground(sec, settings.backgrounds[sec], doc);
          });
        }
      } catch (err) {
        console.warn('Preview update error:', err);
      }
    }

    buildStudioView();
  }

  /* ── Settings (with Auth Management) ────────────────────────── */
  function renderSettings(el) {
    // Get current user info asynchronously
    store.getUser().then(user => {
      const userEmail = user ? user.email : 'Unknown';
      const userName = user ? (user.user_metadata?.name || user.email) : 'Admin';

      el.innerHTML = `
        <div class="glass-card editor-section">
          <div class="editor-section-title"><i data-lucide="shield"></i> Authentication</div>
          <div class="auth-info-card">
            <div class="auth-info-row">
              <span class="auth-info-label"><i data-lucide="mail" style="width:16px;height:16px;vertical-align:-3px;"></i> Email</span>
              <span class="auth-info-value">${esc(userEmail)}</span>
            </div>
            <div class="auth-info-row">
              <span class="auth-info-label"><i data-lucide="user" style="width:16px;height:16px;vertical-align:-3px;"></i> Account</span>
              <span class="auth-info-value">${esc(userName)}</span>
            </div>
            <div class="auth-info-row">
              <span class="auth-info-label"><i data-lucide="shield-check" style="width:16px;height:16px;vertical-align:-3px;"></i> Provider</span>
              <span class="auth-info-value">Supabase Auth (Email/Password)</span>
            </div>
          </div>
        </div>

        <div class="glass-card editor-section" style="margin-top:20px;">
          <div class="editor-section-title"><i data-lucide="key"></i> Change Password</div>
          <div class="form-group">
            <label>New Password</label>
            <input type="password" id="newPassword" placeholder="Enter new password (min 6 characters)" autocomplete="new-password">
          </div>
          <div class="form-group">
            <label>Confirm New Password</label>
            <input type="password" id="confirmPassword" placeholder="Confirm new password" autocomplete="new-password">
          </div>
          <div class="settings-password-error" id="passwordError" style="color:#ff4444;font-size:0.85rem;margin-bottom:8px;"></div>
          <div class="form-actions">
            <button class="btn btn-primary" id="changePasswordBtn" onclick="window._changePassword()">
              <i data-lucide="key" class="btn-icon"></i> Update Password
            </button>
          </div>
        </div>

        <div class="glass-card editor-section" style="margin-top:20px;">
          <div class="editor-section-title"><i data-lucide="database"></i> Data Management</div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn btn-secondary btn-sm" onclick="window._exportData()"><i data-lucide="download" class="btn-icon"></i> Export Data</button>
            <button class="btn btn-danger btn-sm" onclick="window._resetData()"><i data-lucide="alert-triangle" class="btn-icon"></i> Reset All Data</button>
          </div>
        </div>`;

      lucide.createIcons();
    });

    window._changePassword = async () => {
      const newPw = v('newPassword');
      const confirmPw = v('confirmPassword');
      const errorEl = document.getElementById('passwordError');
      const btn = document.getElementById('changePasswordBtn');

      if (!newPw || newPw.length < 6) {
        errorEl.textContent = 'Password must be at least 6 characters';
        return;
      }
      if (newPw !== confirmPw) {
        errorEl.textContent = 'Passwords do not match';
        return;
      }

      btn.disabled = true;
      btn.innerHTML = '<span class="auth-loading-spinner-inline"></span> Updating...';
      errorEl.textContent = '';

      const result = await store.updatePassword(newPw);
      
      if (result.success) {
        showToast('Password updated successfully! 🔐', 'success');
        document.getElementById('newPassword').value = '';
        document.getElementById('confirmPassword').value = '';
      } else {
        errorEl.textContent = result.error;
        showToast('Failed to update password', 'error');
      }

      btn.disabled = false;
      btn.innerHTML = '<i data-lucide="key" class="btn-icon"></i> Update Password';
      lucide.createIcons();
    };

    window._exportData = () => {
      const blob = new Blob([JSON.stringify(draft,null,2)], {type:'application/json'});
      const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='portfolio-data.json'; a.click();
      showToast('Data exported','success');
    };
    window._resetData = () => { if(confirm('Reset ALL data to defaults? This cannot be undone.')) { const def=store.getDefaultData(); store.savePublishedData(def); store.saveDraftData(def); draft=def; showToast('Data reset','info'); renderPage('dashboard'); lucide.createIcons(); }};
  }

  /* ── Shared Modal ──────────────────────────────────────────── */
  function showModal(title, bodyHtml, onSave, options = {}) {
    let overlay = document.getElementById('editorModalOverlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'editorModalOverlay';
      overlay.className = 'editor-modal-overlay';
      document.body.appendChild(overlay);
    }
    const modalClass = options.isLarge ? 'editor-modal modal-large' : 'editor-modal';
    overlay.innerHTML = `
      <div class="${modalClass}">
        <button class="editor-modal-close" id="modalClose"><i data-lucide="x"></i></button>
        <div class="editor-modal-title">${title}</div>
        <div>${bodyHtml}</div>
        ${onSave ? '<div class="form-actions"><button class="btn btn-secondary" id="modalCancel">Cancel</button><button class="btn btn-primary" id="modalSave"><i data-lucide="save" class="btn-icon"></i> Save</button></div>' : ''}
      </div>`;
    overlay.classList.add('active');
    lucide.createIcons();

    const closeModal = () => overlay.classList.remove('active');
    overlay.querySelector('#modalClose').addEventListener('click', closeModal);
    overlay.addEventListener('click', e => { if(e.target===overlay) closeModal(); });
    if (onSave) {
      overlay.querySelector('#modalCancel').addEventListener('click', closeModal);
      overlay.querySelector('#modalSave').addEventListener('click', () => { onSave(); closeModal(); });
    }
  }

  window._discardDraft = () => { draft = store.discardDraft(); renderPage(currentPage); lucide.createIcons(); showToast('Changes discarded','info'); updateDraftIndicator(); };

  /* ── Utilities ─────────────────────────────────────────────── */
  function v(id) { const el=document.getElementById(id); return el ? el.value : ''; }
  function esc(s) { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  function showToast(msg, type='info') {
    const c=document.getElementById('toastContainer');
    const t=document.createElement('div');
    const icons={success:'check-circle',error:'alert-circle',warning:'alert-triangle',info:'info'};
    t.className=`toast ${type}`;
    t.innerHTML=`<i data-lucide="${icons[type] || 'info'}" class="toast-icon"></i>${msg}`;
    c.appendChild(t); lucide.createIcons();
    setTimeout(()=>{t.classList.add('removing');setTimeout(()=>t.remove(),300);},3500);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
