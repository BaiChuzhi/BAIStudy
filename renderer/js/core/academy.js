// The academy belongs to the shell, not the game catalogue.
(() => {
  let tier, session, bookmark;
  const options = {
    start: ['auto', 'world', 'classic'],
    intro: ['on', 'off'],
    view: ['third', 'first'],
    quality: ['auto', 'academy', 'lite'],
  };
  function preferences() {
    const raw = window.Store.data.settings.academy;
    return Object.fromEntries(
      Object.entries(options).map(([key, values]) => [
        key,
        values.includes(raw?.[key]) ? raw[key] : values[0],
      ]),
    );
  }
  function detect() {
    if (tier) return tier;
    let gl;
    try {
      gl = document
        .createElement('canvas')
        .getContext('webgl2', { failIfMajorPerformanceCaveat: true, antialias: false });
      if (!gl || gl.isContextLost() || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096)
        return 'classic';
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      if (
        info &&
        /swiftshader|llvmpipe|software rasterizer|basic render/i.test(
          gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
        )
      )
        return 'classic';
      const cores = navigator.hardwareConcurrency || 4,
        memory = navigator.deviceMemory || 4;
      if (cores < 4 || memory < 4) return 'classic';
      return cores >= 8 && memory >= 8 && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 8192
        ? 'academy'
        : 'lite';
    } catch {
      return 'classic';
    } finally {
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    }
  }
  function blocked() {
    return (
      window.FocusLock?.active ||
      !document.getElementById('lock').hidden ||
      !document.getElementById('onboarding').hidden
    );
  }
  function close() {
    session?.stop();
  }
  function open(automatic = false) {
    if (session || blocked()) return;
    tier = detect();
    const prefs = preferences();
    if (
      automatic &&
      ((tier === 'classic' && prefs.start !== 'world') ||
        !document.getElementById('shell-banner').hidden)
    ) {
      window.App.go('home');
      return;
    }
    const host = document.createElement('dialog'),
      script = document.createElement('script');
    host.className = 'sky-world';
    host.dataset.tier = tier;
    host.setAttribute('aria-label', window.t('lobby.world'));
    const active = document.activeElement;
    host.textContent = window.t('lobby.world');
    document.body.appendChild(host);
    host.showModal();
    let dispose;
    const stop = () => {
      if (session?.host !== host) return;
      session = null;
      clearTimeout(timer);
      observer.disconnect();
      script.remove();
      try {
        dispose?.();
      } finally {
        host.close();
        host.remove();
        if (active?.isConnected) active.focus();
      }
    };
    session = { host, stop };
    const leave = () => {
      if (session?.host !== host) return;
      stop();
      if (automatic) window.App.go('home');
      else if (host.dataset.homeChanged && window.App.currentRoute?.() === 'home')
        window.App.render();
    };
    const fail = () => {
      if (session?.host !== host) return;
      leave();
      window.UI.toast(window.t('lobby.worldError'));
    };
    host.oncancel = (e) => {
      e.preventDefault();
      leave();
    };
    const observer = new MutationObserver(() => {
      if (host.dataset.state === 'ready') {
        clearTimeout(timer);
        bookmark = null;
        document.querySelector('[data-return-world]')?.remove();
      } else if (host.dataset.state === 'error') fail();
    });
    observer.observe(host, { attributes: true, attributeFilter: ['data-state'] });
    const timer = setTimeout(fail, 25000);
    const enter = (id, snapshot) => {
      if (session?.host !== host) return;
      if (!window.Luma.get(id)) {
        fail();
        return;
      }
      bookmark = snapshot;
      stop();
      if (snapshot.chapter) window.App.go(id, snapshot.params);
      else window.App.go(id);
      const back = document.createElement('button');
      back.className = 'sky-enter sky-return';
      back.dataset.returnWorld = '';
      back.textContent = window.I18N.lang === 'zh' ? '返回浮空学园' : 'Return to academy';
      back.onclick = () => open();
      document.body.appendChild(back);
    };
    const start = () => {
      if (session?.host !== host) return;
      try {
        dispose = window.openSkyAcademy(
          host,
          leave,
          enter,
          bookmark,
          prefs.quality === 'auto' ? (tier === 'academy' ? 'academy' : 'lite') : prefs.quality,
          prefs,
        );
      } catch {
        fail();
      }
    };
    if (window.openSkyAcademy) start();
    else {
      script.src = '../assets/world/view.min.js';
      script.onload = start;
      script.onerror = fail;
      document.head.appendChild(script);
    }
  }
  function boot() {
    if (
      window.luma?.boot?.classicStart ||
      preferences().start === 'classic' ||
      blocked() ||
      !document.getElementById('shell-banner').hidden
    ) {
      window.App.go('home');
      return;
    }
    tier = detect();
    if (tier === 'classic' && preferences().start !== 'world') {
      window.App.go('home');
      return;
    }
    const launch = () => {
      if (blocked()) window.App.go('home');
      else open(true);
    };
    if (document.documentElement.classList.contains('is-booting')) {
      const obs = new MutationObserver(() => {
        if (!document.documentElement.classList.contains('is-booting')) {
          obs.disconnect();
          launch();
        }
      });
      obs.observe(document.documentElement, { attributeFilter: ['class'] });
    } else launch();
  }
  window.Academy = { open, close, boot, options, preferences };
})();
