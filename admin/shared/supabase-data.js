/*  ═══════════════════════════════════════════════════════════════
    SUPABASE DATA LAYER — Read/Write portfolio data to Supabase DB
    
    Admin (authenticated) → writes to Supabase
    Public site (anon)    → reads from Supabase
    ═══════════════════════════════════════════════════════════════ */

const SB_URL  = 'https://pmnqgrrevcmzqebowjtq.supabase.co';
const SB_KEY  = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBtbnFncnJldmNtenFlYm93anRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY0OTg3MDUsImV4cCI6MjEwMjA3NDcwNX0.fngIxxH80ZgaE7mNluchHhMA_nZlnbfCTulcFL8o494';
const SB_REST = SB_URL + '/rest/v1/';

/* ── REST helpers (work without supabase-js, perfect for public site) ── */
let _lastSbError = null;

async function _sbRequest(method, url, token, data, prefer = 'return=representation') {
  _lastSbError = null;
  const authToken = token || SB_KEY;
  const opts = {
    method,
    cache: 'no-store',
    headers: {
      'apikey': SB_KEY,
      'Authorization': 'Bearer ' + authToken,
      'Content-Type': 'application/json',
      'Prefer': prefer
    }
  };
  if (data !== undefined) {
    opts.body = JSON.stringify(data);
  }
  const res = await fetch(url, opts);
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    _lastSbError = { status: res.status, message: errText || res.statusText || `HTTP ${res.status}`, url };
    console.error(`Supabase ${method} ${url} failed:`, res.status, errText);
    return null;
  }
  const text = await res.text();
  if (!text) return [];
  try { return JSON.parse(text); } catch { return []; }
}

function getLastSbError() {
  return _lastSbError;
}

async function sbGet(table, params = '') {
  const url = SB_REST + table + (params ? '?' + params : '');
  return _sbRequest('GET', url, SB_KEY);
}

async function sbPost(table, data, token) {
  return _sbRequest('POST', SB_REST + table, token, data);
}

async function sbPatch(table, params, data, token) {
  return _sbRequest('PATCH', SB_REST + table + '?' + params, token, data);
}

async function sbDelete(table, params, token) {
  return _sbRequest('DELETE', SB_REST + table + '?' + params, token);
}

async function sbUpsert(table, data, token) {
  return _sbRequest('POST', SB_REST + table, token, data, 'return=representation,resolution=merge-duplicates');
}

function deduplicateData(d) {
  if (!d || typeof d !== 'object') return d;
  if (typeof window !== 'undefined' && window.PortfolioStore && typeof window.PortfolioStore.deduplicateData === 'function') {
    return window.PortfolioStore.deduplicateData(d);
  }
  if (Array.isArray(d.skills)) {
    const s = new Set();
    d.skills = d.skills.filter(x => { const k = String(x.name || x.id || '').toLowerCase().trim(); if (!k || s.has(k)) return false; s.add(k); return true; });
  }
  if (Array.isArray(d.projects)) {
    const s = new Set();
    d.projects = d.projects.filter(x => { const k = String(x.title || x.id || '').toLowerCase().trim(); if (!k || s.has(k)) return false; s.add(k); return true; });
  }
  if (Array.isArray(d.experience)) {
    const s = new Set();
    d.experience = d.experience.filter(x => { const k = (String(x.organization || '') + '::' + String(x.position || '')).toLowerCase().trim(); if (!k || s.has(k)) return false; s.add(k); return true; });
  }
  if (Array.isArray(d.education)) {
    const s = new Set();
    d.education = d.education.filter(x => { const k = (String(x.institution || '') + '::' + String(x.degree || '')).toLowerCase().trim(); if (!k || s.has(k)) return false; s.add(k); return true; });
  }
  if (Array.isArray(d.certificates)) {
    const s = new Set();
    d.certificates = d.certificates.filter(x => { const k = (String(x.name || '') + '::' + String(x.organization || '')).toLowerCase().trim(); if (!k || s.has(k)) return false; s.add(k); return true; });
  }
  if (Array.isArray(d.achievements)) {
    const s = new Set();
    d.achievements = d.achievements.filter(x => { const k = String(x.title || x.id || '').toLowerCase().trim(); if (!k || s.has(k)) return false; s.add(k); return true; });
  }
  if (d.about && Array.isArray(d.about.stats)) {
    const s = new Set();
    d.about.stats = d.about.stats.filter(x => { const k = String(x.label || '').toLowerCase().trim(); if (!k || s.has(k)) return false; s.add(k); return true; });
  }
  return d;
}

/* ══════════════════════════════════════════════════════════════
   PUBLIC READ — Fetch all portfolio data from Supabase (no auth)
   ══════════════════════════════════════════════════════════════ */

