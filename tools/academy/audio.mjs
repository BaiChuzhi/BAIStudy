/* global window,document,fetch,URL */
// Local samples take priority; synthesis remains available during loading or on a missing file.
const variants = { cat: 5, eat: 2, stone: 4, grass: 4, wood: 4 };
const bankNames = [
  'wind',
  'water',
  'rain',
  'bird',
  'purr',
  'book',
  'close',
  'page',
  ...Object.entries(variants).flatMap(([key, n]) =>
    Array.from({ length: n }, (_, i) => key + (i + 1)),
  ),
];
export function mixer(ctx) {
  const master = ctx.createGain(),
    limit = ctx.createDynamicsCompressor();
  master.connect(limit).connect(ctx.destination);
  master.gain.value = 1.15;
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate),
    samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const voices = new Set(),
    bank = new Map(),
    last = new Map(),
    beds = {};
  async function load(host, signal) {
    await Promise.allSettled(
      bankNames.map(async (name) => {
        const response = await fetch(
          new URL('../assets/world/sfx/' + name + '.mp3', document.baseURI),
          { signal },
        );
        if (!response.ok) return;
        const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
        if (signal.aborted) return;
        bank.set(name, buffer);
        host.dataset.samples = bank.size;
        if (['wind', 'rain', 'water'].includes(name)) {
          const src = ctx.createBufferSource(),
            amp = ctx.createGain();
          src.buffer = buffer;
          src.loop = true;
          src.connect(amp).connect(master);
          amp.gain.value = 0;
          src.start();
          beds[name] = amp.gain;
          refreshBeds();
        }
      }),
    );
  }
  let levels = [0, 0, 0];
  function refreshBeds() {
    ambience(...levels);
  }
  function sample(id, volume, pan, base) {
    const kind = id === 'stairs' ? 'stone' : id;
    const n = variants[kind] || 1;
    const ix = ((last.get(kind) ?? -1) + 1) % n;
    const buffer = bank.get(n === 1 ? kind : kind + (ix + 1));
    if (!buffer) return false;
    last.set(kind, ix);
    if (voices.size >= 36) return true;
    const src = ctx.createBufferSource(),
      amp = ctx.createGain(),
      stereo = ctx.createStereoPanner();
    src.buffer = buffer;
    src.cue = id;
    stereo.pan.value = pan;
    const duration = Math.min(
      buffer.duration,
      kind === 'purr' ? 2.4 : kind === 'bird' ? 4 : kind === 'page' ? 0.85 : buffer.duration,
    );
    const gain =
      volume *
      ({
        cat: 0.31,
        purr: 0.24,
        eat: 0.33,
        grass: 0.23,
        wood: 0.2,
        stone: 0.19,
        bird: 0.17,
        page: 0.27,
        book: 0.28,
        close: 0.24,
      }[kind] ?? 0.25);
    amp.gain.setValueAtTime(gain, base);
    amp.gain.setValueAtTime(gain, base + duration * 0.82);
    amp.gain.linearRampToValueAtTime(0, base + duration);
    src.connect(amp).connect(stereo).connect(master);
    voices.add(src);
    src.onended = () => {
      voices.delete(src);
      stereo.disconnect();
    };
    src.start(base, 0, duration);
    return true;
  }
  function source(hz, end, t, d, type) {
    if (type !== 'noise') {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(hz, t);
      osc.frequency.exponentialRampToValueAtTime(end, t + d);
      return [osc, osc];
    }
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    src.buffer = noise;
    src.loop = true;
    filter.type = 'bandpass';
    filter.Q.value = 0.74;
    filter.frequency.setValueAtTime(hz, t);
    filter.frequency.exponentialRampToValueAtTime(end, t + d);
    src.connect(filter);
    return [src, filter];
  }
  function layer(freq) {
    const [src, filter] = source(freq, freq, 0, 1, 'noise'),
      amp = ctx.createGain();
    amp.gain.value = 0;
    filter.connect(amp).connect(master);
    src.start(0, Math.random() * 3);
    return amp.gain;
  }
  const wind = layer(390),
    rain = layer(4100),
    water = layer(1250);
  function ambience(a, b, c, t = ctx.currentTime) {
    levels = [a, b, c];
    for (const [name, noiseGain, value, factor] of [
      ['wind', wind, a, 1.5],
      ['rain', rain, b, 1.2],
      ['water', water, c, 1.25],
    ]) {
      noiseGain.setTargetAtTime(beds[name] ? 0 : value, t, 0.42);
      beds[name]?.setTargetAtTime(value * factor, t, 0.42);
    }
  }
  function play(id, volume = 1, pan = 0, base = ctx.currentTime) {
    if (sample(id, volume, pan, base)) return;
    function voice(hz, end, d, gain, lag = 0, type = 'sine', attack = 0.012) {
      if (voices.size >= 36 && base <= ctx.currentTime) return;
      const t = base + lag,
        [src, out] = source(hz, end, t, d, type),
        amp = ctx.createGain(),
        stereo = ctx.createStereoPanner();
      stereo.pan.value = pan;
      amp.gain.setValueAtTime(0, t);
      amp.gain.linearRampToValueAtTime(gain * volume, t + attack);
      amp.gain.exponentialRampToValueAtTime(0.00001, t + d);
      out.connect(amp).connect(stereo).connect(master);
      src.cue = id;
      voices.add(src);
      src.onended = () => {
        voices.delete(src);
        stereo.disconnect();
      };
      src.start(t, type === 'noise' ? Math.random() * 2 : 0);
      src.stop(t + d + 0.01);
    }
    const rustle = (a, b, d, g, l = 0) => voice(a, b, d, g, l, 'noise');
    const chime = (notes, g = 0.085) =>
      notes.forEach((f, i) => {
        voice(f, f, 0.64, g, i * 0.112);
        voice(f * 2.003, f * 2, 0.31, g * 0.2, i * 0.112);
      });
    const k = 0.94 + Math.random() * 0.12;
    switch (id) {
      case 'stone':
      case 'wood':
      case 'grass':
      case 'stairs':
      case 'land': {
        const soft = id === 'grass',
          wood = id === 'wood',
          heavy = id === 'land';
        voice(
          (wood ? 221 : 137) * k,
          wood ? 122 : 58,
          heavy ? 0.24 : 0.137,
          heavy ? 0.22 : soft ? 0.047 : 0.11,
          0,
          'sine',
          0.004,
        );
        rustle(
          soft ? 4100 : wood ? 1120 : 2450,
          soft ? 1150 : 420,
          soft ? 0.22 : 0.117,
          soft ? 0.14 : 0.093,
        );
        rustle(810, 255, 0.112, 0.07, 0.048);
        if (id === 'stairs') voice(540 * k, 425, 0.127, 0.026, 0.024);
        break;
      }
      case 'jump':
        rustle(470, 1750, 0.235, 0.14);
        voice(115, 210, 0.15, 0.045);
        break;
      case 'click':
        voice(610, 435, 0.073, 0.064, 0, 'sine', 0.004);
        break;
      case 'page':
        rustle(3150, 680, 0.19, 0.16);
        rustle(1100, 2350, 0.107, 0.086, 0.07);
        break;
      case 'book':
        rustle(340, 172, 0.34, 0.105, 0.05);
        rustle(740, 377, 0.32, 0.084, 0.68);
        for (let i = 0; i < 3; i++) rustle(2050 + i * 675, 1060, 0.29, 0.052, 1 + i * 0.123);
        voice(659, 659, 0.62, 0.024, 1.84);
        voice(988, 988, 0.61, 0.015, 1.95);
        break;
      case 'warp':
        rustle(480, 2250, 0.53, 0.085);
        chime([392, 587, 784, 1175]);
        break;
      case 'reward':
        chime([523, 659, 784]);
        break;
      case 'level':
        chime([392, 523, 659, 784, 1047], 0.11);
        break;
      case 'pick':
        chime([784, 1047], 0.069);
        break;
      case 'furniture':
        voice(202, 96, 0.18, 0.135);
        chime([523, 784], 0.063);
        break;
      case 'chair':
        rustle(750, 320, 0.35, 0.135);
        voice(188, 119, 0.23, 0.055, 0.07, 'triangle');
        break;
      case 'bed':
        rustle(980, 240, 0.55, 0.19);
        rustle(1840, 635, 0.27, 0.08, 0.18);
        break;
      case 'cat':
        for (const h of [1, 2, 3]) {
          voice(475 * h, 728 * h, 0.19, 0.085 / (h * h), 0, 'triangle', 0.084);
          voice(728 * h, 395 * h, 0.37, 0.088 / (h * h), 0.145, 'triangle', 0.036);
        }
        break;
      case 'purr':
        for (let i = 0; i < 21; i++)
          voice(
            100 + (i % 3) * 3,
            66,
            0.074,
            0.038 * Math.sin((Math.PI * i) / 21),
            i * 0.041,
            'triangle',
          );
        break;
      case 'eat':
        for (let i = 0; i < 3; i++) rustle(2300, 640, 0.1, 0.15, i * 0.18);
        break;
      case 'bird':
        voice(1830, 3150, 0.129, 0.026, 0, 'sine', 0.038);
        voice(2790, 2120, 0.143, 0.024, 0.17, 'sine', 0.03);
        break;
    }
  }
  return {
    master,
    load,
    ambience,
    play,
    stop(id) {
      for (const v of voices)
        if (!id || v.cue === id) {
          v.stop();
          voices.delete(v);
        }
    },
  };
}
export function academyAudio(host, tr, signal) {
  const settings = window.Store.data.settings;
  let ctx,
    mix,
    muted = settings.academyMuted === true,
    blurred = false,
    prev = '',
    nextBird = 0,
    step = 0,
    air = false,
    side = 1,
    paid = false;
  const enabled = () =>
    !muted && settings.sound !== false && !document.hidden && !blurred && !signal.aborted;
  const btn = document.createElement('button');
  btn.dataset.academyAudio = '';
  host.querySelector('.sky-controls').append(btn);
  function sync() {
    const on = enabled();
    btn.setAttribute('aria-pressed', String(!muted && settings.sound !== false));
    btn.textContent =
      settings.sound === false
        ? tr('系统音效已关', 'System sound off')
        : muted
          ? tr('学园音效：关', 'Sound: Off')
          : tr('学园音效：开', 'Sound: On');
    btn.disabled = settings.sound === false;
    if (!on && ctx) {
      mix.stop();
      mix.master.gain.value = 0;
      ctx.suspend().catch(() => {});
    }
    host.dataset.audio = on ? (ctx ? 'enabled' : 'waiting') : 'muted';
    prev = '';
  }
  function unlock() {
    if (!enabled() || !window.AudioContext) return;
    try {
      if (!ctx) {
        ctx = new window.AudioContext();
        mix = mixer(ctx);
        mix.load(host, signal);
        prev = '';
      }
      if (!mix) return;
      mix.master.gain.value = 1.15;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      host.dataset.audio = 'enabled';
    } catch {
      ctx?.close().catch(() => {});
      ctx = null;
      mix = null;
      host.dataset.audio = 'unavailable';
    }
  }
  function play(id, gain = 1, pan = 0) {
    if (!enabled() || !mix) return;
    mix.play(id, gain, pan);
    host.dataset.lastSound = id;
  }
  const opts = { signal, capture: true };
  window.addEventListener('pointerdown', unlock, opts);
  window.addEventListener('keydown', unlock, opts);
  function resume() {
    sync();
    if (ctx && enabled()) unlock();
  }
  document.addEventListener('visibilitychange', resume, opts);
  window.addEventListener(
    'blur',
    () => {
      blurred = true;
      sync();
    },
    { signal },
  );
  window.addEventListener(
    'focus',
    () => {
      blurred = false;
      resume();
    },
    { signal },
  );
  btn.onclick = async () => {
    muted = !muted;
    sync();
    if (!muted) {
      unlock();
      play('click');
    }
    if (window.Store.writeBlocked) return;
    settings.academyMuted = muted;
    if (!(await window.Store.save(true)) && !signal.aborted)
      window.UI.toast(tr('音效偏好未保存', 'Sound preference not saved'));
  };
  host.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('button');
      if (
        !b ||
        b === btn ||
        b.disabled ||
        b.hasAttribute('data-life') ||
        b.hasAttribute('data-handbook')
      )
        return;
      if (b.hasAttribute('data-warp') || b.hasAttribute('data-stop')) play('warp', 0.7);
      else if (b.closest('.academy-tome')) play('page');
      else play('click');
    },
    opts,
  );
  signal.addEventListener(
    'abort',
    () => {
      mix?.stop();
      ctx?.close().catch(() => {});
      host.dataset.audio = 'closed';
    },
    { once: true },
  );
  sync();
  if (window.navigator.userActivation?.hasBeenActive) unlock();
  let globalOn = settings.sound !== false;
  function tick(dt, player) {
    if (globalOn !== (settings.sound !== false)) {
      globalOn = !globalOn;
      resume();
    }
    if (!enabled() || !mix || ctx.state !== 'running') return;
    const ds = host.dataset,
      inside = host.hasAttribute('data-indoor'),
      rain = ds.weather === 'rain',
      night = ds.daylight === 'night',
      quiet = !!ds.book || host.hasAttribute('data-menu');
    const key = [inside, rain, night, quiet, ds.detail, ds.mode].join('/');
    if (key !== prev) {
      prev = key;
      const amount = quiet ? 0.24 : inside ? 0.18 : 1;
      mix.ambience(
        (ds.mode === 'orbit' ? 0.094 : 0.054) * amount,
        rain ? 0.086 * amount : 0,
        ds.detail === 'court' ? 0.105 * (quiet ? 0.2 : 1) : 0,
      );
      host.dataset.ambience = inside ? 'inside' : rain ? 'rain' : night ? 'night' : 'wind';
    }
    if (!paid && ds.earned !== undefined) {
      paid = true;
      if (host.querySelector('.sky-receipt'))
        play(host.querySelector('.sky-rise')?.textContent ? 'level' : 'reward');
    }
    if (!player.active || ds.book || ds.posture || ds.mode === 'intro') {
      step = 0;
      air = false;
      return;
    }
    const jumped = +ds.jump > 0;
    if (air !== jumped) {
      play(jumped ? 'jump' : 'land');
      air = jumped;
      step = 0;
    }
    const speed = +ds.speed;
    if (!air && speed > 0.24) {
      step += speed * dt;
      if (step >= (speed > 2.5 ? 0.99 : 0.65)) {
        step = 0;
        const r = Math.hypot(+ds.x, +ds.z);
        play(
          inside && ds.detail === 'home'
            ? 'wood'
            : r > 22 && r < 44
              ? 'stairs'
              : r < 22 && Math.abs(+ds.x) > 2.3
                ? 'grass'
                : 'stone',
          speed > 2.5 ? 1 : 0.72,
          (side *= -1) * 0.15,
        );
      }
    } else step = 0;
    if (ctx.currentTime > nextBird && !night && !rain && !inside && !quiet) {
      if (nextBird) play('bird', 0.8, Math.random() * 1.4 - 0.7);
      nextBird = ctx.currentTime + 9 + Math.random() * 15;
    }
  }
  return { play, tick, stop: (id) => mix?.stop(id) };
}
