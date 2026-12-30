import {createPopa} from '../popa-browser.js';
const $ = id => document.getElementById(id);
const embedded = window.parent !== window;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
function setProgress(value){
 $('fill').style.width=value+'%';
 $('percent').textContent=value+'%';
}
if(embedded){
 window.addEventListener('message',event=>{
  if(event.source!==parent||event.origin!==location.origin)return;
  if(event.data?.error)$('caption').textContent='הטעינה לא הצליחה';
  else if(Number.isFinite(event.data?.progress))setProgress(event.data.progress);
 });
}else setProgress(35);
if(embedded||!new URLSearchParams(location.search).has('animationEdit'))document.body.classList.add('embedded');
const editor=import('./scene-motion.js?v=loading1');
const canvas = document.getElementById('sceneCanvas');
const ctx = canvas.getContext('2d');

let width = 0;
let height = 0;
let dpr = 1;

// Earth dome geometry
let earthX = 0;
let earthY = 0;
let earthR = 0;
let earthAngle = 0;

// Deterministic pseudo-random generator
function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(847321);

// Pastel twinkling stars & 4-point sparkles
const stars = [];
for (let i = 0; i < 42; i++) {
  stars.push({
    x: rand(),
    y: rand() * 0.72,
    r: 1.2 + rand() * 2.4,
    isSparkle: i % 5 === 0,
    phase: rand() * Math.PI * 2,
    speed: 1.1 + rand() * 1.4
  });
}

// Soft shooting stars
const shootingStars = [
  { x: 0.36, y: 0.14, len: 95, angle: 0.42, speed: 0.08, delay: 0 },
  { x: 0.76, y: 0.36, len: 80, angle: 0.45, speed: 0.065, delay: 2.8 }
];

// Soft drifting pastel clouds in the sky
const clouds = [
  { x: 0.14, y: 0.34, s: 1.05, speed: 0.006 },
  { x: 0.82, y: 0.31, s: 0.92, speed: 0.005 },
  { x: 0.48, y: 0.22, s: 0.74, speed: 0.004 }
];

// Little cute trees riding the rotating globe
const trees = [
  { offset: 0.42, scale: 1.00 },
  { offset: 1.38, scale: 0.82 },
  { offset: 2.35, scale: 0.94 },
  { offset: 3.45, scale: 0.86 },
  { offset: 4.48, scale: 1.04 },
  { offset: 5.38, scale: 0.78 }
];

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = width + 'px';
  canvas.style.height = height + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  earthR = Math.max(width * 0.48, height * 0.78);
  earthX = width * 0.5;
  earthY = height * 0.66 + earthR;
}

// Draw a rounded, pastel fluffy cloud
function drawCloud(cx, cy, s, tint) {
  ctx.save();
  ctx.translate(cx, cy);
  const drawShape = (dy) => {
    ctx.beginPath();
    ctx.arc(-s * 0.46, s * 0.16 + dy, s * 0.32, 0, Math.PI * 2);
    ctx.arc(-s * 0.14, -s * 0.08 + dy, s * 0.40, 0, Math.PI * 2);
    ctx.arc(s * 0.24, -s * 0.04 + dy, s * 0.36, 0, Math.PI * 2);
    ctx.arc(s * 0.50, s * 0.18 + dy, s * 0.28, 0, Math.PI * 2);
    ctx.roundRect(-s * 0.48, s * 0.12 + dy, s * 0.98, s * 0.34, s * 0.17);
    ctx.fill();
  };

  // Soft lavender/periwinkle outline glow
  ctx.fillStyle = tint || '#d9cef0';
  drawShape(s * 0.05);

  // Cream-white cloud body
  ctx.fillStyle = '#fff9f5';
  drawShape(0);
  ctx.restore();
}

