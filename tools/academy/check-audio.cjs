/* global __dirname, Buffer, console */
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'academy-audio-')));
app
  .whenReady()
  .then(async () => {
    const w = new BrowserWindow({ show: false });
    await w.loadURL('about:blank');
    const script = require('esbuild').buildSync({
      stdin: {
        resolveDir: __dirname,
        contents: `import {mixer} from './audio.mjs';window.render=async()=>{
 const sr=44100,ctx=new OfflineAudioContext(2,sr*19,sr),m=mixer(ctx);
 m.ambience(.054,0,0,0);m.ambience(.04,.086,0,5);m.ambience(.025,0,.09,9);m.ambience(.04,0,0,12);m.ambience(0,0,0,17.2);
 const sequence=[['bird',.28],['stone',1],['stone',1.4],['grass',1.9],['grass',2.3],['stairs',2.8],['stairs',3.1],['jump',3.48],['land',4.17],['cat',5.4],['eat',6.46],['wood',7.5],['chair',8.02],['bed',8.7],['warp',9.53],['pick',10.9],['book',12],['page',14.5],['click',15.1],['reward',15.55],['level',16.6],['purr',17.8]];
 for(const [id,t] of sequence)m.play(id,1,0,t);
 const b=await ctx.startRendering();return new Uint8Array(new Int16Array(Array.from({length:b.length*2},(_,i)=>Math.round(b.getChannelData(i%2)[i>>1]*32767))).buffer);};`,
      },
      bundle: true,
      write: false,
    }).outputFiles[0].text;
    await w.webContents.executeJavaScript(script + ';true');
    const bytes = await w.webContents.executeJavaScript('window.render()');
    const data = Buffer.from(bytes);
    const header = Buffer.alloc(44);
    header.write('RIFF');
    header.writeUInt32LE(36 + data.length, 4);
    header.write('WAVEfmt ', 8);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20);
    header.writeUInt16LE(2, 22);
    header.writeUInt32LE(44100, 24);
    header.writeUInt32LE(176400, 28);
    header.writeUInt16LE(4, 32);
    header.writeUInt16LE(16, 34);
    header.write('data', 36);
    header.writeUInt32LE(data.length, 40);
    const dir = path.resolve(__dirname, '../../test/shots');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'academy-sound.wav'), Buffer.concat([header, data]));
    console.log('PCM bytes', data.length);
    app.exit(0);
  })
  .catch((e) => {
    console.error(e);
    app.exit(1);
  });
