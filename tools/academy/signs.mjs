/* global document */
import * as T from 'three';
import paths from './paths.json';
export function installSigns(scene, labels, zh, signal) {
  const palette = ['#85e3e9', '#bcea87', '#bbb9ff', '#ffce83', '#ff9980', '#f9aa63'];
  Object.entries(paths).forEach(([key, p], i) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 352;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#132c35';
    ctx.fillRect(0, 0, 1024, 352);
    ctx.strokeStyle = '#ddba76';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, 1012, 340);
    ctx.lineWidth = 2;
    ctx.strokeRect(22, 22, 980, 308);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = palette[i];
    ctx.font = '600 46px Georgia';
    ctx.fillText(
      `—   0${i + 1}   /   ${['ASTRA', 'FLORA', 'ZEN', 'HAVEN', 'ARENA', 'FORGE'][i]}   —`,
      512,
      88,
    );
    ctx.fillStyle = '#fff6da';
    ctx.font = zh ? '600 128px "Microsoft YaHei",sans-serif' : '600 105px Georgia';
    ctx.fillText(labels[key], 512, 214, 900);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    signal.addEventListener('abort', () => map.dispose(), { once: true });
    const group = new T.Group();
    group.rotation.y = (p.azimuth * Math.PI) / 180;
    scene.add(group);
    const board = new T.Mesh(
      new T.BoxGeometry(2.65, 0.93, 0.47),
      new T.MeshStandardMaterial({ color: 0x946830 }),
    );
    board.position.set(-3.04, 3.01, -20.61);
    group.add(board);
    for (const side of [-1, 1]) {
      const face = new T.Mesh(
        new T.PlaneGeometry(2.64, 0.92),
        new T.MeshBasicMaterial({ map, toneMapped: false }),
      );
      face.position.copy(board.position);
      face.position.z += side * 0.239;
      face.rotation.y = side < 0 ? Math.PI : 0;
      group.add(face);
    }
  });
}