async function fetchPortfolioFromSupabase() {
  try {
    // Fetch all tables in parallel
    const [
      profiles,
      aboutRows,
      aboutStatsRows,
      skillsRows,
      projectsRows,
      experienceRows,
      educationRows,
      certificatesRows,
      achievementsRows,
      socialRows,
      settingsRows,
      seoRows,
      messagesRows
    ] = await Promise.all([
      sbGet('profiles', 'limit=1'),
      sbGet('about_detail', 'limit=1'),
      sbGet('about_stats', 'order=sort_order.asc'),
      sbGet('skills', 'is_published=eq.true&order=sort_order.asc'),
      sbGet('projects', 'is_published=eq.true&order=sort_order.asc'),
      sbGet('experience', 'is_published=eq.true&order=sort_order.asc'),
      sbGet('education', 'is_published=eq.true&order=sort_order.asc'),
      sbGet('certificates', 'is_published=eq.true&order=sort_order.asc'),
      sbGet('achievements', 'is_published=eq.true&order=sort_order.asc'),
      sbGet('social_links', 'order=sort_order.asc'),
      sbGet('site_settings', 'limit=1'),
      sbGet('seo_settings', 'limit=1'),
      sbGet('contact_messages', 'order=created_at.desc')
    ]);

    // If no profile exists or response is invalid, return null (use defaults)
    if (!Array.isArray(profiles) || profiles.length === 0) {
      console.warn('No profile found in Supabase, using defaults');
      return null;
    }

    const p = profiles[0];
    const about = (Array.isArray(aboutRows) && aboutRows[0]) ? aboutRows[0] : {};
    const seo = (Array.isArray(seoRows) && seoRows[0]) ? seoRows[0] : {};
    const siteSettings = (Array.isArray(settingsRows) && settingsRows[0]) ? settingsRows[0] : {};

    // Build social links object
    const socialLinks = {
      github: '', linkedin: '', instagram: '', youtube: '',
      twitter: '', facebook: '', website: '', custom: []
    };
    if (Array.isArray(socialRows)) {
      socialRows.forEach(s => {
        if (s.is_custom) {
          socialLinks.custom.push({ name: s.platform, url: s.url });
        } else if (socialLinks.hasOwnProperty(s.platform)) {
          socialLinks[s.platform] = s.url || '';
        }
      });
    }

    // Read metadata maps from theme if present
    let pm = {};
    let expMeta = {};
    let achMeta = {};
    let certMeta = {};
    let eduMeta = {};
    let editorialMeta = {};
    if (siteSettings.theme && typeof siteSettings.theme === 'string' && siteSettings.theme.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(siteSettings.theme);
        pm = parsed.projectMeta || {};
        expMeta = parsed.experienceMeta || {};
        achMeta = parsed.achievementMeta || {};
        certMeta = parsed.certificateMeta || {};
        eduMeta = parsed.educationMeta || {};
        editorialMeta = parsed.editorialMeta || {};
      } catch(e) {}
    }

    const defaultEditorial = (typeof getDefaultData === 'function' ? getDefaultData() : (window.PortfolioStore ? window.PortfolioStore.getDefaultData() : { profile: {}, about: {} }));
    const defProf = defaultEditorial.profile || {};
    const defAbout = defaultEditorial.about || {};

    // Map DB rows → app data shape
    const data = {
      _profileId: p.id,
      profile: {
        name: p.name || '',
        brandName: editorialMeta.brandName || defProf.brandName || 'MAGENDRA.',
        greeting: editorialMeta.greeting || defProf.greeting || "Hey, I'm a",
        title: p.title || '',
        company: p.company || '',
        companyRole: p.company_role || '',
        heroTagline: editorialMeta.heroTagline || defProf.heroTagline || 'Great tech should feel invisible.',
        heroSubtext: editorialMeta.heroSubtext || defProf.heroSubtext || '',
        ctaLabel: editorialMeta.ctaLabel || defProf.ctaLabel || 'Get in touch',
        bio: p.bio || '',
        location: p.location || '',
        email: p.email || '',
        phone: p.phone || '',
        education: p.education || '',
        status: p.status || 'Available for Projects',
        statusActive: p.status_active !== false,
        profileImage: p.profile_image || '',
        resumeUrl: p.resume_url || '',
        typingTexts: p.typing_texts || ['AI Builder', 'Full Stack Developer'],
        heroCards: p.hero_cards || defProf.heroCards || ['Autonomous AI', 'Full-Stack Systems', 'Agentic Workflows', 'Scalable Cloud']
      },
      about: {
        sectionTag: editorialMeta.sectionTag || defAbout.sectionTag || 'Behind the Designs',
        headline: editorialMeta.headline || defAbout.headline || 'Shaping Experiences That Make Life Simpler',
        ctaSubtext: editorialMeta.ctaSubtext || defAbout.ctaSubtext || "Let's Build Something Meaningful Together",
        trustedLabel: editorialMeta.trustedLabel || defAbout.trustedLabel || "Trusted by Brands I've Helped Shape",
        trustedBrands: Array.isArray(editorialMeta.trustedBrands) && editorialMeta.trustedBrands.length > 0 ? editorialMeta.trustedBrands : (defAbout.trustedBrands || []),
        showcaseMode: editorialMeta.showcaseMode || defAbout.showcaseMode || 'projects',
        showcaseImages: Array.isArray(editorialMeta.showcaseImages) ? editorialMeta.showcaseImages : (defAbout.showcaseImages || ['', '', '']),
        introduction: about.introduction || '',
        experience: about.experience || '',
        interests: about.interests || '',
        careerGoals: about.career_goals || '',
        summary: about.summary || '',
        stats: (Array.isArray(aboutStatsRows) ? aboutStatsRows : []).map(s => ({
          id: s.id,
          label: s.label,
          value: s.value,
          icon: s.icon
        }))
      },
      skills: (Array.isArray(skillsRows) && skillsRows.length > 0) ? skillsRows.map((s, i) => ({
        id: s.id,
        _dbId: s.id,
        name: s.name,
        category: s.category || 'Programming',
        percentage: s.percentage || 50,
        icon: s.icon || '⚡',
        order: s.sort_order || i
      })) : (typeof getDefaultData === 'function' ? getDefaultData().skills : (window.PortfolioStore ? window.PortfolioStore.getDefaultData().skills : [])),
      projects: (Array.isArray(projectsRows) && projectsRows.length > 0) ? projectsRows.map((p, i) => {
        const pMeta = pm[p.id] || pm[p.title] || {};
        return {
          id: p.id,
          _dbId: p.id,
          title: p.title,
          shortDescription: p.short_description || pMeta.shortDescription || p.description || '',
          description: p.description || '',
          image: p.image || pMeta.image || '',
          additionalImages: (Array.isArray(p.additional_images) && p.additional_images.length > 0) ? p.additional_images : (pMeta.additionalImages || []),
          videoUrl: p.video_url || pMeta.videoUrl || '',
          videoPoster: p.video_poster || pMeta.videoPoster || '',
          isFeatured: p.is_featured !== undefined ? p.is_featured : (pMeta.isFeatured !== false),
          technologies: p.technologies || [],
          githubUrl: p.github_url || '',
          liveUrl: p.live_url || '',
          category: p.category || 'Web',
          status: p.status || 'Active',
          order: p.sort_order !== undefined ? p.sort_order : i
        };
      }) : (typeof getDefaultData === 'function' ? getDefaultData().projects : (window.PortfolioStore ? window.PortfolioStore.getDefaultData().projects : [])),
      experience: (Array.isArray(experienceRows) && experienceRows.length > 0) ? experienceRows.map((e, i) => {
        const eMeta = expMeta[e.id] || expMeta[e.organization] || {};
        return {
          id: e.id,
          _dbId: e.id,
          organization: e.organization,
          position: e.position || '',
          startDate: e.start_date || '',
          endDate: e.end_date || 'Present',
          description: e.description || '',
          technologies: e.technologies || [],
          location: e.location || '',
          image: e.image || eMeta.image || '',
          order: e.sort_order || i
        };
      }) : (typeof getDefaultData === 'function' ? getDefaultData().experience : (window.PortfolioStore ? window.PortfolioStore.getDefaultData().experience : [])),
      education: (Array.isArray(educationRows) && educationRows.length > 0) ? educationRows.map((e, i) => {
        const edMeta = eduMeta[e.id] || eduMeta[e.institution] || {};
        return {
          id: e.id,
          _dbId: e.id,
          institution: e.institution,
          degree: e.degree || '',
          department: e.department || '',
          startYear: e.start_year || '',
          endYear: e.end_year || '',
          description: e.description || '',
          grade: e.grade || '',
          image: e.image || edMeta.image || '',
          order: e.sort_order || i
        };
      }) : (typeof getDefaultData === 'function' ? getDefaultData().education : (window.PortfolioStore ? window.PortfolioStore.getDefaultData().education : [])),
      certificates: (Array.isArray(certificatesRows) && certificatesRows.length > 0) ? certificatesRows.map((c, i) => {
        const cMeta = certMeta[c.id] || certMeta[c.name] || {};
        return {
          id: c.id,
          _dbId: c.id,
          name: c.name,
          organization: c.organization || '',
          date: c.date || '',
          credentialId: c.credential_id || '',
          credentialUrl: c.credential_url || cMeta.credentialUrl || '',
          image: c.image || cMeta.image || '',
          order: c.sort_order || i
        };
      }) : (typeof getDefaultData === 'function' ? getDefaultData().certificates : (window.PortfolioStore ? window.PortfolioStore.getDefaultData().certificates : [])),
      achievements: (Array.isArray(achievementsRows) && achievementsRows.length > 0) ? achievementsRows.map((a, i) => {
        const aMeta = achMeta[a.id] || achMeta[a.title] || {};
        return {
          id: a.id,
          _dbId: a.id,
          title: a.title,
          description: a.description || '',
          category: a.category || 'Recognition',
          date: a.date || '',
          icon: a.icon || '🏆',
          image: a.image || aMeta.image || '',
          order: a.sort_order || i
        };
      }) : (typeof getDefaultData === 'function' ? getDefaultData().achievements : (window.PortfolioStore ? window.PortfolioStore.getDefaultData().achievements : [])),
      socialLinks,
      seo: {
        title: seo.title || '',
        description: seo.description || '',
        keywords: seo.keywords || '',
        ogImage: seo.og_image || '',
        twitterHandle: seo.twitter_handle || ''
      }
    };

    // Build settings & unpack theme if present
    let activeTheme = null;
    let customThemes = [];
    let backgrounds = (typeof ThemeSystem !== 'undefined' && ThemeSystem.getDefaultBackgrounds) ? ThemeSystem.getDefaultBackgrounds() : {};
    let adminTheme = null;
    let mediaLibrary = [];
    let parsedDesignVersion = null;

    if (siteSettings.theme && typeof siteSettings.theme === 'string' && siteSettings.theme.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(siteSettings.theme);
        parsedDesignVersion = parsed.designVersion || null;
        if (parsed.activeTheme) {
          activeTheme = parsed.activeTheme;
          customThemes = parsed.customThemes || [];
        } else if (parsed.colors) {
          activeTheme = parsed;
        }
        if (parsed.backgrounds) backgrounds = parsed.backgrounds;
        if (parsed.adminTheme) adminTheme = parsed.adminTheme;
        if (Array.isArray(parsed.mediaLibrary)) mediaLibrary = parsed.mediaLibrary;
      } catch (e) {}
    }

    // Upgrade legacy default ocean-blue-cyan to new blaze-orange-editorial design once
    if (!parsedDesignVersion && (!activeTheme || activeTheme.id === 'ocean-blue-cyan')) {
      activeTheme = (typeof ThemeSystem !== 'undefined' && ThemeSystem.getStarterTheme)
        ? ThemeSystem.getStarterTheme('blaze-orange-editorial')
        : null;
      adminTheme = activeTheme;
    }

    // If activeTheme is null, default to blaze-orange-editorial starter theme
    if (!activeTheme && typeof ThemeSystem !== 'undefined' && ThemeSystem.getStarterTheme) {
      activeTheme = ThemeSystem.getStarterTheme('blaze-orange-editorial');
    }
    if (!adminTheme) adminTheme = activeTheme;

    // Sync media library with MediaManager if present
    if (typeof MediaManager !== 'undefined' && MediaManager.setLibrary && mediaLibrary.length > 0) {
      MediaManager.setLibrary(mediaLibrary);
    }

    const settings = {
      designVersion: '2.0-blaze-editorial',
      theme: activeTheme?.id || siteSettings.theme || 'blaze-orange-editorial',
      primaryColor: (activeTheme?.colors?.accentPrimary) || siteSettings.primary_color || '#ff5500',
      secondaryColor: (activeTheme?.colors?.accentSecondary) || siteSettings.secondary_color || '#ff7a33',
      glassOpacity: (activeTheme?.advanced?.glassOpacity) ?? (siteSettings.glass_opacity ?? 0.92),
      blurIntensity: (activeTheme?.advanced?.glassBlur) ?? (siteSettings.blur_intensity ?? 18),
      borderRadius: (activeTheme?.advanced?.borderRadius) ?? (siteSettings.border_radius ?? 24),
      shadowStrength: (activeTheme?.advanced?.shadowIntensity) ?? (siteSettings.shadow_strength ?? 0.35),
      backgroundStyle: siteSettings.background_style || 'particles',
      particleDensity: (activeTheme?.advanced?.particleDensity) ?? (siteSettings.particle_density ?? 28),
      animationSpeed: (activeTheme?.advanced?.animationSpeed) ?? (siteSettings.animation_speed ?? 0.8),
      fontFamily: (activeTheme?.advanced?.fontFamily) || siteSettings.font_family || 'Plus Jakarta Sans',
      sectionSpacing: (activeTheme?.advanced?.sectionSpacing) ?? (siteSettings.section_spacing ?? 96),
      animationIntensity: 'normal',
      activeTheme: activeTheme,
      customThemes: customThemes,
      backgrounds: backgrounds,
      adminTheme: adminTheme,
      mediaLibrary: mediaLibrary
    };

    const messages = (Array.isArray(messagesRows) ? messagesRows : []).map(m => ({
      id: m.id,
      _dbId: m.id,
      name: m.name,
      email: m.email,
      message: m.message,
      date: m.created_at,
      read: m.is_read || false
    }));

    const updatedAt = _getMaxIsoTimestamp([
      p.updated_at,
      p.created_at,
      about.updated_at,
      seo.updated_at,
      siteSettings.updated_at
    ]);

    return { data: deduplicateData(data), settings, messages, updatedAt };
  } catch (err) {
    console.error('Failed to fetch portfolio from Supabase:', err);
    return null;
  }
}


