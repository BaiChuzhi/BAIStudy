/* global window, document, devicePixelRatio, ResizeObserver, URL, fetch, AbortController, requestAnimationFrame, cancelAnimationFrame */
import * as T from 'three';
import { walk } from './walk.mjs';
import { compass } from './compass.mjs';
import { academyAudio } from './audio.mjs';
import { life } from './life.mjs';
import { breeze } from './breeze.mjs';
import { growth } from './growth.mjs';
import { collision } from './solid.mjs';
import portals from './portals.json';
import { installSigns } from './signs.mjs';
import { skyways } from './skyways.mjs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
window.openSkyAcademy = function (
  host,
  close,
  navigate,
  saved,
  initialQuality = 'academy',
  prefs = {},
) {
  const zh = window.I18N.lang === 'zh',
    tr = (a, b) => (zh ? a : b);
  const stops = ['all', 'tree', 'library', 'garden', 'court', 'home', 'arena', 'lab'];
  const labels = zh
    ? ['全景', '知识树', '星穹图书馆', '记忆花园', '静谧庭院', '个人小屋', '竞技街区', '机械实验室']
    : ['Overview', 'Tree', 'Library', 'Garden', 'Courtyard', 'Lodge', 'Arena', 'Lab'];
  const portalLabels = Object.fromEntries(
    Object.keys(portals).map((k) => [k, labels[stops.indexOf(k)] || k]),
  );
  host.innerHTML = `<div class="sky-head"><strong>BAIStudy / ${tr('浮空学园', 'Sky Academy')}</strong><button data-ui-toggle aria-expanded="false">${tr('菜单', 'Menu')}</button><div class="sky-controls" hidden><select aria-label="${tr('画质', 'Quality')}"><option value="academy">${tr('标准', 'Standard')}</option><option value="lite">${tr('轻量', 'Lite')}</option></select></div><button data-leave>${tr('返回经典大厅', 'Classic lobby')} Esc</button></div><nav>${labels.map((l, i) => `<button data-stop="${i}">${l}</button>`).join('')}</nav><output role="status"></output><small>${tr('左键旋转 · 右键平移 · 滚轮缩放 · WASD 移动 · Q/E 升降', 'Drag to orbit · Right drag to pan · Scroll to zoom · WASD move · Q/E down/up')}</small>`;
  if (saved?.chapter) host.dataset.resumeChapter = saved.chapter;
  host.querySelector('nav').setAttribute('aria-label', tr('岛屿航拍', 'Island views'));
  const icons = [
    'M3 10L12 3L21 10L12 17Z M3 14L12 21L21 14',
    'M12 22V10M6 21H18M5 15L2 11L6 6L12 2L18 6L22 11L19 15Z',
    'M12 20Q8 16 2 17V4Q8 3 12 7Q16 3 22 4V17Q16 16 12 20V7',
    'M12 21V11Q10 3 2 4Q2 14 12 14Q22 13 22 4Q14 3 12 11',
    'M2 9Q9 8 12 3Q15 8 22 9ZM6 10V18M18 10V18M3 19H21M9 14H15',
    'M2 11L12 3L22 11M5 9V21H19V9M10 21V14H14V21',
    'M4 3L20 19M20 3L4 19M5 13L11 19M13 19L19 13',
    'M8 3H16M10 4V10L3 20H21L14 10V4M7 15H17',
  ];
  host.querySelectorAll('[data-stop]').forEach((b, i) => {
    b.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[i]}"/></svg><span>${labels[i]}</span>`;
  });
  const status = host.querySelector('output'),
    select = host.querySelector('select'),
    uiControls = host.querySelector('.sky-controls');
  const qualityRow = document.createElement('label');
  qualityRow.textContent = tr('画质', 'Quality');
  select.replaceWith(qualityRow);
  qualityRow.append(select);
  const ac = new AbortController(),
    opt = { signal: ac.signal, audio: academyAudio(host, tr, ac.signal) };
  let renderer,
    controls,
    frame,
    observer,
    model,
    dead = false,
    rev = 0,
    current = 0,
    t0 = 0,
    dirty = true;
  const keys = new Set(),
    setMenu = compass(host, tr, ac.signal, keys),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(51, 1, 0.04, 900);
  let nearRequest,
    near,
    hidden,
    nearKey = '';
  async function detail(k) {
    if (k === nearKey) return;
    nearKey = k;
    nearRequest?.abort();
    if (near) {
      scene.remove(near);
      dispose(near);
      near = null;
    }
    if (hidden) {
      hidden.visible = true;
      hidden = null;
    }
    renderer.shadowMap.needsUpdate = true;
    dirty = true;
    if (!k) return;
    const request = (nearRequest = new AbortController());
    try {
      const res = await fetch(new URL('../assets/world/' + k + '-near.glb', document.baseURI), {
        signal: request.signal,
      });
      if (!res.ok) throw Error();
      const obj = (await new GLTFLoader().parseAsync(await res.arrayBuffer(), '')).scene;
      if (request.signal.aborted || dead) {
        dispose(obj);
        return;
      }
      near = obj.getObjectByName(k);
      near.geometry.computeVertexNormals();
      near.castShadow = near.receiveShadow = true;
      hidden = model.getObjectByName(k);
      hidden.visible = false;
      scene.add(near);
      renderer.shadowMap.needsUpdate = true;
      dirty = true;
      host.dataset.detail = 'loading';
      renderer.render(scene, camera);
      host.dataset.detail = k;
    } catch {
      if (!request.signal.aborted) host.dataset.detail = 'fallback';
    }
  }
  const dispose = (o) =>
    o?.traverse((m) => {
      if (m.isMesh) {
        if (m.isInstancedMesh) m.dispose();
        if (m.isSkinnedMesh) m.skeleton.dispose();
        m.geometry.dispose();
        m.material.dispose();
      }
    });
  let solid;
  const stop = () => {
    solid?.dispose();
    dead = true;
    rev++;
    ac.abort();
    observer?.disconnect();
    cancelAnimationFrame(frame);
    controls?.dispose();
    dispose(scene);
    renderer?.dispose();
    nearRequest?.abort();
    host.replaceChildren();
  };
  const fail = () => {
    if (dead) return;
    status.hidden = false;
    status.textContent = tr(
      '场景加载失败，请切换轻量版或返回经典大厅。',
      'Scene unavailable. Try Lite or return to the classic lobby.',
    );
    host.dataset.state = 'error';
  };
  host.querySelector('[data-leave]').onclick = close;
  window.addEventListener(
    'keydown',
    (e) => {
      if (host.dataset.book || host.dataset.posture) return;
      if (e.key === 'Escape' && !uiControls.hidden) {
        e.preventDefault();
        setMenu(false);
        return;
      }
      if (e.key === 'Escape') close();
      else if (!e.ctrlKey && !e.altKey && !e.metaKey) keys.add(e.code);
    },
    opt,
  );
  window.addEventListener('keyup', (e) => keys.delete(e.code), opt);
  window.addEventListener('blur', () => keys.clear(), opt);
  try {
    renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    host.prepend(renderer.domElement);
    renderer.domElement.addEventListener('webglcontextlost', fail, opt);
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    controls = new OrbitControls(camera, renderer.domElement);
    controls.minDistance = 1.8;
    controls.maxDistance = 320;
    controls.maxPolarAngle = Math.PI * 0.84;
    controls.addEventListener('change', () => (dirty = true));
    scene.background = new T.Color(0xb5d8ee);
    scene.fog = new T.FogExp2(0xc5e0ee, 0.00193);
    scene.add(new T.HemisphereLight(0xfff7ef, 0xc3b8ab, 1.82));
    const bounce = new T.PointLight(0xffdeb4, 0, 9, 2);
    scene.add(bounce);
    const fill = new T.DirectionalLight(0xffeee0, 0.58);
    fill.position.set(3, 4, -5);
    scene.add(fill);
    const sun = new T.DirectionalLight(0xffe3b7, 3.15);
    sun.position.set(-87, 91, 47);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, {
      left: -102,
      right: 102,
      top: 102,
      bottom: -102,
      near: 1,
      far: 300,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.normalBias = 0.086;
    sun.shadow.bias = -0.00024;
    scene.add(sun);
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    const sky = new T.Mesh(
      new T.SphereGeometry(730, 32, 16),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        vertexShader: `varying vec3 ray; void main(){ ray=position; gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.); }`,
        fragmentShader: `varying vec3 ray; uniform float windTime,night,mist;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){vec3 d=normalize(ray);vec3 horizon=vec3(.98,.89,.78);vec3 col=mix(horizon,vec3(.16,.49,.89),smoothstep(-.06,.55,d.y));
      if(d.y<0.){vec2 p=(cameraPosition.xz+d.xz*(cameraPosition.y+64.)/max(.025,-d.y))*.017-windTime*vec2(.016,.006);float f=0.,w=.52;for(int i=0;i<6;i++){f+=w*noise(p);p=mat2(1.8,1.,-1.,1.8)*p+12.;w*=.5;}
      vec3 mist=mix(vec3(.31,.56,.8),vec3(1.,.98,.94),smoothstep(.29,.68,f));col=mix(horizon,mist,smoothstep(0.,.35,-d.y));}
      col=mix(col,vec3(1.,.39,.17),4.*night*(1.-night)*.53*(1.-smoothstep(.0,.65,abs(d.y))));
      col=mix(col,col*vec3(.052,.081,.20),night*night);
      if(night>.8&&d.y>.03){vec2 q=d.xz/(d.y+.4)*165.;col+=vec3(.94,.9,.72)*(1.-smoothstep(.025,.14,length(fract(q)-.5)))*step(.985,hash(floor(q)));}
      col=mix(col,vec3(.41,.51,.56)*(1.-night*.8),mist*.64);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
      }`,
      }),
    );
    sky.frustumCulled = false;
    sky.renderOrder = 100;
    scene.add(sky);
    const weather = breeze(scene, sky, ac.signal);
    const learning = growth(scene, host, tr, portalLabels, ac.signal, saved);
    installSigns(scene, portalLabels, zh, ac.signal);
    skyways(scene);
    function resize() {
      const w = host.clientWidth,
        h = host.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(select.value === 'lite' ? 0.78 : Math.min(1.35, devicePixelRatio));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      dirty = true;
    }
    observer = new ResizeObserver(resize);
    observer.observe(host);
    select.value = saved?.quality || initialQuality;
    const player = walk({
      prefs,
      saved,
      labels,
      stops,
      navigate: (dest, snapshot) =>
        navigate(dest, {
          ...snapshot,
          quality: select.value,
          treeLevel: Number(host.dataset.treeLevel),
          learning: learning.snapshot(),
        }),
      host,
      scene,
      camera,
      controls,
      keys,
      canvas: renderer.domElement,
      opt,
      tr,
    });
    host.addEventListener(
      'click',
      (e) => {
        const route = e.target.closest('[data-quest-route]')?.dataset.questRoute;
        if (
          !['study', 'focus'].includes(route) ||
          host.dataset.book ||
          host.dataset.state !== 'ready'
        )
          return;
        if (!window.Luma.get(route)) {
          window.UI.toast(tr('学习模块暂不可用', 'Module unavailable'));
          return;
        }
        player.travelTo(route);
      },
      opt,
    );
    const updateLife = life({ host, scene, sky, sun, player, tr, opt });
    function go(i) {
      if (!model || host.dataset.book) return;
      player.orbit();
      current = i;
      const k = stops[i];
      const t = new T.Vector3(0, 0, 0),
        delta = new T.Vector3(58, 113, 144);
      if (i === 1) {
        t.y = 14;
        delta.set(22, 5, 53);
      } else if (i > 1) {
        const p = model.getObjectByName('PORTAL_' + k).position;
        t.copy(p);
        t.y += k === 'library' ? 10 : 5;
        delta.set(-p.x, 0, -p.z).normalize();
        t.addScaledVector(delta, -6);
        delta
          .applyAxisAngle(new T.Vector3(0, 1, 0), 0.39)
          .multiplyScalar(k === 'library' ? 53 : 39);
        delta.y = 10;
      }
      camera.position.copy(t).add(delta);
      controls.target.copy(t);
      controls.update();
      host
        .querySelectorAll('[data-stop]')
        .forEach((el) => el.setAttribute('aria-pressed', String(+el.dataset.stop === i)));
      dirty = true;
    }
    host.querySelectorAll('[data-stop]').forEach((el) => (el.onclick = () => go(+el.dataset.stop)));
    async function load() {
      detail('');
      host.dataset.detail = '';
      const id = ++rev;
      const quality = select.value;
      host.dataset.state = 'loading';
      status.hidden = false;
      status.textContent = tr('正在载入浮空学园…', 'Loading academy…');
      try {
        if (!solid) {
          const buffers = await Promise.all(
            ['solid.bin', 'Collision.glb'].map(async (name) => {
              const r = await fetch(new URL('../assets/world/' + name, document.baseURI), {
                signal: ac.signal,
              });
              if (!r.ok) throw Error(name);
              return r.arrayBuffer();
            }),
          );
          const built = await collision(...buffers);
          if (dead || id !== rev) {
            built.dispose();
            return;
          }
          solid = built;
          player.bind(solid);
        }
        const url = new URL('../assets/world/' + quality + '.glb', document.baseURI);
        const res = await fetch(url, { signal: ac.signal });
        if (!res.ok) throw Error();
        const obj = (await new GLTFLoader().parseAsync(await res.arrayBuffer(), '')).scene;
        if (dead || id !== rev) {
          dispose(obj);
          return;
        }
        obj.traverse((o) => {
          if (o.isMesh) {
            o.geometry.computeVertexNormals();
            o.castShadow = o.receiveShadow = true;
          }
        });
        if (model) {
          scene.remove(model);
          dispose(model);
        }
        weather.plant(obj, quality === 'lite');
        learning.bind(obj);
        model = obj;
        scene.add(obj);
        renderer.shadowMap.enabled = quality === 'academy';
        renderer.shadowMap.needsUpdate = true;
        resize();
        if (player.active) player.step(0, model, null);
        else go(current);
        select.blur();
        renderer.render(scene, camera);
        host.dataset.draws = renderer.info.render.calls;
        host.dataset.tris = renderer.info.render.triangles;
        host.dataset.state = 'ready';
        status.hidden = true;
      } catch {
        if (id === rev && !dead) {
          if (quality === 'academy') {
            select.value = 'lite';
            load();
          } else fail();
        }
      }
    }
    function tick(t) {
      frame = requestAnimationFrame(tick);
      // Keep walking real-time down to 4 FPS; collision movement uses substeps.
      const dt = Math.min(0.25, (t - t0) / 1000);
      t0 = t;
      if (document.hidden) return;
      if (player.active) {
        if (model && host.dataset.state === 'ready') dirty = player.step(dt, model, near);
      } else if (keys.size) {
        const v = new T.Vector3(
          +keys.has('KeyD') - keys.has('KeyA'),
          +keys.has('KeyE') - keys.has('KeyQ'),
          +keys.has('KeyS') - keys.has('KeyW'),
        );
        if (v.lengthSq()) {
          v.normalize()
            .multiplyScalar(dt * 22)
            .applyAxisAngle(new T.Vector3(0, 1, 0), controls.getAzimuthalAngle());
          camera.position.add(v);
          controls.target.add(v);
          controls.update();
          dirty = true;
        }
      }
      if (model && host.dataset.state === 'ready') updateLife(dt, solid);
      if (model && host.dataset.state === 'ready' && weather.step(dt, camera, player.active))
        dirty = true;
      if (host.dataset.state === 'ready' && learning.tick(t, dt)) {
        dirty = true;
        if (select.value === 'academy') renderer.shadowMap.needsUpdate = true;
      }
      if (dirty && model) {
        if (host.dataset.state === 'ready') {
          // A selected island fills the orbit view even when its camera is far from the portal.
          const lite = select.value === 'lite' && (player.active || current < 2);
          const k = stops.slice(2).find((key) => {
            const p = model.getObjectByName('PORTAL_' + key).position;
            return (
              camera.position.distanceTo(p) <
                (lite ? (nearKey === key ? 23 : 17) : nearKey === key ? 65 : 54) &&
              controls.target.distanceTo(p) < 39
            );
          });
          detail(k || '');
        }
        const inside =
          nearKey &&
          player.active &&
          controls.target.distanceTo(model.getObjectByName('PORTAL_' + nearKey).position) < 16;
        host.toggleAttribute('data-indoor', Boolean(inside));
        bounce.intensity = T.MathUtils.damp(bounce.intensity, inside ? 10 : 0, 6, dt);
        bounce.position.copy(controls.target).lerp(camera.position, 0.43);
        bounce.position.y += 1.6;
        renderer.render(scene, camera);
        dirty = false;
      }
      if (host.dataset.state === 'ready') opt.audio.tick(dt, player);
    }
    select.onchange = load;
    load();
    frame = requestAnimationFrame(tick);
  } catch {
    fail();
  }
  return stop;
};
