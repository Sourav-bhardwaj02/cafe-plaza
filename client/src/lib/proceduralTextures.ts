import * as THREE from 'three';

function makeCanvas(w = 512, h = 512) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { canvas: c, ctx: c.getContext('2d')! };
}

/** Velvety rosetta latte-art crema with micro-bubbles */
export function createLatteArtTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 512);
  const cx = 256;
  const cy = 256;

  // Rich espresso crema radial base
  const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 256);
  grad.addColorStop(0, '#5a2f16');
  grad.addColorStop(0.65, '#3b1c0c');
  grad.addColorStop(0.92, '#7b451f');
  grad.addColorStop(1, '#2a1308');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Micro-bubbles along rim
  for (let i = 0; i < 420; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 135 + Math.random() * 110;
    ctx.fillStyle = `rgba(218, 175, 128, ${0.08 + Math.random() * 0.22})`;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0.8 + Math.random() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft velvet milk rosetta leaves
  const drawLeaf = (y: number, width: number, height: number, alpha: number) => {
    const lg = ctx.createRadialGradient(cx, y, 4, cx, y, width);
    lg.addColorStop(0, `rgba(255, 248, 236, ${alpha})`);
    lg.addColorStop(0.65, `rgba(242, 224, 198, ${alpha * 0.85})`);
    lg.addColorStop(1, 'rgba(189, 135, 85, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.ellipse(cx, y, width, height, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const y = 340 - t * 185;
    const w = 135 - t * 68;
    const h = 34 - t * 8;
    drawLeaf(y, w, h, 0.88 - t * 0.08);
  }
  // Top tulip heart
  drawLeaf(138, 62, 50, 0.94);

  // Fine center pour cut line
  ctx.strokeStyle = 'rgba(72, 34, 14, 0.55)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, 108);
  ctx.lineTo(cx, 365);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Ceramic cup band with gold FOOD PLAZA logo */
export function createCupLabelTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 512);
  ctx.fillStyle = '#faf2e6';
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle artisanal stoneware speckles
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = `rgba(92, 62, 42, ${Math.random() * 0.055})`;
    ctx.fillRect(Math.random() * 1024, Math.random() * 512, 2, 2);
  }

  // Deep espresso band
  ctx.fillStyle = '#24140c';
  ctx.fillRect(0, 185, 1024, 142);

  // Brushed gold pin-stripes
  ctx.fillStyle = '#d39e60';
  ctx.fillRect(0, 182, 1024, 5);
  ctx.fillRect(0, 325, 1024, 5);

  // Brand emblem repeated front & back
  for (const x of [256, 768]) {
    ctx.fillStyle = '#f8ecd9';
    ctx.font = 'bold 46px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('FOOD', x, 255);
    ctx.fillStyle = '#d39e60';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText('P L A Z A', x, 288);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Roasted coffee bean albedo + bump */
export function createCoffeeBeanTextures() {
  const { canvas: cMap, ctx } = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 20, 128, 128, 128);
  grad.addColorStop(0, '#4f2814');
  grad.addColorStop(0.6, '#32170a');
  grad.addColorStop(1, '#1c0c05');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = `rgba(110, 62, 32, ${Math.random() * 0.14})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
  }

  // Organic S-curve center crease
  ctx.strokeStyle = '#120703';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 12);
  ctx.bezierCurveTo(106, 85, 150, 170, 128, 244);
  ctx.stroke();

  const map = new THREE.CanvasTexture(cMap);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap: map };
}

/** Realistic dark walnut tabletop grain */
export function createWalnutGrainTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#24140c';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 2) {
    const shade = 26 + Math.sin(y * 0.04) * 10 + Math.random() * 14;
    ctx.fillStyle = `rgba(${Math.round(shade * 1.4)}, ${Math.round(shade * 0.78)}, ${Math.round(shade * 0.45)}, 0.45)`;
    ctx.fillRect(0, y, 512, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Golden baked brioche bun texture */
export function createBriocheTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 100, 18, 128, 128, 130);
  g.addColorStop(0, '#e6ae63');
  g.addColorStop(0.55, '#c9823c');
  g.addColorStop(1, '#8c4f1d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = `rgba(255, 224, 175, ${Math.random() * 0.1})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Fibrous seared patty texture with grill marks */
export function createPattyTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#3b1f12';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(92, 48, 25, ${Math.random() * 0.35})`;
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Charred grill stripes
  ctx.strokeStyle = 'rgba(18, 8, 4, 0.72)';
  ctx.lineWidth = 10;
  for (let y = 36; y < 256; y += 46) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y - 16);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Crisp golden french fry texture */
export function createFryTexture() {
  const { canvas, ctx } = makeCanvas(128, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#c77d24');
  g.addColorStop(0.25, '#e8b045');
  g.addColorStop(0.8, '#e3a53a');
  g.addColorStop(1, '#b56e1d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = 'rgba(255, 245, 220, 0.4)';
    ctx.fillRect(Math.random() * 128, Math.random() * 256, 3, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Fibrous recycled kraft paper albedo + bump for takeaway bag */
export function createKraftPaperTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, '#c99764');
  g.addColorStop(0.5, '#b68352');
  g.addColorStop(1, '#9e6c3f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  // Organic paper fibers
  for (let i = 0; i < 3200; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(62,34,15,0.08)' : 'rgba(255,232,200,0.06)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 6, 1.5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Crisp organic lettuce leaf veining texture */
export function createLettuceTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 140);
  g.addColorStop(0, '#8cc94a');
  g.addColorStop(0.55, '#59942a');
  g.addColorStop(1, '#345e16');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(210, 240, 165, 0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.quadraticCurveTo(128 + Math.cos(a + 0.2) * 65, 128 + Math.sin(a + 0.2) * 65, 128 + Math.cos(a) * 124, 128 + Math.sin(a) * 124);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Brushed satin gold metallic grain */
export function createBrushedGoldTexture() {
  const { canvas, ctx } = makeCanvas(512, 128);
  const g = ctx.createLinearGradient(0, 0, 512, 0);
  g.addColorStop(0, '#c8914e');
  g.addColorStop(0.35, '#f0c580');
  g.addColorStop(0.65, '#d49d56');
  g.addColorStop(1, '#b8803c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 128);
  for (let y = 0; y < 128; y += 2) {
    ctx.fillStyle = `rgba(255,245,220,${Math.random() * 0.08})`;
    ctx.fillRect(0, y, 512, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
