/* global console, __dirname, Buffer */
const { app, BrowserWindow } = require('electron');
const path = require('node:path'),
  fs = require('node:fs'),
  os = require('node:os');
const { spawn } = require('node:child_process');
const demo = require('node:process').argv.includes('--roam');
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'academy-gait-')));
app
  .whenReady()
  .then(async () => {
    const w = new BrowserWindow({ show: false, webPreferences: { backgroundThrottling: false } });
    await w.loadURL('about:blank');
    const script = require('esbuild').buildSync({
      stdin: {
        resolveDir: __dirname,
        contents: `import * as T from 'three';import {cat} from './cat.mjs';
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(37,16/9,.01,80),renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(960,540);scene.background=new T.Color(0xd5e6e1);scene.fog=new T.FogExp2(0xd5e6e1,.24);
 scene.add(new T.HemisphereLight(0xfff8ec,0xc8baa7,1.9));const sun=new T.DirectionalLight(0xffefdb,2.25);sun.position.set(2,4,-3);scene.add(sun);
 const plane=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0xb6cdc7}));plane.rotation.x=-Math.PI/2;plane.position.y=-.004;scene.add(plane);scene.add(new T.GridHelper(60,120,0x91aaa3,0x91aaa3));
 const values=[.01,.8,.52,.01,.12,.5];const feline=cat(scene,${demo},()=>values.shift()??.35),player={position:new T.Vector3(),active:true,heading:0},solid={ground:()=>0,move:(a,b)=>a.clone().add(b)},life={affection:35,state:{follow:true,collar:0}};
 const center=new T.Vector3();
 window.frame=i=>{const t=i/30,speed=t<2.5?.63:t<5?1.85:t<7?4.6:0;player.position.z-=speed/30;feline.animate(1/30,player,solid,life,false,false);center.setFromMatrixPosition(scene.getObjectByName('feline-coat').matrix);center.y=.38;const a=t<7?-.19: -.19-(t-7)*.58;camera.position.copy(center).add(new T.Vector3(1.93*Math.cos(a),.27,1.93*Math.sin(a)));camera.lookAt(center);renderer.render(scene,camera);return renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1]};if(!${demo}){for(let j=0;j<70;j++)window.frame(0);}else{
 const label=document.createElement('canvas');label.width=960;label.height=540;const ctx=label.getContext('2d');
 window.frame=i=>{const close=i>=185&&i<270;player.position.set(-3.4,0,close?12.8:19);const mode=feline.animate(1/30,player,solid,life,false,false);
 center.copy(feline.position);center.y=.34;const a=i<150?2.43:Math.max(-.75,2.43-(i-150)*.027);camera.position.copy(center).add(new T.Vector3(1.83*Math.cos(a),.44,1.83*Math.sin(a)));camera.lookAt(center);renderer.render(scene,camera);ctx.drawImage(renderer.domElement,0,0);ctx.fillStyle='#174840';ctx.font='bold 23px Microsoft YaHei';ctx.fillText(({groom:'舔爪',roam:i<185?'沿路线散步':'玩家离开 · 继续散步',sit:'玩家靠近 · 坐下等待',sleep:'到达下一站 · 打盹'})[mode]||mode,36,50);return label.toDataURL('image/jpeg',.94).split(',')[1]};}`,
      },
      write: false,
      bundle: true,
      minify: true,
    }).outputFiles[0].text;
    await w.webContents.executeJavaScript(script + ';true');
    const out = path.resolve(__dirname, '../../test/shots');
    fs.mkdirSync(out, { recursive: true });
    const ff = spawn(
      path.resolve(__dirname, '../ffmpeg/ffmpeg.exe'),
      [
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        '30',
        '-vcodec',
        'mjpeg',
        '-i',
        '-',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-crf',
        '17',
        '-movflags',
        '+faststart',
        path.join(out, demo ? 'cat-roam.mp4' : 'cat-gait.mp4'),
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    );
    const done = new Promise((resolve) => ff.on('close', resolve));
    for (let i = 0; i < (demo ? 405 : 285); i++) {
      const b = Buffer.from(
        await w.webContents.executeJavaScript('window.frame(' + i + ')'),
        'base64',
      );
      if ((demo ? [64, 225, 393] : [48, 121, 182, 284]).includes(i))
        fs.writeFileSync(path.join(out, (demo ? 'roam-' : 'cat-') + i + '.jpg'), b);
      if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    app.exit(await done);
  })
  .catch((e) => {
    console.error(e);
    app.exit(1);
  });