function _getMaxIsoTimestamp(candidates) {
  let maxMs = 0;
  let maxIso = '';
  (candidates || []).forEach(val => {
    if (!val) return;
    const ms = new Date(val).getTime();
    if (!Number.isNaN(ms) && ms > maxMs) {
      maxMs = ms;
      maxIso = new Date(ms).toISOString();
    }
  });
  return maxIso || new Date().toISOString();
}

async function fetchLatestUpdateTimestamp() {
  try {
    const [profiles, siteSettingsRows] = await Promise.all([
      sbGet('profiles', 'select=id,updated_at,created_at&limit=1'),
      sbGet('site_settings', 'select=id,updated_at,created_at&limit=1')
    ]);
    const p = Array.isArray(profiles) && profiles[0] ? profiles[0] : {};
    const s = Array.isArray(siteSettingsRows) && siteSettingsRows[0] ? siteSettingsRows[0] : {};
    const tsList = [p.updated_at, p.created_at, s.updated_at, s.created_at].filter(Boolean);
    if (tsList.length === 0) return { updatedAt: '', ts: 0 };
    const iso = _getMaxIsoTimestamp(tsList);
    return { updatedAt: iso, ts: new Date(iso).getTime() };
  } catch {
    return { updatedAt: '', ts: 0 };
  }
}

/* ══════════════════════════════════════════════════════════════
   ADMIN WRITE — Publish all portfolio data to Supabase (auth required)
   ══════════════════════════════════════════════════════════════ */

async function getAuthToken() {
  try {
    const sb = (typeof window !== 'undefined' && window._supabaseClient)
      ? window._supabaseClient
      : (typeof getSupabaseClient === 'function' ? getSupabaseClient() : null);
    if (sb && sb.auth) {
      const { data } = await sb.auth.getSession();
      if (data?.session?.access_token) return data.session.access_token;
    }
  } catch(e) {}
  // Fall back to SB_KEY if no active session
  return SB_KEY;
}

/**
 * Publish full portfolio data to Supabase.
 * Reuses or creates profile if none exists, then upserts all related data.
 */
