'use strict';

/**
 * prefs.js — the customisation registry.
 *
 * Two kinds of preference live here:
 *   1. appearance  — colours, radius, density, motion. These are applied as CSS
 *                    variables on <html>, so every module picks them up for
 *                    free and nothing has to re-render.
 *   2. module prefs — per learning mode defaults (micro length, challenge
 *                    timer, pack size, certificate threshold …). Modules read
 *                    them through `get(moduleId, key)`.
 *
 * Why a schema instead of ad-hoc keys: the Studio page renders its controls
 * from this file, so adding a knob is a one-line data change and the UI can
 * never drift from what the modules actually read.
 *
 * Storage: `Store.data.settings.appearance` and `.settings.modules`. Missing
 * keys fall back to the defaults here, so old saves need no migration.
 */
(function () {
  /* ------------------------------- colour -------------------------------- */

  const hex = (h) => {
    let s = String(h || '').replace('#', '');
    if (s.length === 3)
      s = s
        .split('')
        .map((c) => c + c)
        .join('');
    return [
      parseInt(s.slice(0, 2), 16) || 0,
      parseInt(s.slice(2, 4), 16) || 0,
      parseInt(s.slice(4, 6), 16) || 0,
    ];
  };
  const toHex = (rgb) =>
    '#' +
    rgb
      .map((v) =>
        Math.max(0, Math.min(255, Math.round(v)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
  const mix = (a, b, t) => {
    const A = hex(a);
    const B = hex(b);
    return toHex(A.map((v, i) => v + (B[i] - v) * t));
  };
  const luminance = (h) => {
    const [r, g, b] = hex(h);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  };

  /* ------------------------------ appearance ------------------------------ */

  const BACKGROUNDS = [
    { id: 'paper', zh: '纸感', en: 'Paper', light: '#f6f5f2', dark: '#16171a' },
    { id: 'mist', zh: '雾蓝', en: 'Mist', light: '#eef2f5', dark: '#131820' },
    { id: 'sand', zh: '暖沙', en: 'Sand', light: '#f8f1e5', dark: '#1a1611' },
    { id: 'rose', zh: '藕粉', en: 'Blush', light: '#fbf0ee', dark: '#1a1415' },
    { id: 'sage', zh: '苔绿', en: 'Sage', light: '#eff3ec', dark: '#141a15' },
    { id: 'stone', zh: '石灰', en: 'Stone', light: '#f2f2f4', dark: '#111214' },
  ];

  /**
   * Tint sampled from the built-in wallpaper (`assets/img/wallpaper-glass.jpg`).
   * Surface tokens are derived from it while the picture is showing, so cards
   * and inputs sit on the same hue as the backdrop instead of a neutral grey.
   */
  const GLASS_BG = { light: '#e9f1fa', dark: '#0c1421' };

  const ACCENTS = [
    { id: 'sage', zh: '苔绿', en: 'Sage', hex: '#6f8172' },
    { id: 'clay', zh: '陶土', en: 'Clay', hex: '#b98a72' },
    { id: 'sky', zh: '雾青', en: 'Sky', hex: '#5b8fa8' },
    { id: 'plum', zh: '梅紫', en: 'Plum', hex: '#8a6f9e' },
    { id: 'coral', zh: '珊瑚', en: 'Coral', hex: '#cf7a5e' },
    { id: 'indigo', zh: '靛青', en: 'Indigo', hex: '#5f6fa8' },
  ];

  const RADII = {
    soft: { lg: 22, md: 16, sm: 11 },
    round: { lg: 26, md: 20, sm: 14 },
    crisp: { lg: 14, md: 10, sm: 7 },
  };

  const APPEARANCE_SCHEMA = [
    {
      key: 'theme',
      type: 'choice',
      def: 'light',
      options: ['light', 'dark', 'system'],
      label: 'ap.theme',
    },
    { key: 'bg', type: 'bg', def: 'paper', label: 'ap.bg' },
    { key: 'solidBg', type: 'toggle', def: false, label: 'ap.solidBg' },
    { key: 'bgCustom', type: 'color', def: '#f4f1ea', label: 'ap.bgCustom' },
    { key: 'accent', type: 'accent', def: 'sage', label: 'ap.accent' },
    { key: 'accentCustom', type: 'color', def: '#6f8172', label: 'ap.accentCustom' },
    {
      key: 'radius',
      type: 'choice',
      def: 'soft',
      options: ['soft', 'round', 'crisp'],
      label: 'ap.radius',
    },
    {
      key: 'density',
      type: 'choice',
      def: 'comfortable',
      options: ['comfortable', 'compact'],
      label: 'ap.density',
    },
    {
      key: 'motion',
      type: 'choice',
      def: 'full',
      options: ['full', 'reduced'],
      label: 'ap.motion',
    },
  ];

  /* ---------------------------- module prefs ------------------------------ */

  /**
   * One entry per learning mode. `type`:
   *   choice  — chips, value must be in options
   *   number  — stepper with min/max/step
   *   toggle  — on/off
   */
  const MODULES = {
    micro: {
      icon: 'timer',
      label: 'module.micro',
      items: [
        {
          key: 'length',
          type: 'choice',
          def: 5,
          options: [3, 5, 10],
          unit: 'min',
          label: 'pref.micro.length',
        },
        { key: 'choices', type: 'choice', def: 2, options: [2, 3, 4], label: 'pref.micro.choices' },
      ],
    },
    challenge: {
      icon: 'target',
      label: 'module.challenge',
      items: [
        { key: 'length', type: 'choice', def: 10, options: [5, 10, 15], label: 'pref.chal.length' },
        {
          key: 'seconds',
          type: 'choice',
          def: 90,
          options: [60, 90, 120],
          label: 'pref.chal.seconds',
        },
        { key: 'choices', type: 'choice', def: 3, options: [3, 4], label: 'pref.chal.choices' },
        { key: 'bonus', type: 'toggle', def: true, label: 'pref.chal.bonus' },
      ],
    },
    bootcamp: {
      icon: 'flag',
      label: 'module.bootcamp',
      items: [
        { key: 'days', type: 'choice', def: 7, options: [7, 14, 30], label: 'pref.boot.days' },
        {
          key: 'target',
          type: 'number',
          def: 20,
          min: 10,
          max: 120,
          step: 5,
          unit: 'min',
          label: 'pref.boot.target',
        },
      ],
    },
    blended: {
      icon: 'layers',
      label: 'module.blended',
      items: [
        {
          key: 'focus',
          type: 'number',
          def: 25,
          min: 10,
          max: 60,
          step: 5,
          unit: 'min',
          label: 'pref.blend.focus',
        },
        {
          key: 'rounds',
          type: 'choice',
          def: 0,
          options: [0, 1, 2, 3],
          label: 'pref.blend.rounds',
        },
      ],
    },
    flipped: {
      icon: 'refresh',
      label: 'module.flipped',
      items: [
        {
          key: 'size',
          type: 'choice',
          def: 5,
          options: [3, 5, 8],
          unit: 'cards',
          label: 'pref.flip.size',
        },
      ],
    },
    live: {
      icon: 'graduation',
      label: 'module.live',
      items: [
        {
          key: 'segmentMs',
          type: 'number',
          def: 8000,
          min: 1000,
          max: 20000,
          step: 500,
          unit: 'ms',
          label: 'pref.live.segmentMs',
        },
      ],
    },
    media: {
      icon: 'music',
      label: 'module.media',
      items: [
        {
          key: 'mode',
          type: 'choice',
          def: 'podcast',
          options: ['podcast', 'slides'],
          label: 'pref.media.mode',
        },
        {
          key: 'speed',
          type: 'choice',
          def: 1,
          options: [0.8, 1, 1.2],
          unit: 'x',
          label: 'pref.media.speed',
        },
        {
          key: 'slideMs',
          type: 'number',
          def: 2400,
          min: 1500,
          max: 5000,
          step: 300,
          unit: 'ms',
          label: 'pref.media.slideMs',
        },
      ],
    },
    scenario: {
      icon: 'users',
      label: 'module.scenario',
      items: [
        { key: 'hint', type: 'toggle', def: true, label: 'pref.scen.hint' },
        { key: 'strict', type: 'toggle', def: false, label: 'pref.scen.strict' },
      ],
    },
    credential: {
      icon: 'medal',
      label: 'module.credential',
      items: [
        {
          key: 'threshold',
          type: 'choice',
          def: 90,
          options: [80, 85, 90, 95],
          unit: '%',
          label: 'pref.cred.threshold',
        },
      ],
    },
    competency: {
      icon: 'compass',
      label: 'module.competency',
      items: [
        {
          key: 'target',
          type: 'number',
          def: 80,
          min: 50,
          max: 100,
          step: 5,
          unit: '%',
          label: 'pref.cpt.target',
        },
      ],
    },
  };

  /* ------------------------------- storage -------------------------------- */

  const settings = () => window.Store.data.settings;

  function ensure() {
    const s = settings();
    if (!s.appearance || typeof s.appearance !== 'object') s.appearance = {};
    if (!s.modules || typeof s.modules !== 'object') s.modules = {};
    return s;
  }

  /** Appearance value with default fallback. */
  function ap(key) {
    const s = ensure();
    const def = APPEARANCE_SCHEMA.find((x) => x.key === key);
    const v = s.appearance[key];
    if (v === undefined || v === null) {
      // `settings.theme` predates this module — respect it for existing saves
      if (key === 'theme' && s.theme) return s.theme;
      return def ? def.def : undefined;
    }
    return v;
  }

  /** Live preview while dragging a colour picker: apply, do not persist. */
  function previewAp(key, value) {
    ensure().appearance[key] = value;
    apply();
  }

  function setAp(key, value) {
    const s = ensure();
    s.appearance[key] = value;
    // settings.theme stays the canonical key for the rest of the app
    if (key === 'theme') s.theme = value;
    window.Store.save(true);
    apply();
  }

  function mod(moduleId, key) {
    const def = MODULES[moduleId];
    const item = def && def.items.find((x) => x.key === key);
    const stored = ensure().modules[moduleId];
    const v = stored ? stored[key] : undefined;
    if (v === undefined || v === null) return item ? item.def : undefined;
    return v;
  }

  function setMod(moduleId, key, value) {
    const s = ensure();
    if (!s.modules[moduleId]) s.modules[moduleId] = {};
    s.modules[moduleId][key] = value;
    window.Store.save(true);
    window.Luma.bus.emit('prefs:changed', { module: moduleId, key });
  }

  function resetModules(moduleId) {
    const s = ensure();
    if (moduleId) delete s.modules[moduleId];
    else s.modules = {};
    window.Store.save(true);
    window.Luma.bus.emit('prefs:changed', { module: moduleId || '*', key: '*' });
  }

  function resetAppearance() {
    const s = ensure();
    s.appearance = {};
    APPEARANCE_SCHEMA.forEach((x) => {
      s.appearance[x.key] = x.def;
    });
    s.theme = 'light';
    window.Store.save(true);
    apply();
  }

  /* ------------------------------ resolution ------------------------------ */

  function resolvedTheme() {
    const pref = ap('theme') || 'light';
    if (pref === 'system') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return pref === 'dark' ? 'dark' : 'light';
  }

  function bgPair() {
    // The built-in wallpaper owns the backdrop until "solid background" is on;
    // the colour swatches below it only take over afterwards.
    if (!ap('solidBg')) return GLASS_BG;
    const id = ap('bg');
    const custom = ap('bgCustom') || '#f4f1ea';
    if (id === 'custom') {
      return { light: custom, dark: mix(custom, '#0b0d0c', 0.9) };
    }
    const preset = BACKGROUNDS.find((b) => b.id === id) || BACKGROUNDS[0];
    return { light: preset.light, dark: preset.dark };
  }

  function accentHex() {
    const id = ap('accent');
    if (id === 'custom') return ap('accentCustom') || '#6f8172';
    const preset = ACCENTS.find((a) => a.id === id) || ACCENTS[0];
    return preset.hex;
  }

  /**
   * Turn one base colour into the full token set the CSS expects: surfaces are
   * lifted for light themes and for dark ones, so a tinted background never
   * collapses card contrast.
   */
  function palette(dark) {
    const bg = dark ? bgPair().dark : bgPair().light;
    const accent = accentHex();
    const vars = {
      '--bg': bg,
      '--bg-deep': dark ? mix(bg, '#000000', 0.25) : mix(bg, '#000000', 0.022),
      '--surface': dark ? mix(bg, '#ffffff', 0.045) : mix(bg, '#ffffff', 0.95),
      '--surface-2': dark ? mix(bg, '#ffffff', 0.078) : mix(bg, '#ffffff', 0.55),
      '--surface-3': dark ? mix(bg, '#ffffff', 0.118) : mix(bg, '#000000', 0.028),
      '--accent': dark ? mix(accent, '#ffffff', 0.12) : accent,
      '--accent-ink':
        luminance(dark ? mix(accent, '#ffffff', 0.12) : accent) > 0.62 ? '#141715' : '#ffffff',
      // primary actions use a muted version so the accent reads as "ink",
      // not as a highlighter: dark in light themes, light in dark themes
      '--accent-strong': dark ? mix(accent, '#ffffff', 0.52) : mix(accent, '#141715', 0.62),
      '--accent-strong-ink': dark ? '#141715' : '#ffffff',
      '--sage': dark ? mix(accent, '#ffffff', 0.2) : mix(accent, '#000000', 0.06),
      '--sage-deep': dark ? mix(accent, '#ffffff', 0.52) : mix(accent, '#000000', 0.24),
      '--sage-soft': dark ? mix(accent, bg, 0.78) : mix(accent, '#ffffff', 0.86),
    };
    const r = RADII[ap('radius')] || RADII.soft;
    vars['--r-lg'] = r.lg + 'px';
    vars['--r-md'] = r.md + 'px';
    vars['--r-sm'] = r.sm + 'px';
    return vars;
  }

  /** Write everything onto <html>; cheap enough to call on every change. */
  function apply() {
    const root = document.documentElement;
    const dark = resolvedTheme() === 'dark';
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    root.style.colorScheme = dark ? 'dark' : 'light';
    root.setAttribute('data-bg', ap('bg'));
    root.setAttribute('data-radius', ap('radius'));
    root.setAttribute('data-density', ap('density'));
    root.setAttribute('data-motion', ap('motion'));
    const vars = palette(dark);
    Object.keys(vars).forEach((k) => root.style.setProperty(k, vars[k]));
    window.Luma.bus.emit('prefs:applied', { dark });
  }

  /* -------------------------------- presets ------------------------------- */

  /** Ready-made looks: one click sets background + accent + radius together. */
  const SCENES = [
    {
      id: 'paper',
      zh: '纸上',
      en: 'On paper',
      bg: 'paper',
      accent: 'sage',
      radius: 'soft',
      density: 'comfortable',
    },
    {
      id: 'dawn',
      zh: '晨光',
      en: 'Daylight',
      bg: 'sand',
      accent: 'coral',
      radius: 'round',
      density: 'comfortable',
    },
    {
      id: 'mist',
      zh: '雾',
      en: 'Mist',
      bg: 'mist',
      accent: 'sky',
      radius: 'crisp',
      density: 'compact',
    },
    {
      id: 'moss',
      zh: '苔',
      en: 'Moss',
      bg: 'sage',
      accent: 'indigo',
      radius: 'soft',
      density: 'compact',
    },
  ];

  function applyScene(id) {
    const scene = SCENES.find((s) => s.id === id);
    if (!scene) return;
    const s = ensure();
    s.appearance.bg = scene.bg;
    s.appearance.accent = scene.accent;
    s.appearance.radius = scene.radius;
    s.appearance.density = scene.density;
    window.Store.save(true);
    apply();
  }

  window.Prefs = {
    APPEARANCE_SCHEMA,
    MODULES,
    BACKGROUNDS,
    GLASS_BG,
    ACCENTS,
    RADII,
    SCENES,
    ensure,
    apply,
    palette,
    resolvedTheme,
    ap,
    setAp,
    previewAp,
    mod,
    setMod,
    resetModules,
    resetAppearance,
    applyScene,
    color: { mix, luminance, hex, toHex },
  };
})();
