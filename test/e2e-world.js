'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('node:assert/strict');
const { app, BrowserWindow } = require('electron');
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'bai-world-')));
require('./helpers/e2e-env.js');
delete process.env.BAI_CLASSIC_START;
require('../main.js');
app.whenReady().then(async () => {
  const win = BrowserWindow.getAllWindows()[0];
  const js = (s) => win.webContents.executeJavaScript(s);
  const wait = require('./helpers/wait.js').makeWaitFor(
    js,
    (ms) => new Promise((r) => setTimeout(r, ms)),
    { defaultMs: 60000 },
  );
  win.webContents.on('console-message', (_, level, msg) => {
    if (level >= 2) console.log(msg.slice(0, 200));
  });
  try {
    assert.ok(
      await wait(
        '!!window.Store?.path && !!window.App && !!document.querySelector("#onboard-begin")',
      ),
    );
    await js(`document.querySelector('#onboard-begin').click()`);
    const auto = await js(`document.querySelector('.sky-world')?.dataset.tier||'classic'`);
    console.log('startup tier', auto);
    if (auto !== 'classic') {
      assert.ok(await wait(`document.querySelector('.sky-world')?.dataset.state==='ready'`));
      assert.ok(
        await js(`!document.querySelector('#lb-root')&&!document.querySelector('.hero__title')`),
      );
      await js(`document.querySelector('[data-leave]').click()`);
    }
    assert.ok(await wait(`!!document.querySelector('.hero__title')`));
    await js(`App.setLanguage('zh')`);
    const shot = async (name) => {
      await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
      console.log('shot', name);
      const im = await win.webContents.capturePage();
      fs.mkdirSync(path.join(__dirname, 'shots'), { recursive: true });
      fs.writeFileSync(path.join(__dirname, 'shots', name + '.png'), im.toPNG());
    };
    await shot('academy-entry');
    if (auto !== 'classic') {
      const loaded = new Promise((resolve) => win.webContents.once('did-finish-load', resolve));
      win.webContents.reload();
      await loaded;
      assert.ok(await wait(`document.querySelector('.sky-world')?.dataset.state==='ready'`));
      assert.ok(
        await js(
          `document.getElementById('onboarding').hidden && !document.querySelector('#lb-root,.hero__title')`,
        ),
      );
      console.log('returning user direct launch OK');
      await shot('academy-direct');
      await js(`document.querySelector('[data-leave]').click()`);
    }
    await js(`document.querySelector('#academy-entry').click()`);
    const ready = `document.querySelector('.sky-world')?.dataset.state==='ready'`;
    assert.ok(await wait(ready));
    console.log(await js(`JSON.stringify(document.querySelector('.sky-world').dataset)`));
    const ds = `document.querySelector('.sky-world')?.dataset`;
    const key = (code, down = true) =>
      js(
        `window.dispatchEvent(new KeyboardEvent('${down ? 'keydown' : 'keyup'}',{code:'${code}'}))`,
      );
    assert.ok(await wait(`${ds}.mode==='third'`, 45000));
    assert.equal(await js(`${ds}.collision`), 'ready');
    assert.ok(await js(`document.querySelector('.sky-world nav').offsetWidth===0`));
    await js(`document.querySelector('[data-ui-toggle]').click()`);
    assert.ok(await js(`document.querySelector('.sky-world nav').offsetWidth>0`));
    const atlasShot = async (name) => {
      await js(
        `Promise.all(document.querySelector('.sky-world').getAnimations({subtree:true}).filter(a=>a.animationName==='atlas-enter').map(a=>a.finished)).then(()=>true)`,
      );
      await shot(name);
    };
    await key('ArrowRight');
    await key('ArrowRight', false);
    assert.equal(await js(`document.querySelector('[data-aim]').dataset.stop`), '1');
    await atlasShot('academy-menu');
    await key('KeyE');
    await key('KeyE', false);
    assert.equal(await js(`${ds}.leaf`), '2');
    const audioButton = `document.querySelector('[data-academy-audio]')`;
    await js(`${audioButton}.click()`);
    assert.equal(await js(`${ds}.audio`), 'muted');
    assert.equal(
      await js(
        `(()=>{window.dispatchEvent(new Event('focus'));${audioButton}.click();return ${ds}.audio})()`,
      ),
      'enabled',
    );
    await js(`window.dispatchEvent(new Event('blur'))`);
    assert.equal(await js(`${ds}.audio`), 'muted');
    await js(`window.dispatchEvent(new Event('focus'))`);
    assert.equal(await js(`${ds}.audio`), 'enabled');
    await atlasShot('academy-options');
    await key('Escape');
    await key('Escape', false);
    await key('KeyM');
    await key('KeyM', false);
    assert.equal(await js(`${ds}.leaf`), '1');
    const originalSize = win.getContentSize();
    const minimum = win.getMinimumSize();
    win.setMinimumSize(380, 340);
    win.setContentSize(600, 490);
    await atlasShot('academy-compact');
    assert.ok(
      await js(
        `Array.from(document.querySelectorAll('[data-stop]')).every(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;})`,
      ),
    );
    win.setContentSize(...originalSize);
    win.setMinimumSize(...minimum);
    await js(`document.querySelector('[data-ui-toggle]').click()`);
    await shot('walk-casual');
    const life = async (id) => {
      const selector = `document.querySelector('[data-life="${id}"]')`;
      assert.ok(await wait(`${selector} && !${selector}.disabled`));
      await js(`${selector}.click()`);
    };
    await key('KeyP');
    await key('KeyP', false);
    assert.ok(
      await wait(`${ds}.catMode==='free' && ['sleep','groom','watch','roam'].includes(${ds}.cat)`),
    );
    assert.ok(await js(`document.querySelector('[data-life="pet"]').disabled`));
    await shot('cat-free');
    await life('follow');
    assert.ok(await wait(`${ds}.cat==='away'`));
    await life('follow');
    assert.ok(await wait(`${ds}.cat!=='away'`));
    await life('pet');
    await shot('life-cat');
    await life('night');
    assert.ok(await wait(`${ds}.daylight==='night'`));
    await life('rain');
    assert.ok(await wait(`${ds}.weather==='rain'`));
    await js(`window.dispatchEvent(new Event('focus'))`);
    assert.ok(await wait(`${ds}.ambience==='rain'`, 15000, '雨天切换环境音', `({...${ds}})`));
    assert.ok(await wait(`+${ds}.samples===27`, 20000, '27 local sounds', `({...${ds}})`));
    await shot('life-rain');
    await life('day');
    await life('clear');
    await life('close');
    const tome = `document.querySelector('.academy-tome[open]')`;
    const chapter = async (i) => {
      await js(`${tome}.querySelector('[data-chapter="${i}"]').click()`);
      assert.equal(await js(`+${tome}.dataset.page`), i);
    };
    const bookShot = async (n) => {
      await js(
        `Promise.all(${tome}.querySelector('.tome-body').getAnimations().map(a=>a.finished)).then(()=>true)`,
      );
      await shot(n);
    };
    await key('KeyB');
    await key('KeyB', false);
    assert.ok(await wait(`!!${tome}`));
    await bookShot('tome-quests');
    await js(
      `document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',code:'ArrowRight',bubbles:true,cancelable:true}))`,
    );
    assert.equal(await js(`document.activeElement.dataset.chapter`), '2');
    await bookShot('tome-guide');
    assert.equal(await js(`${tome}.querySelectorAll('.tome-line').length`), 6);
    await chapter(3);
    await bookShot('tome-record');
    assert.ok(await js(`!!${tome}.querySelector('[data-tome-route="stats"]')`));
    await chapter(4);
    assert.equal(await js(`${tome}.querySelectorAll('[data-warp]').length`), 7);
    assert.equal(
      await js(
        `${tome}.querySelectorAll('.tome-routes:has([data-warp]) [data-tome-route]').length`,
      ),
      30,
    );
    assert.ok(
      await js(
        `Luma.list({surface:'nav'}).filter(m=>m.status==='live').every(m=>${tome}.querySelector('[data-tome-route="'+m.id+'"]'))`,
      ),
    );
    await bookShot('tome-travel');
    await chapter(5);
    await bookShot('tome-profile');
    await js(`${tome}.querySelector('[data-tome-suit]').click()`);
    assert.equal(await js(`${ds}.outfit`), 'suit');
    await js(`${tome}.querySelector('[data-tome-suit]').click()`);
    await chapter(6);
    await js(
      `(()=>{const d=${tome},n=d.querySelector('textarea');n.focus();n.value='WASD B · 复习笔记';n.dispatchEvent(new Event('input'));for(const code of ['KeyB','KeyV','KeyC','KeyW','ArrowLeft'])n.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}));d.querySelector('form input').value='复习今日错题';d.querySelector('form').requestSubmit();d.querySelector('input[type=checkbox]').click();return true})()`,
    );
    assert.ok(
      await wait(
        `${tome}?.dataset.page==='6' && ${ds}.mode==='third' && ${ds}.outfit==='casual' && Store.data.goals[0].done && ${tome}.querySelector('[role=status]').textContent==='已保存'`,
      ),
    );
    await bookShot('tome-notes');
    await js(`${tome}.querySelector('[data-tome-route="home"]').click()`);
    assert.ok(
      await wait(
        `document.querySelector('#journal')?.value==='WASD B · 复习笔记' && document.querySelector('.goal-row.is-done .goal-text')?.textContent==='复习今日错题'`,
      ),
    );
    await js(
      `(()=>{const n=document.querySelector('#journal');n.value='来自经典首页的修改';n.dispatchEvent(new Event('input'));document.querySelector('[data-return-world]').click()})()`,
    );
    assert.ok(await wait(ready));
    await js(`document.querySelector('[data-handbook]').click()`);
    assert.ok(
      await wait(
        `${tome}?.dataset.page==='6' && ${tome}.querySelector('textarea').value==='来自经典首页的修改'`,
      ),
    );
    await js(
      `(()=>{const n=${tome}.querySelector('textarea');n.value='WASD B · 复习笔记';n.dispatchEvent(new Event('input'));})()`,
    );
    await js(
      `${tome}.querySelector('textarea').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true,cancelable:true}))`,
    );
    assert.ok(await wait(`!${tome} && !${ds}.book`));
    await js(`document.querySelector('[data-handbook]').click()`);
    assert.ok(await wait(`!!${tome}`));
    await chapter(4);
    await js(`${tome}.querySelector('[data-warp="home"]').click()`);
    assert.ok(await wait(`!${tome} && +${ds}.z===53`));
    await key('KeyR');
    await key('KeyR', false);
    assert.ok(await wait(`+${ds}.z===18`));
    await key('KeyV');
    await key('KeyV', false);
    assert.ok(await wait(`+${ds}.eye>0 && +${ds}.eye<1`));
    await key('KeyV');
    await key('KeyV', false);
    assert.ok(await wait(`+${ds}.eye===0`));
    await key('KeyC');
    await key('KeyC', false);
    assert.ok(await wait(`${ds}.outfit==='suit'`));
    await key('KeyW');
    assert.ok(await wait(`+${ds}.speed>1 && +${ds}.z<17.95`));
    await key('KeyW', false);
    await shot('walk-suit');
    await key('KeyR');
    await key('KeyR', false);
    await key('KeyW');
    await key('ShiftLeft');
    assert.ok(await wait(`+${ds}.speed>3`));
    await key('KeyV');
    await key('KeyV', false);
    assert.ok(await wait(`+${ds}.eye===1 && +${ds}.fov>=68`));
    await key('KeyW', false);
    await key('ShiftLeft', false);
    assert.ok(await wait(`+${ds}.speed===0`));
    await shot('walk-eye');
    await key('KeyS');
    assert.ok(await wait(`+${ds}.facing<-.99`));
    await key('KeyS', false);
    await js(
      `window.__maxJump=0;window.__jumpWatcher=new MutationObserver(()=>{window.__maxJump=Math.max(window.__maxJump,+(${ds}.jump||0))});window.__jumpWatcher.observe(document.querySelector('.sky-world'),{attributes:true,attributeFilter:['data-jump']})`,
    );
    await key('Space');
    await key('Space', false);
    assert.ok(await wait(`window.__maxJump>0.25`), '角色起跳并抬升');
    await js(`window.__jumpWatcher.disconnect()`);
    await key('KeyV');
    await key('KeyV', false);
    assert.ok(await wait(`+${ds}.eye===0 && +${ds}.jump===0`));
    await js(
      `document.querySelector('[data-stop="0"]').click();new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))`,
    );
    await win.webContents.capturePage();
    await shot('academy');
    await js(
      `const quality=document.querySelector('.sky-world select');if(quality.value!=='academy'){quality.value='academy';quality.dispatchEvent(new Event('change'))}`,
    );
    assert.ok(await wait(ready));
    for (let i = 1; i <= 7; i++) {
      await js(
        `document.querySelector('[data-stop="${i}"]').click();new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))`,
      );
      assert.ok(
        await js(
          `document.querySelector('[data-stop="${i}"]').getAttribute('aria-pressed')==='true'`,
        ),
      );
      if (i >= 2)
        assert.ok(
          await wait(
            `document.querySelector('.sky-world').dataset.detail==='${['library', 'garden', 'court', 'home', 'arena', 'lab'][i - 2]}'`,
          ),
        );
      await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
      if (i <= 2) await shot('academy-' + i);
    }
    await js(
      `document.querySelector('.sky-world select').value='lite';document.querySelector('.sky-world select').dispatchEvent(new Event('change'))`,
    );
    assert.ok(await wait(`document.querySelector('.sky-world').dataset.mode==='orbit'`));
    await js(`new Promise(r=>requestAnimationFrame(()=>r(true)))`);
    assert.ok(await wait(ready));
    console.log(await js(`JSON.stringify(document.querySelector('.sky-world').dataset)`));
    await js(`document.querySelector('[data-resume]').click()`);
    assert.ok(await wait(`+${ds}.speed===0 && +${ds}.facing<-.99`));
    await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
    await shot('walk-formal');
    await key('KeyR');
    await key('KeyR', false);
    assert.ok(await wait(`+${ds}.z===18`));
    // Drive held keys in the renderer; an unfocused test window may clear them on blur.
    const crossBridge = async (target) => {
      const end = await js(`new Promise((resolve, reject) => {
        const el = document.querySelector('.sky-world'), until = performance.now()+60000;
        const send = (type, repeat=false) => ['KeyS','ShiftLeft'].forEach(code=>window.dispatchEvent(new KeyboardEvent(type,{code,repeat})));
        const step = () => {
          if (!el.isConnected || performance.now()>until || +el.dataset.z>${target}) {
            send('keyup');
            if (el.isConnected && +el.dataset.z>${target}) resolve(+el.dataset.z);
            else reject(Error('bridge ${target}: '+JSON.stringify(el.dataset)));
            return;
          }
          send('keydown',true);requestAnimationFrame(step);
        };
        send('keydown');requestAnimationFrame(step);
      })`);
      assert.ok(end > target);
    };
    await crossBridge(33);
    assert.ok(await wait(`+${ds}.speed===0 && +${ds}.altitude<0`));
    await shot('walk-bridge');
    await crossBridge(51);
    assert.ok(await wait(`+${ds}.speed===0`));
    await key('KeyE');
    await key('KeyE', false);
    assert.ok(
      await js(`!${ds}.book && !${ds}.destination && !document.querySelector('[data-route-book]')`),
    );
    await key('KeyS');
    assert.ok(await wait(`+${ds}.z>56.9`, 40000));
    await key('KeyS', false);
    assert.ok(await wait(`+${ds}.speed===0 && !${ds}.destination`));
    await key('KeyV');
    await key('KeyV', false);
    assert.ok(await wait(`+${ds}.eye===1`));
    await key('ArrowRight');
    try {
      assert.ok(await wait(`+${ds}.yaw<-3.15`, 60000), '按住方向键可以完成转身');
    } finally {
      await key('ArrowRight', false);
    }
    // 低帧率下一帧能转 0.6 弧度，松键前可能多转一帧；改用与帧率无关的指针拖动
    // 把第一人称视角精确对准小屋入口，再检查交互标记。
    await js(`(()=>{
      const c=document.querySelector('.sky-world canvas');
      const dx=(+${ds}.yaw+Math.PI)/0.005;
      const own=Object.getOwnPropertyDescriptor(c,'setPointerCapture');
      c.setPointerCapture=()=>{};
      const fire=(type,extra)=>c.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:7,pointerType:'mouse',clientX:420,clientY:280,...extra}));
      try{
        fire('pointerdown');
        const move=new PointerEvent('pointermove',{bubbles:true,pointerId:7,pointerType:'mouse',clientX:420+dx,clientY:280});
        Object.defineProperty(move,'movementX',{value:dx});
        Object.defineProperty(move,'movementY',{value:0});
        c.dispatchEvent(move);
        fire('pointerup');
      }finally{
        if(own)Object.defineProperty(c,'setPointerCapture',own);else delete c.setPointerCapture;
      }
      return true;
    })()`);
    assert.ok(await wait(`Math.abs(+${ds}.yaw+Math.PI)<0.05`, 60000, '拖动后视角朝向小屋入口'));
    assert.ok(
      await wait(
        `!!document.querySelector('.sky-marker:not([hidden])')`,
        60000,
        '面向小屋入口时显示交互标记',
        `({yaw:${ds}.yaw,detail:${ds}.detail,markers:[...document.querySelectorAll('.sky-marker')].map((m)=>[m.hidden,m.style.left,m.style.top,m.textContent])})`,
      ),
    );
    assert.ok(await wait(`${ds}.detail==='home'`, 120000, '小屋近景加载完成'));
    await shot('academy-markers');
    await key('KeyV');
    await key('KeyV', false);
    assert.ok(await wait(`+${ds}.eye===0`));
    await js(`new Promise((resolve,reject)=>{
      const el=document.querySelector('.sky-world'),held=new Set(),end=performance.now()+45000;
      const press=(c,on)=>{if(on===held.has(c))return;if(on)held.add(c);else held.delete(c);window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:c}))};
      const stop=()=>['KeyW','KeyS','KeyA','KeyD'].forEach(c=>press(c,false));
      const walk=()=>{
        if(el.dataset.destination==='profile'){stop();resolve(el.dataset.x+','+el.dataset.z);return}
        if(performance.now()>end){stop();reject(Error('walk to profile timeout '+JSON.stringify(el.dataset)));return}
        const x=+el.dataset.x,z=+el.dataset.z,yaw=+el.dataset.yaw;
        const wx=-x,wz=59.45-z,l=Math.hypot(wx,wz)||1,ux=wx/l,uz=wz/l;
        const dx=ux*Math.cos(yaw)-uz*Math.sin(yaw),dz=ux*Math.sin(yaw)+uz*Math.cos(yaw);
        press('KeyW',dz<-.28);press('KeyS',dz>.28);press('KeyD',dx>.28);press('KeyA',dx<-.28);
        requestAnimationFrame(walk);
      };requestAnimationFrame(walk);
    })`);
    assert.ok(await wait(`${ds}.destination==='profile' && +${ds}.speed===0`));
    assert.equal(await js(`document.querySelectorAll('[data-route-book]').length`), 1);
    const before = await js(`${ds}.z`);
    assert.ok(
      await js(
        `(()=>{const r=document.querySelector('[data-route-book]').getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth&&r.top>0&&r.bottom<innerHeight*.89;})()`,
      ),
    );
    await shot('academy-prompt');
    // 开书到完成导航约 2.9 秒真实时间；慢速 runner 上单次 executeJavaScript 往返可能超过
    // 一秒，分两次投递 E 与 Esc 时翻书可能已经自动进入个人页面，因此在同一任务内原子投递。
    const cancelState = await js(`(()=>{
      const el=document.querySelector('.sky-world'),fire=(type,init)=>window.dispatchEvent(new KeyboardEvent(type,init));
      fire('keydown',{code:'KeyE'});
      const opened={...el.dataset};
      fire('keyup',{code:'KeyE'});
      fire('keydown',{code:'Escape',key:'Escape'});
      return JSON.stringify({opened:{book:opened.book,zone:opened.zone,destination:opened.destination},cancelled:{book:el.dataset.book??null,zone:el.dataset.zone,destination:el.dataset.destination},prompt:document.querySelectorAll('[data-route-book]').length,panel:document.querySelector('.sky-action')?.hidden,world:!!document.querySelector('.sky-world')});
    })()`);
    console.log('book cancel', cancelState);
    assert.ok(
      await wait(
        `!${ds}?.book && ${ds}?.zone==='home'`,
        60000,
        'Esc 取消翻书并留在小屋区域',
        `({book:${ds}?.book,zone:${ds}?.zone,destination:${ds}?.destination,prompt:document.querySelectorAll('[data-route-book]').length,x:${ds}?.x,z:${ds}?.z,yaw:${ds}?.yaw,panel:document.querySelector('.sky-action')?.hidden,world:!!document.querySelector('.sky-world')})`,
      ),
    );
    // 先挂上观察器再开书：慢速设备上轮询可能错过 0.1 秒量级的瞬时阶段，而状态记录不会。
    await js(
      `window.__bookStates=[];window.__bookOb=new MutationObserver(()=>{const el=document.querySelector('.sky-world'),b=el?.dataset.book;if(b&&window.__bookStates[window.__bookStates.length-1]!==b)window.__bookStates.push(b)});window.__bookOb.observe(document.querySelector('.sky-world'),{attributes:true,attributeFilter:['data-book']})`,
    );
    await js(`document.querySelector('[data-route-book="profile"]').click()`);
    const calm = await js(`matchMedia('(prefers-reduced-motion: reduce)').matches`);
    if (!calm && !process.env.CI) {
      assert.ok(await wait(`${ds}.book==='open'`));
      await shot('academy-open');
      assert.ok(await wait(`${ds}.book==='focus'`));
      await shot('academy-page');
    }
    assert.ok(
      await wait(
        `!!document.querySelector('[data-return-world]') && !document.querySelector('.sky-world') && !!document.querySelector('#nav [data-route="profile"].is-active')`,
        60000,
        '学园之书完成后进入个人页面',
        `({states:window.__bookStates,book:${ds}?.book,returning:!!document.querySelector('[data-return-world]')})`,
      ),
    );
    const bookStates = JSON.parse(await js(`JSON.stringify(window.__bookStates||[])`));
    console.log('book states', bookStates.join(' → '));
    await js(`window.__bookOb?.disconnect()`);
    if (!calm) {
      assert.ok(bookStates.includes('draw'), '记录到取书阶段: ' + bookStates.join(','));
      assert.ok(bookStates.includes('open'), '记录到翻页阶段: ' + bookStates.join(','));
      assert.ok(bookStates.includes('focus'), '记录到书页聚焦阶段: ' + bookStates.join(','));
    }
    const oldScore = await js(`Number(Store.today().reviewed)+Number(Store.today().focusMin)`);
    await js(
      `Store.recordReview(12);Store.logFocus(15,'academy e2e',true);Promise.resolve(Store.save(true)).then(()=>true)`,
    );
    await js(`document.querySelector('[data-return-world]').click()`);
    assert.ok(await wait(ready));
    assert.equal(await js(`+${ds}.growth`), oldScore + 27);
    assert.ok(
      await js(
        `['garden','court'].every(id=>document.querySelector('[data-island="'+id+'"]').dataset.lit==='true')`,
      ),
    );
    assert.equal(await js(`+${ds}.treeLevel`), 2);
    assert.equal(await js(`+${ds}.earned`), 27);
    assert.ok(
      await js(
        `['garden','court'].every(id=>document.querySelector('[data-island="'+id+'"]').dataset.rank==='2')`,
      ),
    );
    assert.ok(await js(`+${ds}.buildingParts>0`));
    await js(
      `Promise.all(document.querySelector('.sky-receipt')?.getAnimations().map(a=>a.finished)??[]).then(()=>true)`,
    );
    await shot('academy-receipt');
    await js(`document.querySelector('[data-ui-toggle]').click()`);
    await js(`document.querySelector('.astrolabe-bar [data-leaf="0"]').click()`);
    await atlasShot('academy-growth');
    await js(`document.querySelector('[data-ui-toggle]').click()`);
    assert.ok(await wait(`${ds}.mode==='third'&&${ds}.outfit==='suit'&&${ds}.z==='${before}'`));
    await key('KeyS', false);
    await key('ShiftLeft', false);
    await key('KeyR');
    await key('KeyR', false);
    assert.ok(await wait(`+${ds}.z===18`));
    assert.ok(await wait(`${ds}.mode==='third'`));
    await js(`document.querySelector('[data-leave]').click()`);
    assert.ok(
      await js(
        `!document.querySelector('.sky-world') && !!document.querySelector('#academy-entry')`,
      ),
    );
    await js(`App.go('lobby');document.querySelector('[data-world]').click()`);
    assert.ok(await wait(ready));
    await key('KeyV');
    await key('KeyV', false);
    await js(`document.querySelector('[data-skip]').click()`);
    assert.ok(await wait(`+${ds}.eye===1`));
    assert.equal(
      await js(
        `(()=>{const host=document.querySelector('.sky-world');App.go('home');return host.dataset.audio})()`,
      ),
      'closed',
    );
    assert.ok(await js(`!document.querySelector('.sky-world')`));
    const settings = async (start) => {
      await js(
        `App.go('settings'); for(const [k,v] of Object.entries({start:'${start}',intro:'off',view:'first',quality:'lite'}))document.querySelector('[data-world-pref="'+k+'"][value="'+v+'"]').click();Promise.resolve(Store.save(true)).then(()=>true)`,
      );
    };
    const restart = async () => {
      const loaded = new Promise((resolve) => win.webContents.once('did-finish-load', resolve));
      win.webContents.reload();
      await loaded;
    };
    await settings('classic');
    await shot('academy-settings');
    await restart();
    assert.ok(
      await wait(
        `!!document.querySelector('.hero__title')&&!document.querySelector('.sky-world')&&Academy.preferences().start==='classic'`,
      ),
    );
    await settings('world');
    await restart();
    assert.ok(await wait(ready));
    assert.equal(await js(`+${ds}.growth`), oldScore + 27);
    assert.ok(await js(`!${ds}.earned && !document.querySelector('.sky-receipt')`));
    assert.ok(
      await js(
        `Store.data.notes[Store.dayKey()]==='WASD B · 复习笔记' && Store.data.goals[0].text==='复习今日错题' && Store.data.goals[0].done`,
      ),
    );
    await shot('academy-grown-tree');
    assert.ok(
      await wait(
        `${ds}.mode==='first'&&+${ds}.eye===1&&document.querySelector('.sky-world select').value==='lite'`,
      ),
    );
    await js(
      `document.querySelector('.sky-world canvas').dispatchEvent(new Event('webglcontextlost'))`,
    );
    assert.ok(
      await wait(`!!document.querySelector('.hero__title')&&!document.querySelector('.sky-world')`),
    );
    await js(`document.querySelector('#academy-entry').click()`);
    assert.ok(await wait(ready));
    assert.equal(await js(`${ds}.dailyDone+':'+${ds}.flowers`), '2:2');
    await key('KeyB');
    await key('KeyB', false);
    assert.ok(await wait(`!!${tome}`));
    await js(`${tome}.querySelector('[data-tome-route="study"]').click()`);
    assert.ok(
      await wait(
        `!!document.querySelector('#nav [data-route="study"].is-active') && !!document.querySelector('[data-return-world]')`,
      ),
    );
    await js(
      `Store.recordReview(73);Store.logFocus(300,'weekly test',true);Store.data.settings.weeklyGoalMin=150;document.querySelector('[data-return-world]').click()`,
    );
    assert.ok(await wait(ready));
    assert.equal(
      await js(`${ds}.treeLevel+':'+${ds}.weekLit+':'+${ds}.flowers+':'+${ds}.fruits`),
      '5:true:2:26',
    );
    assert.ok(await js(`document.querySelector('.sky-rise').textContent.includes('LV. 5')`));
    await js(`document.querySelector('[data-stop="1"]').click()`);
    assert.ok(await wait(`document.querySelector('.sky-rise').hidden`));
    await shot('academy-bloom');
    assert.equal(await js(`+${ds}.earned`), 373);
    assert.equal(await js(`document.querySelector('[data-island="court"]').dataset.rank`), '5');
    await js(`document.querySelector('[data-stop="4"]').click()`);
    // The selected island must load its building even in Lite orbit mode.
    assert.ok(await wait(`${ds}.detail==='court'`));
    assert.ok(
      await wait(
        `${ds}.mode==='orbit' && document.querySelector('[data-stop="4"]').getAttribute('aria-pressed')==='true' && +${ds}.buildingParts===61`,
      ),
    );
    await shot('academy-court-upgrade');
    await js(`document.querySelector('[data-resume]').click()`);
    assert.ok(
      await wait(
        `${ds}.mode==='first'&&+${ds}.eye===1&&document.querySelector('.sky-world select').value==='lite'`,
      ),
    );
    await js(
      `document.querySelector('.sky-world canvas').dispatchEvent(new Event('webglcontextlost'))`,
    );
    assert.ok(
      await wait(
        `!!document.querySelector('#nav [data-route="study"].is-active')&&!document.querySelector('.sky-world')`,
      ),
    );
    console.log('world preferences reload and context loss OK');
    await js(`document.querySelector('#academy-entry').click()`);
    assert.ok(await wait(ready));
    await key('KeyP');
    await key('KeyP', false);
    assert.ok(await wait(`${ds}.catMode==='free'`));
    await life('lead');
    await life('pick');
    await life('fruit');
    assert.ok(await wait(`Store.data.pet.academyLife.used===1 && Store.data.pet.affection===4`));
    await life('collar1');
    await life('home');
    await life('rug');
    await life('lamp');
    assert.ok(await wait(`${ds}.lamp==='false'`));
    await life('rest');
    assert.ok(await wait(`${ds}.cat==='sleep' && ${ds}.detail==='home'`));
    await shot('life-lodge');
    await life('room');
    assert.equal(await js(`+${ds}.coins`), 20);
    assert.ok(await js(`document.querySelector('[data-life="bed"]').disabled`));
    await shot('room-shop');
    await life('lie');
    assert.ok(await wait(`${ds}.posture==='bed'`));
    await shot('room-basic');
    await key('Space');
    await key('Space', false);
    assert.ok(await wait(`!${ds}.posture`));
    const openRoom = async () => {
      await key('KeyP');
      await key('KeyP', false);
      await life('room');
    };
    await openRoom();
    await life('chair');
    await life('chair');
    assert.ok(await wait(`+${ds}.coins===0`));
    await life('sit');
    assert.ok(await wait(`${ds}.posture==='chair'`));
    await shot('room-sit');
    await js(`document.querySelector('.sky-stand').click()`);
    await js(
      `for(const d of Store.weekStats().slice(0,2)){Object.assign(Store.bucket(d.key),{reviewed:10,focusMin:15})}Promise.resolve(Store.save(true)).then(()=>true)`,
    );
    await openRoom();
    assert.equal(await js(`+${ds}.coins`), 40);
    await life('bed');
    await life('bed');
    assert.ok(await wait(`+${ds}.coins===0`));
    await life('flip');
    await life('lie');
    assert.ok(await wait(`${ds}.posture==='bed'`));
    await shot('room-lie');
    await key('Space');
    await key('Space', false);
    assert.ok(await wait(`!!document.querySelector('.sky-use-room:not([hidden])')`));
    await key('KeyF');
    await key('KeyF', false);
    assert.ok(await wait(`!!${ds}.posture`));
    await restart();
    assert.ok(await wait(ready));
    assert.ok(
      await js(
        `Store.data.pet.academyLife.used===1 && Store.data.pet.academyLife.picked===1 && Store.data.pet.academyLife.collar===1 && Store.data.pet.academyLife.rug===1 && Store.data.pet.academyLife.lamp===false && Store.data.pet.affection===4`,
      ),
    );
    assert.ok(
      await js(
        `['bed','chair','cover','seat','flip'].every(k=>Store.data.pet.academyLife.room[k]===true)`,
      ),
    );
    console.log('life and furnishings saved and restored');
    console.log('world OK');
    app.exit(0);
  } catch (e) {
    console.error(e);
    app.exit(1);
  }
});