async function publishToSupabase(portfolioData, settingsData) {
  const token = await getAuthToken();
  if (!token) {
    console.error('Not authenticated — cannot publish to Supabase');
    return { success: false, error: 'Not authenticated' };
  }
  const hasSession = token !== SB_KEY;
  const errors = [];
  function recordWriteFailure(sectionLabel, result) {
    if (result !== null) return;
    const err = getLastSbError();
    const detail = err ? `${err.status || ''} ${err.message || ''}`.trim() : 'Write failed';
    errors.push(`${sectionLabel}: ${detail}`);
  }

  try {
    const d = portfolioData;
    let profileId = d._profileId || null;
    if (!profileId) {
      const existingProfiles = await sbGet('profiles', 'select=id&limit=1');
      if (Array.isArray(existingProfiles) && existingProfiles[0] && existingProfiles[0].id) {
        profileId = existingProfiles[0].id;
      }
    }

    // ── 1. Upsert Profile ──
    const nowIso = new Date().toISOString();
    const profilePayload = {
      name: d.profile.name,
      title: d.profile.title,
      company: d.profile.company,
      company_role: d.profile.companyRole,
      bio: d.profile.bio,
      location: d.profile.location,
      email: d.profile.email,
      phone: d.profile.phone,
      education: d.profile.education,
      status: d.profile.status,
      status_active: d.profile.statusActive,
      profile_image: d.profile.profileImage,
      resume_url: d.profile.resumeUrl,
      typing_texts: d.profile.typingTexts || [],
      hero_cards: d.profile.heroCards || [],
      updated_at: nowIso
    };

    let profile;
    if (profileId) {
      profilePayload.id = profileId;
      const result = await sbUpsert('profiles', profilePayload, token);
      profile = result && result[0] ? result[0] : null;
    } else {
      const result = await sbPost('profiles', profilePayload, token);
      profile = result && result[0] ? result[0] : null;
    }

    if (!profile) {
      const err = getLastSbError();
      const authHint = !hasSession ? ' (Admin auth session expired — please sign out & sign back in)' : '';
      return {
        success: false,
        error: `Failed to save profile${err && err.status ? ` (HTTP ${err.status})` : ''}${authHint}`
      };
    }

    const pid = profile.id;

    // ── 2. Upsert About ──
    const existingAbout = await sbGet('about_detail', 'profile_id=eq.' + pid);
    const aboutPayload = {
      profile_id: pid,
      introduction: d.about.introduction || '',
      experience: d.about.experience || '',
      interests: d.about.interests || '',
      career_goals: d.about.careerGoals || '',
      summary: d.about.summary || '',
      updated_at: nowIso
    };
    if (existingAbout && existingAbout.length > 0) {
      aboutPayload.id = existingAbout[0].id;
      recordWriteFailure('about_detail', await sbUpsert('about_detail', aboutPayload, token));
    } else {
      recordWriteFailure('about_detail', await sbPost('about_detail', aboutPayload, token));
    }

    // ── 3. Replace about_stats ──
    recordWriteFailure('about_stats_clear', await sbDelete('about_stats', 'profile_id=eq.' + pid, token));
    if (d.about.stats && d.about.stats.length > 0) {
      const statsPayload = d.about.stats.map((s, i) => ({
        profile_id: pid,
        label: s.label,
        value: s.value || 0,
        icon: s.icon || 'star',
        sort_order: i
      }));
      recordWriteFailure('about_stats', await sbPost('about_stats', statsPayload, token));
    }

    // ── 4. Replace skills ──
    recordWriteFailure('skills_clear', await sbDelete('skills', 'profile_id=eq.' + pid, token));
    if (d.skills && d.skills.length > 0) {
      const skillsPayload = d.skills.map((s, i) => ({
        profile_id: pid,
        name: s.name,
        category: s.category || 'Programming',
        percentage: s.percentage || 50,
        icon: s.icon || '⚡',
        sort_order: i,
        is_published: true
      }));
      recordWriteFailure('skills', await sbPost('skills', skillsPayload, token));
    }

    // ── 5. Replace projects ──
    const projectMetaMap = {};
    if (d.projects && d.projects.length > 0) {
      d.projects.forEach(p => {
        const key = p.id || p.title;
        projectMetaMap[key] = {
          shortDescription: p.shortDescription || '',
          videoUrl: p.videoUrl || '',
          videoPoster: p.videoPoster || '',
          additionalImages: p.additionalImages || [],
          isFeatured: p.isFeatured !== false
        };
      });
    }

    await sbDelete('projects', 'profile_id=eq.' + pid, token);
    if (d.projects && d.projects.length > 0) {
      const fullProjectsPayload = d.projects.map((p, i) => ({
        profile_id: pid,
        title: p.title,
        description: p.description || '',
        image: p.image || '',
        technologies: p.technologies || [],
        github_url: p.githubUrl || '',
        live_url: p.liveUrl || '',
        category: p.category || 'Web',
        status: p.status || 'Active',
        sort_order: i,
        is_published: true,
        short_description: p.shortDescription || '',
        video_url: p.videoUrl || '',
        video_poster: p.videoPoster || '',
        additional_images: p.additionalImages || [],
        is_featured: p.isFeatured !== false
      }));

      // Try full extended payload first
      const postResult = await sbPost('projects', fullProjectsPayload, token);
      if (!postResult) {
        console.warn('Projects extended schema insertion notice, falling back to base columns...');
        const baseProjectsPayload = d.projects.map((p, i) => ({
          profile_id: pid,
          title: p.title,
          description: p.description || '',
          image: p.image || '',
          technologies: p.technologies || [],
          github_url: p.githubUrl || '',
          live_url: p.liveUrl || '',
          category: p.category || 'Web',
          status: p.status || 'Active',
          sort_order: i,
          is_published: true
        }));
        await sbPost('projects', baseProjectsPayload, token);
      }
    }

    // ── 6. Replace experience & build experienceMeta ──
    const expMetaMap = {};
    if (d.experience && d.experience.length > 0) {
      d.experience.forEach(e => {
        const k1 = e.id || e.organization;
        const k2 = e.organization;
        const meta = { image: e.image || '' };
        if (k1) expMetaMap[k1] = meta;
        if (k2) expMetaMap[k2] = meta;
      });
    }

    await sbDelete('experience', 'profile_id=eq.' + pid, token);
    if (d.experience && d.experience.length > 0) {
      const fullExpPayload = d.experience.map((e, i) => ({
        profile_id: pid,
        organization: e.organization,
        position: e.position || '',
        start_date: e.startDate || '',
        end_date: e.endDate || 'Present',
        description: e.description || '',
        technologies: e.technologies || [],
        location: e.location || '',
        image: e.image || '',
        sort_order: i,
        is_published: true
      }));

      const expResult = await sbPost('experience', fullExpPayload, token);
      if (!expResult) {
        // Fallback without image column if table schema lacks it
        const baseExpPayload = d.experience.map((e, i) => ({
          profile_id: pid,
          organization: e.organization,
          position: e.position || '',
          start_date: e.startDate || '',
          end_date: e.endDate || 'Present',
          description: e.description || '',
          technologies: e.technologies || [],
          location: e.location || '',
          sort_order: i,
          is_published: true
        }));
        await sbPost('experience', baseExpPayload, token);
      }
    }

    // ── 7. Replace education & build educationMeta ──
    const eduMetaMap = {};
    if (d.education && d.education.length > 0) {
      d.education.forEach(e => {
        const k1 = e.id || e.institution;
        const k2 = e.institution;
        const meta = { image: e.image || '' };
        if (k1) eduMetaMap[k1] = meta;
        if (k2) eduMetaMap[k2] = meta;
      });
    }

    await sbDelete('education', 'profile_id=eq.' + pid, token);
    if (d.education && d.education.length > 0) {
      const fullEduPayload = d.education.map((e, i) => ({
        profile_id: pid,
        institution: e.institution,
        degree: e.degree || '',
        department: e.department || '',
        start_year: e.startYear || '',
        end_year: e.endYear || '',
        description: e.description || '',
        grade: e.grade || '',
        image: e.image || '',
        sort_order: i,
        is_published: true
      }));

      const eduResult = await sbPost('education', fullEduPayload, token);
      if (!eduResult) {
        const baseEduPayload = d.education.map((e, i) => ({
          profile_id: pid,
          institution: e.institution,
          degree: e.degree || '',
          department: e.department || '',
          start_year: e.startYear || '',
          end_year: e.endYear || '',
          description: e.description || '',
          grade: e.grade || '',
          sort_order: i,
          is_published: true
        }));
        await sbPost('education', baseEduPayload, token);
      }
    }

    // ── 8. Replace certificates & build certificateMeta ──
    const certMetaMap = {};
    if (d.certificates && d.certificates.length > 0) {
      d.certificates.forEach(c => {
        const k1 = c.id || c.name;
        const k2 = c.name;
        const meta = { image: c.image || '', credentialUrl: c.credentialUrl || '' };
        if (k1) certMetaMap[k1] = meta;
        if (k2) certMetaMap[k2] = meta;
      });
    }

    await sbDelete('certificates', 'profile_id=eq.' + pid, token);
    if (d.certificates && d.certificates.length > 0) {
      const certPayload = d.certificates.map((c, i) => ({
        profile_id: pid,
        name: c.name,
        organization: c.organization || '',
        date: c.date || '',
        credential_id: c.credentialId || '',
        credential_url: c.credentialUrl || '',
        image: c.image || '',
        sort_order: i,
        is_published: true
      }));
      await sbPost('certificates', certPayload, token);
    }

    // ── 9. Replace achievements & build achievementMeta ──
    const achMetaMap = {};
    if (d.achievements && d.achievements.length > 0) {
      d.achievements.forEach(a => {
        const k1 = a.id || a.title;
        const k2 = a.title;
        const meta = { image: a.image || '' };
        if (k1) achMetaMap[k1] = meta;
        if (k2) achMetaMap[k2] = meta;
      });
    }

    await sbDelete('achievements', 'profile_id=eq.' + pid, token);
    if (d.achievements && d.achievements.length > 0) {
      const fullAchPayload = d.achievements.map((a, i) => ({
        profile_id: pid,
        title: a.title,
        description: a.description || '',
        category: a.category || 'Recognition',
        date: a.date || '',
        icon: a.icon || '🏆',
        image: a.image || '',
        sort_order: i,
        is_published: true
      }));

      const achResult = await sbPost('achievements', fullAchPayload, token);
      if (!achResult) {
        // Fallback without image column if table schema lacks it
        const baseAchPayload = d.achievements.map((a, i) => ({
          profile_id: pid,
          title: a.title,
          description: a.description || '',
          category: a.category || 'Recognition',
          date: a.date || '',
          icon: a.icon || '🏆',
          sort_order: i,
          is_published: true
        }));
        await sbPost('achievements', baseAchPayload, token);
      }
    }

    // ── 10. Replace social links ──
    await sbDelete('social_links', 'profile_id=eq.' + pid, token);
    const socialPayload = [];
    const sl = d.socialLinks || {};
    const platforms = ['github','linkedin','instagram','youtube','twitter','facebook','website'];
    platforms.forEach((plat, i) => {
      if (sl[plat]) {
        socialPayload.push({ profile_id: pid, platform: plat, url: sl[plat], is_custom: false, sort_order: i });
      }
    });
    if (sl.custom && sl.custom.length > 0) {
      sl.custom.forEach((c, i) => {
        socialPayload.push({ profile_id: pid, platform: c.name, url: c.url, is_custom: true, sort_order: platforms.length + i });
      });
    }
    if (socialPayload.length > 0) {
      await sbPost('social_links', socialPayload, token);
    }

    // ── 11. Upsert SEO settings ──
    const existingSeo = await sbGet('seo_settings', 'profile_id=eq.' + pid);
    const seoPayload = {
      profile_id: pid,
      title: d.seo.title || '',
      description: d.seo.description || '',
      keywords: d.seo.keywords || '',
      og_image: d.seo.ogImage || '',
      twitter_handle: d.seo.twitterHandle || '',
      updated_at: new Date().toISOString()
    };
    if (existingSeo && existingSeo.length > 0) {
      seoPayload.id = existingSeo[0].id;
      await sbUpsert('seo_settings', seoPayload, token);
    } else {
      await sbPost('seo_settings', seoPayload, token);
    }

    // ── 12. Upsert Site Settings ──
    if (settingsData || d.profile || d.about) {
      const existingSettings = await sbGet('site_settings', 'profile_id=eq.' + pid);
      const sd = settingsData || {};
      const activeTheme = sd.activeTheme || (typeof ThemeSystem !== 'undefined' ? ThemeSystem.getStarterTheme('blaze-orange-editorial') : null);
      const customThemes = sd.customThemes || [];
      const backgrounds = sd.backgrounds || (typeof ThemeSystem !== 'undefined' ? ThemeSystem.getDefaultBackgrounds() : {});
      const adminTheme = sd.adminTheme || activeTheme;

      const editorialMeta = {
        brandName: d.profile?.brandName || 'MAGENDRA.',
        greeting: d.profile?.greeting || "Hey, I'm a",
        heroTagline: d.profile?.heroTagline || '',
        heroSubtext: d.profile?.heroSubtext || '',
        ctaLabel: d.profile?.ctaLabel || 'Get in touch',
        sectionTag: d.about?.sectionTag || 'Behind the Designs',
        headline: d.about?.headline || 'Shaping Experiences That Make Life Simpler',
        ctaSubtext: d.about?.ctaSubtext || "Let's Build Something Meaningful Together",
        trustedLabel: d.about?.trustedLabel || "Trusted by Brands I've Helped Shape",
        trustedBrands: d.about?.trustedBrands || [],
        showcaseMode: d.about?.showcaseMode || 'projects',
        showcaseImages: d.about?.showcaseImages || ['', '', '']
      };

      const themeObject = {
        designVersion: '2.0-blaze-editorial',
        activeTheme,
        customThemes,
        backgrounds,
        adminTheme,
        editorialMeta,
        projectMeta: projectMetaMap,
        experienceMeta: expMetaMap,
        educationMeta: eduMetaMap,
        achievementMeta: achMetaMap,
        certificateMeta: certMetaMap
      };
      const themeValue = JSON.stringify(themeObject);

      const primaryCol = activeTheme?.colors?.accentPrimary || sd.primaryColor || '#ff5500';
      const secondaryCol = activeTheme?.colors?.accentSecondary || sd.secondaryColor || '#ff7a33';
      const borderRadius = activeTheme?.advanced?.borderRadius ?? (sd.borderRadius ?? 24);
      const glassOpacity = activeTheme?.advanced?.glassOpacity ?? (sd.glassOpacity ?? 0.92);
      const blurIntensity = activeTheme?.advanced?.glassBlur ?? (sd.blurIntensity ?? 18);
      const sectionSpacing = activeTheme?.advanced?.sectionSpacing ?? (sd.sectionSpacing ?? 96);
      const particleDensity = activeTheme?.advanced?.particleDensity ?? (sd.particleDensity ?? 28);
      const fontFamily = activeTheme?.advanced?.fontFamily || sd.fontFamily || 'Plus Jakarta Sans';

      const settingsPayload = {
        profile_id: pid,
        primary_color: primaryCol,
        secondary_color: secondaryCol,
        glass_opacity: glassOpacity,
        blur_intensity: blurIntensity,
        border_radius: borderRadius,
        shadow_strength: sd.shadowStrength ?? 0.35,
        background_style: sd.backgroundStyle || 'particles',
        particle_density: particleDensity,
        animation_speed: sd.animationSpeed ?? 0.8,
        font_family: fontFamily,
        section_spacing: sectionSpacing,
        theme: themeValue,
        updated_at: new Date().toISOString()
      };
      let savedSettingsRow = null;
      if (existingSettings && existingSettings.length > 0) {
        settingsPayload.id = existingSettings[0].id;
        const res = await sbUpsert('site_settings', settingsPayload, token);
        recordWriteFailure('site_settings', res);
        savedSettingsRow = res && res[0] ? res[0] : null;
      } else {
        const res = await sbPost('site_settings', settingsPayload, token);
        recordWriteFailure('site_settings', res);
        savedSettingsRow = res && res[0] ? res[0] : null;
      }
    }

    const syncUpdatedAt = _getMaxIsoTimestamp([
      profile.updated_at,
      typeof savedSettingsRow !== 'undefined' && savedSettingsRow ? savedSettingsRow.updated_at : null,
      nowIso
    ]);

    return {
      success: errors.length === 0,
      profileId: pid,
      updatedAt: syncUpdatedAt,
      errors,
      error: errors.join('; ')
    };

  } catch (err) {
    console.error('Publish to Supabase failed:', err);
    return { success: false, error: err.message || 'Unknown error' };
  }
}


