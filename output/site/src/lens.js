/* 3D-объектив Content Academy. Собирается в js/lens.js:
   npx esbuild src/lens.js --bundle --minify --format=iife --outfile=js/lens.js  (нужен пакет three) */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, LatheGeometry, RingGeometry, CylinderGeometry, CircleGeometry, PlaneGeometry, ExtrudeGeometry, ShapeGeometry, BoxGeometry,
  Shape, Path, Vector2, MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, CanvasTexture, VideoTexture, TextureLoader, PMREMGenerator, SRGBColorSpace,
  ACESFilmicToneMapping, AdditiveBlending, BackSide, DoubleSide, RepeatWrapping, DirectionalLight, PointLight, MathUtils, Color
} from 'three';

const { lerp, clamp, smoothstep } = MathUtils, TAU = Math.PI * 2;
const mix = (p, a, b) => smoothstep(p, a, b);

function studio(renderer) {
  /* студийный свет: тёмная комната, длинные софтбоксы, одна тёплая и одна холодная полоса */
  const s = new Scene(), pm = new PMREMGenerator(renderer);
  s.add(new Mesh(new BoxGeometry(20, 20, 20), new MeshBasicMaterial({ color: 0x0a1126, side: BackSide })));
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), im = g.createImageData(128, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const e = Math.min(x, y, 127 - x, 127 - y) / 40, v = 255 * smoothstep(e, 0, 1), i = (y * 128 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255 } g.putImageData(im, 0, 0);
  const soft = new CanvasTexture(c);
  const box = (w, h, x, y, z, color, k) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: soft, blending: AdditiveBlending, transparent: true, depthWrite: false, color: new Color(color).multiplyScalar(k), side: DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m) };
  box(13, 5, -1, 9, 2, 0xffffff, 13);
  box(3.4, 13, -9.5, 1, 2, 0xe6eeff, 11);
  box(3, 12, 9.5, 0, 0, 0xffa24d, 9);
  box(10, 2.4, 2, -9, 3, 0x4d78ff, 9);
  box(3.6, 2.6, -3.4, 4.2, 9, 0xffffff, 5);
  box(12, 6, 0, 2, -9.5, 0x86a4ff, 3);
  const t = pm.fromScene(s, .012).texture; pm.dispose(); return t;
}

function ringText(size, draw) { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.translate(size / 2, size / 2); draw(g, size / 2); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t }

/* текст по кругу; start — угол начала, 0 сверху, по часовой */
function arc(g, text, r, start, track) {
  let a = start; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const ch of text) { const w = (g.measureText(ch).width + track) / r; a += w / 2; g.save(); g.rotate(a); g.translate(0, -r); g.fillText(ch, 0, 0); g.restore(); a += w / 2 }
  return a;
}

