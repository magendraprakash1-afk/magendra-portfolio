/* ═══════════════════════════════════════════════════════════════
   PUBLIC PORTFOLIO — Main Application
   Reads from published data store and renders all sections
   ═══════════════════════════════════════════════════════════════ */

(function() {
  const store = window.PortfolioStore || {
    getPublishedData: () => (typeof getDefaultData === 'function' ? getDefaultData() : {}),
    getSettings: () => (typeof getDefaultSettings === 'function' ? getDefaultSettings() : {}),
    addMessage: () => {},
    savePublishedData: () => {},
    saveSettings: () => {}
  };

  function deduplicateData(d) {
    if (!d || typeof d !== 'object') return d;
    if (window.PortfolioStore && typeof window.PortfolioStore.deduplicateData === 'function') {
      return window.PortfolioStore.deduplicateData(d);
    }

    if (Array.isArray(d.skills)) {
      const seen = new Set();
      d.skills = d.skills.filter(s => {
        const k = String(s.name || s.id || '').toLowerCase().trim();
        if (!k || seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    }

    if (Array.isArray(d.projects)) {
      const seen = new Set();
      d.projects = d.projects.filter(p => {
        const k = String(p.title || p.id || '').toLowerCase().trim();
        if (!k || seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    }

    if (Array.isArray(d.experience)) {
      const seen = new Set();
      d.experience = d.experience.filter(e => {
        const k = (String(e.organization || '') + '::' + String(e.position || '')).toLowerCase().trim();
        if (!k || seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    }

    if (Array.isArray(d.education)) {
      const seen = new Set();
      d.education = d.education.filter(e => {
        const k = (String(e.institution || '') + '::' + String(e.degree || '')).toLowerCase().trim();
        if (!k || seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    }

    if (Array.isArray(d.certificates)) {
      const seen = new Set();
      d.certificates = d.certificates.filter(c => {
        const k = (String(c.name || '') + '::' + String(c.organization || '')).toLowerCase().trim();
        if (!k || seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    }

    if (Array.isArray(d.achievements)) {
      const seen = new Set();
      d.achievements = d.achievements.filter(a => {
        const k = String(a.title || a.id || '').toLowerCase().trim();
        if (!k || seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    }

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

  function sanitizeData(raw) {
    const defaults = (window.PortfolioStore && typeof window.PortfolioStore.getDefaultData === 'function')
      ? window.PortfolioStore.getDefaultData()
      : (typeof getDefaultData === 'function' ? getDefaultData() : {});

    if (!raw) return deduplicateData(defaults);
    const merged = { ...defaults, ...raw };
    merged.profile = { ...(defaults.profile || {}), ...(raw.profile || {}) };
    merged.about = { ...(defaults.about || {}), ...(raw.about || {}) };
    merged.socialLinks = { ...(defaults.socialLinks || {}), ...(raw.socialLinks || {}) };
    merged.seo = { ...(defaults.seo || {}), ...(raw.seo || {}) };

    const arrayKeys = ['skills', 'projects', 'experience', 'education', 'certificates', 'achievements'];
    arrayKeys.forEach(k => {
      merged[k] = Array.isArray(raw[k]) ? raw[k] : [];
    });
    return deduplicateData(merged);
  }

  function setVisible(target, show, displayType = '') {
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    if (!el) return;
    el.style.display = show ? displayType : 'none';
  }

  let data = sanitizeData(store.getPublishedData ? store.getPublishedData() : null);
  let settings = store.getSettings ? store.getSettings() : (typeof getDefaultSettings === 'function' ? getDefaultSettings() : {});
  let _sbSyncInFlight = false;
  let _lastKnownRemoteTs = 0;
  try { _lastKnownRemoteTs = parseInt(localStorage.getItem('portfolio_remote_updated_at') || '0', 10) || 0; } catch (e) {}

  async function syncFromSupabase(isInitial = false) {
    if (_sbSyncInFlight) return false;
    if (!window.SupabaseData || typeof window.SupabaseData.fetchPortfolioFromSupabase !== 'function') return false;
    _sbSyncInFlight = true;
    try {
      const sbResult = await window.SupabaseData.fetchPortfolioFromSupabase();
      if (!sbResult || !sbResult.data) return false;

      const remoteTime = sbResult.updatedAt ? new Date(sbResult.updatedAt).getTime() : 0;
      const localPublishedTime = parseInt(localStorage.getItem('portfolio_last_published') || '0', 10) || 0;
      const hasLocalPublish = !!localStorage.getItem('portfolio_published');
      const localDirty = localStorage.getItem('portfolio_local_dirty') === 'true';

      const shouldApply =
        (!hasLocalPublish && !localPublishedTime) ||
        (!localDirty && remoteTime > 0 && remoteTime !== _lastKnownRemoteTs) ||
        (remoteTime > localPublishedTime && localPublishedTime > 0);

      const nextData = sanitizeData(sbResult.data);
      const nextSettings = sbResult.settings || settings;
      const isSamePayload =
        JSON.stringify(nextData) === JSON.stringify(data) &&
        JSON.stringify(nextSettings) === JSON.stringify(settings);

      if (shouldApply) {
        data = nextData;
        settings = nextSettings;
        if (remoteTime > 0) {
          _lastKnownRemoteTs = remoteTime;
          try { localStorage.setItem('portfolio_remote_updated_at', String(remoteTime)); } catch (e) {}
        }
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem('portfolio_data', JSON.stringify(data));
            localStorage.setItem('portfolio_settings', JSON.stringify(settings));
          }
        } catch (e) {}
        if (!isSamePayload) {
          applySettings();
          renderAll();
          refreshIcons();
          if (!isInitial) {
            console.log('✅ Real-time update synced from Supabase');
          }
        }
        return !isSamePayload;
      }
      if (isInitial && remoteTime > 0 && !_lastKnownRemoteTs) {
        _lastKnownRemoteTs = remoteTime;
        try { localStorage.setItem('portfolio_remote_updated_at', String(remoteTime)); } catch (e) {}
      }
      return false;
    } catch (err) {
      console.warn('Supabase sync notice:', err);
      return false;
    } finally {
      _sbSyncInFlight = false;
    }
  }

  /* ── Initialize ───────────────────────────────────────────── */
  function init() {
    // 1. Instant local render (<5ms)
    applySettings();
    renderAll();
    setupNavigation();
    setupTypingEffect();
    setupScrollReveal();
    setupContactForm();
    setupEventListeners();
    refreshIcons();

    // 2. Fetch latest state from Supabase & keep polling lightly when visible
    syncFromSupabase(true);

    async function checkRemoteTimestampAndSync() {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      try {
        if (localStorage.getItem('portfolio_local_dirty') === 'true') return;
        const storedRemoteTs = parseInt(localStorage.getItem('portfolio_remote_updated_at') || '0', 10) || 0;
        if (storedRemoteTs > _lastKnownRemoteTs) _lastKnownRemoteTs = storedRemoteTs;
      } catch (e) {}
      if (!window.SupabaseData || typeof window.SupabaseData.fetchLatestUpdateTimestamp !== 'function') return;
      const latest = await window.SupabaseData.fetchLatestUpdateTimestamp();
      if (latest && latest.ts > 0 && latest.ts !== _lastKnownRemoteTs) {
        await syncFromSupabase(false);
      }
    }

    setInterval(checkRemoteTimestampAndSync, 4000);
    window.addEventListener('focus', checkRemoteTimestampAndSync);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkRemoteTimestampAndSync();
      }
    });
  }

  function refreshIcons() {
    if (typeof lucide !== 'undefined' && typeof lucide.createIcons === 'function') {
      try { lucide.createIcons(); } catch (e) { console.warn('Lucide icon render notice:', e); }
    }
  }

  /* ── Apply Settings ───────────────────────────────────────── */
  function applySettings(overrideMode) {
    const root = document.documentElement;

    // Apply active theme tokens via ThemeSystem
    const activeTheme = (typeof ThemeSystem !== 'undefined' && ThemeSystem.getPublicTheme)
      ? ThemeSystem.getPublicTheme(settings)
      : (settings.activeTheme || (typeof ThemeSystem !== 'undefined' ? ThemeSystem.getStarterTheme(settings.theme) : null));

    const isLight = activeTheme && typeof ThemeSystem !== 'undefined' && ThemeSystem.isThemeLight && ThemeSystem.isThemeLight(activeTheme);
    const userToggle = sessionStorage.getItem('portfolio-theme-user-toggle');
    const savedLocal = localStorage.getItem('portfolio-theme');
    
    // Determine effective mode:
    // 1. Explicit override passed in
    // 2. User session toggle
    // 3. User local storage choice (if valid light/dark)
    // 4. Active theme native mode
    let currentMode = overrideMode;
    if (!currentMode && userToggle && (userToggle === 'light' || userToggle === 'dark')) {
      currentMode = userToggle;
    } else if (!currentMode && savedLocal && (savedLocal === 'light' || savedLocal === 'dark')) {
      currentMode = savedLocal;
    } else if (!currentMode) {
      currentMode = isLight ? 'light' : 'dark';
    }

    root.setAttribute('data-theme', currentMode);
    try {
      localStorage.setItem('portfolio-theme', currentMode);
      sessionStorage.setItem('portfolio-theme-user-toggle', currentMode);
    } catch(e) {}

    // Synchronize active classes on all Dark and White theme buttons
    const isLightMode = (currentMode === 'light');
    document.querySelectorAll('[data-theme-mode="dark"]').forEach(b => {
      b.classList.toggle('active', !isLightMode);
      b.setAttribute('aria-pressed', !isLightMode ? 'true' : 'false');
    });
    document.querySelectorAll('[data-theme-mode="light"]').forEach(b => {
      b.classList.toggle('active', isLightMode);
      b.setAttribute('aria-pressed', isLightMode ? 'true' : 'false');
    });

    if (activeTheme && typeof ThemeSystem !== 'undefined' && ThemeSystem.applyThemeToDocument) {
      ThemeSystem.applyThemeToDocument(activeTheme, document, 'public', currentMode);
    } else if (activeTheme && typeof ThemeSystem !== 'undefined' && ThemeSystem.applyThemeToElement) {
      ThemeSystem.applyThemeToElement(root, activeTheme);
    }

    // Apply custom section backgrounds if configured in Design Studio
    if (settings.backgrounds && typeof ThemeSystem !== 'undefined' && ThemeSystem.applySectionBackground) {
      Object.keys(settings.backgrounds).forEach(sec => {
        const bg = settings.backgrounds[sec];
        // Guard against setting personal avatar as full section background
        if (bg && bg.type === 'image' && bg.url) {
          const urlLower = bg.url.toLowerCase();
          if (urlLower.includes('profile') || (data.profile && data.profile.avatar && bg.url === data.profile.avatar)) {
            return; // Skip setting user's profile photo as section background
          }
        }
        ThemeSystem.applySectionBackground(sec, bg, document);
      });
    }
  }

  /* ── Render All Sections ──────────────────────────────────── */
  function syncSectionNavLinks() {
    const sectionIds = ['about', 'skills', 'projects', 'experience', 'certificates', 'achievements', 'contact'];
    sectionIds.forEach(id => {
      const sec = document.getElementById(id);
      const visible = !sec || sec.style.display !== 'none';
      document.querySelectorAll(`.nav-link[data-section="${id}"]`).forEach(link => {
        const li = link.closest('li');
        if (li) li.style.display = visible ? '' : 'none';
      });
    });
  }

  function renderAll() {
    renderProfile();
    renderAbout();
    renderSkills();
    renderProjects();
    renderTimeline();
    renderCertificates();
    renderAchievements();
    renderResumeSection();
    renderContact();
    renderSocial();
    renderStatus();
    syncSectionNavLinks();
    updateSEO();
    setupScrollReveal();
  }

  function renderResumeSection() {
    const p = data.profile || {};
    const hasResumeContent = !!(
      (p.resumeUrl && p.resumeUrl.trim()) ||
      (p.bio && p.bio.trim()) ||
      (data.experience && data.experience.length > 0) ||
      (data.education && data.education.length > 0) ||
      (data.skills && data.skills.length > 0) ||
      (data.projects && data.projects.length > 0) ||
      (data.certificates && data.certificates.length > 0)
    );
    setVisible('resume', hasResumeContent);
    setVisible('downloadResumeBtn', hasResumeContent, 'inline-flex');
  }

  /* ── Profile / Hero ───────────────────────────────────────── */
  function renderProfile() {
    const p = data.profile || {};
    const brandRaw = (p.brandName || p.name || '').trim();
    const brandBase = (brandRaw.endsWith('.') ? brandRaw.slice(0, -1) : brandRaw).trim() || 'Portfolio';
    setText('brandLogoText', brandBase);
    const footerBrand = document.getElementById('footerBrandLogo');
    if (footerBrand) footerBrand.innerHTML = `${esc(brandBase)}<span class="logo-dot">.</span>`;
    setText('footerNameCopy', p.name || brandBase || 'Portfolio');

    const footerDesc = document.getElementById('footerDesc');
    if (footerDesc) {
      const descText = p.title && p.heroTagline ? `${p.title} — ${p.heroTagline}` : (p.title || p.heroTagline || '');
      footerDesc.textContent = descText;
      footerDesc.style.display = descText ? '' : 'none';
    }

    const greeting = (p.greeting || '').trim();
    setText('heroGreeting', greeting);
    setVisible('heroGreeting', !!greeting);

    const headlineTitle = (p.title || p.name || 'Portfolio').trim();
    setText('heroTitle', headlineTitle);

    const showInlineName = !!(p.name && p.title && p.name.trim() !== headlineTitle);
    const hasCompany = !!(p.company && p.company.trim());
    setText('heroName', showInlineName ? p.name.trim() : '');
    setVisible('heroName', showInlineName, 'inline');
    setText('heroCompany', hasCompany ? p.company.trim() : '');
    setVisible('heroCompanyWrap', hasCompany, 'inline');
    setVisible('heroIdentitySep', showInlineName && hasCompany, 'inline');
    setVisible('heroIdentityRow', showInlineName || hasCompany, 'flex');

    const typingList = Array.isArray(p.typingTexts) ? p.typingTexts.filter(Boolean) : [];
    setVisible('typingWrapper', typingList.length > 0, 'flex');

    const tagline = (p.heroTagline || '').trim();
    setText('heroTagline', tagline);
    setVisible('heroTagline', !!tagline);

    const subtext = (p.heroSubtext || p.bio || '').trim();
    setText('heroSubtext', subtext);
    setVisible('heroSubtext', !!subtext);

    const hasProjects = Array.isArray(data.projects) && data.projects.length > 0;
    setVisible('heroProjectsBtn', hasProjects, 'inline-flex');

    const ctaLabel = (p.ctaLabel || 'Get in touch').trim() || 'Get in touch';
    document.querySelectorAll('#navCtaBtn .pill-cta-label, #aboutCtaBtn .pill-cta-label').forEach(el => {
      el.textContent = ctaLabel;
    });

    // Portrait image inside Hero (renders only when user has uploaded/configured a portrait)
    const imgEl = document.getElementById('heroProfileImg');
    if (imgEl) {
      if (p.profileImage) {
        const lowerImg = String(p.profileImage).toLowerCase();
        const isCutout =
          lowerImg.includes('_nobg') ||
          lowerImg.startsWith('data:image/png') ||
          lowerImg.startsWith('data:image/webp') ||
          /\.(png|webp)(\?|#|$)/.test(lowerImg);
        const portraitClass = isCutout ? 'hero-portrait-photo is-cutout' : 'hero-portrait-photo';
        imgEl.innerHTML = `<img src="${p.profileImage}" alt="${esc(p.name || 'Portrait')}" class="${portraitClass}" onerror="this.remove();">`;
      } else {
        imgEl.innerHTML = '';
      }
    }

    // Resume buttons & interactive download/preview handler
    const resumeBtn = document.getElementById('downloadResumeBtn');
    const resumeBtnAlt = document.getElementById('downloadResumeBtnAlt');
    const viewBtn = document.getElementById('viewResumeBtn');

    const handleResumeAction = (e) => {
      if (e) e.preventDefault();
      if (p.resumeUrl && (p.resumeUrl.startsWith('http://') || p.resumeUrl.startsWith('https://') || p.resumeUrl.startsWith('data:') || p.resumeUrl.endsWith('.pdf'))) {
        window.open(p.resumeUrl, '_blank', 'noopener,noreferrer');
        showToast('Opening Resume document... 📄', 'info');
      } else {
        openResumeModal();
      }
    };

    if (resumeBtn) {
      resumeBtn.href = p.resumeUrl || '#resume';
      resumeBtn.onclick = handleResumeAction;
    }
    if (resumeBtnAlt) {
      resumeBtnAlt.href = p.resumeUrl || '#';
      resumeBtnAlt.onclick = handleResumeAction;
    }
    if (viewBtn) {
      viewBtn.href = p.resumeUrl || '#';
      viewBtn.onclick = (e) => {
        if (e) e.preventDefault();
        openResumeModal();
      };
    }

    // #01–#04 Hero Pillars Strip (shown only when configured)
    const heroCards = Array.isArray(p.heroCards) ? p.heroCards.filter(Boolean) : [];
    const pillarsEl = document.getElementById('heroPillars');
    if (pillarsEl) {
      if (heroCards.length > 0) {
        pillarsEl.innerHTML = heroCards.slice(0, 4).map((label, idx) => `
          <div class="hero-pillar-item">
            <span class="pillar-num">#0${idx + 1}</span>
            <span class="pillar-label">${esc(label)}</span>
          </div>
        `).join('');
        pillarsEl.style.display = 'grid';
      } else {
        pillarsEl.innerHTML = '';
        pillarsEl.style.display = 'none';
      }
    }
  }

  /* ── Trusted Brands Icon Helper ───────────────────────────── */
  function getBrandMarkSvg(iconType) {
    const icons = {
      ring: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="8"/></svg>',
      hourglass: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M6 3h12l-5 9 5 9H6l5-9z"/></svg>',
      halfcircle: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3a9 9 0 0 0 0 18z"/></svg>',
      circles: '<svg width="22" height="20" viewBox="0 0 28 24" fill="currentColor"><circle cx="10" cy="12" r="7"/><circle cx="18" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>',
      spark: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z"/></svg>',
      layers: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 12 12 17 22 12"/><polyline points="2 17 12 22 22 17"/></svg>'
    };
    return icons[iconType] || icons.ring;
  }

  /* ── About & Showcase Trio ────────────────────────────────── */
  function renderAbout() {
    const a = data.about || {};
    const sectionTag = (a.sectionTag || '').trim();
    const headline = (a.headline || '').trim();
    const introduction = (a.introduction || '').trim();
    const ctaSubtext = (a.ctaSubtext || '').trim();
    const trustedLabel = (a.trustedLabel || '').trim();

    setText('aboutSectionTag', sectionTag);
    setVisible('aboutSectionTag', !!sectionTag);
    setText('aboutHeadline', headline);
    setVisible('aboutHeadline', !!headline);
    setText('aboutIntro', introduction);
    setVisible('aboutIntro', !!introduction);
    setText('aboutCtaSubtext', ctaSubtext);
    setVisible('aboutCtaSubtext', !!ctaSubtext);
    setText('trustedLabel', trustedLabel);
    setVisible('trustedLabel', !!trustedLabel);

    const hasHeaderContent = !!(sectionTag || headline || introduction);
    setVisible('aboutEditorialHeader', hasHeaderContent);

    const spec = (a.specialization || (data.profile && data.profile.specialization) || '').trim();
    const exp = (a.experience || '').trim();
    const ints = (a.interests || '').trim();
    const goal = (a.careerGoals || '').trim();

    setText('aboutSpecialization', spec);
    setVisible('aboutSpecItem', !!spec, 'flex');
    setText('aboutExperience', exp);
    setVisible('aboutExpItem', !!exp, 'flex');
    setText('aboutInterests', ints);
    setVisible('aboutIntItem', !!ints, 'flex');
    setText('aboutGoal', goal);
    setVisible('aboutGoalItem', !!goal, 'flex');

    const hasAboutDetails = !!(spec || exp || ints || goal);
    setVisible('aboutContent', hasAboutDetails);

    // Trusted Brands Strip
    const trustedBand = document.getElementById('trustedBand');
    const trustedEl = document.getElementById('trustedBrandsList');
    const brands = Array.isArray(a.trustedBrands) ? a.trustedBrands.filter(b => b && b.name) : [];
    if (trustedEl) {
      if (brands.length > 0) {
        trustedEl.innerHTML = brands.map(b => `
          <div class="trusted-brand-item">
            <span class="trusted-brand-icon">${getBrandMarkSvg(b.icon)}</span>
            <span>${esc(b.name)}</span>
          </div>
        `).join('');
        setVisible(trustedBand, true);
      } else {
        trustedEl.innerHTML = '';
        setVisible(trustedBand, false);
      }
    }

    // 3-Card Editorial Showcase Strip
    const showcaseEl = document.getElementById('showcaseTrio');
    let hasShowcase = false;
    if (showcaseEl) {
      const allProjects = Array.isArray(data.projects) ? data.projects : [];
      const featured = allProjects.filter(p => p.isFeatured !== false);
      const showcaseProjects = (featured.length >= 3 ? featured : allProjects).slice(0, 3);
      const customImgs = Array.isArray(a.showcaseImages) ? a.showcaseImages.filter(Boolean) : [];

      if (a.showcaseMode === 'custom' && customImgs.length > 0) {
        hasShowcase = true;
        showcaseEl.innerHTML = customImgs.slice(0, 3).map((imgUrl, idx) => `
          <div class="showcase-card reveal">
            <img src="${imgUrl}" alt="Showcase ${idx + 1}" loading="lazy" onerror="this.onerror=null;this.src='assets/projects/ai-platform.svg';">
            <div class="showcase-card-overlay">
              <div>
                <div class="showcase-card-cat">Showcase #0${idx + 1}</div>
                <div class="showcase-card-title">${esc((showcaseProjects[idx] && showcaseProjects[idx].title) || '')}</div>
              </div>
            </div>
          </div>
        `).join('');
        setVisible(showcaseEl, true, 'grid');
      } else if (showcaseProjects.length > 0) {
        hasShowcase = true;
        showcaseEl.innerHTML = showcaseProjects.map(p => {
          const fallbackUrl = getProjectFallbackSvg(p);
          return `
            <div class="showcase-card reveal" data-project-id="${p.id}" role="button" tabindex="0" aria-label="View ${esc(p.title)}">
              <img src="${p.image || fallbackUrl}" alt="${esc(p.title)}" loading="lazy" onerror="if(this.src!=='${fallbackUrl}'){this.onerror=null;this.src='${fallbackUrl}';}">
              <div class="showcase-card-overlay">
                <div>
                  <div class="showcase-card-cat">${esc(p.category || 'Project')}</div>
                  <div class="showcase-card-title">${esc(p.title)}</div>
                </div>
                <i data-lucide="arrow-up-right" style="width:18px;height:18px;color:#fff;flex-shrink:0;"></i>
              </div>
            </div>
          `;
        }).join('');

        showcaseEl.querySelectorAll('.showcase-card[data-project-id]').forEach(card => {
          card.addEventListener('click', () => openProjectDetailModal(card.dataset.projectId));
          card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openProjectDetailModal(card.dataset.projectId);
            }
          });
        });
        setVisible(showcaseEl, true, 'grid');
      } else {
        showcaseEl.innerHTML = '';
        setVisible(showcaseEl, false);
      }
    }

    // Stats
    const statsEl = document.getElementById('aboutStats');
    let hasStats = false;
    if (statsEl) {
      const iconMap = { folder: 'folder-open', code: 'code-2', award: 'award', clock: 'clock' };
      const seenStats = new Set();
      const statsList = (a.stats || []).filter(s => {
        const k = String(s.label || '').toLowerCase().trim();
        if (!k || seenStats.has(k)) return false;
        seenStats.add(k);
        return true;
      });
      if (statsList.length > 0) {
        hasStats = true;
        statsEl.innerHTML = statsList.map(s => `
          <div class="stat-card reveal">
            <i data-lucide="${iconMap[s.icon] || s.icon}" class="stat-icon"></i>
            <div class="stat-number" data-count="${s.value}">0</div>
            <div class="stat-label">${s.label}</div>
          </div>
        `).join('');
        setVisible(statsEl, true, 'grid');
      } else {
        statsEl.innerHTML = '';
        setVisible(statsEl, false);
      }
    }

    const aboutGrid = document.getElementById('aboutGrid');
    if (aboutGrid) {
      aboutGrid.style.display = (hasAboutDetails || hasStats) ? '' : 'none';
      aboutGrid.classList.toggle('is-single-col', !(hasAboutDetails && hasStats));
    }

    setVisible('about', hasHeaderContent || hasShowcase || hasAboutDetails || hasStats);
  }

  /* ── Skills ───────────────────────────────────────────────── */
  function renderSkills(filter = 'all') {
    const section = document.getElementById('skills');
    const grid = document.getElementById('skillsGrid');
    const allSkills = Array.isArray(data.skills) ? data.skills : [];
    setVisible(section, allSkills.length > 0);
    if (!grid || allSkills.length === 0) {
      if (grid) grid.innerHTML = '';
      return;
    }

    const filtered = filter === 'all'
      ? allSkills
      : allSkills.filter(s => s.category === filter);

    grid.innerHTML = filtered.map(s => `
      <div class="skill-card reveal" data-category="${s.category}">
        <div class="skill-top-row">
          <span class="skill-icon">${s.icon || '⚡'}</span>
          <span class="skill-percentage">${s.percentage}%</span>
        </div>
        <div class="skill-name">${s.name}</div>
        <div class="skill-bar">
          <div class="skill-bar-fill" data-width="${s.percentage}"></div>
        </div>
      </div>
    `).join('');

    // Animate skill bars after render
    requestAnimationFrame(() => {
      grid.querySelectorAll('.skill-bar-fill').forEach(bar => {
        bar.style.width = bar.dataset.width + '%';
      });
    });

    refreshIcons();
    setupScrollReveal();
  }

  /* ── Project Card Fallback SVG Generator ───────────────────── */
  function getProjectFallbackSvg(p) {
    const title = p.title || 'Portfolio Project';
    const cat = p.category || 'Development';
    const words = title.trim().split(/\s+/);
    const initials = (words.length > 1 ? words[0][0] + words[1][0] : title.substring(0, 2)).toUpperCase();
    const uid = 'p_' + (p.id || Math.random().toString(36).substring(2, 6));

    // Clean SVG Data URI with valid charset=utf-8 MIME type
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
      <defs>
        <linearGradient id="bgGrad_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0a0a0a"/>
          <stop offset="60%" stop-color="#141416"/>
          <stop offset="100%" stop-color="#261008"/>
        </linearGradient>
        <linearGradient id="accentGrad_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ff5500"/>
          <stop offset="100%" stop-color="#ff7a33"/>
        </linearGradient>
        <pattern id="gridPat_${uid}" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>
        </pattern>
      </defs>
      <rect width="640" height="360" fill="url(#bgGrad_${uid})"/>
      <rect width="640" height="360" fill="url(#gridPat_${uid})"/>
      <circle cx="320" cy="130" r="50" fill="rgba(255,85,0,0.12)" stroke="url(#accentGrad_${uid})" stroke-width="2"/>
      <text x="320" y="142" font-family="'Plus Jakarta Sans', sans-serif" font-size="26" font-weight="800" fill="url(#accentGrad_${uid})" text-anchor="middle">${initials}</text>
      <text x="320" y="222" font-family="'Plus Jakarta Sans', sans-serif" font-size="19" font-weight="700" fill="#ffffff" text-anchor="middle">${title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</text>
      <rect x="245" y="244" width="150" height="26" rx="13" fill="rgba(255,85,0,0.14)" stroke="rgba(255,85,0,0.35)"/>
      <text x="320" y="261" font-family="'Inter', sans-serif" font-size="11" font-weight="700" fill="#ff7a33" text-anchor="middle" letter-spacing="1">${cat.toUpperCase()}</text>
    </svg>`;

    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  /* ── Projects ─────────────────────────────────────────────── */
  function renderProjects(filter = 'all') {
    const section = document.getElementById('projects');
    const grid = document.getElementById('projectsGrid');
    const allProjects = Array.isArray(data.projects) ? data.projects : [];
    setVisible(section, allProjects.length > 0);
    if (!grid || allProjects.length === 0) {
      if (grid) grid.innerHTML = '';
      return;
    }

    const normFilter = (filter || 'all').toLowerCase();
    const filtered = normFilter === 'all'
      ? allProjects
      : allProjects.filter(p => (p.category || '').toLowerCase() === normFilter);

    grid.innerHTML = filtered.map(p => {
      const fallbackUrl = getProjectFallbackSvg(p);
      const mainMediaUrl = p.image || fallbackUrl;
      const hasVideo = !!p.videoUrl;
      const isFeatured = p.isFeatured !== false;
      const galleryCount = (Array.isArray(p.additionalImages) ? p.additionalImages.length : 0);

      return `
        <div class="project-card reveal" data-category="${p.category || 'Web'}" data-id="${p.id}" tabindex="0" role="button" aria-label="View details for ${p.title}">
          <div class="project-image">
            ${isFeatured ? `<span class="project-featured-badge"><i data-lucide="star" style="width:12px;height:12px;"></i> Featured</span>` : ''}
            <span class="project-status">${p.status || 'Active'}</span>
            
            <img src="${mainMediaUrl}" alt="${p.title}" loading="lazy"
              onerror="if(this.src!=='${fallbackUrl}'){this.onerror=null;this.src='${fallbackUrl}';}">

            ${hasVideo ? `
              <span class="project-video-badge"><i data-lucide="play" style="width:12px;height:12px;"></i> Video Preview</span>
            ` : ''}

            ${galleryCount > 0 ? `
              <span class="project-gallery-badge"><i data-lucide="images" style="width:12px;height:12px;"></i> +${galleryCount} photos</span>
            ` : ''}
          </div>
          <div class="project-body">
            <span class="project-category">${p.category || 'General'}</span>
            <h3 class="project-title">${p.title}</h3>
            <p class="project-desc">${p.shortDescription || p.description}</p>
            <div class="project-tech">
              ${(p.technologies || []).map(t => `<span class="tech-tag">${t}</span>`).join('')}
            </div>
            <div class="project-links">
              ${p.githubUrl ? `<a href="${p.githubUrl}" target="_blank" rel="noopener" class="project-link project-link-gh" onclick="event.stopPropagation();"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg> Code</a>` : ''}
              ${p.liveUrl && p.liveUrl !== '#' ? `<a href="${p.liveUrl}" target="_blank" rel="noopener" class="project-link project-link-demo" onclick="event.stopPropagation();"><i data-lucide="external-link" style="width:14px;height:14px;"></i> Demo</a>` : ''}
              <span class="project-link project-link-details"><i data-lucide="eye" style="width:14px;height:14px;"></i> Details</span>
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Wire Card Click to open Project Detail Modal
    grid.querySelectorAll('.project-card').forEach(card => {
      card.addEventListener('click', () => {
        openProjectDetailModal(card.dataset.id);
      });
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openProjectDetailModal(card.dataset.id);
        }
      });
    });

    refreshIcons();
    setupScrollReveal();
  }

  /* ── Project Detail Modal (Rich Gallery & Video Viewer) ─────── */
  function openProjectDetailModal(id) {
    const p = data.projects.find(proj => String(proj.id) === String(id));
    if (!p) return;

    const modal = document.getElementById('projectDetailModal');
    const body = document.getElementById('projectDetailModalBody');
    if (!modal || !body) return;

    const fallbackUrl = getProjectFallbackSvg(p);
    const mediaList = [];

    // Main image
    if (p.image) {
      mediaList.push({ type: 'image', url: p.image, label: 'Thumbnail' });
    } else {
      mediaList.push({ type: 'image', url: fallbackUrl, label: 'Cover Banner' });
    }

    // Video
    if (p.videoUrl) {
      mediaList.push({ type: 'video', url: p.videoUrl, poster: p.videoPoster || p.image || '', label: 'Video Preview' });
    }

    // Additional gallery images
    if (Array.isArray(p.additionalImages)) {
      p.additionalImages.forEach((img, idx) => {
        if (img) mediaList.push({ type: 'image', url: img, label: `Screenshot ${idx + 1}` });
      });
    }

    const initialMedia = mediaList[0];

    body.innerHTML = `
      <div class="pm-header">
        <div class="pm-meta-row">
          <span class="project-category" style="margin:0;">${p.category || 'Project'}</span>
          <span class="project-status" style="position:static;display:inline-block;">${p.status || 'Active'}</span>
          ${p.isFeatured !== false ? `<span class="project-featured-badge" style="position:static;display:inline-flex;"><i data-lucide="star" style="width:12px;height:12px;"></i> Featured</span>` : ''}
        </div>
        <h2 class="pm-title">${p.title}</h2>
      </div>

      <!-- Media Stage -->
      <div class="pm-media-stage" id="pmStage">
        ${initialMedia.type === 'video' ? `
          <video src="${initialMedia.url}" ${initialMedia.poster ? `poster="${initialMedia.poster}"` : ''} controls autoplay playsinline style="width:100%;height:100%;object-fit:contain;"></video>
        ` : `
          <img src="${initialMedia.url}" alt="${p.title}" style="width:100%;height:100%;object-fit:contain;" onerror="this.onerror=null;this.src='${fallbackUrl}';">
        `}
      </div>

      <!-- Gallery Thumbnail Strip (if multiple media items exist) -->
      ${mediaList.length > 1 ? `
        <div class="pm-gallery-strip" id="pmGalleryStrip">
          ${mediaList.map((m, idx) => `
            <div class="pm-gallery-thumb ${idx === 0 ? 'active' : ''}" data-idx="${idx}">
              ${m.type === 'video' ? `
                <div style="position:relative;width:100%;height:100%;">
                  <img src="${m.poster || fallbackUrl}" style="width:100%;height:100%;object-fit:cover;">
                  <span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.4);color:#fff;"><i data-lucide="play" style="width:16px;height:16px;"></i></span>
                </div>
              ` : `
                <img src="${m.url}" alt="${m.label}" onerror="this.onerror=null;this.src='${fallbackUrl}';">
              `}
            </div>
          `).join('')}
        </div>
      ` : ''}

      <!-- Project Information -->
      <div class="pm-desc">
        ${p.description || p.shortDescription || 'No detailed description provided for this project.'}
      </div>

      <div class="pm-tech-label">Technologies & Frameworks</div>
      <div class="pm-tech-tags">
        ${(p.technologies || []).map(t => `<span class="tech-tag" style="font-size:0.8rem;padding:6px 14px;">${t}</span>`).join('')}
      </div>

      <div class="pm-actions">
        ${p.liveUrl && p.liveUrl !== '#' ? `
          <a href="${p.liveUrl}" target="_blank" rel="noopener" class="btn btn-primary">
            <i data-lucide="external-link" class="btn-icon"></i> Open Live Project
          </a>
        ` : ''}
        ${p.githubUrl ? `
          <a href="${p.githubUrl}" target="_blank" rel="noopener" class="btn btn-secondary">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style="margin-right:8px;"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg> View Source Code
          </a>
        ` : ''}
      </div>
    `;

    // Wire thumbnail switching on gallery strip
    const strip = body.querySelector('#pmGalleryStrip');
    if (strip) {
      strip.querySelectorAll('.pm-gallery-thumb').forEach(thumb => {
        thumb.addEventListener('click', () => {
          strip.querySelectorAll('.pm-gallery-thumb').forEach(t => t.classList.remove('active'));
          thumb.classList.add('active');
          const idx = parseInt(thumb.dataset.idx);
          const chosen = mediaList[idx];
          const stage = body.querySelector('#pmStage');
          if (stage && chosen) {
            if (chosen.type === 'video') {
              stage.innerHTML = `<video src="${chosen.url}" ${chosen.poster ? `poster="${chosen.poster}"` : ''} controls autoplay playsinline style="width:100%;height:100%;object-fit:contain;"></video>`;
            } else {
              stage.innerHTML = `<img src="${chosen.url}" alt="${chosen.label}" style="width:100%;height:100%;object-fit:contain;" onerror="this.onerror=null;this.src='${fallbackUrl}';">`;
            }
          }
        });
      });
    }

    modal.classList.add('active');
    refreshIcons();
  }

  /* ── Timeline ─────────────────────────────────────────────── */
  function renderTimeline() {
    const section = document.getElementById('experience');
    const expCol = document.getElementById('experienceColumn');
    const eduCol = document.getElementById('educationColumn');
    const timelineGrid = section ? section.querySelector('.timeline-grid') : null;
    const expEl = document.getElementById('experienceTimeline');
    const eduEl = document.getElementById('educationTimeline');
    const expList = Array.isArray(data.experience) ? data.experience : [];
    const eduList = Array.isArray(data.education) ? data.education : [];

    setVisible(section, expList.length > 0 || eduList.length > 0);
    setVisible(expCol, expList.length > 0);
    setVisible(eduCol, eduList.length > 0);
    if (timelineGrid) {
      timelineGrid.classList.toggle('is-single-col', !(expList.length > 0 && eduList.length > 0));
    }

    if (expEl) {
      expEl.innerHTML = expList.map(e => {
        // Safe technology parsing: handle array, comma-separated string, or null
        const techs = Array.isArray(e.technologies)
          ? e.technologies
          : (typeof e.technologies === 'string'
              ? e.technologies.split(',').map(s => s.trim()).filter(Boolean)
              : []);

        const orgName = e.organization || e.company || 'Organization';
        const initial = (orgName.trim()[0] || 'E').toUpperCase();
        const hasImage = !!(e.image || e.logo);
        const mediaUrl = e.image || e.logo || '';

        return `
          <div class="timeline-item reveal ${hasImage ? 'has-media' : ''}">
            <div class="timeline-header-wrap">
              <div class="timeline-logo-wrap ${hasImage ? 'has-img' : ''}">
                ${hasImage ? `
                  <img src="${mediaUrl}" alt="${orgName}" loading="lazy" onerror="this.parentElement.innerHTML='<span class=\\'timeline-fallback-initial\\'>${initial}</span>';">
                ` : `
                  <span class="timeline-fallback-initial">${initial}</span>
                `}
              </div>
              <div class="timeline-header-text">
                <span class="timeline-date">${e.startDate || ''} ${e.endDate ? '— ' + e.endDate : ''}</span>
                <h4 class="timeline-org">${orgName}</h4>
                <p class="timeline-pos">${e.position || 'Position'}</p>
              </div>
            </div>
            ${e.description ? `<p class="timeline-desc">${e.description}</p>` : ''}
            ${techs.length > 0 ? `
              <div class="timeline-techs">
                ${techs.map(t => `<span class="tech-tag">${t}</span>`).join('')}
              </div>
            ` : ''}
          </div>
        `;
      }).join('');
    }

    if (eduEl) {
      eduEl.innerHTML = eduList.map(e => {
        const instName = e.institution || e.college || 'Institution';
        const initial = (instName.trim()[0] || 'E').toUpperCase();
        const hasImage = !!(e.image || e.logo);
        const mediaUrl = e.image || e.logo || '';

        return `
          <div class="timeline-item reveal ${hasImage ? 'has-media' : ''}">
            <div class="timeline-header-wrap">
              <div class="timeline-logo-wrap ${hasImage ? 'has-img' : ''}">
                ${hasImage ? `
                  <img src="${mediaUrl}" alt="${instName}" loading="lazy" onerror="this.parentElement.innerHTML='<span class=\\'timeline-fallback-initial\\'>${initial}</span>';">
                ` : `
                  <span class="timeline-fallback-initial">${initial}</span>
                `}
              </div>
              <div class="timeline-header-text">
                <span class="timeline-date">${e.startYear || ''} ${e.endYear ? '— ' + e.endYear : ''}</span>
                <h4 class="timeline-org">${instName}</h4>
                <p class="timeline-pos">${e.degree || ''} ${e.department ? '— ' + e.department : ''}</p>
              </div>
            </div>
            ${e.description ? `<p class="timeline-desc">${e.description}</p>` : ''}
            ${e.grade ? `<p class="timeline-desc" style="margin-top:6px;color:var(--accent-secondary);font-weight:600;">Grade / CGPA: ${e.grade}</p>` : ''}
          </div>
        `;
      }).join('');
    }

    refreshIcons();
  }

  /* ── Certificates ─────────────────────────────────────────── */
  function renderCertificates() {
    const section = document.getElementById('certificates');
    const grid = document.getElementById('certificatesGrid');
    const certList = Array.isArray(data.certificates) ? data.certificates : [];
    setVisible(section, certList.length > 0);
    if (!grid || certList.length === 0) {
      if (grid) grid.innerHTML = '';
      return;
    }

    grid.innerHTML = certList.map(c => {
      const hasImage = !!c.image;
      return `
        <div class="cert-card reveal ${hasImage ? 'has-cert-image' : ''}" data-id="${c.id}">
          ${hasImage ? `
            <div class="cert-img-wrapper">
              <img src="${c.image}" alt="${c.name}" loading="lazy" onerror="this.closest('.cert-img-wrapper').style.display='none';">
              <span class="cert-badge"><i data-lucide="check-circle-2" style="width:12px;height:12px;"></i> Verified</span>
            </div>
          ` : `
            <div class="cert-icon-wrapper">
              <i data-lucide="award" class="cert-icon"></i>
            </div>
          `}
          <div class="cert-content">
            <h3 class="cert-name">${c.name}</h3>
            <p class="cert-org">
              <i data-lucide="building-2" style="width:14px;height:14px;"></i>
              ${c.organization}
            </p>
            <p class="cert-date">${c.date || ''}</p>
            ${c.credentialUrl ? `
              <a href="${c.credentialUrl}" target="_blank" rel="noopener" class="cert-view" onclick="event.stopPropagation();">
                View Credential <i data-lucide="external-link"></i>
              </a>
            ` : '<span class="cert-view">View Details <i data-lucide="eye"></i></span>'}
          </div>
        </div>
      `;
    }).join('');

    // Click to open modal
    grid.querySelectorAll('.cert-card').forEach(card => {
      card.addEventListener('click', () => openCertModal(card.dataset.id));
    });

    refreshIcons();
  }

  function openCertModal(id) {
    const cert = data.certificates.find(c => c.id == id);
    if (!cert) return;
    
    const modal = document.getElementById('certModal');
    const body = document.getElementById('certModalBody');
    
    body.innerHTML = `
      ${cert.image ? `<img src="${cert.image}" alt="${cert.name}" style="width:100%;border-radius:12px;margin-bottom:20px;">` : ''}
      <h3 style="font-size:1.3rem;margin-bottom:12px;">${cert.name}</h3>
      <p style="color:var(--accent-secondary);margin-bottom:8px;">${cert.organization}</p>
      <p style="color:var(--text-muted);font-size:0.85rem;margin-bottom:8px;">Date: ${cert.date}</p>
      ${cert.credentialId ? `<p style="color:var(--text-muted);font-size:0.85rem;margin-bottom:16px;">Credential ID: ${cert.credentialId}</p>` : ''}
      ${cert.credentialUrl ? `<a href="${cert.credentialUrl}" target="_blank" rel="noopener" class="btn btn-primary" style="margin-top:12px;"><i data-lucide="external-link" class="btn-icon"></i> Verify Credential</a>` : ''}
    `;
    
    modal.classList.add('active');
    refreshIcons();
  }

  /* ── Resume Modal & Viewer ─────────────────────────────────── */
  function openResumeModal() {
    const modal = document.getElementById('resumeModal');
    const body = document.getElementById('resumeModalBody');
    if (!modal || !body) return;

    const p = data.profile || {};
    const exp = data.experience || [];
    const edu = data.education || [];
    const certs = data.certificates || [];
    const skills = data.skills || [];
    const projects = data.projects || [];
    const hasCustomUrl = !!(p.resumeUrl && p.resumeUrl.trim());

    body.innerHTML = `
      <div class="resume-preview-header">
        <div>
          <h3 style="font-size:1.3rem;font-weight:800;color:var(--text-primary);">Curriculum Vitae / Resume</h3>
          <p style="font-size:0.85rem;color:var(--text-muted);">${esc(p.name)} — ${esc(p.title)}</p>
        </div>
        <div class="resume-preview-actions">
          <button class="btn btn-primary" onclick="window.print()"><i data-lucide="printer" class="btn-icon"></i> Print / Save as PDF</button>
          ${hasCustomUrl ? `<a href="${p.resumeUrl}" target="_blank" rel="noopener" class="btn btn-secondary"><i data-lucide="external-link" class="btn-icon"></i> External Link</a>` : ''}
        </div>
      </div>

      <div class="resume-sheet" id="printableResumeArea">
        <div class="resume-sheet-header">
          <h1 class="resume-sheet-name">${esc(p.name)}</h1>
          <div class="resume-sheet-title">${esc(p.title)} ${p.company ? `• ${esc(p.company)}` : ''}</div>
          <div class="resume-sheet-contact">
            ${p.email ? `<span><i data-lucide="mail" style="width:14px;height:14px;display:inline-block;vertical-align:middle;margin-right:4px;"></i>${esc(p.email)}</span>` : ''}
            ${p.phone ? `<span><i data-lucide="phone" style="width:14px;height:14px;display:inline-block;vertical-align:middle;margin-right:4px;"></i>${esc(p.phone)}</span>` : ''}
            ${p.location ? `<span><i data-lucide="map-pin" style="width:14px;height:14px;display:inline-block;vertical-align:middle;margin-right:4px;"></i>${esc(p.location)}</span>` : ''}
          </div>
        </div>

        ${p.bio || (data.about && data.about.introduction) ? `
          <div class="resume-sheet-section">
            <h2 class="resume-sheet-heading">Professional Summary</h2>
            <p class="resume-sheet-item-desc">${esc(p.bio || data.about.introduction)}</p>
          </div>
        ` : ''}

        ${exp.length > 0 ? `
          <div class="resume-sheet-section">
            <h2 class="resume-sheet-heading">Experience</h2>
            ${exp.map(e => `
              <div class="resume-sheet-item">
                <div class="resume-sheet-item-header">
                  <span>${esc(e.position)}</span>
                  <span>${esc(e.startDate)} — ${esc(e.endDate)}</span>
                </div>
                <div class="resume-sheet-item-sub">${esc(e.organization)} ${e.location ? `• ${esc(e.location)}` : ''}</div>
                <p class="resume-sheet-item-desc">${esc(e.description)}</p>
                ${e.technologies && e.technologies.length ? `
                  <div class="resume-sheet-tags">
                    ${e.technologies.map(t => `<span class="resume-sheet-tag">${esc(t)}</span>`).join('')}
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${edu.length > 0 ? `
          <div class="resume-sheet-section">
            <h2 class="resume-sheet-heading">Education</h2>
            ${edu.map(e => `
              <div class="resume-sheet-item">
                <div class="resume-sheet-item-header">
                  <span>${esc(e.institution)}</span>
                  <span>${esc(e.startYear)} — ${esc(e.endYear)}</span>
                </div>
                <div class="resume-sheet-item-sub">${esc(e.degree)} ${e.department ? `in ${esc(e.department)}` : ''}</div>
                <p class="resume-sheet-item-desc">${esc(e.description)}</p>
                ${e.grade ? `<div style="font-size:0.85rem;color:var(--accent-secondary);margin-top:2px;">Grade: ${esc(e.grade)}</div>` : ''}
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${skills.length > 0 ? `
          <div class="resume-sheet-section">
            <h2 class="resume-sheet-heading">Skills & Technical Proficiencies</h2>
            <div class="resume-sheet-tags">
              ${skills.map(s => `<span class="resume-sheet-tag" style="padding:4px 10px;font-size:0.85rem;">${esc(s.name)} (${s.percentage}%)</span>`).join('')}
            </div>
          </div>
        ` : ''}

        ${projects.length > 0 ? `
          <div class="resume-sheet-section">
            <h2 class="resume-sheet-heading">Key Projects</h2>
            ${projects.slice(0, 3).map(pr => `
              <div class="resume-sheet-item">
                <div class="resume-sheet-item-header">
                  <span>${esc(pr.title)}</span>
                  <span>${esc(pr.category || '')}</span>
                </div>
                <p class="resume-sheet-item-desc">${esc(pr.description)}</p>
                ${pr.technologies && pr.technologies.length ? `
                  <div class="resume-sheet-tags">
                    ${pr.technologies.map(t => `<span class="resume-sheet-tag">${esc(t)}</span>`).join('')}
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${certs.length > 0 ? `
          <div class="resume-sheet-section">
            <h2 class="resume-sheet-heading">Certifications</h2>
            ${certs.map(c => `
              <div class="resume-sheet-item" style="margin-bottom:8px;">
                <div class="resume-sheet-item-header">
                  <span>${esc(c.name)}</span>
                  <span>${esc(c.date)}</span>
                </div>
                <div class="resume-sheet-item-sub">${esc(c.organization)} ${c.credentialId ? `(ID: ${esc(c.credentialId)})` : ''}</div>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;

    modal.classList.add('active');
    refreshIcons();
  }

  /* ── Achievements ─────────────────────────────────────────── */
  function renderAchievements() {
    const section = document.getElementById('achievements');
    const grid = document.getElementById('achievementsGrid');
    const achList = Array.isArray(data.achievements) ? data.achievements : [];
    setVisible(section, achList.length > 0);
    if (!grid || achList.length === 0) {
      if (grid) grid.innerHTML = '';
      return;
    }

    grid.innerHTML = achList.map(a => {
      const hasImage = !!a.image;
      return `
        <div class="achievement-card reveal ${hasImage ? 'has-achieve-image' : ''}">
          ${hasImage ? `
            <div class="achievement-img-wrapper">
              <img src="${a.image}" alt="${a.title}" loading="lazy" onerror="this.closest('.achievement-img-wrapper').style.display='none';">
            </div>
          ` : ''}
          <div class="achievement-header-row">
            <span class="achievement-icon">${a.icon || '🏆'}</span>
            ${a.category ? `<span class="achievement-category">${a.category}</span>` : ''}
          </div>
          <h3 class="achievement-title">${a.title}</h3>
          <p class="achievement-desc">${a.description || ''}</p>
          <div class="achievement-meta">
            <span class="achievement-date">${a.date || ''}</span>
          </div>
        </div>
      `;
    }).join('');

    refreshIcons();
  }

  /* ── Contact ──────────────────────────────────────────────── */
  function updateContactCardVisibility() {
    const p = data.profile || {};
    const socials = data.socialLinks || {};
    const hasSocial = Object.entries(socials).some(([k, val]) => (k === 'custom' ? (Array.isArray(val) && val.length > 0) : !!val));
    const hasDetails = !!(p.email || p.phone || p.location || hasSocial);
    const infoCard = document.getElementById('contactInfoCard');
    const grid = document.querySelector('#contact .contact-grid');
    setVisible(infoCard, hasDetails);
    if (grid) grid.classList.toggle('is-form-only', !hasDetails);
  }

  function renderContact() {
    const p = data.profile || {};
    const email = (p.email || '').trim();
    const googleEmail = (p.googleEmail || p.email || '').trim();
    const phone = (p.phone || '').trim();
    const location = (p.location || '').trim();

    setText('contactEmail', email);
    setVisible('contactEmailRow', !!email, 'flex');
    setText('contactPhone', phone);
    setVisible('contactPhoneRow', !!phone, 'flex');
    setText('contactLocation', location);
    setVisible('contactLocationRow', !!location, 'flex');
    setVisible('contactDetailsList', !!(email || phone || location), 'flex');

    const submitBtnText = document.getElementById('contactSubmitBtnText');
    if (submitBtnText) {
      submitBtnText.textContent = googleEmail ? 'Send Message to My Email' : 'Send Message';
    }

    // Update Direct Email button only when owner email is configured
    const directBtn = document.getElementById('directEmailBtn');
    const directDivider = document.getElementById('directEmailDivider');
    if (directBtn) {
      if (googleEmail) {
        directBtn.href = `mailto:${encodeURIComponent(googleEmail)}?subject=${encodeURIComponent('Portfolio Inquiry' + (p.name ? ' for ' + p.name : ''))}`;
        setVisible(directBtn, true, 'inline-flex');
        setVisible(directDivider, true);
      } else {
        directBtn.href = '#';
        setVisible(directBtn, false);
        setVisible(directDivider, false);
      }
    }
    updateContactCardVisibility();
  }

  /* ── Social Links ─────────────────────────────────────────── */
  // Inline SVGs for brand icons (Lucide removed brand icons)
  const socialSvgMap = {
    github: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>',
    linkedin: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>',
    instagram: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>',
    youtube: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>',
    twitter: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
    facebook: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>',
    website: '<i data-lucide="globe"></i>'
  };

  function renderSocial() {
    const socials = data.socialLinks;

    let html = '';
    for (const [key, url] of Object.entries(socials)) {
      if (key === 'custom') continue;
      if (url) {
        const icon = socialSvgMap[key] || '<i data-lucide="link"></i>';
        html += `<a href="${url}" target="_blank" rel="noopener" class="social-link" aria-label="${key}">${icon}</a>`;
      }
    }

    // Custom socials
    if (socials.custom) {
      socials.custom.forEach(c => {
        html += `<a href="${c.url}" target="_blank" rel="noopener" class="social-link" aria-label="${c.name}"><i data-lucide="link"></i></a>`;
      });
    }

    const socialEl = document.getElementById('socialLinks');
    const footerEl = document.getElementById('footerSocial');
    if (socialEl) socialEl.innerHTML = html;
    if (footerEl) footerEl.innerHTML = html;
    updateContactCardVisibility();
  }

  /* ── Status Badge ─────────────────────────────────────────── */
  function renderStatus() {
    const badge = document.getElementById('statusBadge');
    if (!badge) return;
    if (data.profile.statusActive === true && data.profile.status) {
      badge.style.display = 'inline-flex';
      const textEl = badge.querySelector('.status-text');
      if (textEl) textEl.textContent = data.profile.status;
    } else {
      badge.style.display = 'none';
    }
  }

  /* ── SEO ───────────────────────────────────────────────────── */
  function updateSEO() {
    const seo = data.seo || {};
    const p = data.profile || {};
    const titleStr = seo.title || (p.name && p.title ? `${p.name} | ${p.title}` : (p.name || p.title || 'Portfolio'));
    document.title = titleStr;

    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', seo.description || p.bio || '');

    const keywords = document.querySelector('meta[name="keywords"]');
    if (keywords) keywords.setAttribute('content', seo.keywords || '');

    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', titleStr);

    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', seo.description || p.bio || '');

    const ldEl = document.getElementById('seoJsonLd');
    if (ldEl) {
      try {
        ldEl.textContent = JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Person',
          name: p.name || '',
          jobTitle: p.title || '',
          ...(p.company ? { worksFor: { '@type': 'Organization', name: p.company } } : {}),
          url: '',
          sameAs: []
        });
      } catch (e) {}
    }
  }

  /* ── Typing Effect ────────────────────────────────────────── */
  let _typingTimerId = null;
  function setupTypingEffect() {
    const el = document.getElementById('typingText');
    if (!el) return;
    if (_typingTimerId) {
      clearTimeout(_typingTimerId);
      _typingTimerId = null;
    }
    const texts = Array.isArray(data.profile.typingTexts) ? data.profile.typingTexts.filter(Boolean) : [];
    if (texts.length === 0) {
      el.textContent = '';
      return;
    }
    let textIndex = 0, charIndex = 0, isDeleting = false;

    function type() {
      const currentTexts = Array.isArray(data.profile.typingTexts) ? data.profile.typingTexts.filter(Boolean) : [];
      if (currentTexts.length === 0) {
        el.textContent = '';
        return;
      }
      if (textIndex >= currentTexts.length) textIndex = 0;
      const current = currentTexts[textIndex];
      if (isDeleting) {
        el.textContent = current.substring(0, Math.max(0, charIndex - 1));
        charIndex = Math.max(0, charIndex - 1);
      } else {
        el.textContent = current.substring(0, Math.min(current.length, charIndex + 1));
        charIndex = Math.min(current.length, charIndex + 1);
      }

      let speed = isDeleting ? 50 : 100;

      if (!isDeleting && charIndex >= current.length) {
        speed = 2000;
        isDeleting = true;
      } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        textIndex = (textIndex + 1) % currentTexts.length;
        speed = 500;
      }

      _typingTimerId = setTimeout(type, speed);
    }

    type();
  }

  /* ── Navigation ───────────────────────────────────────────── */
  function setupNavigation() {
    const navbar = document.getElementById('navbar');
    const mobileBtn = document.getElementById('mobileMenuBtn');
    const navLinks = document.getElementById('navLinks');
    const themeToggle = document.getElementById('themeToggle');
    const backToTop = document.getElementById('backToTop');

    // Scroll effects
    window.addEventListener('scroll', () => {
      // Navbar scroll
      navbar.classList.toggle('scrolled', window.scrollY > 50);

      // Active section
      const sections = document.querySelectorAll('.section, .hero');
      let current = '';
      sections.forEach(section => {
        const rect = section.getBoundingClientRect();
        if (rect.top <= 200) current = section.id;
      });
      
      document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.toggle('active', link.dataset.section === current);
      });
    });

    // Mobile menu
    mobileBtn.addEventListener('click', () => {
      mobileBtn.classList.toggle('active');
      navLinks.classList.toggle('open');
    });

    // Close mobile menu on link click
    navLinks.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        mobileBtn.classList.remove('active');
        navLinks.classList.remove('open');
      });
    });

    // Setup Theme Buttons (Segmented Dark & White controls across navbar, drawer, and floating mobile dock)
    function handleThemeSwitch(nextMode) {
      if (nextMode !== 'light' && nextMode !== 'dark') return;
      const html = document.documentElement;
      html.setAttribute('data-theme', nextMode);
      try {
        localStorage.setItem('portfolio-theme', nextMode);
        sessionStorage.setItem('portfolio-theme-user-toggle', nextMode);
      } catch(e) {}
      applySettings(nextMode);
      window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: nextMode } }));
      refreshIcons();
    }

    document.querySelectorAll('[data-theme-mode]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        if (e) e.preventDefault();
        const mode = btn.dataset.themeMode;
        if (mode === 'dark' || mode === 'light') {
          handleThemeSwitch(mode);
        }
      });
    });

    // Theme toggle fallback/legacy button
    if (themeToggle) {
      themeToggle.addEventListener('click', (e) => {
        if (e) e.preventDefault();
        const html = document.documentElement;
        const current = html.getAttribute('data-theme') || localStorage.getItem('portfolio-theme') || 'dark';
        const next = current === 'dark' ? 'light' : 'dark';
        handleThemeSwitch(next);
      });
    }

    // Back to top
    if (backToTop) {
      backToTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // Footer year
    const yearEl = document.getElementById('footerYear');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    // Certificate modal close
    const certModalClose = document.getElementById('certModalClose');
    const certModal = document.getElementById('certModal');
    if (certModalClose) {
      certModalClose.addEventListener('click', () => certModal.classList.remove('active'));
    }
    if (certModal) {
      certModal.addEventListener('click', (e) => {
        if (e.target === certModal) certModal.classList.remove('active');
      });
    }

    // Resume modal close
    const resumeModalClose = document.getElementById('resumeModalClose');
    const resumeModal = document.getElementById('resumeModal');
    if (resumeModalClose) {
      resumeModalClose.addEventListener('click', () => resumeModal.classList.remove('active'));
    }
    if (resumeModal) {
      resumeModal.addEventListener('click', (e) => {
        if (e.target === resumeModal) resumeModal.classList.remove('active');
      });
    }

    // Project Detail Modal close
    const projectDetailModalClose = document.getElementById('projectDetailModalClose');
    const projectDetailModal = document.getElementById('projectDetailModal');
    if (projectDetailModalClose && projectDetailModal) {
      projectDetailModalClose.addEventListener('click', () => projectDetailModal.classList.remove('active'));
    }
    if (projectDetailModal) {
      projectDetailModal.addEventListener('click', (e) => {
        if (e.target === projectDetailModal) projectDetailModal.classList.remove('active');
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && projectDetailModal.classList.contains('active')) {
          projectDetailModal.classList.remove('active');
        }
      });
    }

    // Skills filter
    document.getElementById('skillsFilter').addEventListener('click', (e) => {
      if (e.target.classList.contains('filter-btn')) {
        document.querySelectorAll('#skillsFilter .filter-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        renderSkills(e.target.dataset.filter);
      }
    });

    // Projects filter
    document.getElementById('projectsFilter').addEventListener('click', (e) => {
      if (e.target.classList.contains('filter-btn')) {
        document.querySelectorAll('#projectsFilter .filter-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        renderProjects(e.target.dataset.filter);
      }
    });
  }

  /* ── Scroll Reveal ────────────────────────────────────────── */
  function setupScrollReveal() {
    if (typeof IntersectionObserver === 'undefined') {
      document.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          
          // Animate stat counters
          if (entry.target.classList.contains('stat-card')) {
            animateCounter(entry.target.querySelector('.stat-number'));
          }
          
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  }

  function animateCounter(el) {
    if (!el || el.dataset.animated) return;
    el.dataset.animated = 'true';
    const target = parseInt(el.dataset.count) || 0;
    const duration = 1500;
    const start = performance.now();

    function update(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      el.textContent = Math.round(target * eased);
      if (progress < 1) requestAnimationFrame(update);
    }
    requestAnimationFrame(update);
  }

  /* ── Contact Form ─────────────────────────────────────────── */
  let _lastComposedMailto = '';
  function _buildMailtoHref(targetEmail, name, senderEmail, subject, message) {
    if (!targetEmail) return '#';
    const subj = `[Portfolio] ${subject || 'Inquiry'}${name ? ' — from ' + name : ''}`;
    const bodyLines = [];
    if (name) bodyLines.push(`Name: ${name}`);
    if (senderEmail) bodyLines.push(`Email: ${senderEmail}`);
    if (bodyLines.length) bodyLines.push('');
    if (message) bodyLines.push(message);
    return `mailto:${encodeURIComponent(targetEmail)}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
  }

  function setupContactForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    const directBtn = document.getElementById('directEmailBtn');
    if (directBtn) {
      directBtn.addEventListener('click', () => {
        const targetGoogleEmail = (data.profile && (data.profile.googleEmail || data.profile.email)) ? (data.profile.googleEmail || data.profile.email).trim() : '';
        if (!targetGoogleEmail) return;
        const name = (document.getElementById('contactName')?.value || '').trim();
        const email = (document.getElementById('contactEmailInput')?.value || '').trim();
        const subject = (document.getElementById('contactSubject')?.value || '').trim();
        const message = (document.getElementById('contactMessage')?.value || '').trim();
        if (name || email || subject || message) {
          directBtn.href = _buildMailtoHref(targetGoogleEmail, name, email, subject, message);
        } else if (_lastComposedMailto) {
          directBtn.href = _lastComposedMailto;
        }
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const nameEl = document.getElementById('contactName');
      const emailEl = document.getElementById('contactEmailInput');
      const subjectEl = document.getElementById('contactSubject');
      const messageEl = document.getElementById('contactMessage');
      const submitBtn = document.getElementById('contactSubmitBtn');
      const submitBtnText = document.getElementById('contactSubmitBtnText');

      const name = nameEl ? nameEl.value.trim() : '';
      const email = emailEl ? emailEl.value.trim() : '';
      const subject = (subjectEl && subjectEl.value.trim()) ? subjectEl.value.trim() : 'New Portfolio Contact Message';
      const message = messageEl ? messageEl.value.trim() : '';

      if (!name || !email || !message) {
        showToast('Please fill in your name, email, and message', 'error');
        return;
      }

      // Target email (custom Gmail/Google Email or display email)
      const targetGoogleEmail = (data.profile && (data.profile.googleEmail || data.profile.email)) ? (data.profile.googleEmail || data.profile.email).trim() : '';
      if (targetGoogleEmail) {
        _lastComposedMailto = _buildMailtoHref(targetGoogleEmail, name, email, subject, message);
        if (directBtn) directBtn.href = _lastComposedMailto;
      }

      // Set loading state on button
      if (submitBtn) {
        submitBtn.disabled = true;
        if (submitBtnText) submitBtnText.innerHTML = `<span class="btn-spinner"></span> ${targetGoogleEmail ? 'Sending to Email...' : 'Sending Message...'}`;
      }

      let emailSent = false;
      let needsActivation = false;
      let emailNotice = '';

      // 1. Deliver directly to Email via FormSubmit AJAX API if owner email is configured
      if (targetGoogleEmail) {
        if (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:') {
          emailNotice = 'FormSubmit requires an http/https site URL';
        } else {
          try {
            const response = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(targetGoogleEmail)}`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
              },
              body: JSON.stringify({
                name: name,
                email: email,
                _subject: `[Portfolio] ${subject} — from ${name}`,
                message: message,
                _replyto: email,
                _template: 'table',
                _captcha: 'false'
              })
            });

            const resJson = await response.json().catch(() => ({}));
            if (response.ok && (resJson.success === 'true' || resJson.success === true)) {
              emailSent = true;
              console.log('✅ Message delivered to Email via FormSubmit');
            } else {
              emailNotice = resJson.message || `Email relay status ${response.status}`;
              if (/activat/i.test(emailNotice)) {
                needsActivation = true;
              }
              console.warn('FormSubmit relay notice:', emailNotice, resJson);
            }
          } catch (err) {
            emailNotice = (err && err.message) || 'Network/CORS blocked';
            console.warn('FormSubmit send attempt notice:', err);
          }
        }
      }

      // 2. Save message to Local Storage + broadcast real-time to Admin
      if (store.addMessage) {
        store.addMessage({ name, email, subject, message, date: new Date().toISOString() });
      }
      
      // 3. Save message to Supabase DB (real-time admin inbox)
      if (window.SupabaseData && typeof window.SupabaseData.saveContactMessage === 'function') {
        try {
          const profileId = data._profileId || null;
          await window.SupabaseData.saveContactMessage(profileId, name, email, `${subject ? '[' + subject + '] ' : ''}${message}`);
          console.log('✅ Message recorded in Supabase DB');
        } catch (dbErr) {
          console.warn('Supabase message save error:', dbErr);
        }
      }

      // Reset loading state
      if (submitBtn) {
        submitBtn.disabled = false;
        if (submitBtnText) submitBtnText.textContent = targetGoogleEmail ? 'Send Message to My Email' : 'Send Message';
      }

      form.reset();

      if (emailSent) {
        showToast('Message sent directly to email! 🚀✉️', 'success');
      } else if (needsActivation) {
        showToast('Saved to portfolio inbox! Email delivery awaits 1-time FormSubmit activation — or use "Open Directly in Mail App".', 'info');
      } else if (targetGoogleEmail && emailNotice) {
        showToast('Saved to portfolio inbox! Use "Open Directly in Mail App" to send straight from your email app.', 'info');
      } else {
        showToast('Message submitted to portfolio inbox! 🎉', 'success');
      }
    });
  }

  /* ── Event Listeners ──────────────────────────────────────── */
  function setupEventListeners() {
    function applyLiveSyncPayload(payload) {
      if (!payload) return;
      let changed = false;
      if (payload.data) {
        data = sanitizeData(payload.data);
        changed = true;
      }
      if (payload.settings) {
        settings = payload.settings;
        sessionStorage.removeItem('portfolio-theme-user-toggle');
        if (payload.themeMode) {
          try { localStorage.setItem('portfolio-theme', payload.themeMode); } catch (e) {}
        }
        applySettings(payload.themeMode);
        changed = true;
      } else if (payload.theme) {
        if (!settings) settings = {};
        settings.activeTheme = payload.theme;
        sessionStorage.removeItem('portfolio-theme-user-toggle');
        const isNativeLight = typeof ThemeSystem !== 'undefined' && ThemeSystem.isThemeLight && ThemeSystem.isThemeLight(payload.theme);
        const newMode = isNativeLight ? 'light' : 'dark';
        try { localStorage.setItem('portfolio-theme', newMode); } catch (e) {}
        applySettings(newMode);
        changed = true;
      }
      if (changed) {
        renderAll();
        refreshIcons();
      }
    }

    // Listen for instant BroadcastChannel sync across tabs
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const liveChannel = new BroadcastChannel('portfolio_live_sync');
        liveChannel.addEventListener('message', (e) => {
          applyLiveSyncPayload(e.data);
        });
      }
    } catch (e) {}

    // Listen for data updates from admin in the same window
    window.addEventListener('portfolio-updated', (e) => {
      applyLiveSyncPayload({ data: e.detail });
    });

    // Listen for cross-tab storage updates from the admin dashboard
    window.addEventListener('storage', (e) => {
      if (e.key === 'portfolio_data' || e.key === 'portfolio_published' || e.key === 'portfolio_last_published') {
        data = sanitizeData(store.getPublishedData ? store.getPublishedData() : data);
        settings = store.getSettings ? store.getSettings() : settings;
        sessionStorage.removeItem('portfolio-theme-user-toggle');
        applySettings();
        renderAll();
        refreshIcons();
      } else if (e.key === 'portfolio_settings') {
        settings = store.getSettings ? store.getSettings() : settings;
        sessionStorage.removeItem('portfolio-theme-user-toggle');
        applySettings();
        renderAll();
        refreshIcons();
      } else if (e.key === 'portfolio-theme' || e.key === 'portfolio_theme') {
        const newMode = localStorage.getItem('portfolio-theme') || 'dark';
        document.documentElement.setAttribute('data-theme', newMode);
        applySettings(newMode);
        refreshIcons();
      }
    });

    window.addEventListener('settings-updated', (e) => {
      if (e.detail) applyLiveSyncPayload({ settings: e.detail });
    });

    window.addEventListener('theme-changed', () => {
      settings = store.getSettings ? store.getSettings() : settings;
      sessionStorage.removeItem('portfolio-theme-user-toggle');
      applySettings();
    });

    // Listen for direct postMessage from Admin Design Studio for instant zero-latency updates
    window.addEventListener('message', (e) => {
      if (!e.data) return;
      if (e.data.type === 'full-sync') {
        applyLiveSyncPayload(e.data);
      }
      if (e.data.type === 'portfolio-data-updated' && e.data.data) {
        applyLiveSyncPayload({ data: e.data.data });
      }
      if (e.data.type === 'apply-theme' && e.data.theme) {
        applyLiveSyncPayload({ theme: e.data.theme, settings: e.data.settings });
      }
      if (e.data.type === 'settings-updated' && e.data.settings) {
        applyLiveSyncPayload({ settings: e.data.settings });
      }
    });

    // Fallback poller for same-origin tabs or environments where storage events don't fire
    setInterval(() => {
      const newData = sanitizeData(store.getPublishedData ? store.getPublishedData() : data);
      const newSettings = store.getSettings ? store.getSettings() : settings;
      let changed = false;
      if (JSON.stringify(newData) !== JSON.stringify(data)) {
        data = newData;
        changed = true;
      }
      if (JSON.stringify(newSettings) !== JSON.stringify(settings)) {
        settings = newSettings;
        applySettings();
        changed = true;
      }
      if (changed) {
        renderAll();
        refreshIcons();
      }
    }, 2500);
  }

  /* ── Utilities ────────────────────────────────────────────── */
  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text || '';
  }

  function esc(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    const iconMap = { success: 'check-circle', error: 'alert-circle', info: 'info' };
    toast.className = `toast ${type}`;
    toast.innerHTML = `<i data-lucide="${iconMap[type]}" class="toast-icon"></i>${message}`;
    container.appendChild(toast);
    refreshIcons();
    
    setTimeout(() => {
      toast.classList.add('removing');
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  /* ── Start ────────────────────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', init);
})();
