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

/* ── Default Portfolio Data ─────────────────────────────────── */
function getDefaultData() {
  return {
    profile: {
      name: 'MAGENDRAPRAKASH S',
      brandName: 'MAGENDRA.',
      greeting: "Hey, I'm a",
      title: 'AI Founder & Builder',
      company: 'Zonerox.tech',
      companyRole: 'Founder',
      heroTagline: 'Great tech should feel invisible.',
      heroSubtext: 'From architecture to AI agents, I build intelligent products that connect and scale.',
      ctaLabel: 'Get in touch',
      bio: 'Passionate AI Founder and Full Stack Developer with a vision to build intelligent systems that transform industries. With a strong foundation in Computer Science and a drive for innovation, I specialize in creating cutting-edge AI solutions and scalable web applications.',
      location: 'India',
      email: 'contact@zonerox.tech',
      phone: '+91-XXXXXXXXXX',
      education: 'B.E. Computer Science and Engineering',
      status: 'Available for Projects',
      statusActive: true,
      profileImage: '',
      resumeUrl: '',
      typingTexts: ['AI Builder', 'Full Stack Developer', 'Entrepreneur', 'Tech Innovator'],
      heroCards: ['Autonomous AI', 'Full-Stack Systems', 'Agentic Workflows', 'Scalable Cloud']
    },
    about: {
      sectionTag: 'Behind the Designs',
      headline: 'Shaping Experiences That Make Life Simpler',
      ctaSubtext: "Let's Build Something Meaningful Together",
      trustedLabel: "Trusted by Brands I've Helped Shape",
      trustedBrands: [
        { name: 'Zonerox.tech', icon: 'ring' },
        { name: 'AI Innovation Lab', icon: 'hourglass' },
        { name: 'Open Source AI', icon: 'halfcircle' },
        { name: 'Cloud Systems', icon: 'circles' }
      ],
      showcaseMode: 'projects',
      showcaseImages: ['', '', ''],
      introduction: 'I am a dedicated Computer Science Engineering student with a passion for Artificial Intelligence and innovative technology solutions. As the founder of Zonerox.tech, I lead the development of AI-powered platforms that address real-world challenges.',
      experience: 'Founder & CEO at Zonerox.tech, building AI-driven technology solutions and leading a team of developers and designers.',
      interests: 'Artificial Intelligence, Machine Learning, Web Development, Startups, Open Source, Cloud Computing',
      careerGoals: 'To build AI products that impact millions of lives and establish Zonerox.tech as a leading AI technology company.',
      summary: 'A visionary AI entrepreneur combining technical expertise with business acumen to create innovative solutions.',
      stats: [
        { label: 'Projects Completed', value: 15, icon: 'folder' },
        { label: 'Technologies', value: 20, icon: 'code' },
        { label: 'Certifications', value: 8, icon: 'award' },
        { label: 'Years of Learning', value: 4, icon: 'clock' }
      ]
    },
    skills: [
      { id: 1, name: 'Python', category: 'Programming', percentage: 90, icon: '🐍', order: 1 },
      { id: 2, name: 'JavaScript / TypeScript', category: 'Programming', percentage: 88, icon: '⚡', order: 2 },
      { id: 3, name: 'React.js & Next.js', category: 'Web Development', percentage: 85, icon: '⚛️', order: 3 },
      { id: 4, name: 'Node.js & Express', category: 'Web Development', percentage: 82, icon: '🟢', order: 4 },
      { id: 5, name: 'FastAPI & REST APIs', category: 'Web Development', percentage: 80, icon: '🚀', order: 5 },
      { id: 6, name: 'PostgreSQL & Supabase', category: 'Database', percentage: 84, icon: '🐘', order: 6 },
      { id: 7, name: 'MongoDB', category: 'Database', percentage: 78, icon: '🍃', order: 7 },
      { id: 8, name: 'Machine Learning & AI', category: 'AI / Data', percentage: 86, icon: '🧠', order: 8 },
      { id: 9, name: 'TensorFlow & PyTorch', category: 'AI / Data', percentage: 80, icon: '🔥', order: 9 },
      { id: 10, name: 'Git & GitHub', category: 'Tools', percentage: 88, icon: '🐙', order: 10 },
      { id: 11, name: 'Docker & Cloud Deployment', category: 'Tools', percentage: 75, icon: '🐳', order: 11 },
      { id: 12, name: 'TailwindCSS & Glassmorphism UI', category: 'Web Development', percentage: 90, icon: '🎨', order: 12 }
    ],
    projects: [
      {
        id: 1,
        title: 'Zonerox.tech AI Platform',
        shortDescription: 'Next-generation AI platform and smart developer ecosystem.',
        description: 'Next-generation AI platform and developer ecosystem delivering smart agent workflows, automation pipelines, and modern web integrations.',
        image: 'assets/projects/ai-platform.svg',
        additionalImages: [],
        videoUrl: '',
        videoPoster: '',
        isFeatured: true,
        technologies: ['Next.js', 'Python', 'TensorFlow', 'Supabase', 'TailwindCSS'],
        githubUrl: 'https://github.com/magendraprakash1-afk',
        liveUrl: 'https://zonerox.tech',
        category: 'AI',
        status: 'Active',
        order: 1
      },
      {
        id: 2,
        title: 'Intelligent AI Agent System',
        shortDescription: 'Multi-agent orchestration architecture with dynamic task planning.',
        description: 'Multi-agent orchestration architecture capable of autonomous reasoning, real-time code execution, and dynamic task planning.',
        image: 'assets/projects/agent-system.svg',
        additionalImages: [],
        videoUrl: '',
        videoPoster: '',
        isFeatured: true,
        technologies: ['Python', 'FastAPI', 'PyTorch', 'LangChain', 'PostgreSQL'],
        githubUrl: 'https://github.com/magendraprakash1-afk',
        liveUrl: '#',
        category: 'AI',
        status: 'Completed',
        order: 2
      },
      {
        id: 3,
        title: 'Cloud-Powered SaaS Dashboard',
        shortDescription: 'Full-stack responsive analytics dashboard with real-time state management.',
        description: 'Full-stack responsive analytics dashboard with real-time state management, secure OAuth/JWT authentication, and glassmorphic UI.',
        image: 'assets/projects/saas-dashboard.svg',
        additionalImages: [],
        videoUrl: '',
        videoPoster: '',
        isFeatured: true,
        technologies: ['React', 'Node.js', 'Supabase', 'Chart.js', 'CSS Glass'],
        githubUrl: 'https://github.com/magendraprakash1-afk',
        liveUrl: '#',
        category: 'Web',
        status: 'Active',
        order: 3
      },
      {
        id: 4,
        title: 'Smart Mobile Task & AI Assistant',
        shortDescription: 'Cross-platform mobile application with NLP voice actions.',
        description: 'Cross-platform mobile application featuring smart NLP voice actions, real-time sync, and intelligent notifications.',
        image: 'assets/projects/mobile-assistant.svg',
        additionalImages: [],
        videoUrl: '',
        videoPoster: '',
        isFeatured: false,
        technologies: ['React Native', 'JavaScript', 'REST APIs', 'Firebase'],
        githubUrl: 'https://github.com/magendraprakash1-afk',
        liveUrl: '#',
        category: 'Mobile',
        status: 'In Progress',
        order: 4
      }
    ],
    experience: [
      {
        id: 1,
        organization: 'Zonerox.tech',
        position: 'Founder & Chief Executive Officer',
        startDate: '2024',
        endDate: 'Present',
        description: 'Leading vision, technical architecture, and product development of AI-driven technology solutions, scalable platforms, and intelligent developer tools.',
        technologies: ['AI / ML', 'Full Stack', 'Next.js', 'Python', 'Supabase', 'Cloud Architecture'],
        location: 'India',
        image: 'assets/experience/zonerox-logo.svg',
        order: 1
      },
      {
        id: 2,
        organization: 'AI & Software Innovation Lab',
        position: 'Full Stack & AI Developer',
        startDate: '2023',
        endDate: '2024',
        description: 'Developed and deployed high-performance web applications, machine learning model APIs, and modern responsive user interfaces with interactive design.',
        technologies: ['React.js', 'FastAPI', 'Node.js', 'PostgreSQL', 'Docker'],
        location: 'India',
        image: 'assets/experience/innovation-lab.svg',
        order: 2
      }
    ],
    education: [
      {
        id: 1,
        institution: 'Anna University / Engineering College',
        degree: 'Bachelor of Engineering (B.E.)',
        department: 'Computer Science and Engineering',
        startYear: '2022',
        endYear: '2026',
        description: 'Core focus on Artificial Intelligence, Machine Learning algorithms, Data Structures & Algorithms, Object-Oriented Software Design, and Distributed Systems.',
        grade: 'First Class with Distinction (CGPA: 8.5+)',
        order: 1
      },
      {
        id: 2,
        institution: 'Higher Secondary School',
        degree: 'Higher Secondary Certificate (HSC)',
        department: 'Computer Science & Mathematics',
        startYear: '2020',
        endYear: '2022',
        description: 'Completed higher secondary education with major concentrations in Computer Science, Mathematics, Physics, and Chemistry.',
        grade: '90%+',
        order: 2
      }
    ],
    certificates: [
      {
        id: 1,
        name: 'AI & Deep Learning Specialization',
        organization: 'DeepLearning.AI & Coursera',
        date: '2024',
        credentialId: 'DL-AI-2024-001',
        credentialUrl: 'https://coursera.org',
        image: 'assets/certificates/ai-deeplearning.svg',
        order: 1
      },
      {
        id: 2,
        name: 'Full-Stack Web Development Professional',
        organization: 'Meta / Coursera',
        date: '2023',
        credentialId: 'META-FS-84920',
        credentialUrl: 'https://coursera.org',
        image: 'assets/certificates/meta-fullstack.svg',
        order: 2
      },
      {
        id: 3,
        name: 'Google Cloud Computing & Architecture',
        organization: 'Google Cloud Platform',
        date: '2024',
        credentialId: 'GCP-CA-9921',
        credentialUrl: 'https://cloud.google.com',
        image: 'assets/certificates/google-cloud.svg',
        order: 3
      },
      {
        id: 4,
        name: 'Python & Machine Learning Masterclass',
        organization: 'Udemy / Stanford Online',
        date: '2023',
        credentialId: 'UC-ML-PY-771',
        credentialUrl: 'https://udemy.com',
        image: 'assets/certificates/python-ml.svg',
        order: 4
      }
    ],
    achievements: [
      {
        id: 1,
        title: 'Founded & Scaled Zonerox.tech',
        description: 'Established Zonerox.tech to build accessible, cutting-edge AI software solutions, products, and developer toolsets.',
        category: 'Entrepreneurship',
        date: '2024',
        icon: '🚀',
        image: 'assets/achievements/zonerox-founder.svg',
        order: 1
      },
      {
        id: 2,
        title: '1st Place — AI Innovation Hackathon',
        description: 'Built a real-time AI multimodal assistant and intelligent analyzer in 24 hours, winning 1st place among 50+ competing teams.',
        category: 'Hackathon',
        date: '2024',
        icon: '🥇',
        image: 'assets/achievements/hackathon-winner.svg',
        order: 2
      },
      {
        id: 3,
        title: 'Smart India Hackathon Finalist',
        description: 'Selected as national-level finalist for innovating AI-driven automation solutions addressing real-world industry challenges.',
        category: 'National Competition',
        date: '2023',
        icon: '🏆',
        image: 'assets/achievements/excellence-award.svg',
        order: 3
      },
      {
        id: 4,
        title: 'Open Source AI Contributor',
        description: 'Active contributor to popular open-source repositories in AI tools, developer utilities, and modern web application frameworks.',
        category: 'Community',
        date: '2023 — 2024',
        icon: '🌟',
        image: '',
        order: 4
      }
    ],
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
      title: 'MAGENDRAPRAKASH S | AI Founder & Builder',
      description: 'Portfolio of MAGENDRAPRAKASH S - AI Founder, Full Stack Developer, and Founder of Zonerox.tech. Specializing in AI solutions, web development, and innovative technology.',
      keywords: 'AI Founder, Full Stack Developer, Zonerox.tech, Portfolio, Machine Learning, Web Developer',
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
      output[key] = sourceVal.length > 0 ? sourceVal : (Array.isArray(targetVal) && targetVal.length > 0 ? targetVal : sourceVal);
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
  messages.unshift({
    id: Date.now(),
    ...msg,
    date: new Date().toISOString(),
    read: false
  });
  localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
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