export function create(canvas, video, posterUrl, onReady) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  const scene = new Scene(), cam = new PerspectiveCamera(30, 1, .02, 60);
  scene.environment = studio(renderer);
  const key = new DirectionalLight(0xffffff, 1.6); key.position.set(-3, 5, 6); scene.add(key); const fill = new PointLight(0xbfd0ff, 9, 9); fill.position.set(-1.2, 1.4, 2.6); scene.add(fill); const warm = new PointLight(0xff8a1f, 7, 8); warm.position.set(1.8, -1.2, 2.2); scene.add(warm);

  const lens = new Group(); scene.add(lens);
  const metal = (o = {}) => new MeshPhysicalMaterial({ color: 0x2b303b, metalness: .9, roughness: .38, clearcoat: .25, clearcoatRoughness: .3, ...o });
  const body = metal(), satin = metal({ color: 0x4a515f, roughness: .26 }), matte = new MeshStandardMaterial({ color: 0x05060a, metalness: .3, roughness: .75, side: DoubleSide });
  const lathe = (pts, mat, seg = 160) => { const m = new Mesh(new LatheGeometry(pts.map(p => new Vector2(p[0], p[1])), seg), mat); m.rotation.x = Math.PI / 2; lens.add(m); return m };
  /* в профиле: [радиус, z]; +z смотрит на зрителя */

  /* корпус */
  lathe([[.87, .5], [.9, .53], [.985, .53], [1, .515], [1, .3], [.985, .285]], satin);
  lathe([[.985, .285], [.985, .255]], matte);
  lathe([[.985, .255], [1.0, .24], [1.0, .17], [.985, .155]], body);
  lathe([[1.01, .155], [1.022, .145], [1.022, .105], [1.01, .095]], new MeshPhysicalMaterial({ color: 0xff7a0a, metalness: .55, roughness: .28, clearcoat: 1, clearcoatRoughness: .1, emissive: 0xff5a00, emissiveIntensity: .25 }));
  lathe([[.99, .095], [1.0, .08], [1.0, -.02], [.99, -.03]], body);
  lathe([[.985, -.03], [1.03, -.06]], satin);

  /* рифлёное кольцо фокуса */
  const teeth = 132, gear = new Shape(), R0 = 1.035, R1 = 1.078;
  for (let i = 0; i < teeth; i++) { const a = i / teeth * TAU, s = TAU / teeth; [[0, R0], [.16, R1], [.62, R1], [.78, R0]].forEach(([k, r], j) => gear[i || j ? 'lineTo' : 'moveTo'](Math.cos(a + k * s) * r, Math.sin(a + k * s) * r)) }
  const hole = new Path(); hole.absarc(0, 0, .95, 0, TAU, true); gear.holes.push(hole);
  const knurl = new Mesh(new ExtrudeGeometry(gear, { depth: .5, bevelEnabled: true, bevelSize: .008, bevelThickness: .014, bevelSegments: 2, curveSegments: 48 }), metal({ color: 0x15181f, metalness: .5, roughness: .46, clearcoat: .15 }));
  knurl.position.z = -.6; lens.add(knurl);

  lathe([[1.03, -.62], [1.03, -.66], [1.05, -.68], [1.05, -1.06], [1.03, -1.08]], body);
  /* гравировка на корпусе */
  const scaleC = document.createElement('canvas'); scaleC.width = 4096; scaleC.height = 256; {
    const g = scaleC.getContext('2d'); g.fillStyle = '#fff'; g.font = '600 92px Geologica, Arial, sans-serif'; g.textBaseline = 'middle';
    for (let k = 0; k < 2; k++) { g.fillText('CONTENT ACADEMY', 180 + k * 2048, 92); g.fillStyle = '#ff8a1f'; g.fillText('БИШКЕК', 1290 + k * 2048, 92); g.fillStyle = '#fff' }
    for (let i = 0; i < 256; i++) g.fillRect(i * 16, i % 8 ? 218 : 190, 4, i % 8 ? 38 : 66);
  }
  const scaleT = new CanvasTexture(scaleC); scaleT.colorSpace = SRGBColorSpace; scaleT.anisotropy = 8; scaleT.wrapS = RepeatWrapping;
  const engr = new Mesh(new CylinderGeometry(1.0515, 1.0515, .34, 160, 1, true), new MeshStandardMaterial({ map: scaleT, transparent: true, alphaMap: scaleT, roughness: .5, emissive: 0xffffff, emissiveMap: scaleT, emissiveIntensity: .35 }));
  engr.rotation.x = Math.PI / 2; engr.rotation.y = 0; engr.position.z = -.87; lens.add(engr);
  lathe([[1.03, -1.08], [1.0, -1.1], [1.0, -1.16], [1.06, -1.19], [1.06, -1.5], [.96, -1.56], [.93, -1.56], [.93, -1.72], [.6, -1.72]], satin);

  /* внутри: резьба, кольцо с именем, ступени */
  const thread = []; for (let i = 0; i <= 26; i++) thread.push([i % 2 ? .868 : .852, .5 - i * .0068]); lathe(thread, metal({ color: 0x262b35, side: DoubleSide }), 120);
  const nameT = ringText(2048, (g, h) => {
    const r = h * .902; g.fillStyle = '#fff'; g.font = `500 ${h * .088}px Geologica, Arial, sans-serif`;
    const one = () => 0; arc(g, 'CONTENT ACADEMY', r, -.62, h * .018);
    g.fillStyle = '#ff8a1f'; arc(g, 'БИШКЕК', r, 1.86, h * .018);
    g.fillStyle = '#fff'; arc(g, '@CONTENTACADEMY.KG', r, 2.85, h * .018);
    g.fillStyle = '#b8ff3c'; g.beginPath(); g.arc(-r * Math.sin(1.35), -r * Math.cos(1.35), h * .016, 0, TAU); g.fill();
  });
  const nameBase = new Mesh(new RingGeometry(.655, .855, 128, 1), metal({ color: 0x10131a, roughness: .42 })); nameBase.position.z = .325; lens.add(nameBase);
  const name = new Mesh(new PlaneGeometry(1.71, 1.71), new MeshStandardMaterial({ map: nameT, transparent: true, roughness: .5, emissive: 0xffffff, emissiveMap: nameT, emissiveIntensity: .45, depthWrite: false })); name.position.z = .328; lens.add(name);
  lathe([[.655, .325], [.65, .3], [.65, .22], [.632, .22], [.632, .1], [.6, .1], [.6, 0], [.565, 0], [.565, -.1], [.53, -.1], [.53, -.2], [.495, -.2], [.495, -.3], [.43, -.3]], metal({ color: 0x1a1e27, roughness: .4, side: DoubleSide }));

  /* диафрагма: 9 лепестков */
  const N = 9, iris = new Group(); iris.position.z = -.36; lens.add(iris);
  const bs = new Shape(); bs.moveTo(-.4, 0); bs.quadraticCurveTo(0, -.022, .4, .0); bs.quadraticCurveTo(.5, .2, .36, .44); bs.quadraticCurveTo(0, .56, -.36, .44); bs.quadraticCurveTo(-.5, .2, -.4, 0);
  const bg = new ShapeGeometry(bs, 24), bm = new MeshPhysicalMaterial({ color: 0x5a6476, metalness: .82, roughness: .34, side: DoubleSide, clearcoat: .2, flatShading: true });
  const es = new Shape(); es.moveTo(-.4, 0); es.quadraticCurveTo(0, -.022, .4, 0); es.lineTo(.4, .011); es.quadraticCurveTo(0, -.009, -.4, .011); const eg = new ShapeGeometry(es, 24), em = new MeshBasicMaterial({ color: 0x9fb0d0, side: DoubleSide });
  const blades = Array.from({ length: N }, (_, i) => { const arm = new Group(), b = new Mesh(bg, bm), e = new Mesh(eg, em); e.position.z = .002; b.add(e); b.rotation.y = .1; b.rotation.x = -.05; arm.add(b); iris.add(arm); arm.userData = { b, a: i / N * TAU }; return arm });
  const setIris = o => { /* o: 0 закрыта … 1 открыта */ const d = lerp(.012, .47, o), tw = o * .9; for (const arm of blades) { arm.rotation.z = arm.userData.a + tw; arm.userData.b.position.y = d } };
  /* тёмная шайба прячет края лепестков */
  const washer = new Mesh(new RingGeometry(.425, .97, 96), matte); washer.position.z = -.305; lens.add(washer);
  lathe([[.47, -.4], [.47, -.9], [.9, -1.7]], matte, 96);

  /* стёкла: только отражения, с цветом просветления */
  const glass = (r, sag, z, hue, k) => { const pts = []; for (let i = 0; i <= 28; i++) { const t = i / 28; pts.push([r * t, sag * (1 - t * t)]) }
    const m = new Mesh(new LatheGeometry(pts.map(p => new Vector2(p[0], p[1])), 96), new MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: .02, ior: 1.75, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessMinimum: hue, iridescenceThicknessMaximum: hue, specularColor: new Color(.75, .85, 1), blending: AdditiveBlending, transparent: true, depthWrite: false, envMapIntensity: k, side: DoubleSide }));
    m.rotation.x = Math.PI / 2; m.position.z = z; m.renderOrder = 5; lens.add(m); return m.material };
  const G = [glass(.65, .2, .19, 300, .62), glass(.56, -.15, .02, 420, .5), glass(.49, .12, -.22, 520, .45)];

  /* видео за диафрагмой */
  const FZ = -1.69, film = new Mesh(new PlaneGeometry(16 / 9, 1), new MeshBasicMaterial({ color: 0x0a1230, toneMapped: false })); film.position.z = FZ; lens.add(film);
  const dg = new CircleGeometry(.5, 64), duv = dg.attributes.uv, dp = dg.attributes.position; for (let i = 0; i < duv.count; i++) duv.setXY(i, .5 + dp.getX(i) / (16 / 9), .5 + dp.getY(i));
  const disc = new Mesh(dg, film.material); disc.position.z = FZ; disc.scale.setScalar(1.84); lens.add(disc);
  new TextureLoader().load(posterUrl, t => { t.colorSpace = SRGBColorSpace; if (!film.material.map) { film.material.map = t; film.material.color.set(0xffffff); film.material.needsUpdate = true; draw() } });
  let vt = null; const useVideo = () => { if (!vt && video.readyState >= 2 && !video.paused) { vt = new VideoTexture(video); vt.colorSpace = SRGBColorSpace; film.material.map = vt; film.material.color.set(0xffffff); film.material.needsUpdate = true } };
  video.addEventListener('timeupdate', useVideo);

  let W = 1, H = 1, p = 0, mx = 0, my = 0, tx = 0, ty = 0, still = null;
  function pose() {
    const wide = W > H * .95, asp = W / H;
    const vh = 2 * Math.tan(MathUtils.degToRad(cam.fov / 2)), D = wide ? 5.35 : Math.max(4.9, 2.62 / (vh * asp)); /* объектив целиком в кадре */
    const turn = mix(p, .04, .42), open = mix(p, .3, .66), go = mix(p, .46, .94), q = go * go * (3 - 2 * go);
    const far = D, near = -1.02;           /* камера проходит сквозь диафрагму */
    const z = lerp(far, near, q); cam.position.set(0, 0, z);
    const sway = 1 - turn * .8;
    lens.rotation.set((wide ? .2 : .26) * (1 - turn) + my * .1 * sway, (wide ? -.72 : -.6) * (1 - turn) + mx * .16 * sway, (1 - turn) * .12);
    const ox = wide ? vh * D * asp * .212 : -vh * D * asp * .05, oy = wide ? vh * D * .01 : vh * D * .235;
    lens.position.set(ox * (1 - turn), (oy) * (1 - turn), 0);
    knurl.rotation.z = -p * 3; engr.rotation.y = .55 + 0; 
    setIris(still ?? lerp(.3, 1, open));
    /* экран с видео всегда закрывает кадр, когда камера вошла внутрь */
    const dist = Math.max(.2, z - FZ), cover = vh * dist * Math.max(1, asp / (16 / 9)) * 1.01, inside = z < -.1;
    film.scale.setScalar(Math.max(lerp(1.84, 0, mix(p, .76, .93)), cover)); film.visible = inside; disc.visible = !inside;
    { const k = 1 - .93 * mix(p, .32, .6); for (const m of G) m.opacity = k }
    scene.environmentRotation.set(0, -.5 + p * 1.8 + mx * .25, 0);
    for (const o of lens.children) if (o !== film && o !== disc) o.visible = p < .965;
  }
  function draw() { pose(); renderer.render(scene, cam) }
  const api = {
    set(v) { p = clamp(v, 0, 1) }, mouse(x, y) { tx = x; ty = y }, still(v, plain) { still = v; name.material.opacity = plain ? 0 : 1 },
    frame() { mx += (tx - mx) * .06; my += (ty - my) * .06; useVideo(); draw() },
    size(w, h) { W = w; H = h; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 700 ? 2 : 1.75)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); draw() },
    renderer, destroy() { renderer.dispose() }
  };
  onReady?.(api); return api;
}
window.caLens = create;