// Draw the smiling crescent moon
function drawSmilingMoon(cx, cy, r, time) {
  const sway = Math.sin(time * 0.9) * 0.08;
  const bob = Math.sin(time * 1.1) * 4;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.rotate(sway);

  // Soft golden halo
  const halo = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.2);
  halo.addColorStop(0, 'rgba(255, 248, 200, 0.55)');
  halo.addColorStop(1, 'rgba(255, 248, 200, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Crescent body
  ctx.fillStyle = '#fff4b8';
  ctx.strokeStyle = '#c4a6b8';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, r, -Math.PI * 0.35, Math.PI * 0.85, false);
  ctx.quadraticCurveTo(r * 0.35, r * 0.1, Math.cos(-Math.PI * 0.35) * r, Math.sin(-Math.PI * 0.35) * r);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tiny smiling face
  ctx.fillStyle = '#8b6f78';
  ctx.beginPath();
  ctx.arc(r * 0.38, r * 0.05, 1.8, 0, Math.PI * 2);
  ctx.arc(r * 0.62, r * 0.05, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8b6f78';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(r * 0.50, r * 0.12, 3.2, 0.2, Math.PI - 0.2);
  ctx.stroke();

  // Tiny rosy cheeks
  ctx.fillStyle = 'rgba(248, 168, 178, 0.65)';
  ctx.beginPath();
  ctx.ellipse(r * 0.30, r * 0.16, 2.8, 1.6, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.70, r * 0.16, 2.8, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// Draw dreamy pastel sky, stars, shooting stars, moon, and clouds
function drawSky(time) {
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#a8b7f5');    // Soft dreamy periwinkle-lavender
  grad.addColorStop(0.32, '#d5c2f0'); // Pastel lilac
  grad.addColorStop(0.62, '#f9d4dc'); // Soft blush pink
  grad.addColorStop(1, '#fff3dc');    // Warm creamy horizon glow
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Soft glowing rainbow-like pastel arc on lower left
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = Math.min(width, height) * 0.07;
  ctx.beginPath();
  ctx.arc(width * 0.05, height * 0.92, Math.min(width, height) * 0.55, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.restore();

  // Twinkling stars & sparkles
  for (const st of stars) {
    const twinkle = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(time * st.speed + st.phase), 2);
    const sx = st.x * width;
    const sy = st.y * height;

    ctx.save();
    ctx.globalAlpha = twinkle * 0.92;
    ctx.fillStyle = st.isSparkle ? '#fff9d6' : '#ffffff';
    if (st.isSparkle) {
      const sz = st.r * 2.6;
      ctx.translate(sx, sy);
      ctx.beginPath();
      ctx.moveTo(0, -sz);
      ctx.quadraticCurveTo(0, 0, sz, 0);
      ctx.quadraticCurveTo(0, 0, 0, sz);
      ctx.quadraticCurveTo(0, 0, -sz, 0);
      ctx.quadraticCurveTo(0, 0, 0, -sz);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Cute golden 5-point star on the upper left
  const bigStarX = width * 0.235;
  const bigStarY = height * 0.195;
  const bigStarPulse = 1 + Math.sin(time * 2.1) * 0.08;
  ctx.save();
  ctx.translate(bigStarX, bigStarY);
  ctx.scale(bigStarPulse, bigStarPulse);
  ctx.rotate(-0.18 + Math.sin(time * 1.2) * 0.06);
  ctx.fillStyle = '#fff1a8';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
    const px = Math.cos(a) * 14;
    const py = Math.sin(a) * 14;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Shooting stars softly gliding diagonally
  for (const ss of shootingStars) {
    const prog = ((time * ss.speed + ss.delay) % 1);
    if (prog < 0.72) {
      const p = prog / 0.72;
      const alpha = Math.sin(p * Math.PI) * 0.85;
      const sx = (ss.x + (p - 0.5) * 0.16) * width;
      const sy = (ss.y - (p - 0.5) * 0.08) * height;
      ctx.save();
      ctx.globalAlpha = alpha;
      const tailGrad = ctx.createLinearGradient(sx, sy, sx + ss.len, sy - ss.len * 0.48);
      tailGrad.addColorStop(0, 'rgba(255, 248, 200, 0.95)');
      tailGrad.addColorStop(1, 'rgba(255, 248, 200, 0)');
      ctx.strokeStyle = tailGrad;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + ss.len, sy - ss.len * 0.48);
      ctx.stroke();

      ctx.fillStyle = '#fff9d6';
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Smiling Moon
  drawSmilingMoon(width * (width < height ? 0.81 : 0.71), height * 0.16, Math.min(width, height) * 0.055, time);

  // Soft drifting clouds
  for (const c of clouds) {
    const s = c.s * Math.min(width, height) * 0.09;
    const pad = s * 1.4;
    const cx = ((c.x * (width + pad * 2) + time * c.speed * width) % (width + pad * 2)) - pad;
    const cy = c.y * height + Math.sin(time * 0.7 + c.x * 5) * 6;
    drawCloud(cx, cy, s, '#e2d7f0');
  }

  // Soft clouds peeking from behind the Earth horizon
  const hCloudSize = Math.min(width, height) * 0.105;
  drawCloud(earthX - earthR * 0.54, earthY - earthR * 0.84, hCloudSize, '#d4d9f2');
  drawCloud(earthX + earthR * 0.54, earthY - earthR * 0.84, hCloudSize, '#d4d9f2');
}

// Draw a cute little pastel tree riding along the Earth's curvature
function drawCuteTree(angle, treeScale) {
  const tx = earthX + Math.sin(angle) * (earthR - 2);
  const ty = earthY - Math.cos(angle) * (earthR - 2);
  const s = (Math.min(width, height) / 650) * (treeScale || 1);

  ctx.save();
  ctx.translate(tx, ty);
  ctx.rotate(angle);
  ctx.scale(s, s);

  // Trunk with soft taper & tiny branch matching the reference
  ctx.fillStyle = '#ad8776';
  ctx.strokeStyle = '#6f5549';
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, 6);
  ctx.quadraticCurveTo(-3.5, -14, -4, -36);
  ctx.lineTo(4, -36);
  ctx.quadraticCurveTo(3.5, -14, 8, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Fluffy green canopy
  ctx.fillStyle = '#a8d39a';
  ctx.strokeStyle = '#6a8e6c';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(-14, -43, 15, 0, Math.PI * 2);
  ctx.arc(14, -42, 14, 0, Math.PI * 2);
  ctx.arc(-2, -57, 19, 0, Math.PI * 2);
  ctx.arc(10, -52, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Soft inner shade & sunlit highlight
  ctx.fillStyle = 'rgba(228, 248, 206, 0.58)';
  ctx.beginPath();
  ctx.ellipse(-6, -61, 10, 6.5, -0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// Draw an illustrated organic continent cluster in local normalized coordinates
function drawContinentPath(points) {
  ctx.beginPath();
  for (let i = 0; i < points.length; i++) {
    const p0 = points[i];
    const p1 = points[(i + 1) % points.length];
    const mx = (p0[0] + p1[0]) * 0.5;
    const my = (p0[1] + p1[1]) * 0.5;
    if (i === 0) ctx.moveTo(mx, my);
    else ctx.quadraticCurveTo(p0[0], p0[1], mx, my);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

// Detailed pastel continents inspired by the reference illustration
const continentShapes = [
  // Left landmass (North-America-like organic silhouette)
  {
    angle: -0.46, offsetR: 0.86, rot: -0.14, scale: 1.08,
    pts: [
      [-108,-28],[-76,-58],[-34,-50],[2,-68],[44,-54],[72,-32],
      [62,-6],[36,4],[42,32],[8,50],[-28,36],[-54,48],[-88,28],[-116,4]
    ]
  },
  // Coastal island near left landmass
  {
    angle: -0.18, offsetR: 0.90, rot: 0.10, scale: 0.66,
    pts: [[-28,-14],[-6,-26],[22,-14],[26,8],[6,22],[-22,14]]
  },
  // Small cute northern island
  {
    angle: -0.02, offsetR: 0.91, rot: -0.08, scale: 0.42,
    pts: [[-20,-12],[4,-18],[22,-2],[12,16],[-14,14]]
  },
  // Tiny archipelago dot
  {
    angle: 0.19, offsetR: 0.90, rot: 0.14, scale: 0.34,
    pts: [[-16,-10],[6,-16],[20,0],[8,14],[-12,12]]
  },
  // Right landmass (Europe/Africa-like organic silhouette)
  {
    angle: 0.49, offsetR: 0.83, rot: 0.18, scale: 1.18,
    pts: [
      [-84,-46],[-46,-70],[-2,-58],[38,-72],[78,-54],[106,-22],
      [92,16],[56,28],[60,64],[22,78],[-18,56],[-48,66],[-78,34],[-92,4],[-68,-18]
    ]
  },
  // Small island off the right landmass
  {
    angle: 0.86, offsetR: 0.90, rot: -0.12, scale: 0.48,
    pts: [[-22,-12],[6,-20],[24,-2],[14,18],[-16,12]]
  },
  // Far-side continuing landmasses so the rotation is always seamless
  {
    angle: 1.32, offsetR: 0.86, rot: -0.15, scale: 1.02,
    pts: [[-88,-34],[-44,-60],[12,-46],[62,-54],[84,-16],[58,24],[14,42],[-38,32],[-80,8]]
  },
  {
    angle: 2.08, offsetR: 0.87, rot: 0.16, scale: 0.94,
    pts: [[-72,-42],[-28,-58],[26,-42],[68,-14],[52,32],[-10,46],[-62,22]]
  },
  {
    angle: 2.96, offsetR: 0.84, rot: -0.20, scale: 1.12,
    pts: [[-96,-32],[-46,-62],[16,-50],[78,-28],[66,24],[16,46],[-40,36],[-86,12]]
  },
  {
    angle: 3.92, offsetR: 0.86, rot: 0.14, scale: 0.96,
    pts: [[-76,-38],[-30,-56],[28,-44],[70,-16],[54,28],[2,42],[-56,24]]
  },
  {
    angle: 4.88, offsetR: 0.85, rot: -0.12, scale: 1.04,
    pts: [[-86,-34],[-38,-56],[24,-44],[72,-18],[58,24],[8,44],[-48,28],[-82,6]]
  }
];

// Draw the rotating cute pastel Earth planet
function drawEarth() {
  // Draw multiple cute trees locked EXACTLY to the Earth's rotation (same direction & speed)
  for (const t of trees) {
    const treeAngle = ((t.offset - earthAngle) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    if (Math.abs(treeAngle) < 1.32) {
      drawCuteTree(treeAngle, t.scale);
    }
  }

  ctx.save();
  ctx.beginPath();
  ctx.arc(earthX, earthY, earthR, 0, Math.PI * 2);
  ctx.closePath();

  // Pastel ocean gradient matching the reference
  const oceanGrad = ctx.createRadialGradient(
    earthX,
    earthY - earthR * 0.78,
    earthR * 0.08,
    earthX,
    earthY,
    earthR
  );
  oceanGrad.addColorStop(0, '#c8eff6');
  oceanGrad.addColorStop(0.45, '#a2dfed');
  oceanGrad.addColorStop(0.85, '#82c6dc');
  oceanGrad.addColorStop(1, '#6fb4cc');
  ctx.fillStyle = oceanGrad;
  ctx.fill();

  // Clip continents inside the sphere
  ctx.clip();

  // Rotating pastel green continents with crisp delicate outlines
  ctx.save();
  ctx.translate(earthX, earthY);
  ctx.rotate(-earthAngle);

  const baseScale = earthR / 560;
  for (const c of continentShapes) {
    const cx = Math.sin(c.angle) * earthR * c.offsetR;
    const cy = -Math.cos(c.angle) * earthR * c.offsetR;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(c.angle + c.rot);
    ctx.scale(baseScale * c.scale, baseScale * c.scale);

    ctx.fillStyle = '#b9dda6';
    ctx.strokeStyle = '#5c8c92';
    ctx.lineWidth = 3.2;
    ctx.lineJoin = 'round';
    drawContinentPath(c.pts);

    // Soft sunlit inner tint on the landmass
    ctx.fillStyle = 'rgba(232, 250, 210, 0.35)';
    ctx.scale(0.68, 0.68);
    ctx.translate(-10, -10);
    ctx.strokeStyle = 'transparent';
    drawContinentPath(c.pts);

    ctx.restore();
  }
  ctx.restore();

  // Soft glossy inner highlight along the top curve
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(earthX, earthY, earthR - 6, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();

  ctx.restore();

  // Clean outer planet outline matching the reference
  ctx.save();
  ctx.strokeStyle = '#5e92a8';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.arc(earthX, earthY, earthR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}


// Keep the supplied 0.16 radians/second speed and expose the globe in the scene editor.
const duration = 2*Math.PI/0.16;
const frames = [0,90,180,270,360].map(rotation=>({
 time:duration*rotation/360,rotation,x:0,y:0,scaleX:1,scaleY:1,opacity:1
}));
let origin=performance.now(), last=-Infinity;
function paint(time) {
 const pose=window.popaSceneAnimations?.drive(canvas,{
  name:'loading.earth',duration,frames,time,loop:true,preview:paint
 });
 earthAngle=pose ? pose.rotation*Math.PI/180 : time*0.16;
 drawSky(time);
 ctx.save();
 if(pose){
  ctx.translate(earthX+pose.x,earthY-earthR+pose.y);
  ctx.scale(pose.scaleX,pose.scaleY);
  ctx.translate(-earthX,earthR-earthY);
  ctx.globalAlpha=pose.opacity;
 }
 drawEarth();
 ctx.restore();
}
function animate(now) {
 if(now-last>=32 && !document.hidden){
  last=now;
  paint((now-origin)/1000);
 }
 requestAnimationFrame(animate);
}
function fit(){resize();paint(reduced?0:(performance.now()-origin)/1000);}
window.addEventListener('resize',fit);
fit();
if(!reduced)requestAnimationFrame(animate);
editor.then(()=>window.popaSceneAnimations?.registerAction('loading:turn','סיבוב כדור הארץ',()=>{
 origin=performance.now();
 paint(0);
}));
const scale=()=>Math.min(innerWidth*.74/440,innerHeight*.61/475);
const popa=await createPopa($('walker'),{scale:scale(),autoplay:reduced?null:'walk'});
$('walker').style.visibility='visible';
window.addEventListener('resize',()=>popa.setScale(scale()));
