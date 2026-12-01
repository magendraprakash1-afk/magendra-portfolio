/* ═══════════════════════════════════════════════════════════════
   THEME SYSTEM — Shared Design Studio Architecture
   Manages colorful starter themes, design tokens, section backgrounds,
   typography, glassmorphism, and responsive styling for both
   Public Portfolio & Admin Dashboard.
   ═══════════════════════════════════════════════════════════════ */

(function(global) {
  'use strict';

  // ── Curated Colorful & Editorial Starting Themes ──────────────
  const STARTER_THEMES = [
    {
      id: 'blaze-orange-editorial',
      name: 'Blaze Orange Editorial',
      category: 'Editorial & Bold',
      description: 'High-contrast obsidian canvas with fiery blaze orange hero gradient and clean editorial minimalism.',
      preview: { primary: '#ff5500', secondary: '#ff7a33', bg: '#0a0a0a' },
      colors: {
        pageBg: '#0a0a0a',
        secondaryBg: '#141416',
        cardBg: 'rgba(20, 20, 22, 0.92)',
        accentPrimary: '#ff5500',
        accentSecondary: '#ff7a33',
        textPrimary: '#ffffff',
        textSecondary: '#e4e4e7',
        textMuted: '#a1a1aa',
        btnPrimaryBg: 'linear-gradient(135deg, #ff5500 0%, #ff7a33 100%)',
        btnPrimaryText: '#ffffff',
        btnPrimaryHover: 'linear-gradient(135deg, #ff6a1a 0%, #ff8c42 100%)',
        btnSecondaryBg: 'rgba(255, 255, 255, 0.06)',
        btnSecondaryText: '#ffffff',
        borderColor: 'rgba(255, 255, 255, 0.09)',
        borderHover: 'rgba(255, 85, 0, 0.55)',
        shadowColor: 'rgba(255, 85, 0, 0.25)',
        glowColor: 'rgba(255, 85, 0, 0.38)',
        gradientPrimary: 'linear-gradient(135deg, #ff5500 0%, #ff7a33 100%)',
        heroGradient: 'radial-gradient(ellipse 95% 85% at 32% 18%, #ff5e00 0%, #e63900 38%, #6d1407 74%, #120604 100%)',
        navBg: 'rgba(10, 10, 10, 0.86)',
        sidebarBg: '#0e0e10',
        activeNavItem: '#ff5500',
        inputBg: '#161618',
        inputBorder: 'rgba(255, 255, 255, 0.12)',
        inputText: '#ffffff',
        modalBg: 'rgba(18, 18, 20, 0.96)',
        statusSuccess: '#22c55e',
        statusWarning: '#f59e0b',
        statusError: '#ef4444'
      },
      advanced: {
        fontFamily: 'Plus Jakarta Sans',
        baseFontSize: 16,
        headingScale: 1.25,
        contentWidth: 1240,
        sectionSpacing: 96,
        borderRadius: 24,
        buttonRadius: 9999,
        borderThickness: 1,
        shadowIntensity: 0.35,
        glassOpacity: 0.92,
        glassBlur: 18,
        neonGlow: 'soft',
        hoverAnimationSpeed: 250,
        particleDensity: 28,
        animationSpeed: 0.8,
        cardStyle: 'editorial',
        navStyle: 'editorial',
        effectsLevel: 'clean',
        mediaRadius: 24
      }
    },
    {
      id: 'ocean-blue-cyan',
      name: 'Ocean Blue & Cyan',
      category: 'Vibrant & Neon',
      description: 'Luminous cyan highlights over deep oceanic midnight blues.',
      preview: { primary: '#00f2fe', secondary: '#4facfe', bg: '#081226' },
      colors: {
        pageBg: '#081226',
        secondaryBg: '#0d1b38',
        cardBg: 'rgba(13, 27, 56, 0.88)',
        accentPrimary: '#00f2fe',
        accentSecondary: '#4facfe',
        textPrimary: '#f0f9ff',
        textSecondary: '#cbd5e1',
        textMuted: '#94a3b8',
        btnPrimaryBg: 'linear-gradient(135deg, #00f2fe 0%, #4facfe 100%)',
        btnPrimaryText: '#041226',
        btnPrimaryHover: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        btnSecondaryBg: 'rgba(255, 255, 255, 0.08)',
        btnSecondaryText: '#f0f9ff',
        borderColor: 'rgba(0, 242, 254, 0.22)',
        borderHover: 'rgba(0, 242, 254, 0.55)',
        shadowColor: 'rgba(0, 242, 254, 0.25)',
        glowColor: 'rgba(0, 242, 254, 0.45)',
        gradientPrimary: 'linear-gradient(135deg, #00f2fe 0%, #4facfe 100%)',
        navBg: 'rgba(8, 18, 38, 0.88)',
        sidebarBg: 'rgba(10, 22, 46, 0.94)',
        activeNavItem: '#00f2fe',
        inputBg: 'rgba(13, 27, 56, 0.85)',
        inputBorder: 'rgba(0, 242, 254, 0.25)',
        inputText: '#f0f9ff',
        modalBg: 'rgba(9, 20, 42, 0.96)',
        statusSuccess: '#00ff88',
        statusWarning: '#f59e0b',
        statusError: '#ef4444'
      },
      advanced: {
        fontFamily: 'Outfit',
        baseFontSize: 16,
        headingScale: 1.25,
        contentWidth: 1240,
        sectionSpacing: 100,
        borderRadius: 16,
        buttonRadius: 50,
        borderThickness: 1,
        shadowIntensity: 0.35,
        glassOpacity: 0.1,
        glassBlur: 20,
        neonGlow: 'strong',
        hoverAnimationSpeed: 250,
        particleDensity: 80,
        animationSpeed: 1,
        cardStyle: 'glass',
        navStyle: 'floating',
        effectsLevel: 'strong',
        mediaRadius: 16
      }
    },
    {
      id: 'neon-blue-violet',
      name: 'Neon Blue & Violet',
      category: 'Cyberpunk & Electric',
      description: 'Electric violet and neon laser cyan over deep obsidian night.',
      preview: { primary: '#a855f7', secondary: '#00f7ff', bg: '#0b081d' },
      colors: {
        pageBg: '#0b081d',
        secondaryBg: '#150f33',
        cardBg: 'rgba(21, 15, 51, 0.88)',
        accentPrimary: '#a855f7',
        accentSecondary: '#00f7ff',
        textPrimary: '#faf5ff',
        textSecondary: '#ddd6fe',
        textMuted: '#a78bfa',
        btnPrimaryBg: 'linear-gradient(135deg, #a855f7 0%, #00f7ff 100%)',
        btnPrimaryText: '#0a0618',
        btnPrimaryHover: 'linear-gradient(135deg, #00f7ff 0%, #a855f7 100%)',
        btnSecondaryBg: 'rgba(255, 255, 255, 0.08)',
        btnSecondaryText: '#faf5ff',
        borderColor: 'rgba(168, 85, 247, 0.28)',
        borderHover: 'rgba(0, 247, 255, 0.6)',
        shadowColor: 'rgba(168, 85, 247, 0.3)',
        glowColor: 'rgba(0, 247, 255, 0.45)',
        gradientPrimary: 'linear-gradient(135deg, #a855f7 0%, #00f7ff 100%)',
        navBg: 'rgba(11, 8, 29, 0.88)',
        sidebarBg: 'rgba(14, 10, 36, 0.95)',
        activeNavItem: '#00f7ff',
        inputBg: 'rgba(21, 15, 51, 0.85)',
        inputBorder: 'rgba(168, 85, 247, 0.3)',
        inputText: '#faf5ff',
        modalBg: 'rgba(13, 9, 32, 0.96)',
        statusSuccess: '#10b981',
        statusWarning: '#fbbf24',
        statusError: '#f43f5e'
      },
      advanced: {
        fontFamily: 'Outfit',
        baseFontSize: 16,
        headingScale: 1.25,
        contentWidth: 1240,
        sectionSpacing: 100,
        borderRadius: 18,
        buttonRadius: 50,
        borderThickness: 1,
        shadowIntensity: 0.4,
        glassOpacity: 0.12,
        glassBlur: 22,
        neonGlow: 'strong',
        hoverAnimationSpeed: 250,
        particleDensity: 90,
        animationSpeed: 1,
        cardStyle: 'glass',
        navStyle: 'floating',
        effectsLevel: 'strong',
        mediaRadius: 18
      }
    },
    {
      id: 'emerald-teal',
      name: 'Emerald & Teal',
      category: 'Organic Neon',
      description: 'Lush cyber emerald and vivid turquoise glow with clean contrast.',
      preview: { primary: '#00ff88', secondary: '#00d4ff', bg: '#051814' },
      colors: {
        pageBg: '#051814',
        secondaryBg: '#092520',
        cardBg: 'rgba(9, 37, 32, 0.88)',
        accentPrimary: '#00ff88',
        accentSecondary: '#00d4ff',
        textPrimary: '#f0fdf4',
        textSecondary: '#bbf7d0',
        textMuted: '#86efac',
        btnPrimaryBg: 'linear-gradient(135deg, #00ff88 0%, #00d4ff 100%)',
        btnPrimaryText: '#03140e',
        btnPrimaryHover: 'linear-gradient(135deg, #00d4ff 0%, #00ff88 100%)',
        btnSecondaryBg: 'rgba(255, 255, 255, 0.08)',
        btnSecondaryText: '#f0fdf4',
        borderColor: 'rgba(0, 255, 136, 0.25)',
        borderHover: 'rgba(0, 212, 255, 0.6)',
        shadowColor: 'rgba(0, 255, 136, 0.28)',
        glowColor: 'rgba(0, 255, 136, 0.45)',
        gradientPrimary: 'linear-gradient(135deg, #00ff88 0%, #00d4ff 100%)',
        navBg: 'rgba(5, 24, 20, 0.88)',
        sidebarBg: 'rgba(7, 30, 25, 0.94)',
        activeNavItem: '#00ff88',
        inputBg: 'rgba(9, 37, 32, 0.85)',
        inputBorder: 'rgba(0, 255, 136, 0.25)',
        inputText: '#f0fdf4',
        modalBg: 'rgba(6, 26, 22, 0.96)',
        statusSuccess: '#00ff88',
        statusWarning: '#f59e0b',
        statusError: '#ef4444'
      },
      advanced: {
        fontFamily: 'Inter',
        baseFontSize: 16,
        headingScale: 1.25,
        contentWidth: 1240,
        sectionSpacing: 100,
        borderRadius: 16,
        buttonRadius: 50,
        borderThickness: 1,
        shadowIntensity: 0.35,
        glassOpacity: 0.1,
        glassBlur: 20,
        neonGlow: 'strong',
        hoverAnimationSpeed: 250,
        particleDensity: 80,
        animationSpeed: 1,
        cardStyle: 'glass',
        navStyle: 'floating',
        effectsLevel: 'strong',
        mediaRadius: 16
      }
    },
    {
      id: 'sunset-orange-coral',
      name: 'Sunset Orange & Coral',
      category: 'Warm & Energetic',
      description: 'Radiant golden coral and burning sunset amber over twilight cocoa.',
      preview: { primary: '#ff6b4a', secondary: '#fca311', bg: '#180e14' },
      colors: {
        pageBg: '#180e14',
        secondaryBg: '#271520',
        cardBg: 'rgba(39, 21, 32, 0.88)',
        accentPrimary: '#ff6b4a',
        accentSecondary: '#fca311',
        textPrimary: '#fff7ed',
        textSecondary: '#fed7aa',
        textMuted: '#fdba74',
        btnPrimaryBg: 'linear-gradient(135deg, #ff6b4a 0%, #fca311 100%)',
        btnPrimaryText: '#180702',
        btnPrimaryHover: 'linear-gradient(135deg, #fca311 0%, #ff6b4a 100%)',
        btnSecondaryBg: 'rgba(255, 255, 255, 0.08)',
        btnSecondaryText: '#fff7ed',
        borderColor: 'rgba(255, 107, 74, 0.25)',
        borderHover: 'rgba(252, 163, 17, 0.6)',
        shadowColor: 'rgba(255, 107, 74, 0.3)',
        glowColor: 'rgba(255, 107, 74, 0.45)',
        gradientPrimary: 'linear-gradient(135deg, #ff6b4a 0%, #fca311 100%)',
        navBg: 'rgba(24, 14, 20, 0.88)',
        sidebarBg: 'rgba(28, 16, 24, 0.95)',
        activeNavItem: '#ff6b4a',
        inputBg: 'rgba(39, 21, 32, 0.85)',
        inputBorder: 'rgba(255, 107, 74, 0.25)',
        inputText: '#fff7ed',
        modalBg: 'rgba(24, 14, 20, 0.96)',
        statusSuccess: '#10b981',
        statusWarning: '#f59e0b',
        statusError: '#ef4444'
      },
      advanced: {
        fontFamily: 'Outfit',
        baseFontSize: 16,
        headingScale: 1.25,
        contentWidth: 1240,
        sectionSpacing: 100,
        borderRadius: 16,
        buttonRadius: 50,
        borderThickness: 1,
        shadowIntensity: 0.38,
        glassOpacity: 0.1,
        glassBlur: 20,
        neonGlow: 'strong',
        hoverAnimationSpeed: 250,
        particleDensity: 80,
        animationSpeed: 1,
        cardStyle: 'glass',
        navStyle: 'floating',
        effectsLevel: 'strong',
        mediaRadius: 16
      }
    },
    {
      id: 'purple-pink',
      name: 'Purple & Pink',
      category: 'Neon Glamour',
      description: 'Hot neon magenta and radiant violet with dreamy frosted aura.',
      preview: { primary: '#ec4899', secondary: '#8b5cf6', bg: '#140a24' },
      colors: {
        pageBg: '#140a24',
        secondaryBg: '#22103d',
        cardBg: 'rgba(34, 16, 61, 0.88)',
        accentPrimary: '#ec4899',
        accentSecondary: '#8b5cf6',
        textPrimary: '#fdf2f8',
        textSecondary: '#fbcfe8',
        textMuted: '#f472b6',
        btnPrimaryBg: 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)',
        btnPrimaryText: '#18041d',
        btnPrimaryHover: 'linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)',
        btnSecondaryBg: 'rgba(255, 255, 255, 0.08)',
        btnSecondaryText: '#fdf2f8',
        borderColor: 'rgba(236, 72, 153, 0.26)',
        borderHover: 'rgba(139, 92, 246, 0.6)',
        shadowColor: 'rgba(236, 72, 153, 0.3)',
        glowColor: 'rgba(236, 72, 153, 0.45)',
        gradientPrimary: 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)',
        navBg: 'rgba(20, 10, 36, 0.88)',
        sidebarBg: 'rgba(24, 12, 44, 0.95)',
        activeNavItem: '#ec4899',
        inputBg: 'rgba(34, 16, 61, 0.85)',
        inputBorder: 'rgba(236, 72, 153, 0.28)',
        inputText: '#fdf2f8',
        modalBg: 'rgba(20, 10, 36, 0.96)',
        statusSuccess: '#10b981',
        statusWarning: '#f59e0b',
        statusError: '#ef4444'
      },
      advanced: {
        fontFamily: 'Outfit',
        baseFontSize: 16,
        headingScale: 1.25,
        contentWidth: 1240,
        sectionSpacing: 100,
        borderRadius: 18,
        buttonRadius: 50,
        borderThickness: 1,
        shadowIntensity: 0.38,
        glassOpacity: 0.1,
        glassBlur: 20,
        neonGlow: 'strong',
        hoverAnimationSpeed: 250,
        particleDensity: 85,
        animationSpeed: 1,
        cardStyle: 'glass',
        navStyle: 'floating',
        effectsLevel: 'strong',
        mediaRadius: 18
      }
    },
    {
      id: 'aurora-green-blue',
      name: 'Aurora Green & Blue',
      category: 'Cosmic Nature',
      description: 'Ethereal northern lights in glowing lime-mint and deep glacial indigo.',
      preview: { primary: '#22d3ee', secondary: '#34d399', bg: '#061622' },
      colors: {
        pageBg: '#061622',
        secondaryBg: '#0a2336',
        cardBg: 'rgba(10, 35, 54, 0.88)',
        accentPrimary: '#22d3ee',
        accentSecondary: '#34d399',
        textPrimary: '#ecfeff',
        textSecondary: '#a5f3fc',
        textMuted: '#67e8f9',
        btnPrimaryBg: 'linear-gradient(135deg, #22d3ee 0%, #34d399 100%)',
        btnPrimaryText: '#03141f',
        btnPrimaryHover: 'linear-gradient(135deg, #34d399 0%, #22d3ee 100%)',
        btnSecondaryBg: 'rgba(255, 255, 255, 0.08)',
        btnSecondaryText: '#ecfeff',
        borderColor: 'rgba(34, 211, 238, 0.25)',
        borderHover: 'rgba(52, 211, 153, 0.6)',
        shadowColor: 'rgba(34, 211, 238, 0.28)',
        glowColor: 'rgba(34, 211, 238, 0.45)',
        gradientPrimary: 'linear-gradient(135deg, #22d3ee 0%, #34d399 100%)',
        navBg: 'rgba(6, 22, 34, 0.88)',
        sidebarBg: 'rgba(8, 28, 44, 0.95)',
        activeNavItem: '#22d3ee',
        inputBg: 'rgba(10, 35, 54, 0.85)',
        inputBorder: 'rgba(34, 211, 238, 0.25)',
        inputText: '#ecfeff',
        modalBg: 'rgba(7, 24, 38, 0.96)',
        statusSuccess: '#34d399',
        statusWarning: '#f59e0b',
        statusError: '#ef4444'
      },
      advanced: {
        fontFamily: 'Inter',
        baseFontSize: 16,
        headingScale: 1.25,
        contentWidth: 1240,
        sectionSpacing: 100,
        borderRadius: 16,
        buttonRadius: 50,
        borderThickness: 1,
        shadowIntensity: 0.35,
        glassOpacity: 0.1,
        glassBlur: 20,
        neonGlow: 'strong',
        hoverAnimationSpeed: 250,
        particleDensity: 80,
        animationSpeed: 1,
        cardStyle: 'glass',
        navStyle: 'floating',
        effectsLevel: 'strong',
        mediaRadius: 16
      }
    },
    {
      id: 'royal-blue-gold',
      name: 'Royal Blue & Gold',
      category: 'Prestige & Luxury',
      description: 'Regal sovereign gold accents layered against deep midnight sapphire.',
      preview: { primary: '#fbbf24', secondary: '#3b82f6', bg: '#081128' },
      colors: {
        pageBg: '#081128',
        secondaryBg: '#0f1d44',
        cardBg: 'rgba(15, 29, 68, 0.88)',
        accentPrimary: '#fbbf24',
        accentSecondary: '#3b82f6',
        textPrimary: '#fffbeb',
        textSecondary: '#fef08a',
        textMuted: '#fde68a',
        btnPrimaryBg: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
        btnPrimaryText: '#1c1201',
        btnPrimaryHover: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)',
        btnSecondaryBg: 'rgba(255, 255, 255, 0.08)',
        btnSecondaryText: '#fffbeb',
        borderColor: 'rgba(251, 191, 36, 0.25)',
        borderHover: 'rgba(59, 130, 246, 0.6)',
        shadowColor: 'rgba(251, 191, 36, 0.28)',
        glowColor: 'rgba(251, 191, 36, 0.45)',
        gradientPrimary: 'linear-gradient(135deg, #fbbf24 0%, #3b82f6 100%)',
        navBg: 'rgba(8, 17, 40, 0.88)',
        sidebarBg: 'rgba(11, 23, 54, 0.95)',
        activeNavItem: '#fbbf24',
        inputBg: 'rgba(15, 29, 68, 0.85)',
        inputBorder: 'rgba(251, 191, 36, 0.25)',
        inputText: '#fffbeb',
        modalBg: 'rgba(9, 20, 48, 0.96)',
        statusSuccess: '#10b981',
        statusWarning: '#fbbf24',
        statusError: '#ef4444'
      },
      advanced: {
        fontFamily: 'Outfit',
        baseFontSize: 16,
        headingScale: 1.25,
        contentWidth: 1240,
        sectionSpacing: 100,
        borderRadius: 16,
        buttonRadius: 50,
        borderThickness: 1,
        shadowIntensity: 0.35,
        glassOpacity: 0.1,
        glassBlur: 20,
        neonGlow: 'strong',
        hoverAnimationSpeed: 250,
        particleDensity: 80,
        animationSpeed: 1,
        cardStyle: 'glass',
        navStyle: 'floating',
        effectsLevel: 'strong',
        mediaRadius: 16
      }
    },
    {
      id: 'custom-multicolor-gradient',
      name: 'Custom Multicolor Gradient',
      category: 'Dynamic & Cosmic',
      description: 'Hypnotic prism shifting through cyan, violet, magenta, and coral.',
      preview: { primary: '#06b6d4', secondary: '#f43f5e', bg: '#0b0c20' },
      colors: {
        pageBg: '#0b0c20',
        secondaryBg: '#141638',
        cardBg: 'rgba(20, 22, 56, 0.88)',
        accentPrimary: '#06b6d4',
        accentSecondary: '#f43f5e',
        textPrimary: '#f8fafc',
        textSecondary: '#e2e8f0',
        textMuted: '#cbd5e1',
        btnPrimaryBg: 'linear-gradient(135deg, #06b6d4 0%, #a855f7 50%, #f43f5e 100%)',
        btnPrimaryText: '#ffffff',
        btnPrimaryHover: 'linear-gradient(135deg, #f43f5e 0%, #a855f7 50%, #06b6d4 100%)',
        btnSecondaryBg: 'rgba(255, 255, 255, 0.08)',
        btnSecondaryText: '#f8fafc',
        borderColor: 'rgba(6, 182, 212, 0.28)',
        borderHover: 'rgba(244, 63, 94, 0.6)',
        shadowColor: 'rgba(168, 85, 247, 0.35)',
        glowColor: 'rgba(6, 182, 212, 0.45)',
        gradientPrimary: 'linear-gradient(135deg, #06b6d4 0%, #a855f7 50%, #f43f5e 100%)',
        navBg: 'rgba(11, 12, 32, 0.88)',
        sidebarBg: 'rgba(14, 16, 42, 0.95)',
        activeNavItem: '#06b6d4',
        inputBg: 'rgba(20, 22, 56, 0.8)',
        inputBorder: 'rgba(6, 182, 212, 0.28)',
        inputText: '#f8fafc',
        modalBg: 'rgba(12, 14, 36, 0.96)',
        statusSuccess: '#10b981',
        statusWarning: '#f59e0b',
        statusError: '#f43f5e'
      },
      advanced: {
        fontFamily: 'Outfit',
        baseFontSize: 16,
        headingScale: 1.25,
        contentWidth: 1240,
        sectionSpacing: 100,
        borderRadius: 20,
        buttonRadius: 50,
        borderThickness: 1,
        shadowIntensity: 0.4,
        glassOpacity: 0.12,
        glassBlur: 22,
        neonGlow: 'strong',
        hoverAnimationSpeed: 250,
        particleDensity: 90,
        animationSpeed: 1,
        cardStyle: 'glass',
        navStyle: 'floating',
        effectsLevel: 'strong',
        mediaRadius: 20
      }
    },
    /* ── White & Light Editorial Themes ─────────────────────── */
    {
      id: 'ivory-blaze-light',
      name: 'Ivory & Blaze Editorial',
      mode: 'light',
      category: 'White & Editorial',
      description: 'Warm crisp ivory gallery surface with bold obsidian ink typography and fiery blaze orange accents.',
      preview: { primary: '#ff5500', secondary: '#e63900', bg: '#f6f5f3' },
      colors: {
        pageBg: '#f6f5f3',
        secondaryBg: '#eceae6',
        cardBg: 'rgba(255, 255, 255, 0.94)',
        accentPrimary: '#ff5500',
        accentSecondary: '#e63900',
        textPrimary: '#0a0a0a',
        textSecondary: '#27272a',
        textMuted: '#52525b',
        btnPrimaryBg: 'linear-gradient(135deg, #ff5500 0%, #e63900 100%)',
        btnPrimaryText: '#ffffff',
        btnPrimaryHover: 'linear-gradient(135deg, #e63900 0%, #ff5500 100%)',
        btnSecondaryBg: 'rgba(10, 10, 10, 0.06)',
        btnSecondaryText: '#0a0a0a',
        borderColor: 'rgba(10, 10, 10, 0.1)',
        borderHover: '#ff5500',
        shadowColor: 'rgba(10, 10, 10, 0.07)',
        glowColor: 'rgba(255, 85, 0, 0.2)',
        gradientPrimary: 'linear-gradient(135deg, #ff5500 0%, #e63900 100%)',
        heroGradient: 'radial-gradient(ellipse 95% 85% at 32% 18%, #ff5e00 0%, #e63900 42%, #7d1908 78%, #1d0905 100%)',
        navBg: 'rgba(255, 255, 255, 0.94)',
        sidebarBg: '#ffffff',
        activeNavItem: '#ff5500',
        inputBg: '#ffffff',
        inputBorder: 'rgba(10, 10, 10, 0.15)',
        inputText: '#0a0a0a',
        modalBg: '#ffffff',
        statusSuccess: '#16a34a',
        statusWarning: '#d97706',
        statusError: '#dc2626'
      },
      advanced: {
        fontFamily: 'Plus Jakarta Sans',
        baseFontSize: 16,
        headingScale: 1.25,
        contentWidth: 1240,
        sectionSpacing: 96,
        borderRadius: 24,
        buttonRadius: 9999,
        borderThickness: 1,
        shadowIntensity: 0.2,
        glassOpacity: 0.95,
        glassBlur: 16,
        neonGlow: 'soft',
        hoverAnimationSpeed: 250,
        particleDensity: 24,
        animationSpeed: 0.8,
        cardStyle: 'editorial',
        navStyle: 'editorial',
        effectsLevel: 'clean',
        mediaRadius: 24
      }
    },
    {
      id: 'clean-white-minimal',
      name: 'Clean White & Slate',
      mode: 'light',
      category: 'White & Minimal',
      description: 'Crisp pure white canvas with obsidian slate typography and royal blue accent.',
      preview: { primary: '#0284c7', secondary: '#2563eb', bg: '#f8fafc' },
      colors: {
        pageBg: '#f8fafc',
        secondaryBg: '#f1f5f9',
        cardBg: 'rgba(255, 255, 255, 0.95)',
        accentPrimary: '#0284c7',
        accentSecondary: '#2563eb',
        textPrimary: '#0f172a',
        textSecondary: '#1e293b',
        textMuted: '#475569',
        btnPrimaryBg: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
        btnPrimaryText: '#ffffff',
        btnPrimaryHover: 'linear-gradient(135deg, #2563eb 0%, #0284c7 100%)',
        btnSecondaryBg: 'rgba(0, 0, 0, 0.05)',
        btnSecondaryText: '#0f172a',
        borderColor: 'rgba(0, 0, 0, 0.1)',
        borderHover: '#0284c7',
        shadowColor: 'rgba(0, 0, 0, 0.06)',
        glowColor: 'rgba(2, 132, 199, 0.15)',
        gradientPrimary: 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
        navBg: 'rgba(255, 255, 255, 0.92)',
        sidebarBg: 'rgba(255, 255, 255, 0.96)',
        activeNavItem: '#0284c7',
        inputBg: '#ffffff',
        inputBorder: 'rgba(0, 0, 0, 0.15)',
        inputText: '#0f172a',
        modalBg: '#ffffff',
        statusSuccess: '#16a34a',
        statusWarning: '#d97706',
        statusError: '#dc2626'
      },
      advanced: {
        fontFamily: 'Outfit',
        baseFontSize: 16,
        headingScale: 1.25,
        contentWidth: 1240,
        sectionSpacing: 100,
        borderRadius: 16,
        buttonRadius: 50,
        borderThickness: 1,
        shadowIntensity: 0.2,
        glassOpacity: 0.95,
        glassBlur: 16,
        neonGlow: 'soft',
        hoverAnimationSpeed: 250,
        particleDensity: 60,
        animationSpeed: 1,
        cardStyle: 'glass',
        navStyle: 'floating',
        effectsLevel: 'clean',
        mediaRadius: 16
      }
    },
    {
      id: 'pearl-cyan-light',
      name: 'Pearl White & Deep Cyan',
      mode: 'light',
      category: 'White & Vibrant',
      description: 'Luminous pearl white surface with deep electric cyan and sky blue.',
      preview: { primary: '#0891b2', secondary: '#0284c7', bg: '#f0fdfa' },
      colors: {
        pageBg: '#f0fdfa',
        secondaryBg: '#ccfbf1',
        cardBg: 'rgba(255, 255, 255, 0.95)',
        accentPrimary: '#0891b2',
        accentSecondary: '#0284c7',
        textPrimary: '#0f172a',
        textSecondary: '#134e4a',
        textMuted: '#475569',
        btnPrimaryBg: 'linear-gradient(135deg, #0891b2 0%, #0284c7 100%)',
        btnPrimaryText: '#ffffff',
        btnPrimaryHover: 'linear-gradient(135deg, #0284c7 0%, #0891b2 100%)',
        btnSecondaryBg: 'rgba(0, 0, 0, 0.05)',
        btnSecondaryText: '#0f172a',
        borderColor: 'rgba(8, 145, 178, 0.18)',
        borderHover: '#0891b2',
        shadowColor: 'rgba(8, 145, 178, 0.12)',
        glowColor: 'rgba(8, 145, 178, 0.18)',
        gradientPrimary: 'linear-gradient(135deg, #0891b2 0%, #0284c7 100%)',
        navBg: 'rgba(255, 255, 255, 0.92)',
        sidebarBg: 'rgba(255, 255, 255, 0.96)',
        activeNavItem: '#0891b2',
        inputBg: '#ffffff',
        inputBorder: 'rgba(8, 145, 178, 0.2)',
        inputText: '#0f172a',
        modalBg: '#ffffff',
        statusSuccess: '#16a34a',
        statusWarning: '#d97706',
        statusError: '#dc2626'
      },
      advanced: {
        fontFamily: 'Outfit',
        baseFontSize: 16,
        headingScale: 1.25,
        contentWidth: 1240,
        sectionSpacing: 100,
        borderRadius: 16,
        buttonRadius: 50,
        borderThickness: 1,
        shadowIntensity: 0.2,
        glassOpacity: 0.95,
        glassBlur: 16,
        neonGlow: 'soft',
        hoverAnimationSpeed: 250,
        particleDensity: 60,
        animationSpeed: 1,
        cardStyle: 'glass',
        navStyle: 'floating',
        effectsLevel: 'clean',
        mediaRadius: 16
      }
    },
    {
      id: 'emerald-mint-light',
      name: 'Emerald Mint & White',
      mode: 'light',
      category: 'White & Nature',
      description: 'Crisp snowy mint surface with deep cyber emerald and dark forest slate.',
      preview: { primary: '#059669', secondary: '#0d9488', bg: '#f0fdf4' },
      colors: {
        pageBg: '#f0fdf4',
        secondaryBg: '#dcfce7',
        cardBg: 'rgba(255, 255, 255, 0.95)',
        accentPrimary: '#059669',
        accentSecondary: '#0d9488',
        textPrimary: '#0f172a',
        textSecondary: '#14532d',
        textMuted: '#475569',
        btnPrimaryBg: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)',
        btnPrimaryText: '#ffffff',
        btnPrimaryHover: 'linear-gradient(135deg, #0d9488 0%, #059669 100%)',
        btnSecondaryBg: 'rgba(0, 0, 0, 0.05)',
        btnSecondaryText: '#0f172a',
        borderColor: 'rgba(5, 150, 105, 0.18)',
        borderHover: '#059669',
        shadowColor: 'rgba(5, 150, 105, 0.12)',
        glowColor: 'rgba(5, 150, 105, 0.18)',
        gradientPrimary: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)',
        navBg: 'rgba(255, 255, 255, 0.92)',
        sidebarBg: 'rgba(255, 255, 255, 0.96)',
        activeNavItem: '#059669',
        inputBg: '#ffffff',
        inputBorder: 'rgba(5, 150, 105, 0.2)',
        inputText: '#0f172a',
        modalBg: '#ffffff',
        statusSuccess: '#16a34a',
        statusWarning: '#d97706',
        statusError: '#dc2626'
      },
      advanced: {
        fontFamily: 'Inter',
        baseFontSize: 16,
        headingScale: 1.25,
        contentWidth: 1240,
        sectionSpacing: 100,
        borderRadius: 16,
        buttonRadius: 50,
        borderThickness: 1,
        shadowIntensity: 0.2,
        glassOpacity: 0.95,
        glassBlur: 16,
        neonGlow: 'soft',
        hoverAnimationSpeed: 250,
        particleDensity: 60,
        animationSpeed: 1,
        cardStyle: 'glass',
        navStyle: 'floating',
        effectsLevel: 'clean',
        mediaRadius: 16
      }
    },
    {
      id: 'lavender-violet-light',
      name: 'Lavender & Royal Purple',
      mode: 'light',
      category: 'White & Luxury',
      description: 'Dreamy lavender snow canvas with deep amethyst and electric royal violet.',
      preview: { primary: '#7c3aed', secondary: '#9333ea', bg: '#faf5ff' },
      colors: {
        pageBg: '#faf5ff',
        secondaryBg: '#f3e8ff',
        cardBg: 'rgba(255, 255, 255, 0.95)',
        accentPrimary: '#7c3aed',
        accentSecondary: '#9333ea',
        textPrimary: '#0f172a',
        textSecondary: '#581c87',
        textMuted: '#475569',
        btnPrimaryBg: 'linear-gradient(135deg, #7c3aed 0%, #9333ea 100%)',
        btnPrimaryText: '#ffffff',
        btnPrimaryHover: 'linear-gradient(135deg, #9333ea 0%, #7c3aed 100%)',
        btnSecondaryBg: 'rgba(0, 0, 0, 0.05)',
        btnSecondaryText: '#0f172a',
        borderColor: 'rgba(124, 58, 237, 0.18)',
        borderHover: '#7c3aed',
        shadowColor: 'rgba(124, 58, 237, 0.12)',
        glowColor: 'rgba(124, 58, 237, 0.18)',
        gradientPrimary: 'linear-gradient(135deg, #7c3aed 0%, #9333ea 100%)',
        navBg: 'rgba(255, 255, 255, 0.92)',
        sidebarBg: 'rgba(255, 255, 255, 0.96)',
        activeNavItem: '#7c3aed',
        inputBg: '#ffffff',
        inputBorder: 'rgba(124, 58, 237, 0.2)',
        inputText: '#0f172a',
        modalBg: '#ffffff',
        statusSuccess: '#16a34a',
        statusWarning: '#d97706',
        statusError: '#dc2626'
      },
      advanced: {
        fontFamily: 'Outfit',
        baseFontSize: 16,
        headingScale: 1.25,
        contentWidth: 1240,
        sectionSpacing: 100,
        borderRadius: 18,
        buttonRadius: 50,
        borderThickness: 1,
        shadowIntensity: 0.2,
        glassOpacity: 0.95,
        glassBlur: 16,
        neonGlow: 'soft',
        hoverAnimationSpeed: 250,
        particleDensity: 60,
        animationSpeed: 1,
        cardStyle: 'glass',
        navStyle: 'floating',
        effectsLevel: 'clean',
        mediaRadius: 18
      }
    },
    {
      id: 'sunset-amber-light',
      name: 'Sunset Amber & Ivory',
      mode: 'light',
      category: 'White & Warm',
      description: 'Warm ivory white backdrop with radiant golden amber and deep coral.',
      preview: { primary: '#d97706', secondary: '#ea580c', bg: '#fffbeb' },
      colors: {
        pageBg: '#fffbeb',
        secondaryBg: '#fef3c7',
        cardBg: 'rgba(255, 255, 255, 0.95)',
        accentPrimary: '#d97706',
        accentSecondary: '#ea580c',
        textPrimary: '#0f172a',
        textSecondary: '#78350f',
        textMuted: '#475569',
        btnPrimaryBg: 'linear-gradient(135deg, #d97706 0%, #ea580c 100%)',
        btnPrimaryText: '#ffffff',
        btnPrimaryHover: 'linear-gradient(135deg, #ea580c 0%, #d97706 100%)',
        btnSecondaryBg: 'rgba(0, 0, 0, 0.05)',
        btnSecondaryText: '#0f172a',
        borderColor: 'rgba(217, 119, 6, 0.2)',
        borderHover: '#d97706',
        shadowColor: 'rgba(217, 119, 6, 0.12)',
        glowColor: 'rgba(217, 119, 6, 0.18)',
        gradientPrimary: 'linear-gradient(135deg, #d97706 0%, #ea580c 100%)',
        navBg: 'rgba(255, 255, 255, 0.92)',
        sidebarBg: 'rgba(255, 255, 255, 0.96)',
        activeNavItem: '#d97706',
        inputBg: '#ffffff',
        inputBorder: 'rgba(217, 119, 6, 0.22)',
        inputText: '#0f172a',
        modalBg: '#ffffff',
        statusSuccess: '#16a34a',
        statusWarning: '#d97706',
        statusError: '#dc2626'
      },
      advanced: {
        fontFamily: 'Outfit',
        baseFontSize: 16,
        headingScale: 1.25,
        contentWidth: 1240,
        sectionSpacing: 100,
        borderRadius: 16,
        buttonRadius: 50,
        borderThickness: 1,
        shadowIntensity: 0.2,
        glassOpacity: 0.95,
        glassBlur: 16,
        neonGlow: 'soft',
        hoverAnimationSpeed: 250,
        particleDensity: 60,
        animationSpeed: 1,
        cardStyle: 'glass',
        navStyle: 'floating',
        effectsLevel: 'clean',
        mediaRadius: 16
      }
    },
    {
      id: 'rose-gold-light',
      name: 'Rose Gold & Snow',
      mode: 'light',
      category: 'White & Glamour',
      description: 'Soft rose snow backdrop with luxurious ruby rose and magenta.',
      preview: { primary: '#e11d48', secondary: '#db2777', bg: '#fff1f2' },
      colors: {
        pageBg: '#fff1f2',
        secondaryBg: '#ffe4e6',
        cardBg: 'rgba(255, 255, 255, 0.95)',
        accentPrimary: '#e11d48',
        accentSecondary: '#db2777',
        textPrimary: '#0f172a',
        textSecondary: '#881337',
        textMuted: '#475569',
        btnPrimaryBg: 'linear-gradient(135deg, #e11d48 0%, #db2777 100%)',
        btnPrimaryText: '#ffffff',
        btnPrimaryHover: 'linear-gradient(135deg, #db2777 0%, #e11d48 100%)',
        btnSecondaryBg: 'rgba(0, 0, 0, 0.05)',
        btnSecondaryText: '#0f172a',
        borderColor: 'rgba(225, 29, 72, 0.2)',
        borderHover: '#e11d48',
        shadowColor: 'rgba(225, 29, 72, 0.12)',
        glowColor: 'rgba(225, 29, 72, 0.18)',
        gradientPrimary: 'linear-gradient(135deg, #e11d48 0%, #db2777 100%)',
        navBg: 'rgba(255, 255, 255, 0.92)',
        sidebarBg: 'rgba(255, 255, 255, 0.96)',
        activeNavItem: '#e11d48',
        inputBg: '#ffffff',
        inputBorder: 'rgba(225, 29, 72, 0.22)',
        inputText: '#0f172a',
        modalBg: '#ffffff',
        statusSuccess: '#16a34a',
        statusWarning: '#d97706',
        statusError: '#dc2626'
      },
      advanced: {
        fontFamily: 'Outfit',
        baseFontSize: 16,
        headingScale: 1.25,
        contentWidth: 1240,
        sectionSpacing: 100,
        borderRadius: 18,
        buttonRadius: 50,
        borderThickness: 1,
        shadowIntensity: 0.2,
        glassOpacity: 0.95,
        glassBlur: 16,
        neonGlow: 'soft',
        hoverAnimationSpeed: 250,
        particleDensity: 60,
        animationSpeed: 1,
        cardStyle: 'glass',
        navStyle: 'floating',
        effectsLevel: 'clean',
        mediaRadius: 18
      }
    }
  ];

  // ── Default Section Backgrounds ──────────────────────────────
  function getDefaultBackgrounds() {
    return {
      global: { type: 'default', solidColor: '#0a0a0a', gradient: null, image: null, video: null, overlay: { color: '#000000', opacity: 0.35, blur: 0 } },
      hero: { type: 'default', solidColor: '', gradient: null, image: null, video: null, overlay: { color: '#000000', opacity: 0.2, blur: 0 } },
      about: { type: 'default', solidColor: '', gradient: null, image: null, video: null, overlay: { color: '#000000', opacity: 0.2, blur: 0 } },
      skills: { type: 'default', solidColor: '', gradient: null, image: null, video: null, overlay: { color: '#000000', opacity: 0.2, blur: 0 } },
      projects: { type: 'default', solidColor: '', gradient: null, image: null, video: null, overlay: { color: '#000000', opacity: 0.2, blur: 0 } },
      experience: { type: 'default', solidColor: '', gradient: null, image: null, video: null, overlay: { color: '#000000', opacity: 0.2, blur: 0 } },
      certificates: { type: 'default', solidColor: '', gradient: null, image: null, video: null, overlay: { color: '#000000', opacity: 0.2, blur: 0 } },
      resume: { type: 'default', solidColor: '', gradient: null, image: null, video: null, overlay: { color: '#000000', opacity: 0.2, blur: 0 } },
      contact: { type: 'default', solidColor: '', gradient: null, image: null, video: null, overlay: { color: '#000000', opacity: 0.2, blur: 0 } },
      adminDashboard: { type: 'default', solidColor: '#0a0a0a', gradient: null, image: null, video: null, overlay: { color: '#000000', opacity: 0.25, blur: 0 } },
      adminLogin: { type: 'default', solidColor: '#0a0a0a', gradient: null, image: null, video: null, overlay: { color: '#000000', opacity: 0.3, blur: 0 } }
    };
  }

  // ── Theme Normalizer & State Helper ─────────────────────────
  function normalizeTheme(theme) {
    if (!theme) return null;
    const t = JSON.parse(JSON.stringify(theme));
    if (!t.colors && t.tokens) t.colors = t.tokens;
    if (!t.tokens && t.colors) t.tokens = t.colors;
    if (t.colors) {
      if (!t.colors.bgSecondary && t.colors.secondaryBg) t.colors.bgSecondary = t.colors.secondaryBg;
      if (!t.colors.secondaryBg && t.colors.bgSecondary) t.colors.secondaryBg = t.colors.bgSecondary;
      if (!t.colors.buttonPrimaryBg && t.colors.btnPrimaryBg) t.colors.buttonPrimaryBg = t.colors.btnPrimaryBg;
      if (!t.colors.btnPrimaryBg && t.colors.buttonPrimaryBg) t.colors.btnPrimaryBg = t.colors.buttonPrimaryBg;
      if (!t.colors.buttonPrimaryText && t.colors.btnPrimaryText) t.colors.buttonPrimaryText = t.colors.btnPrimaryText;
      if (!t.colors.btnPrimaryText && t.colors.buttonPrimaryText) t.colors.btnPrimaryText = t.colors.buttonPrimaryText;
      if (!t.colors.buttonHover && t.colors.btnPrimaryHover) t.colors.buttonHover = t.colors.btnPrimaryHover;
      if (!t.colors.btnPrimaryHover && t.colors.buttonHover) t.colors.btnPrimaryHover = t.colors.buttonHover;
      if (!t.colors.buttonSecondaryBg && t.colors.btnSecondaryBg) t.colors.buttonSecondaryBg = t.colors.btnSecondaryBg;
      if (!t.colors.btnSecondaryBg && t.colors.buttonSecondaryBg) t.colors.btnSecondaryBg = t.colors.buttonSecondaryBg;
      if (!t.colors.buttonSecondaryText && t.colors.btnSecondaryText) t.colors.buttonSecondaryText = t.colors.btnSecondaryText;
      if (!t.colors.btnSecondaryText && t.colors.buttonSecondaryText) t.colors.btnSecondaryText = t.colors.buttonSecondaryText;
      if (!t.colors.accentGlow && t.colors.glowColor) t.colors.accentGlow = t.colors.glowColor;
      if (!t.colors.glowColor && t.colors.accentGlow) t.colors.glowColor = t.colors.accentGlow;
      if (!t.colors.navActive && t.colors.activeNavItem) t.colors.navActive = t.colors.activeNavItem;
      if (!t.colors.activeNavItem && t.colors.navActive) t.colors.activeNavItem = t.colors.navActive;
      if (!t.colors.linkColor) t.colors.linkColor = t.colors.accentPrimary;
      if (!t.colors.gradientStart) t.colors.gradientStart = t.colors.accentPrimary;
      if (!t.colors.gradientEnd) t.colors.gradientEnd = t.colors.accentSecondary;
      t.tokens = t.colors;
    }
    if (!t.advanced) t.advanced = {};
    if (!t.typography) t.typography = { fontFamily: t.advanced.fontFamily || 'Outfit', baseSize: (t.advanced.baseFontSize || 15) + 'px' };
    if (!t.effects) t.effects = { borderRadius: (t.advanced.borderRadius || 16) + 'px', buttonRadius: (t.advanced.buttonRadius || 50) + 'px', blurIntensity: (t.advanced.glassBlur || 20) + 'px' };
    return t;
  }

  function cloneTheme(theme) {
    return normalizeTheme(theme);
  }

  // Ensure all starter themes have normalized tokens & colors
  STARTER_THEMES.forEach((st, idx) => {
    STARTER_THEMES[idx] = normalizeTheme(st);
  });

  function getStarterTheme(id) {
    const found = STARTER_THEMES.find(t => t.id === id);
    return found ? cloneTheme(found) : cloneTheme(STARTER_THEMES[0]);
  }

  // ── CSS Custom Property Application ──────────────────────────
  // ── Light Theme Accent Generator ────────────────────────────
  function generateLightAccent(color) {
    if (!color || typeof color !== 'string') return '#ea4800';
    const map = {
      '#ff5500': '#ea4800', // blaze orange
      '#ff7a33': '#d9480f', // warm ember coral
      '#00f2fe': '#0284c7', // vibrant deep cyan
      '#4facfe': '#2563eb', // royal blue
      '#a855f7': '#7c3aed', // deep purple
      '#00f7ff': '#0891b2', // deep teal cyan
      '#00ff88': '#059669', // rich emerald green
      '#00d4ff': '#0284c7', // cyan
      '#ff2a5f': '#e11d48', // ruby rose
      '#ffb800': '#d97706', // amber gold
      '#6366f1': '#4f46e5', // indigo
      '#ec4899': '#db2777', // pink
      '#00ff66': '#16a34a', // green
      '#00e5ff': '#0284c7', // cyan
      '#f43f5e': '#e11d48', // rose
      '#fb923c': '#ea580c', // orange
      '#ffd700': '#b45309'  // gold
    };
    const lower = color.toLowerCase().trim();
    if (map[lower]) return map[lower];
    return color;
  }

  // ── Helper to convert hex to rgba string ────────────────────
  function hexToRgbaString(hex, alpha) {
    const a = alpha !== undefined ? alpha : 0.62;
    if (!hex || typeof hex !== 'string') return `rgba(13, 27, 56, ${a})`;
    let h = hex.trim().replace('#', '');
    if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
    if (h.length === 6) {
      const r = parseInt(h.substring(0, 2), 16);
      const g = parseInt(h.substring(2, 4), 16);
      const b = parseInt(h.substring(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${a})`;
    }
    return `rgba(13, 27, 56, ${a})`;
  }

  function getEffectiveDarkCardBg(colors) {
    const c = colors || {};
    const rawCard = (c.cardBg || '').trim();
    // Prevent white/light cards from leaking into dark mode which makes white text invisible!
    if (rawCard && !rawCard.includes('255, 255, 255') && !rawCard.includes('255,255,255') && !rawCard.toLowerCase().startsWith('#fff')) {
      if (rawCard.startsWith('rgba')) {
        return rawCard.replace(/,\s*([\d\.]+)\s*\)$/, (m, op) => `, ${Math.min(Math.max(parseFloat(op), 0.55), 0.70)})`);
      }
      if (rawCard.startsWith('#')) {
        return hexToRgbaString(rawCard, 0.62);
      }
      return rawCard;
    }
    // Harmonize with dark secondaryBg or pageBg
    const baseDark = c.secondaryBg || c.pageBg || '#0d1b38';
    return hexToRgbaString(baseDark, 0.62);
  }

  // ── Helper to determine if a color is light ────────────────
  function isLightColor(color) {
    if (!color || typeof color !== 'string') return false;
    let hex = color.trim().replace('#', '');
    if (hex.length === 3) hex = hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2];
    if (hex.length === 6) {
      const r = parseInt(hex.substring(0, 2), 16);
      const g = parseInt(hex.substring(2, 4), 16);
      const b = parseInt(hex.substring(4, 6), 16);
      const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
      return yiq >= 128;
    }
    if (color.startsWith('rgb')) {
      const m = color.match(/\d+/g);
      if (m && m.length >= 3) {
        const yiq = ((parseInt(m[0]) * 299) + (parseInt(m[1]) * 587) + (parseInt(m[2]) * 114)) / 1000;
        return yiq >= 128;
      }
    }
    return false;
  }

  function isThemeLight(theme) {
    if (!theme) return false;
    if (theme.mode === 'light') return true;
    const c = theme.colors || theme.tokens || {};
    if (c.pageBg && isLightColor(c.pageBg)) return true;
    const id = (theme.id || '').toLowerCase();
    if (id.includes('light') || id.includes('white')) return true;
    return false;
  }

  // ── Dynamic Stylesheet Application (Zero Specificity Collisions) ──
  function applyThemeToDocument(theme, doc, scope = 'public', targetMode = null) {
    if (!theme) return;
    const documentObj = doc || (typeof document !== 'undefined' ? document : null);
    if (!documentObj) return;

    const c = theme.colors || (STARTER_THEMES[0] && STARTER_THEMES[0].colors) || {};
    const a = theme.advanced || (STARTER_THEMES[0] && STARTER_THEMES[0].advanced) || {};
    const isThemeNativeLight = isThemeLight(theme);

    // Resolve target mode: explicit argument -> document attribute -> localStorage -> theme's default
    let effectiveMode = targetMode;
    if (!effectiveMode && documentObj.documentElement) {
      effectiveMode = documentObj.documentElement.getAttribute('data-theme');
    }
    if (!effectiveMode && typeof localStorage !== 'undefined') {
      try {
        effectiveMode = localStorage.getItem('portfolio-theme');
      } catch(e) {}
    }
    if (!effectiveMode || (effectiveMode !== 'light' && effectiveMode !== 'dark')) {
      effectiveMode = isThemeNativeLight ? 'light' : 'dark';
    }

    const isCurrentLight = (effectiveMode === 'light');
    const lightAccent = isThemeNativeLight ? (c.accentPrimary || '#ea4800') : generateLightAccent(c.accentPrimary || '#ff5500');
    const lightSecondary = isThemeNativeLight ? (c.accentSecondary || '#d9480f') : generateLightAccent(c.accentSecondary || '#ff7a33');

    // Guarantee a dark, rich, editorial surface in dark mode so text is 100% visible
    const effectiveDarkCardBg = isThemeNativeLight ? 'rgba(20, 20, 22, 0.92)' : getEffectiveDarkCardBg(c);
    const effectiveDarkPageBg = isThemeNativeLight ? '#0a0a0a' : (c.pageBg || '#0a0a0a');
    const effectiveDarkSecBg = isThemeNativeLight ? '#141416' : (c.secondaryBg || '#141416');

    // White mode surface colors
    const whitePageBg = isThemeNativeLight ? (c.pageBg || '#f6f5f3') : '#f6f5f3';
    const whiteSecBg = isThemeNativeLight ? (c.secondaryBg || '#eceae6') : '#eceae6';
    const whiteCardBg = 'rgba(255, 255, 255, 0.92)';

    const resolvedDarkPrimary = isThemeNativeLight ? (c.accentPrimary || '#ff5500') : (c.accentPrimary || '#ff5500');
    const resolvedDarkSecondary = isThemeNativeLight ? (c.accentSecondary || '#ff7a33') : (c.accentSecondary || '#ff7a33');
    const resolvedHeroGrad = c.heroGradient || `radial-gradient(ellipse 95% 85% at 32% 18%, ${resolvedDarkPrimary} 0%, ${resolvedDarkSecondary} 32%, #4a1008 72%, ${effectiveDarkPageBg} 100%)`;

    let styleEl = documentObj.getElementById('portfolio-theme-variables');
    if (!styleEl) {
      styleEl = documentObj.createElement('style');
      styleEl.id = 'portfolio-theme-variables';
      (documentObj.head || documentObj.documentElement).appendChild(styleEl);
    }

    styleEl.textContent = `
/* Dynamic Theme Variables Generated by ThemeSystem */
:root {
  --bg-primary: ${isCurrentLight ? whitePageBg : effectiveDarkPageBg};
  --page-bg: ${isCurrentLight ? whitePageBg : effectiveDarkPageBg};
  --bg-secondary: ${isCurrentLight ? whiteSecBg : effectiveDarkSecBg};
  --bg-tertiary: ${isCurrentLight ? '#e4e4e7' : effectiveDarkCardBg};
  --card-bg: ${isCurrentLight ? whiteCardBg : effectiveDarkCardBg};
  --surface-card: ${isCurrentLight ? whiteCardBg : effectiveDarkCardBg};
  --accent-primary: ${isCurrentLight ? lightAccent : resolvedDarkPrimary};
  --accent-secondary: ${isCurrentLight ? lightSecondary : resolvedDarkSecondary};
  --accent-gradient: ${isCurrentLight ? ('linear-gradient(135deg, ' + lightAccent + ' 0%, ' + lightSecondary + ' 100%)') : (c.gradientPrimary || 'linear-gradient(135deg, ' + resolvedDarkPrimary + ' 0%, ' + resolvedDarkSecondary + ' 100%)')};
  --hero-gradient: ${resolvedHeroGrad};
  --text-primary: ${isCurrentLight ? '#0a0a0a' : '#ffffff'};
  --text-secondary: ${isCurrentLight ? '#27272a' : '#e4e4e7'};
  --text-muted: ${isCurrentLight ? '#52525b' : '#a1a1aa'};
  --btn-primary-bg: ${isCurrentLight ? ('linear-gradient(135deg, ' + lightAccent + ' 0%, ' + lightSecondary + ' 100%)') : (c.btnPrimaryBg || 'linear-gradient(135deg, ' + resolvedDarkPrimary + ' 0%, ' + resolvedDarkSecondary + ' 100%)')};
  --btn-primary-text: ${isCurrentLight ? '#ffffff' : (c.btnPrimaryText || '#ffffff')};
  --btn-primary-hover: ${isCurrentLight ? ('linear-gradient(135deg, ' + lightSecondary + ' 0%, ' + lightAccent + ' 100%)') : (c.btnPrimaryHover || 'linear-gradient(135deg, ' + resolvedDarkSecondary + ' 0%, ' + resolvedDarkPrimary + ' 100%)')};
  --btn-secondary-bg: ${isCurrentLight ? 'rgba(10, 10, 10, 0.05)' : (c.btnSecondaryBg || 'rgba(255, 255, 255, 0.06)')};
  --btn-secondary-text: ${isCurrentLight ? '#0a0a0a' : '#ffffff'};
  --border-color: ${isCurrentLight ? 'rgba(10, 10, 10, 0.1)' : (c.borderColor || 'rgba(255, 255, 255, 0.09)')};
  --border-hover: ${isCurrentLight ? lightAccent : (c.borderHover || 'rgba(255, 85, 0, 0.55)')};
  --shadow-color: ${isCurrentLight ? 'rgba(10, 10, 10, 0.08)' : (c.shadowColor || 'rgba(255, 85, 0, 0.25)')};
  --glow-color: ${isCurrentLight ? hexToRgbaString(lightAccent, 0.18) : (c.glowColor || 'rgba(255, 85, 0, 0.35)')};
  --accent-glow: ${isCurrentLight ? hexToRgbaString(lightAccent, 0.16) : (c.glowColor || 'rgba(255, 85, 0, 0.25)')};
  --gradient-primary: ${isCurrentLight ? ('linear-gradient(135deg, ' + lightAccent + ' 0%, ' + lightSecondary + ' 100%)') : (c.gradientPrimary || 'linear-gradient(135deg, ' + resolvedDarkPrimary + ' 0%, ' + resolvedDarkSecondary + ' 100%)')};
  --nav-bg: ${isCurrentLight ? 'rgba(255, 255, 255, 0.92)' : (c.navBg || 'rgba(10, 10, 10, 0.85)')};
  --sidebar-bg: ${isCurrentLight ? (c.sidebarBg || '#ffffff') : (c.sidebarBg || '#0e0e10')};
  --active-nav-item: ${isCurrentLight ? lightAccent : (c.activeNavItem || resolvedDarkPrimary)};
  --input-bg: ${isCurrentLight ? '#ffffff' : (c.inputBg || '#161618')};
  --input-border: ${isCurrentLight ? 'rgba(10, 10, 10, 0.14)' : (c.inputBorder || 'rgba(255, 255, 255, 0.12)')};
  --input-text: ${isCurrentLight ? '#0a0a0a' : '#ffffff'};
  --modal-bg: ${isCurrentLight ? 'rgba(255, 255, 255, 0.96)' : (c.modalBg || 'rgba(18, 18, 20, 0.96)')};
  --status-success: ${c.statusSuccess || (isCurrentLight ? '#16a34a' : '#22c55e')};
  --status-warning: ${c.statusWarning || '#f59e0b'};
  --status-error: ${c.statusError || (isCurrentLight ? '#dc2626' : '#ef4444')};
  --glass-bg: ${isCurrentLight ? whiteCardBg : effectiveDarkCardBg};
  --glass-border: ${isCurrentLight ? 'rgba(10, 10, 10, 0.09)' : (c.borderColor || 'rgba(255, 255, 255, 0.09)')};
  --glass-shadow: ${isCurrentLight ? '0 12px 32px -4px rgba(10, 10, 10, 0.08)' : (c.shadowColor || '0 12px 36px -8px rgba(0, 0, 0, 0.55)')};
  --glass-highlight: ${isCurrentLight ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0.1)'};
  --font-primary: '${a.fontFamily || 'Plus Jakarta Sans'}', 'Inter', 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-heading: '${a.fontFamily || 'Plus Jakarta Sans'}', 'Inter', 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
  --border-radius: ${a.borderRadius !== undefined ? a.borderRadius : 24}px;
  --card-radius: ${a.borderRadius !== undefined ? a.borderRadius : 24}px;
  --button-radius: ${a.buttonRadius !== undefined ? a.buttonRadius : 9999}px;
  --glass-blur: ${a.glassBlur !== undefined ? a.glassBlur : 18}px;
  --section-spacing: ${a.sectionSpacing !== undefined ? a.sectionSpacing : 96}px;
  --content-max-width: ${a.contentWidth !== undefined ? a.contentWidth : 1240}px;
  --media-radius: ${a.mediaRadius !== undefined ? a.mediaRadius : 24}px;
}

[data-theme="dark"] {
  --bg-primary: ${effectiveDarkPageBg};
  --page-bg: ${effectiveDarkPageBg};
  --bg-secondary: ${effectiveDarkSecBg};
  --bg-tertiary: ${effectiveDarkCardBg};
  --card-bg: ${effectiveDarkCardBg};
  --surface-card: ${effectiveDarkCardBg};
  --accent-primary: ${resolvedDarkPrimary};
  --accent-secondary: ${resolvedDarkSecondary};
  --accent-gradient: ${isThemeNativeLight ? ('linear-gradient(135deg, ' + resolvedDarkPrimary + ' 0%, ' + resolvedDarkSecondary + ' 100%)') : (c.gradientPrimary || 'linear-gradient(135deg, ' + resolvedDarkPrimary + ' 0%, ' + resolvedDarkSecondary + ' 100%)')};
  --hero-gradient: ${resolvedHeroGrad};
  --text-primary: #ffffff;
  --text-secondary: #e4e4e7;
  --text-muted: #a1a1aa;
  --btn-primary-bg: ${isThemeNativeLight ? ('linear-gradient(135deg, ' + resolvedDarkPrimary + ' 0%, ' + resolvedDarkSecondary + ' 100%)') : (c.btnPrimaryBg || 'linear-gradient(135deg, ' + resolvedDarkPrimary + ' 0%, ' + resolvedDarkSecondary + ' 100%)')};
  --btn-primary-text: ${c.btnPrimaryText || '#ffffff'};
  --btn-primary-hover: ${c.btnPrimaryHover || 'linear-gradient(135deg, ' + resolvedDarkSecondary + ' 0%, ' + resolvedDarkPrimary + ' 100%)'};
  --btn-secondary-bg: rgba(255, 255, 255, 0.06);
  --btn-secondary-text: #ffffff;
  --border-color: ${isThemeNativeLight ? 'rgba(255, 255, 255, 0.09)' : (c.borderColor || 'rgba(255, 255, 255, 0.09)')};
  --border-hover: ${isThemeNativeLight ? resolvedDarkPrimary : (c.borderHover || 'rgba(255, 85, 0, 0.55)')};
  --shadow-color: ${isThemeNativeLight ? 'rgba(0, 0, 0, 0.5)' : (c.shadowColor || 'rgba(255, 85, 0, 0.25)')};
  --glow-color: ${isThemeNativeLight ? hexToRgbaString(resolvedDarkPrimary, 0.35) : (c.glowColor || 'rgba(255, 85, 0, 0.35)')};
  --accent-glow: ${isThemeNativeLight ? hexToRgbaString(resolvedDarkPrimary, 0.25) : (c.glowColor || 'rgba(255, 85, 0, 0.25)')};
  --gradient-primary: ${isThemeNativeLight ? ('linear-gradient(135deg, ' + resolvedDarkPrimary + ' 0%, ' + resolvedDarkSecondary + ' 100%)') : (c.gradientPrimary || 'linear-gradient(135deg, ' + resolvedDarkPrimary + ' 0%, ' + resolvedDarkSecondary + ' 100%)')};
  --nav-bg: ${isThemeNativeLight ? 'rgba(10, 10, 10, 0.88)' : (c.navBg || 'rgba(10, 10, 10, 0.86)')};
  --sidebar-bg: ${isThemeNativeLight ? '#0e0e10' : (c.sidebarBg || '#0e0e10')};
  --active-nav-item: ${resolvedDarkPrimary};
  --input-bg: ${isThemeNativeLight ? '#161618' : (c.inputBg || '#161618')};
  --input-border: ${isThemeNativeLight ? 'rgba(255, 255, 255, 0.12)' : (c.inputBorder || 'rgba(255, 255, 255, 0.12)')};
  --input-text: #ffffff;
  --modal-bg: ${isThemeNativeLight ? 'rgba(18, 18, 20, 0.96)' : (c.modalBg || 'rgba(18, 18, 20, 0.96)')};
  --status-success: ${c.statusSuccess || '#22c55e'};
  --status-warning: ${c.statusWarning || '#f59e0b'};
  --status-error: ${c.statusError || '#ef4444'};
  --glass-bg: ${effectiveDarkCardBg};
  --glass-border: ${isThemeNativeLight ? 'rgba(255, 255, 255, 0.09)' : (c.borderColor || 'rgba(255, 255, 255, 0.09)')};
  --glass-shadow: ${c.shadowColor || '0 12px 36px -8px rgba(0, 0, 0, 0.55)'};
  --glass-highlight: rgba(255, 255, 255, 0.1);
}

[data-theme="light"] {
  --bg-primary: ${whitePageBg};
  --page-bg: ${whitePageBg};
  --bg-secondary: ${whiteSecBg};
  --bg-tertiary: #e4e4e7;
  --card-bg: ${whiteCardBg};
  --surface-card: ${whiteCardBg};
  --accent-primary: ${lightAccent};
  --accent-secondary: ${lightSecondary};
  --accent-gradient: linear-gradient(135deg, ${lightAccent} 0%, ${lightSecondary} 100%);
  --hero-gradient: ${resolvedHeroGrad};
  --text-primary: #0a0a0a;
  --text-secondary: #27272a;
  --text-muted: #52525b;
  --btn-primary-bg: linear-gradient(135deg, ${lightAccent} 0%, ${lightSecondary} 100%);
  --btn-primary-text: #ffffff;
  --btn-primary-hover: linear-gradient(135deg, ${lightSecondary} 0%, ${lightAccent} 100%);
  --btn-secondary-bg: rgba(10, 10, 10, 0.05);
  --btn-secondary-text: #0a0a0a;
  --border-color: rgba(10, 10, 10, 0.1);
  --border-hover: ${lightAccent};
  --shadow-color: rgba(10, 10, 10, 0.08);
  --glow-color: ${hexToRgbaString(lightAccent, 0.18)};
  --accent-glow: ${hexToRgbaString(lightAccent, 0.16)};
  --gradient-primary: linear-gradient(135deg, ${lightAccent} 0%, ${lightSecondary} 100%);
  --nav-bg: rgba(255, 255, 255, 0.92);
  --sidebar-bg: #ffffff;
  --active-nav-item: ${lightAccent};
  --input-bg: #ffffff;
  --input-border: rgba(10, 10, 10, 0.14);
  --input-text: #0a0a0a;
  --modal-bg: rgba(255, 255, 255, 0.96);
  --status-success: #16a34a;
  --status-warning: #d97706;
  --status-error: #dc2626;
  --glass-bg: ${whiteCardBg};
  --glass-border: rgba(10, 10, 10, 0.09);
  --glass-shadow: 0 12px 32px -4px rgba(10, 10, 10, 0.08);
  --glass-highlight: rgba(255, 255, 255, 0.95);
}
`;

    // Clean any old inline styles on root element that would otherwise override light/dark rules
    const rootEl = documentObj.documentElement;
    if (rootEl) {
      rootEl.setAttribute('data-theme', effectiveMode);
      if (rootEl.style) {
        const varsToClean = [
          '--bg-primary', '--page-bg', '--bg-secondary', '--bg-tertiary',
          '--card-bg', '--surface-card', '--accent-primary', '--accent-secondary',
          '--accent-gradient', '--text-primary', '--text-secondary', '--text-muted',
          '--btn-primary-bg', '--btn-primary-text', '--btn-primary-hover',
          '--btn-secondary-bg', '--btn-secondary-text', '--border-color', '--border-hover',
          '--shadow-color', '--glow-color', '--accent-glow', '--gradient-primary',
          '--nav-bg', '--sidebar-bg', '--active-nav-item', '--input-bg', '--input-border',
          '--input-text', '--modal-bg', '--status-success', '--status-warning', '--status-error',
          '--glass-bg', '--glass-border', '--glass-shadow', '--glass-highlight',
          '--font-primary', '--font-heading', '--border-radius', '--card-radius',
          '--button-radius', '--glass-blur', '--section-spacing', '--content-max-width', '--media-radius'
        ];
        varsToClean.forEach(v => rootEl.style.removeProperty(v));
      }
    }
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('portfolio-theme', effectiveMode);
      }
    } catch (e) {}
  }

  // ── CSS Custom Property Application (Backwards compatible proxy) ──
  function applyThemeToElement(targetEl, theme, isDark = true) {
    if (!targetEl || !theme) return;
    const doc = targetEl.ownerDocument || (typeof document !== 'undefined' ? document : null);
    applyThemeToDocument(theme, doc, 'public');
  }

  // ── Background Applier for Sections ──────────────────────────
  function applySectionBackground(sectionEl, bgConfig, doc) {
    if (!sectionEl) return;
    const documentObj = doc || (typeof sectionEl === 'object' && sectionEl.ownerDocument) || (typeof document !== 'undefined' ? document : null);
    if (!documentObj) return;

    let target = sectionEl;
    if (typeof sectionEl === 'string') {
      if (sectionEl === 'hero') target = documentObj.getElementById('home') || documentObj.getElementById('hero');
      else if (sectionEl === 'global' || sectionEl === 'body') target = documentObj.body;
      else target = documentObj.getElementById(sectionEl) || documentObj.querySelector('.' + sectionEl);
    }
    if (!target) return;

    // Remove any previously injected background layer
    const oldBg = target.querySelector('.custom-section-bg-layer');
    if (oldBg) oldBg.remove();

    if (!bgConfig || !bgConfig.type || bgConfig.type === 'default') {
      target.style.removeProperty('background');
      target.style.removeProperty('background-image');
      target.style.removeProperty('background-color');
      return;
    }

    if ((bgConfig.type === 'solid' || bgConfig.type === 'color') && (bgConfig.solidColor || bgConfig.color)) {
      target.style.background = bgConfig.solidColor || bgConfig.color;
      return;
    }

    if (bgConfig.type === 'gradient' && bgConfig.gradient) {
      const g = bgConfig.gradient;
      const angle = g.angle !== undefined ? g.angle : 135;
      const stops = Array.isArray(g.stops) && g.stops.length > 0 ? g.stops.join(', ') : '#ff5500, #ff7a33';
      target.style.backgroundImage = `linear-gradient(${angle}deg, ${stops})`;
      return;
    }

    // For Image or Video with overlay: inject background layer
    const imgUrl = (bgConfig.image && bgConfig.image.url) || bgConfig.imageUrl || (bgConfig.type === 'image' ? bgConfig.url : '') || '';
    const vidUrl = (bgConfig.video && bgConfig.video.url) || bgConfig.videoUrl || (bgConfig.type === 'video' ? bgConfig.url : '') || '';

    if (bgConfig.type === 'image' && imgUrl) {
      const layer = documentObj.createElement('div');
      layer.className = 'custom-section-bg-layer';
      layer.style.position = 'absolute';
      layer.style.top = '0';
      layer.style.left = '0';
      layer.style.width = '100%';
      layer.style.height = '100%';
      layer.style.zIndex = '0';
      layer.style.pointerEvents = 'none';
      layer.style.overflow = 'hidden';

      const img = documentObj.createElement('div');
      img.style.position = 'absolute';
      img.style.top = '0';
      img.style.left = '0';
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.backgroundImage = `url("${imgUrl}")`;
      img.style.backgroundSize = (bgConfig.image && bgConfig.image.fit) || bgConfig.fit || 'cover';
      img.style.backgroundPosition = (bgConfig.image && bgConfig.image.position) || bgConfig.position || 'center';
      img.style.backgroundRepeat = 'no-repeat';
      const blurVal = bgConfig.blur !== undefined ? bgConfig.blur : (bgConfig.image && bgConfig.image.blur ? bgConfig.image.blur : 0);
      if (blurVal) {
        img.style.filter = `blur(${blurVal}px)`;
        img.style.transform = 'scale(1.05)'; // Prevent white edges from blur
      }

      layer.appendChild(img);

      // Translucent overlay for crystal-clear text readability
      if (bgConfig.overlay !== false) {
        const overlay = documentObj.createElement('div');
        overlay.style.position = 'absolute';
        overlay.style.top = '0';
        overlay.style.left = '0';
        overlay.style.width = '100%';
        overlay.style.height = '100%';
        overlay.style.backgroundColor = (bgConfig.overlay && bgConfig.overlay.color) || bgConfig.overlayColor || '#000000';
        const opVal = bgConfig.overlayOpacity !== undefined ? bgConfig.overlayOpacity : ((bgConfig.overlay && bgConfig.overlay.opacity !== undefined) ? bgConfig.overlay.opacity : 0.65);
        overlay.style.opacity = opVal;
        layer.appendChild(overlay);
      }

      const compPos = window.getComputedStyle ? window.getComputedStyle(target).position : target.style.position;
      if (compPos === 'static') target.style.position = 'relative';

      target.prepend(layer);
      return;
    }

    if (bgConfig.type === 'video' && vidUrl) {
      const layer = documentObj.createElement('div');
      layer.className = 'custom-section-bg-layer';
      layer.style.position = 'absolute';
      layer.style.top = '0';
      layer.style.left = '0';
      layer.style.width = '100%';
      layer.style.height = '100%';
      layer.style.zIndex = '0';
      layer.style.pointerEvents = 'none';
      layer.style.overflow = 'hidden';

      const vid = documentObj.createElement('video');
      vid.src = vidUrl;
      const posterUrl = (bgConfig.video && bgConfig.video.poster) || bgConfig.videoPoster || '';
      if (posterUrl) vid.poster = posterUrl;
      vid.autoplay = true;
      vid.muted = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.setAttribute('playsinline', '');
      vid.setAttribute('muted', '');
      vid.setAttribute('autoplay', '');
      vid.setAttribute('loop', '');
      vid.style.position = 'absolute';
      vid.style.top = '50%';
      vid.style.left = '50%';
      vid.style.minWidth = '100%';
      vid.style.minHeight = '100%';
      vid.style.width = 'auto';
      vid.style.height = 'auto';
      vid.style.transform = 'translate(-50%, -50%)';
      vid.style.objectFit = 'cover';
      const blurVal = bgConfig.blur !== undefined ? bgConfig.blur : (bgConfig.video && bgConfig.video.blur ? bgConfig.video.blur : 0);
      if (blurVal) {
        vid.style.filter = `blur(${blurVal}px)`;
      }

      layer.appendChild(vid);

      // Translucent overlay for readability
      if (bgConfig.overlay !== false) {
        const overlay = documentObj.createElement('div');
        overlay.style.position = 'absolute';
        overlay.style.top = '0';
        overlay.style.left = '0';
        overlay.style.width = '100%';
        overlay.style.height = '100%';
        overlay.style.backgroundColor = (bgConfig.overlay && bgConfig.overlay.color) || bgConfig.overlayColor || '#000000';
        const opVal = bgConfig.overlayOpacity !== undefined ? bgConfig.overlayOpacity : ((bgConfig.overlay && bgConfig.overlay.opacity !== undefined) ? bgConfig.overlay.opacity : 0.65);
        overlay.style.opacity = opVal;
        layer.appendChild(overlay);
      }

      const compPos = window.getComputedStyle ? window.getComputedStyle(target).position : target.style.position;
      if (compPos === 'static') target.style.position = 'relative';

      target.prepend(layer);
      return;
    }
  }

  // ── Public Theme API ─────────────────────────────────────────
  function getPublicTheme(settings) {
    if (settings && settings.activeTheme && (settings.activeTheme.colors || settings.activeTheme.tokens)) {
      return cloneTheme(settings.activeTheme);
    }
    const themeId = settings && settings.theme ? settings.theme : 'blaze-orange-editorial';
    return getStarterTheme(themeId);
  }

  function getAdminTheme(settings) {
    if (settings && settings.adminTheme && (settings.adminTheme.colors || settings.adminTheme.tokens)) {
      return cloneTheme(settings.adminTheme);
    }
    return getPublicTheme(settings);
  }

  function syncBrandColors(sourceTheme, targetTheme) {
    if (!sourceTheme || !targetTheme) return;
    if (!sourceTheme.colors || !targetTheme.colors) return;
    const s = sourceTheme.colors;
    const t = targetTheme.colors;
    t.accentPrimary = s.accentPrimary;
    t.accentSecondary = s.accentSecondary;
    t.borderColor = s.borderColor;
    t.borderHover = s.borderHover;
    t.gradientPrimary = s.gradientPrimary;
    t.glowColor = s.glowColor;
    t.shadowColor = s.shadowColor;
    t.btnPrimaryBg = s.btnPrimaryBg;
    t.btnPrimaryHover = s.btnPrimaryHover;
    if (sourceTheme.advanced && targetTheme.advanced) {
      targetTheme.advanced.fontFamily = sourceTheme.advanced.fontFamily;
      targetTheme.advanced.borderRadius = sourceTheme.advanced.borderRadius;
      targetTheme.advanced.buttonRadius = sourceTheme.advanced.buttonRadius;
    }
  }

  function saveCustomTheme(settings, theme) {
    if (!settings || !theme) return;
    if (!Array.isArray(settings.customThemes)) {
      settings.customThemes = [];
    }
    const idx = settings.customThemes.findIndex(t => t.id === theme.id);
    if (idx >= 0) {
      settings.customThemes[idx] = cloneTheme(theme);
    } else {
      settings.customThemes.push(cloneTheme(theme));
    }
    if (window.PortfolioStore && window.PortfolioStore.saveSettings) {
      window.PortfolioStore.saveSettings(settings);
    }
  }

  function deleteCustomTheme(settings, id) {
    if (!settings || !Array.isArray(settings.customThemes)) return;
    settings.customThemes = settings.customThemes.filter(t => t.id !== id);
    if (window.PortfolioStore && window.PortfolioStore.saveSettings) {
      window.PortfolioStore.saveSettings(settings);
    }
  }

  // ── Public Export ────────────────────────────────────────────
  const ThemeSystem = {
    STARTER_THEMES,
    getDefaultBackgrounds,
    cloneTheme,
    getStarterTheme,
    getPublicTheme,
    getAdminTheme,
    syncBrandColors,
    saveCustomTheme,
    deleteCustomTheme,
    applyThemeToElement,
    applyThemeToDocument,
    applySectionBackground,
    generateLightAccent,
    isThemeLight,
    isLightColor
  };

  global.ThemeSystem = ThemeSystem;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ThemeSystem;
  }

})(typeof window !== 'undefined' ? window : this);