/* ══════════════════════════════════════════════════════════════
   CONTACT MESSAGE — Save to Supabase (public, no auth)
   ══════════════════════════════════════════════════════════════ */

async function saveContactMessage(profileId, name, email, message) {
  try {
    let pid = profileId;
    if (!pid) {
      const profiles = await sbGet('profiles', 'limit=1');
      pid = Array.isArray(profiles) && profiles[0] ? profiles[0].id : null;
    }
    const payload = {
      name: name || '',
      email: email || '',
      message: message || ''
    };
    if (pid) payload.profile_id = pid;

    const result = await sbPost('contact_messages', payload);
    return result ? { success: true } : { success: false, error: 'Failed to save' };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

/* ── Admin: Mark message as read ── */
async function markMessageReadInDB(messageId) {
  try {
    const token = (await getAuthToken()) || SB_KEY;
    await sbPatch('contact_messages', 'id=eq.' + messageId, { is_read: true }, token);
  } catch (e) {
    console.warn('markMessageReadInDB notice:', e);
  }
}

/* ── Admin: Delete message ── */
async function deleteMessageFromDB(messageId) {
  try {
    const token = (await getAuthToken()) || SB_KEY;
    await sbDelete('contact_messages', 'id=eq.' + messageId, token);
  } catch (e) {
    console.warn('deleteMessageFromDB notice:', e);
  }
}

/* ── Admin: Get all messages ── */
async function fetchMessagesFromDB(profileId) {
  try {
    let pid = profileId;
    if (!pid) {
      const profiles = await sbGet('profiles', 'limit=1');
      pid = Array.isArray(profiles) && profiles[0] ? profiles[0].id : null;
    }
    
    const token = await getAuthToken();
    const queryParam = pid ? 'profile_id=eq.' + pid + '&order=created_at.desc' : 'order=created_at.desc';
    const url = SB_REST + 'contact_messages?' + queryParam;
    const res = await fetch(url, {
      headers: {
        'apikey': SB_KEY,
        'Authorization': 'Bearer ' + (token || SB_KEY),
        'Content-Type': 'application/json'
      }
    });
    if (!res.ok) return [];
    const rows = await res.json();
    if (!Array.isArray(rows)) return [];
    return rows.map(m => ({
      id: m.id,
      _dbId: m.id,
      name: m.name,
      email: m.email,
      message: m.message,
      date: m.created_at,
      read: m.is_read || false
    }));
  } catch (e) {
    console.warn('fetchMessagesFromDB notice:', e);
    return [];
  }
}

/* ══════════════════════════════════════════════════════════════
   Admin: Fetch ALL data (including unpublished) for editing
   ══════════════════════════════════════════════════════════════ */

async function fetchAllDataForAdmin() {
  const token = await getAuthToken();
  if (!token) return null;

  try {
    const headers = {
      'apikey': SB_KEY,
      'Authorization': 'Bearer ' + token,
      'Content-Type': 'application/json'
    };

    const fetchTable = async (table, params = '') => {
      const url = SB_REST + table + (params ? '?' + params : '');
      const res = await fetch(url, { headers, cache: 'no-store' });
      if (!res.ok) return [];
      return res.json();
    };

    const [
      profiles, aboutRows, aboutStatsRows, skillsRows, projectsRows,
      experienceRows, educationRows, certificatesRows, achievementsRows,
      socialRows, settingsRows, seoRows
    ] = await Promise.all([
      fetchTable('profiles', 'limit=1'),
      fetchTable('about_detail', 'limit=1'),
      fetchTable('about_stats', 'order=sort_order.asc'),
      fetchTable('skills', 'order=sort_order.asc'),       // ALL skills, not just published
      fetchTable('projects', 'order=sort_order.asc'),
      fetchTable('experience', 'order=sort_order.asc'),
      fetchTable('education', 'order=sort_order.asc'),
      fetchTable('certificates', 'order=sort_order.asc'),
      fetchTable('achievements', 'order=sort_order.asc'),
      fetchTable('social_links', 'order=sort_order.asc'),
      fetchTable('site_settings', 'limit=1'),
      fetchTable('seo_settings', 'limit=1')
    ]);

    if (!profiles || profiles.length === 0) return null;

    // Use the same mapping as fetchPortfolioFromSupabase but with ALL rows
    const p = profiles[0];
    const about = aboutRows && aboutRows[0] ? aboutRows[0] : {};
    const seo = seoRows && seoRows[0] ? seoRows[0] : {};
    const siteSettings = settingsRows && settingsRows[0] ? settingsRows[0] : {};

    // Read metadata maps from theme if present
    let pm = {};
    let expMeta = {};
    let achMeta = {};
    let certMeta = {};
    let eduMeta = {};
    let editorialMeta = {};
    let activeTheme = null;
    let adminTheme = null;
    let backgrounds = (typeof ThemeSystem !== 'undefined' && ThemeSystem.getDefaultBackgrounds) ? ThemeSystem.getDefaultBackgrounds() : {};
    let customThemes = [];
    let parsedDesignVersion = null;
    if (siteSettings.theme && typeof siteSettings.theme === 'string' && siteSettings.theme.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(siteSettings.theme);
        parsedDesignVersion = parsed.designVersion || null;
        pm = parsed.projectMeta || {};
        expMeta = parsed.experienceMeta || {};
        achMeta = parsed.achievementMeta || {};
        certMeta = parsed.certificateMeta || {};
        eduMeta = parsed.educationMeta || {};
        editorialMeta = parsed.editorialMeta || {};
        if (parsed.backgrounds) backgrounds = parsed.backgrounds;
        if (parsed.adminTheme) adminTheme = parsed.adminTheme;
        if (parsed.activeTheme) {
          activeTheme = parsed.activeTheme;
          customThemes = parsed.customThemes || [];
        } else if (parsed.colors) {
          activeTheme = parsed;
        }
      } catch (e) {}
    }

    if (!parsedDesignVersion && (!activeTheme || activeTheme.id === 'ocean-blue-cyan')) {
      activeTheme = (typeof ThemeSystem !== 'undefined' && ThemeSystem.getStarterTheme)
        ? ThemeSystem.getStarterTheme('blaze-orange-editorial')
        : null;
      adminTheme = activeTheme;
    }
    if (!activeTheme && typeof ThemeSystem !== 'undefined' && ThemeSystem.getStarterTheme) {
      activeTheme = ThemeSystem.getStarterTheme('blaze-orange-editorial');
    }
    if (!adminTheme) adminTheme = activeTheme;

    const defaultEditorial = (typeof getDefaultData === 'function' ? getDefaultData() : (window.PortfolioStore ? window.PortfolioStore.getDefaultData() : { profile: {}, about: {} }));
    const defProf = defaultEditorial.profile || {};
    const defAbout = defaultEditorial.about || {};

    const socialLinks = {
      github: '', linkedin: '', instagram: '', youtube: '',
      twitter: '', facebook: '', website: '', custom: []
    };
    (socialRows || []).forEach(s => {
      if (s.is_custom) {
        socialLinks.custom.push({ name: s.platform, url: s.url });
      } else if (socialLinks.hasOwnProperty(s.platform)) {
        socialLinks[s.platform] = s.url || '';
      }
    });

    const data = {
      _profileId: p.id,
      profile: {
        name: p.name || '',
        brandName: editorialMeta.brandName || defProf.brandName || 'MAGENDRA.',
        greeting: editorialMeta.greeting || defProf.greeting || "Hey, I'm a",
        title: p.title || '', company: p.company || '',
        companyRole: p.company_role || '',
        heroTagline: editorialMeta.heroTagline || defProf.heroTagline || 'Great tech should feel invisible.',
        heroSubtext: editorialMeta.heroSubtext || defProf.heroSubtext || '',
        ctaLabel: editorialMeta.ctaLabel || defProf.ctaLabel || 'Get in touch',
        bio: p.bio || '',
        location: p.location || '', email: p.email || '', phone: p.phone || '',
        education: p.education || '', status: p.status || 'Available for Projects',
        statusActive: p.status_active !== false, profileImage: p.profile_image || '',
        resumeUrl: p.resume_url || '',
        typingTexts: p.typing_texts || ['AI Builder', 'Full Stack Developer'],
        heroCards: p.hero_cards || defProf.heroCards || ['Autonomous AI', 'Full-Stack Systems', 'Agentic Workflows', 'Scalable Cloud']
      },
      about: {
        sectionTag: editorialMeta.sectionTag || defAbout.sectionTag || 'Behind the Designs',
        headline: editorialMeta.headline || defAbout.headline || 'Shaping Experiences That Make Life Simpler',
        ctaSubtext: editorialMeta.ctaSubtext || defAbout.ctaSubtext || "Let's Build Something Meaningful Together",
        trustedLabel: editorialMeta.trustedLabel || defAbout.trustedLabel || "Trusted by Brands I've Helped Shape",
        trustedBrands: Array.isArray(editorialMeta.trustedBrands) && editorialMeta.trustedBrands.length > 0 ? editorialMeta.trustedBrands : (defAbout.trustedBrands || []),
        showcaseMode: editorialMeta.showcaseMode || defAbout.showcaseMode || 'projects',
        showcaseImages: Array.isArray(editorialMeta.showcaseImages) ? editorialMeta.showcaseImages : (defAbout.showcaseImages || ['', '', '']),
        introduction: about.introduction || '', experience: about.experience || '',
        interests: about.interests || '', careerGoals: about.career_goals || '',
        summary: about.summary || '',
        stats: (aboutStatsRows || []).map(s => ({ id: s.id, label: s.label, value: s.value, icon: s.icon }))
      },
      skills: (skillsRows || []).map((s, i) => ({
        id: s.id, _dbId: s.id, name: s.name, category: s.category || 'Programming',
        percentage: s.percentage || 50, icon: s.icon || '⚡', order: s.sort_order || i
      })),
      projects: (projectsRows || []).map((p, i) => {
        const pMeta = pm[p.id] || pm[p.title] || {};
        return {
          id: p.id, _dbId: p.id, title: p.title,
          shortDescription: p.short_description || pMeta.shortDescription || p.description || '',
          description: p.description || '',
          image: p.image || pMeta.image || '',
          additionalImages: (Array.isArray(p.additional_images) && p.additional_images.length > 0) ? p.additional_images : (pMeta.additionalImages || []),
          videoUrl: p.video_url || pMeta.videoUrl || '',
          videoPoster: p.video_poster || pMeta.videoPoster || '',
          isFeatured: p.is_featured !== undefined ? p.is_featured : (pMeta.isFeatured !== false),
          technologies: p.technologies || [],
          githubUrl: p.github_url || '', liveUrl: p.live_url || '',
          category: p.category || 'Web', status: p.status || 'Active', order: p.sort_order || i
        };
      }),
      experience: (experienceRows || []).map((e, i) => {
        const eMeta = expMeta[e.id] || expMeta[e.organization] || {};
        return {
          id: e.id, _dbId: e.id, organization: e.organization, position: e.position || '',
          startDate: e.start_date || '', endDate: e.end_date || 'Present',
          description: e.description || '', technologies: e.technologies || [],
          location: e.location || '', image: e.image || eMeta.image || '', order: e.sort_order || i
        };
      }),
      education: (educationRows || []).map((e, i) => {
        const edMeta = eduMeta[e.id] || eduMeta[e.institution] || {};
        return {
          id: e.id, _dbId: e.id, institution: e.institution, degree: e.degree || '',
          department: e.department || '', startYear: e.start_year || '',
          endYear: e.end_year || '', description: e.description || '',
          grade: e.grade || '', image: e.image || edMeta.image || '', order: e.sort_order || i
        };
      }),
      certificates: (certificatesRows || []).map((c, i) => {
        const cMeta = certMeta[c.id] || certMeta[c.name] || {};
        return {
          id: c.id, _dbId: c.id, name: c.name, organization: c.organization || '',
          date: c.date || '', credentialId: c.credential_id || '',
          credentialUrl: c.credential_url || cMeta.credentialUrl || '',
          image: c.image || cMeta.image || '', order: c.sort_order || i
        };
      }),
      achievements: (achievementsRows || []).map((a, i) => {
        const aMeta = achMeta[a.id] || achMeta[a.title] || {};
        return {
          id: a.id, _dbId: a.id, title: a.title, description: a.description || '',
          category: a.category || 'Recognition', date: a.date || '',
          icon: a.icon || '🏆', image: a.image || aMeta.image || '', order: a.sort_order || i
        };
      }),
      socialLinks,
      seo: {
        title: seo.title || '', description: seo.description || '',
        keywords: seo.keywords || '', ogImage: seo.og_image || '',
        twitterHandle: seo.twitter_handle || ''
      }
    };

    // Settings already unpacked activeTheme & customThemes above

    const settings = {
      designVersion: '2.0-blaze-editorial',
      theme: activeTheme?.id || siteSettings.theme || 'blaze-orange-editorial',
      primaryColor: (activeTheme?.colors?.accentPrimary) || siteSettings.primary_color || '#ff5500',
      secondaryColor: (activeTheme?.colors?.accentSecondary) || siteSettings.secondary_color || '#ff7a33',
      glassOpacity: (activeTheme?.advanced?.glassOpacity) ?? (siteSettings.glass_opacity ?? 0.92),
      blurIntensity: (activeTheme?.advanced?.glassBlur) ?? (siteSettings.blur_intensity ?? 18),
      borderRadius: (activeTheme?.advanced?.borderRadius) ?? (siteSettings.border_radius ?? 24),
      shadowStrength: (activeTheme?.advanced?.shadowIntensity) ?? (siteSettings.shadow_strength ?? 0.35),
      backgroundStyle: siteSettings.background_style || 'particles',
      particleDensity: (activeTheme?.advanced?.particleDensity) ?? (siteSettings.particle_density ?? 28),
      animationSpeed: (activeTheme?.advanced?.animationSpeed) ?? (siteSettings.animation_speed ?? 0.8),
      fontFamily: (activeTheme?.advanced?.fontFamily) || siteSettings.font_family || 'Plus Jakarta Sans',
      sectionSpacing: (activeTheme?.advanced?.sectionSpacing) ?? (siteSettings.section_spacing ?? 96),
      animationIntensity: 'normal',
      activeTheme: activeTheme,
      adminTheme: adminTheme,
      backgrounds: backgrounds,
      customThemes: customThemes
    };

    return { data: deduplicateData(data), settings };
  } catch (err) {
    console.error('fetchAllDataForAdmin failed:', err);
    return null;
  }
}

/* ══════════════════════════════════════════════════════════════
   THEME PERSISTENCE — Permanent Supabase Sync & Dual Table Support
   ══════════════════════════════════════════════════════════════ */

async function fetchThemeFromSupabase() {
  try {
    // 1. First attempt: Query dedicated site_theme_settings table
    try {
      const activeRows = await sbGet('site_theme_settings', 'is_active=eq.true&limit=1');
      if (Array.isArray(activeRows) && activeRows.length > 0 && activeRows[0].theme_config) {
        let cfg = activeRows[0].theme_config;
        if (typeof cfg === 'string') {
          try { cfg = JSON.parse(cfg); } catch (e) {}
        }
        if (cfg && (cfg.colors || cfg.id)) {
          return (typeof window !== 'undefined' && window.ThemeEngine) 
            ? window.ThemeEngine.normalizeTheme(cfg) 
            : cfg;
        }
      }
    } catch (tblErr) {
      // Table doesn't exist yet, proceed to site_settings fallback
    }

    // 2. Second attempt: Check site_settings table (which already exists in live database)
    const settingsRows = await sbGet('site_settings', 'limit=1');
    if (Array.isArray(settingsRows) && settingsRows.length > 0) {
      const s = settingsRows[0];
      if (s.theme) {
        // If theme column contains a serialized JSON payload
        if (typeof s.theme === 'string' && s.theme.trim().startsWith('{')) {
          try {
            const parsed = JSON.parse(s.theme);
            if (parsed.activeTheme) {
              if (parsed.customThemes && Array.isArray(parsed.customThemes) && typeof localStorage !== 'undefined') {
                try { localStorage.setItem('portfolio_custom_themes', JSON.stringify(parsed.customThemes)); } catch (e) {}
              }
              return (typeof window !== 'undefined' && window.ThemeEngine) 
                ? window.ThemeEngine.normalizeTheme(parsed.activeTheme) 
                : parsed.activeTheme;
            }
            if (parsed.colors || parsed.id) {
              return (typeof window !== 'undefined' && window.ThemeEngine) 
                ? window.ThemeEngine.normalizeTheme(parsed) 
                : parsed;
            }
          } catch (e) {}
        }

        // Fallback to individual columns
        if (typeof window !== 'undefined' && window.ThemeEngine) {
          const base = window.ThemeEngine.getDefaultTheme();
          if (s.primary_color) base.colors.accentPrimary = s.primary_color;
          if (s.secondary_color) base.colors.accentSecondary = s.secondary_color;
          if (s.border_radius !== undefined) base.advanced.borderRadius = s.border_radius;
          if (s.glass_opacity !== undefined) base.advanced.glassOpacity = s.glass_opacity;
          if (s.blur_intensity !== undefined) base.advanced.glassBlur = s.blur_intensity;
          if (s.section_spacing !== undefined) base.advanced.sectionSpacing = s.section_spacing;
          return base;
        }
      }
    }
    return null;
  } catch (err) {
    console.warn('fetchThemeFromSupabase notice:', err);
    return null;
  }
}

async function saveThemeToSupabase(themeConfig, customThemesList) {
  try {
    const token = await getAuthToken();
    if (!token) {
      console.warn('saveThemeToSupabase: Not authenticated, saved locally only.');
      return { success: true, localOnly: true };
    }

    // Fetch profile ID
    const profiles = await sbGet('profiles', 'limit=1');
    const pid = Array.isArray(profiles) && profiles[0] ? profiles[0].id : null;

    const normalized = (typeof window !== 'undefined' && window.ThemeEngine)
      ? window.ThemeEngine.normalizeTheme(themeConfig)
      : themeConfig;

    const customThemes = customThemesList || ((typeof window !== 'undefined' && window.ThemeEngine)
      ? window.ThemeEngine.getSavedThemes()
      : []);

    const themeJson = JSON.stringify({
      activeTheme: normalized,
      customThemes: customThemes
    });

    let savedToTable = false;

    // 1. Try to save to dedicated site_theme_settings table if it exists
    try {
      const existingThemes = await sbGet('site_theme_settings', 'is_active=eq.true');
      const themePayload = {
        theme_name: normalized.name || 'Custom Theme',
        theme_config: normalized,
        is_active: true,
        updated_at: new Date().toISOString()
      };
      if (pid) themePayload.profile_id = pid;

      if (Array.isArray(existingThemes) && existingThemes.length > 0) {
        themePayload.id = existingThemes[0].id;
        await sbUpsert('site_theme_settings', themePayload, token);
      } else {
        await sbPost('site_theme_settings', themePayload, token);
      }
      savedToTable = true;
    } catch (e) {
      // Table may not exist yet, will save to site_settings
    }

    // 2. ALWAYS save to site_settings table as well (dual-persistence guarantees it works immediately)
    try {
      const existingSettings = pid ? await sbGet('site_settings', 'profile_id=eq.' + pid) : await sbGet('site_settings', 'limit=1');
      const settingsPayload = {
        primary_color: normalized.colors?.accentPrimary || '#00ff88',
        secondary_color: normalized.colors?.accentSecondary || '#00d4ff',
        glass_opacity: normalized.advanced?.glassOpacity ?? 0.08,
        blur_intensity: normalized.advanced?.glassBlur ?? 20,
        border_radius: normalized.advanced?.borderRadius ?? 16,
        shadow_strength: normalized.advanced?.shadowIntensity ?? 0.3,
        particle_density: normalized.advanced?.particleDensity ?? 80,
        animation_speed: normalized.advanced?.animationSpeed ?? 1.0,
        font_family: normalized.advanced?.fontFamily || 'Inter',
        section_spacing: normalized.advanced?.sectionSpacing ?? 100,
        theme: themeJson,
        updated_at: new Date().toISOString()
      };
      if (pid) settingsPayload.profile_id = pid;

      if (Array.isArray(existingSettings) && existingSettings.length > 0) {
        settingsPayload.id = existingSettings[0].id;
        await sbUpsert('site_settings', settingsPayload, token);
      } else {
        await sbPost('site_settings', settingsPayload, token);
      }
    } catch (sErr) {
      console.warn('saveThemeToSupabase site_settings fallback notice:', sErr);
    }

    return { success: true, savedToDedicatedTable: savedToTable };
  } catch (err) {
    console.error('saveThemeToSupabase error:', err);
    return { success: false, error: err.message || 'Failed to save theme to database' };
  }
}

/* ── Export ────────────────────────────────────────────────── */
window.SupabaseData = {
  fetchPortfolioFromSupabase,
  fetchLatestUpdateTimestamp,
  publishToSupabase,
  saveContactMessage,
  markMessageReadInDB,
  deleteMessageFromDB,
  fetchMessagesFromDB,
  fetchAllDataForAdmin,
  getAuthToken,
  fetchThemeFromSupabase,
  saveThemeToSupabase
};

