// Cena 3D: um notebook que se desmonta, um desktop gamer e o logo da SkyNet, modelados em código.
// app.js diz qual pose cada trecho da página pede; aqui interpolamos entre elas.
const Cena = (() => {
  const tela = document.getElementById('cena');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!window.THREE) { document.documentElement.classList.add('sem3d'); return null; }
  const T = THREE;
  let render;
  try { render = new T.WebGLRenderer({ canvas: tela, alpha: true, antialias: true, powerPreference: 'high-performance' }); }
  catch { document.documentElement.classList.add('sem3d'); return null; }
  render.toneMapping = T.ACESFilmicToneMapping;
  render.toneMappingExposure = 1.15;

  const cena = new T.Scene(), DIST = 13, FOV = 28;
  const camera = new T.PerspectiveCamera(FOV, 1, .1, 60);
  camera.position.z = DIST;
  const MEIA = DIST * Math.tan(FOV / 2 * Math.PI / 180);
  const VERDE = 0x4be352;

  // estúdio fotográfico: caixas de luz neutras e só um recorte verde, refletidos no metal e no vidro
  {
    const est = new T.Scene(); est.background = new T.Color(0x202325);
    const faixa = (cor, forca, x, y, z, l, a) => {
      const m = new T.Mesh(new T.PlaneGeometry(l, a), new T.MeshBasicMaterial({ color: new T.Color(cor).multiplyScalar(forca), side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); est.add(m);
    };
    faixa(0xffffff, 3.4, -2, 8, 1, 6, 2.4); faixa(0xf4f8ff, 3.2, -9, 2.5, 3, 2.2, 7); faixa(0xffffff, .9, 5, 5, 8, 5, 2);
    faixa(VERDE, 2.6, 9, 1.5, -3, 1.6, 7); faixa(0x2b302d, 1.6, 0, -7, 0, 14, 14); faixa(0xe9eef0, 1, 0, 2, -9, 12, 2);
    cena.environment = new T.PMREMGenerator(render).fromScene(est, .02).texture;
  }
  render.shadowMap.enabled = innerWidth > 900; render.shadowMap.type = T.PCFSoftShadowMap;
  const sol = new T.DirectionalLight(0xfffaf2, 1.7); sol.position.set(-4, 8, 6); sol.castShadow = true; cena.add(sol);
  sol.shadow.mapSize.setScalar(innerWidth <= 900 ? 1024 : 2048); sol.shadow.bias = -.0004; sol.shadow.normalBias = .012; sol.shadow.radius = 4;
  Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 24 });
  const contra = new T.DirectionalLight(VERDE, .55); contra.position.set(5, 2, -5); cena.add(contra);
  const frente = new T.DirectionalLight(0xe8eef2, 1.15); frente.position.set(1, 1.5, 8); cena.add(frente);

  // ---------- utilidades ----------
  const rr = (l, p, r) => {
    const s = new T.Shape(), x = l / 2, y = p / 2;
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
    s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s;
  };
  const placa = (l, p, e, r = .1, chanfro = .015) => {
    const g = new T.ExtrudeGeometry(rr(l, p, r), { depth: e, bevelEnabled: chanfro > 0, bevelSize: chanfro, bevelThickness: chanfro, bevelSegments: 3, curveSegments: 10 });
    g.translate(0, 0, -e / 2); return g;
  };
  const deitada = (...a) => placa(...a).rotateX(-Math.PI / 2);
  const metal = (cor, rug = .34, met = .9) => new T.MeshStandardMaterial({ color: cor, roughness: rug, metalness: met });
  const luz = (cor = VERDE, f = 1.6) => new T.MeshBasicMaterial({ color: new T.Color(cor).multiplyScalar(Math.min(f, 1)), toneMapped: false });
  const malha = (g, m, x = 0, y = 0, z = 0, pai) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); pai && pai.add(o); return o; };
  const caixa = (l, a, p, m, x, y, z, pai) => malha(new T.BoxGeometry(l, a, p), m, x, y, z, pai);
  const contorno = (g, pai, ang = 30) => {
    const l = new T.LineSegments(new T.EdgesGeometry(g, ang), new T.LineBasicMaterial({ color: VERDE, transparent: true, opacity: 0 }));
    pai.add(l); return l;
  };
  const textura = (l, a, desenha) => {
    const c = document.createElement('canvas'); c.width = l; c.height = a; desenha(c.getContext('2d'), l, a);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const triangulo = (c, x, y, r) => { c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y + r * .75); c.lineTo(x - r, y + r * .75); c.closePath(); c.moveTo(x, y + r * .75); c.lineTo(x, y + r * .15); c.lineTo(x - r * .34, y - r * .25); c.moveTo(x, y + r * .15); c.lineTo(x + r * .34, y - r * .25); c.stroke(); };
  let semente = 7; const acaso = () => (semente = semente * 16807 % 2147483647) / 2147483647;

  // ---------- notebook ----------
  // medidas de um 15 polegadas real: 3.3 de largura equivale a cerca de 355 mm
  const nb = new T.Group(), miolo = new T.Group(); nb.add(miolo); cena.add(nb);
  const grupo = pai => { const g = new T.Group(); pai.add(g); return g; };
  const L = 3.3, P = 2.3;
  const escuro = metal(0x17191a, .5, .5), chip = metal(0x0c0d0e, .42, .2), prata = metal(0xc3c6c8, .28, 1), cobre = metal(0xb87350, .32, 1), ouro = metal(0xc9a24a, .3, 1);
  // alumínio jateado: grão fino que quebra o reflexo
  const grao = textura(256, 256, (x, l, a) => { const d = x.createImageData(l, a); for (let i = 0; i < d.data.length; i += 4) { const v = 150 + acaso() * 105; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); });
  grao.wrapS = grao.wrapT = T.RepeatWrapping; grao.repeat.set(2.2, 2.2); grao.colorSpace = T.NoColorSpace;
  const aco = new T.MeshStandardMaterial({ color: 0x74787c, roughness: .55, metalness: .55, roughnessMap: grao, bumpMap: grao, bumpScale: .12 });
  const friso = metal(0xd5d8da, .18, 1), preto = new T.MeshStandardMaterial({ color: 0x050606, roughness: .85 });
  const vazada = (forma, e, chanfro = .006) => { const g = new T.ExtrudeGeometry(forma, { depth: e, bevelEnabled: chanfro > 0, bevelSize: chanfro, bevelThickness: chanfro, bevelSegments: 4, curveSegments: 16 }); g.translate(0, 0, -e / 2); return g.rotateX(-Math.PI / 2); };
  const furo = (forma, l, p, r, x = 0, y = 0) => { forma.holes.push(new T.Path(rr(l, p, r).getPoints(12).map(v => v.add(new T.Vector2(x, y))).reverse())); return forma; };
  const repetir = (geo, mat, lista, pai) => { const o = new T.InstancedMesh(geo, mat, lista.length), m = new T.Matrix4(); lista.forEach(([x, y, z, sx = 1, sy = 1, sz = 1], i) => o.setMatrixAt(i, m.makeScale(sx, sy, sz).setPosition(x, y, z))); pai.add(o); return o; };
  const parafuso = (x, y, z, pai) => { malha(new T.CylinderGeometry(.022, .022, .012, 18), prata, x, y, z, pai); caixa(.026, .002, .006, preto, x, y + .007, z, pai); caixa(.006, .002, .026, preto, x, y + .007, z, pai); };

  // base: fundo, paredes ocas e portas laterais
  const fundo = grupo(miolo);
  malha(deitada(L - .05, P - .05, .012, .1, .008), aco, 0, .005, 0, fundo);
  malha(vazada(furo(rr(L - .012, P - .012, .11), L - .07, P - .07, .08), .1, .005), aco, 0, .07, 0, fundo);
  for (const x of [-1.52, 1.52]) for (const z of [-1.02, 1.02]) parafuso(x, .03, z, fundo);
  for (const [lado, z, l, a] of [[-1, -.75, .13, .03], [-1, -.52, .15, .05], [-1, -.3, .09, .03], [-1, -.12, .09, .03], [1, -.72, .13, .05], [1, -.48, .13, .05], [1, -.26, .05, .05]]) {
    malha(placa(l + .014, a + .014, .004, (a + .014) / 2.2, 0).rotateY(Math.PI / 2), friso, lado * (L / 2 + .001), .07, z, fundo);
    malha(placa(l, a, .006, a / 2.3, 0).rotateY(Math.PI / 2), preto, lado * (L / 2 + .002), .07, z, fundo); }
  for (const z of [-.95, .95]) malha(deitada(2.5, .06, .014, .03, .003), preto, 0, -.012, z, fundo);

  const bateria = grupo(miolo);
  const rotulo = textura(1024, 384, (x, l, a) => {
    x.fillStyle = '#141617'; x.fillRect(0, 0, l, a); x.fillStyle = '#c9cdcf'; x.font = '600 44px Montserrat,sans-serif'; x.fillText('Li-ion Battery Pack', 50, 90);
    x.font = '400 26px Montserrat,sans-serif'; x.fillText('11.4 V   56 Wh   4910 mAh', 50, 140); x.fillStyle = '#8d9396'; for (let i = 0; i < 5; i++) x.fillRect(50, 190 + i * 24, 300 + acaso() * 260, 6);
    x.fillStyle = '#e8ebec'; for (let i = 0; i < 60; i++) x.fillRect(720 + i * 4, 260, acaso() * 3 + .6, 70);
  });
  malha(deitada(2.5, .82, .05, .04, .012), metal(0x1b1d1f, .6, .1), 0, .055, .62, bateria);
  malha(new T.PlaneGeometry(1.9, .7).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: rotulo, roughness: .55 }), 0, .094, .62, bateria);
  for (const x of [-.62, .62]) caixa(.006, .002, .8, preto, x * 1.62, .094, .62, bateria);
  for (const x of [-1.2, 1.2]) for (const z of [.27, .97]) parafuso(x, .095, z, bateria);

  // placa-mãe: máscara escura, trilhas finas, serigrafia e componentes em escala
  const pcb = grupo(miolo);
  const trilhas = textura(2048, 760, (x, l, a) => {
    x.fillStyle = '#0a1c14'; x.fillRect(0, 0, l, a); x.lineCap = 'round';
    for (let i = 0; i < 260; i++) {
      let px = acaso() * l, py = acaso() * a, n = 1 + Math.floor(acaso() * 7), d1 = 40 + acaso() * 200, d2 = 20 + acaso() * 70, h = acaso() > .5, s = acaso() > .5 ? 1 : -1; x.strokeStyle = acaso() > .5 ? '#15392a' : '#1a4633'; x.lineWidth = 2;
      for (let k = 0; k < n; k++) { const o = k * 6; x.beginPath(); h ? (x.moveTo(px, py + o), x.lineTo(px + d1, py + o), x.lineTo(px + d1 + d2, py + o + d2 * s), x.lineTo(px + d1 * 1.7 + d2, py + o + d2 * s)) : (x.moveTo(px + o, py), x.lineTo(px + o, py + d1), x.lineTo(px + o + d2 * s, py + d1 + d2)); x.stroke(); }
    }
    for (let i = 0; i < 900; i++) { x.fillStyle = acaso() > .4 ? '#b99b58' : '#6d7a74'; x.beginPath(); x.arc(acaso() * l, acaso() * a, 1.6 + acaso() * 1.8, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(214,224,218,.75)'; x.font = '500 15px monospace'; for (let i = 0; i < 90; i++) x.fillText(['C', 'R', 'U', 'L', 'Q', 'PL'][Math.floor(acaso() * 6)] + Math.floor(100 + acaso() * 900), acaso() * l, acaso() * a);
  });
  const pcbMat = new T.MeshStandardMaterial({ map: trilhas, roughness: .42, metalness: .15 });
  const PY = .045, PZ = -.5;
  { const forma = furo(furo(rr(3.06, 1.06, .04), .66, .66, .1, -1.12, .02), .66, .66, .1, 1.12, .02), g = vazada(forma, .014, 0);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3.06 + .5, uv.getY(i) / 1.06 + .5);
    malha(g, pcbMat, 0, PY, PZ, pcb);
    const marcado = (t1, t2) => new T.MeshStandardMaterial({ roughness: .45, map: textura(256, 256, x => { x.fillStyle = '#101213'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#7c8386'; x.font = '600 34px Montserrat,sans-serif'; x.fillText(t1, 24, 100); x.font = '400 22px monospace'; x.fillText(t2, 24, 140); x.fillText('TW 2314', 24, 172); x.beginPath(); x.arc(34, 34, 7, 0, 7); x.fill(); }) });
    const ci = (x, z, l, p, m, a = .03) => { caixa(l, a, p, chip, x, PY + .007 + a / 2, z, pcb); malha(new T.PlaneGeometry(l * .96, p * .96).rotateX(-Math.PI / 2), m, x, PY + .008 + a, z, pcb); };
    const m1 = marcado('PCH', 'SR40B'), m2 = marcado('KBC', 'IT8995'), m3 = marcado('PWM', 'RT3602');
    ci(.52, -.2, .26, .26, m1); ci(-.55, -.17, .17, .17, m2); ci(.3, -.86, .13, .13, m3); ci(-.33, -.88, .13, .13, m3); ci(-.6, -.86, .1, .16, m2); ci(.62, -.6, .15, .2, m2);
    for (let i = 0; i < 4; i++) ci(-.66 + i * .0, -.7 + i * .13, .15, .1, m3, .02);
    caixa(.5, .012, .5, metal(0x16382a, .4, .2), 0, PY + .013, PZ, pcb); caixa(.24, .022, .3, metal(0x9aa0a4, .12, 1), 0, PY + .028, PZ, pcb);
    // indutores, capacitores e resistores
    const livre = (x, z) => Math.hypot(Math.abs(x) - 1.12, z - PZ + .02) > .4 && !(Math.abs(x) < .3 && Math.abs(z - PZ) < .3) && !(Math.abs(x - .52) < .17 && Math.abs(z + .2) < .17) && !(Math.abs(x + .6) < .15);
    const sorteia = (n, f) => { const r = []; for (let i = 0; r.length < n && i < n * 9; i++) { const x = (acaso() - .5) * 2.96, z = PZ + (acaso() - .5) * .98; if (livre(x, z)) r.push(f(x, z, acaso() > .5)); } return r; };
    repetir(new T.BoxGeometry(1, 1, 1), metal(0x3a3d3f, .55, .4), [...Array(6)].map((_, i) => [-.24 + i * .1, PY + .035, -.79, .085, .055, .085]), pcb);
    repetir(new T.BoxGeometry(1, 1, 1), metal(0x9c8263, .6, .1), sorteia(150, (x, z, g) => [x, PY + .014, z, g ? .026 : .015, .014, g ? .015 : .026]), pcb);
    repetir(new T.BoxGeometry(1, 1, 1), chip, sorteia(90, (x, z, g) => [x, PY + .014, z, g ? .034 : .02, .013, g ? .02 : .034]), pcb);
    repetir(new T.BoxGeometry(1, 1, 1), prata, sorteia(46, (x, z, g) => [x, PY + .013, z, g ? .05 : .03, .012, g ? .03 : .05]), pcb);
    caixa(.8, .035, .07, chip, 1.0 - .02, PY + .025, -.06, pcb); caixa(.24, .035, .07, chip, -1.0, PY + .025, -.06, pcb);
    // dissipador: placa de cobre e tubos de calor achatados até as aletas
    malha(deitada(.42, .42, .012, .03, .004), cobre, 0, PY + .05, PZ, pcb); for (const x of [-.17, .17]) for (const z of [-.17, .17]) parafuso(x, PY + .062, PZ + z, pcb);
    for (const [s, d] of [[-1, -.07], [1, .03]]) { const y = PY + .062, k = new T.CatmullRomCurve3([[s * -.18, y, PZ + d], [s * .3, y, PZ + d], [s * .62, y, PZ - .2], [s * .78, y, -1.0], [s * 1.4, y, -1.02]].map(v => new T.Vector3(...v)), false, 'catmullrom', .4);
      const t = malha(new T.TubeGeometry(k, 60, .036, 12), cobre, 0, y * .55, 0, pcb); t.scale.y = .45;
      repetir(new T.BoxGeometry(.004, .05, .1), metal(0xa9adb0, .35, 1), [...Array(46)].map((_, i) => [s * (.84 + i * .0125), PY + .03, -1.02]), pcb); } }
  const fans = [];
  const ventoinha = (r, pai, brilho) => {
    const g = grupo(pai); malha(new T.TorusGeometry(r, r * .07, 10, 48), brilho ? luz(VERDE, 1.5) : prata, 0, 0, 0, g);
    const pas = grupo(g); malha(new T.CylinderGeometry(r * .3, r * .3, .05, 24).rotateX(Math.PI / 2), escuro, 0, 0, 0, pas);
    for (let i = 0; i < 11; i++) { const p = new T.Mesh(new T.BoxGeometry(r * .62, r * .2, .012), escuro), a = i / 11 * Math.PI * 2; p.position.set(Math.cos(a) * r * .6, Math.sin(a) * r * .6, 0); p.rotation.set(.5, 0, a); pas.add(p); }
    fans.push(pas); return g;
  };
  // ventoinha de notebook: carcaça fina com boca redonda e muitas pás
  for (const x of [-1.12, 1.12]) {
    const g = grupo(pcb); g.position.set(x, PY + .02, PZ - .02);
    const forma = rr(.7, .72, .12), boca = new T.Path(); boca.absarc(0, 0, .235, 0, Math.PI * 2, true); forma.holes.push(boca);
    malha(vazada(forma, .012, .004), metal(0x2a2d2f, .45, .7), 0, .045, 0, g); malha(deitada(.7, .72, .01, .12, 0), escuro, 0, -.01, 0, g);
    const giro = grupo(g); giro.rotation.x = -Math.PI / 2; const pas = grupo(giro); malha(new T.CylinderGeometry(.1, .1, .05, 32).rotateX(Math.PI / 2), metal(0x1d1f21, .35, .4), 0, 0, .022, pas);
    const o = new T.InstancedMesh(new T.BoxGeometry(.16, .004, .034), metal(0x26292b, .5, .3), 41), m = new T.Object3D();
    for (let i = 0; i < 41; i++) { const a = i / 41 * Math.PI * 2; m.position.set(Math.cos(a) * .17, Math.sin(a) * .17, .02); m.rotation.set(0, 0, a + .45); m.updateMatrix(); o.setMatrixAt(i, m.matrix); } pas.add(o); fans.push(pas);
  }

  // módulos: SSD M.2 e memória SO-DIMM
  const etiqueta = (l, a, t1, t2) => new T.MeshStandardMaterial({ roughness: .5, map: textura(l, a, x => { x.fillStyle = '#e9ecec'; x.fillRect(0, 0, l, a); x.fillStyle = '#15181a'; x.font = `700 ${a * .36}px Montserrat,sans-serif`; x.fillText(t1, 24, a * .46); x.font = `500 ${a * .17}px Montserrat,sans-serif`; x.fillText(t2, 24, a * .74); for (let i = 0; i < 44; i++) x.fillRect(l * .66 + i * l * .0066, a * .3, 1 + acaso() * 2.4, a * .42); }) });
  const ssd = { g: grupo(miolo) }, ram = { g: grupo(miolo) };
  { const g = ssd.g, v = metal(0x0d1512, .45, .2); caixa(.84, .012, .23, v, 0, 0, 0, g); for (const x of [-.24, .04]) caixa(.22, .018, .19, chip, x, .015, 0, g); caixa(.13, .016, .13, chip, .28, .014, 0, g);
    malha(new T.PlaneGeometry(.6, .18).rotateX(-Math.PI / 2), etiqueta(640, 192, 'SSD', 'NVMe M.2 2280'), -.1, .0255, 0, g);
    repetir(new T.BoxGeometry(.004, .014, .008), ouro, [], g); repetir(new T.BoxGeometry(.028, .0135, .0065), ouro, [...Array(18)].map((_, i) => [.405, 0, -.094 + i * .011]), g); }
  { const g = ram.g; caixa(.84, .012, .36, metal(0x12402c, .42, .2), 0, 0, 0, g); for (const x of [-.31, -.11, .11, .31]) caixa(.15, .02, .2, chip, x, .015, -.045, g);
    malha(new T.PlaneGeometry(.52, .15).rotateX(-Math.PI / 2), etiqueta(640, 184, 'RAM', 'DDR4 SO-DIMM'), 0, .0265, -.045, g);
    repetir(new T.BoxGeometry(.0085, .0135, .032), ouro, [...Array(62)].map((_, i) => [-.4 + i * .0131, 0, .163]).filter(v => Math.abs(v[0] - .07) > .014), g); }

  // tampo com o vão do teclado, grades de som e touchpad
  const tampo = grupo(miolo), TY = .148, KZ = -.42, KL = 2.7, KP = 1.06;
  malha(vazada(furo(rr(L - .012, P - .012, .11), KL, KP, .05, 0, -KZ), .02, .007), aco, 0, TY, 0, tampo);
  { const pontos = textura(256, 1024, (x, l, a) => { x.clearRect(0, 0, l, a); x.fillStyle = '#060707'; for (let j = 0; j < 68; j++) for (let i = 0; i < 14; i++) { x.beginPath(); x.arc(16 + i * 17 + (j % 2) * 8, 12 + j * 14.8, 4.3, 0, 7); x.fill(); } });
    for (const x of [-1.49, 1.49]) malha(new T.PlaneGeometry(.17, 1.0).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: pontos, transparent: true, roughness: .9 }), x, TY + .0185, KZ, tampo);
    malha(deitada(1.262, .742, .002, .045, 0), preto, 0, TY + .0168, .63, tampo); malha(deitada(1.25, .73, .002, .04, 0), new T.MeshStandardMaterial({ color: 0x6e7276, roughness: .4, metalness: .35 }), 0, TY + .0186, .63, tampo);
    malha(new T.CylinderGeometry(.007, .007, .002, 12), luz(0xffffff, .8), 1.42, TY + .018, .98, tampo); }

  // teclado ABNT2: uma peça por tecla e as letras numa película por cima
  const teclado = grupo(miolo), U = .176;
  const teclaMat = new T.MeshStandardMaterial({ color: 0x0b0c0d, roughness: .62, metalness: 0, envMapIntensity: .55 });
  const FILAS = [
    ['Esc', ...[...Array(12)].map((_, i) => 'F' + (i + 1)), 'PrtSc', 'Del'], ["'", ...'1234567890-=', ['⌫', 2]],
    [['Tab', 1.5], ...'QWERTYUIOP´[', ['Enter', 1.5]], [['Caps', 1.75], ...'ASDFGHJKLÇ~]', ['', 1.25]],
    [['Shift', 1.25], ...'\\ZXCVBNM,.;/', ['Shift', 1.75]], [['Ctrl', 1.25], 'Fn', '⊞', ['Alt', 1.25], ['', 5.5], 'AltGr', 'Ctrl', '←', '↕', '→'],
  ];
  malha(deitada(KL - .01, KP - .01, .012, .05, 0), new T.MeshStandardMaterial({ color: 0x0b0c0d, roughness: .7, metalness: .3 }), 0, TY - .022, KZ, teclado);
  const porLargura = {}, legendas = [];
  FILAS.forEach((fila, f) => { let x = -7.5; const alt = f ? 1 : .72, z = f ? -KP / 2 + .02 + U * .72 + (f - .5) * U : -KP / 2 + .02 + U * .36; for (const t of fila) { const [txt, w] = Array.isArray(t) ? t : [t, 1]; (porLargura[w] ??= []).push([(x + w / 2) * U, TY + .006, KZ + z, 1, 1, alt]); legendas.push([txt, (x + w / 2) * U, z, w, alt]); x += w; } });
  for (const w in porLargura) repetir(placa(w * U - .026, U - .026, .012, .018, .005).rotateX(-Math.PI / 2), teclaMat, porLargura[w], teclado);
  const texTeclas = textura(2700, 1060, (x, l, a) => { x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const [t, px, pz] of legendas) { x.font = `500 ${[...t].length > 1 ? 34 : 58}px Montserrat,"Segoe UI Symbol",sans-serif`; x.fillText(t, (px / KL + .5) * l, (pz / KP + .5) * a); } });
  const matLetras = new T.MeshBasicMaterial({ map: texTeclas, transparent: true, depthWrite: false, color: 0xb9c0c2 });
  { const o = malha(new T.PlaneGeometry(KL, KP).rotateX(-Math.PI / 2), matLetras, 0, TY + .0185, KZ, teclado); o.userData.semSombra = true; }

  // tampa: casca fina de alumínio, vidro até a borda e tela com reflexo
  const eixo = grupo(miolo); eixo.position.set(0, TY + .012, -P / 2 + .045);
  const dobMat = metal(0xaeb3b6, .26, 1);
  const dobras = grupo(miolo);
  for (const x of [-1.15, 1.15]) { malha(new T.CylinderGeometry(.036, .036, .42, 28).rotateZ(Math.PI / 2), dobMat, x, TY + .012, -P / 2 + .045, dobras);
    for (const d of [-.13, 0, .13]) malha(new T.CylinderGeometry(.039, .039, .012, 28).rotateZ(Math.PI / 2), escuro, x + d, TY + .012, -P / 2 + .045, dobras);
    caixa(.34, .014, .26, dobMat, x, TY - .028, -P / 2 + .2, dobras); for (const d of [-.1, .1]) parafuso(x + d, TY - .016, -P / 2 + .25, dobras); }
  const tampa = grupo(eixo), AT = 2.12, CY = AT / 2 + .035;
  malha(new T.CylinderGeometry(.034, .034, 1.8, 28).rotateZ(Math.PI / 2), escuro, 0, 0, 0, tampa);
  malha(placa(L - .012, AT, .02, .11, .008), aco, 0, CY, -.022, tampa);
  // logo na tampa: o da SkyNet ou, nas páginas de marca, o do fabricante
  const matLogo = new T.MeshStandardMaterial({ transparent: true, color: 0xffffff, metalness: .55, roughness: .22, emissive: 0xffffff, emissiveIntensity: .16 });
  malha(new T.PlaneGeometry(1.5, .75).rotateY(Math.PI), matLogo, 0, CY, -.0415, tampa);
  const svgMarca = () => document.querySelector('.nota svg.logo-marca');
  const tracar = (c, svg, cx, cy, lm, am, area) => { const b = svg.viewBox.baseVal, e = Math.min(lm / b.width, am / b.height, Math.sqrt(area / b.width / b.height)); c.save(); c.translate(cx, cy); c.scale(e, e); c.translate(-b.x - b.width / 2, -b.y - b.height / 2); c.fill(new Path2D(svg.querySelector('path').getAttribute('d'))); c.restore(); };
  const painel = grupo(tampa);
  const vidro = new T.MeshPhysicalMaterial({ color: 0x040505, roughness: .16, metalness: 0, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: .8 });
  malha(placa(L - .035, AT - .025, .006, .1, .002), vidro, 0, CY, -.004, painel);
  malha(new T.CircleGeometry(.011, 20), new T.MeshStandardMaterial({ color: 0x1a2a3a, roughness: .1, metalness: .6 }), 0, CY + AT / 2 - .045, .0012, painel);
  { const t = textura(512, 64, x => { x.fillStyle = '#8f9698'; x.font = '600 34px Montserrat,sans-serif'; x.textAlign = 'center'; x.letterSpacing = '8px'; x.fillText('SKYNET', 256, 44); }); malha(new T.PlaneGeometry(.4, .05), new T.MeshBasicMaterial({ map: t, transparent: true }), 0, CY - AT / 2 + .065, .0012, painel); }
  let texTela = null;
  const SL = L - .13, SA = AT - .21, SY = CY + .022;
  const matTela = new T.MeshPhysicalMaterial({ color: 0x000000, emissive: 0xffffff, emissiveIntensity: 1.05, roughness: .2, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .55 }), geoTela = new T.PlaneGeometry(SL, SA);
  malha(geoTela, matTela, 0, SY, .0014, painel);
  function mostrar(texto) {
    texTela?.dispose(); matLogo.map?.dispose();
    matLogo.map = matLogo.emissiveMap = textura(1024, 512, (c, l, a) => {
      c.fillStyle = c.strokeStyle = '#fff'; c.textAlign = 'center'; c.lineWidth = 16; c.lineJoin = c.lineCap = 'round'; const svg = texto && svgMarca();
      if (svg) tracar(c, svg, l / 2, a / 2, 620, 320, 72000); else if (texto) { c.font = '600 130px Montserrat,sans-serif'; c.letterSpacing = '18px'; c.fillText(texto.toUpperCase(), l / 2, a / 2 + 45); } else triangulo(c, l / 2, a / 2 + 14, 125);
    }); matLogo.needsUpdate = true;
    texTela = textura(1920, 1156, (c, l, a) => {
      // papel de parede: dobras de luz verde no escuro
      const g = c.createLinearGradient(0, 0, l, a); g.addColorStop(0, '#07110b'); g.addColorStop(1, '#030705'); c.fillStyle = g; c.fillRect(0, 0, l, a);
      c.save(); c.filter = 'blur(26px)'; c.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 7; k++) { const d = k * 95, f = c.createLinearGradient(l * .25 + d, a, l * .7 + d, 0); f.addColorStop(0, 'rgba(10,60,26,0)'); f.addColorStop(.5, `rgba(${30 + k * 6},${120 + k * 14},${52 + k * 5},.5)`); f.addColorStop(1, 'rgba(12,70,30,.05)'); c.fillStyle = f;
        c.beginPath(); c.moveTo(l * .22 + d, a * 1.1); c.bezierCurveTo(l * .5 + d, a * .85, l * .38 + d * 1.2, a * .35, l * .85 + d, -a * .1); c.lineTo(l * .89 + d, -a * .1); c.bezierCurveTo(l * .46 + d * 1.2, a * .4, l * .56 + d, a * .9, l * .27 + d, a * 1.1); c.fill(); }
      c.restore(); c.textAlign = 'center'; c.fillStyle = '#f2f7f3'; const cx = l * .5;
      const svg = texto && svgMarca();
      if (svg) tracar(c, svg, cx, a * .46, 1050, 460, 230000);
      else if (texto) { c.font = '700 190px Montserrat,sans-serif'; c.fillText(texto, cx, a * .52); }
      else { c.strokeStyle = '#f2f7f3'; c.lineWidth = 12; c.lineJoin = c.lineCap = 'round'; triangulo(c, cx, a * .37, 92); c.font = '600 78px Montserrat,sans-serif'; c.letterSpacing = '22px'; c.fillText('SKYNET', cx + 11, a * .6); c.letterSpacing = '0px'; }
      // barra de tarefas
      c.fillStyle = 'rgba(12,18,14,.86)'; c.fillRect(0, a - 62, l, 62); ['#4be352', '#e9efe9', '#4aa3ff', '#ffc94a', '#7d8a80', '#e9efe9'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.roundRect(cx - 190 + i * 66, a - 47, 32, 32, 8); c.fill(); });
      c.fillStyle = '#dfe7e1'; c.font = '500 22px Montserrat,sans-serif'; c.textAlign = 'right'; c.fillText('09:00', l - 28, a - 24);
    });
    matTela.emissiveMap = texTela; matTela.needsUpdate = true; sujo = true;
  }
  // painel antigo, trincado, que sai na troca de tela
  const velha = grupo(tampa);
  const texVelha = textura(1600, 960, (c, l, a) => {
    c.fillStyle = '#0b0f0d'; c.fillRect(0, 0, l, a); const g = c.createLinearGradient(0, 0, l, a); g.addColorStop(0, 'rgba(60,90,70,.35)'); g.addColorStop(1, 'rgba(20,30,24,.1)'); c.fillStyle = g; c.fillRect(0, 0, l, a);
    for (let i = 0; i < 70; i++) { c.fillStyle = ['#58c46a', '#c8455f', '#dfe6e0', '#c9a94a', '#4a66c4'][i % 5]; c.globalAlpha = .12 + acaso() * .5; c.fillRect(l * .62 + acaso() * acaso() * l * .3, 0, .8 + acaso() * 3, a); }
    c.globalAlpha = 1; c.filter = 'blur(5px)'; c.fillStyle = '#000'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(l * .34 + (acaso() - .5) * 190, a * .42 + (acaso() - .5) * 170, 40 + acaso() * 95, 30 + acaso() * 70, acaso() * 3, 0, 7); c.fill(); } c.filter = 'none';
    const ox = l * .34, oy = a * .42; 
    for (let i = 0; i < 34; i++) { let q = i / 34 * 6.283 + acaso() * .1, x = ox, y = oy; const n = 4 + acaso() * 9; for (let k = 0; k < n; k++) { const d = 18 + acaso() * 85, x2 = x + Math.cos(q) * d, y2 = y + Math.sin(q) * d; c.strokeStyle = `rgba(226,236,230,${.85 - k * .06})`; c.lineWidth = Math.max(.5, 2.1 - k * .18); c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); x = x2; y = y2; q += (acaso() - .5) * .42; } }
    c.strokeStyle = 'rgba(226,236,230,.5)'; for (const r of [26, 60, 105, 170, 250]) { c.lineWidth = .9; for (let i = 0; i < 34; i++) { if (acaso() < .35) continue; const p = i / 34 * 6.283, s = p + .185; c.beginPath(); c.moveTo(ox + Math.cos(p) * r, oy + Math.sin(p) * r); c.lineTo(ox + Math.cos(s) * r * (.93 + acaso() * .14), oy + Math.sin(s) * r); c.stroke(); } }
  });
  const matVelha = new T.MeshPhysicalMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: texVelha, emissiveIntensity: .85, roughness: .2, clearcoat: 1, clearcoatRoughness: .08, transparent: true });
  const costas = new T.MeshStandardMaterial({ color: 0x9da2a5, roughness: .35, metalness: 1, transparent: true });
  malha(geoTela, matVelha, 0, SY, .0045, velha); malha(new T.BoxGeometry(SL, SA, .03), costas, 0, SY, -.012, velha);
  nb.traverse(o => { if (o.isMesh && !o.material.transparent && !o.material.isMeshBasicMaterial) o.castShadow = o.receiveShadow = true; });

  // ---------- desktop gamer ----------
  const pc = new T.Group(); cena.add(pc);
  // fica sempre na cena: se a quantidade de luzes mudasse, todos os materiais seriam recompilados no meio da rolagem
  const brilho = new T.PointLight(VERDE, 0, 5); cena.add(brilho);
  {
    const A = 3.3, B = 1.5, C = 3.1, borda = .07, gab = metal(0x505650, .4, .7);
    const g = new T.BoxGeometry(C, A, B); const l = contorno(g, pc); l.material.opacity = .6;
    caixa(C, borda, B, gab, 0, A / 2, 0, pc); caixa(C, borda, B, gab, 0, -A / 2, 0, pc); caixa(C, A, borda, gab, 0, 0, -B / 2, pc); caixa(borda, A, B, gab, -C / 2, 0, 0, pc);
    for (const y of [A / 2, -A / 2]) caixa(C, .1, .09, gab, 0, y, B / 2, pc); caixa(.09, A, .09, gab, C / 2, 0, B / 2, pc);
    malha(new T.PlaneGeometry(1.9, 2.05), pcbMat, -.35, .25, -B / 2 + .06, pc);
    for (const y of [1.02, 0, -1.02]) { const f = ventoinha(.44, pc, true); f.rotation.y = -Math.PI / 2; f.position.set(C / 2 - .08, y, 0); }
    const cooler = ventoinha(.33, pc, true); cooler.position.set(-.5, .6, .06); malha(new T.CylinderGeometry(.27, .32, .5, 32).rotateX(Math.PI / 2), chip, -.5, .6, -.26, pc);
    const tras = ventoinha(.4, pc, true); tras.rotation.y = Math.PI / 2; tras.position.set(-C / 2 + .1, .85, 0);
    for (let i = 0; i < 4; i++) { caixa(.07, .85, .22, escuro, .06 + i * .13, .62, -.5, pc); caixa(.07, .05, .23, luz(VERDE, 1.7), .06 + i * .13, 1.07, -.5, pc); }
    malha(placa(2.15, .5, .72, .07), gab, -.3, -.55, -.1, pc); caixa(1.5, .035, .02, luz(VERDE, 1.8), -.3, -.38, .285, pc);
    for (const x of [-.85, .1]) { const f = ventoinha(.2, pc); f.position.set(x, -.6, .29); }
    caixa(C - .15, .6, B - .15, escuro, 0, -A / 2 + .36, 0, pc); caixa(C - .3, .025, .02, luz(VERDE, 1.5), 0, -A / 2 + .66, B / 2 - .07, pc);
    const vidro = new T.Mesh(new T.PlaneGeometry(C, A), new T.MeshStandardMaterial({ color: 0x122213, transparent: true, opacity: .12, roughness: .05, metalness: 1 })); vidro.position.z = B / 2 + .03; pc.add(vidro);
    }

  // ---------- logo da SkyNet ----------
  // só é montado na página Sobre. As coordenadas são os pixels do logo original; o centro do triângulo fica em (565, 430).
  let marca3d = null;
  function montarLogo() {
    const K = 3.5 / 670, X = x => (x - 565) * K, Y = y => (430 - y) * K, ESP = .34;
    // polígono com cantos arredondados: cada ponto é [x, y, raio]
    const poligono = pts => {
      const v = pts.map(([x, y, r = 5]) => ({ p: new T.Vector2(X(x), Y(y)), r: r * K })), s = new T.Shape(), n = v.length, saida = [];
      v.forEach(({ p, r }, i) => {
        const a = v[(i + n - 1) % n].p.clone().sub(p).normalize(), b = v[(i + 1) % n].p.clone().sub(p).normalize(), meio = Math.acos(a.dot(b)) / 2, d = r / Math.tan(meio);
        const c = a.clone().add(b).normalize().multiplyScalar(r / Math.sin(meio)).add(p), ini = a.multiplyScalar(d).add(p), fim = b.multiplyScalar(d).add(p);
        const q0 = Math.atan2(ini.y - c.y, ini.x - c.x); let dq = Math.atan2(fim.y - c.y, fim.x - c.x) - q0; dq = Math.atan2(Math.sin(dq), Math.cos(dq));
        const m = r > .1 ? 20 : 4; for (let k = 0; k <= m; k++) saida.push(new T.Vector2(c.x + Math.cos(q0 + dq * k / m) * r, c.y + Math.sin(q0 + dq * k / m) * r));
      });
      return s.setFromPoints(saida);
    };
    const g = new T.Group(), eixo = grupo(g); cena.add(g);
    const corpo = new T.MeshPhysicalMaterial({ color: 0x26332a, metalness: .7, roughness: .42, clearcoat: .6, clearcoatRoughness: .25, envMapIntensity: 1.2 });
    const lateral = new T.MeshStandardMaterial({ color: 0x5d6a60, metalness: 1, roughness: .26 });
    const matBorda = new T.MeshBasicMaterial({ color: 0x2f9a37, toneMapped: false });
    const bloco = (pts, dir, giro) => {
      const o = grupo(eixo), f = poligono(pts), geo = new T.ExtrudeGeometry(f, { depth: ESP, bevelEnabled: true, bevelSize: .022, bevelThickness: .03, bevelOffset: -.03, bevelSegments: 4 }); geo.translate(0, 0, -ESP / 2);
      const m = malha(geo, [corpo, lateral], 0, 0, 0, o); m.castShadow = m.receiveShadow = true;
      const volta = new T.CatmullRomCurve3(f.getPoints().slice(0, -1).map(v => new T.Vector3(v.x, v.y, ESP / 2 + .012)), true, 'catmullrom', 0); malha(new T.TubeGeometry(volta, 160, .0075, 6, true), matBorda, 0, 0, 0, o); o.userData = { dir, giro, f }; return o;
    };
    const R = 59;
    const trilha = bloco([[500, 213], [568, 340], [606, 395], [708, 577], [553, 577], [480, 687], [230, 687, R]], [-.62, -.12, .5], [.1, -.3, .05]);
    const topo = bloco([[565, 99, R], [668, 280], [606, 395], [568, 340], [500, 213]], [.05, .66, .12], [-.28, .1, -.06]);
    const direita = bloco([[668, 280], [838, 577], [708, 577], [606, 395]], [.72, .16, -.3], [.06, .34, -.05]);
    const base3 = bloco([[838, 577], [900, 687, R], [480, 687], [553, 577]], [.4, -.6, .2], [.3, .1, .04]);
    const FRENTE = ESP / 2 + .03;

    // trilhas do circuito: barras em relevo, com juntas redondas, ilhas cheias e anéis de solda
    const LINHAS = [
      [[498, 222], [540, 292]], [[488, 238], [568, 375], [568, 463], [548, 486], [375, 486], [285, 605]], [[473, 264], [520, 345]], [[590, 372], [590, 480], [562, 508], [390, 508], [360, 548], [360, 600], [320, 645], [320, 677]],
      [[612, 420], [612, 485], [572, 530], [490, 530]], [[462, 528], [405, 528], [383, 552], [383, 610], [356, 648]], [[410, 377], [425, 391], [492, 391], [513, 410]], [[385, 428], [405, 428], [418, 413], [478, 413], [500, 435]],
      [[368, 444], [442, 444]], [[425, 466], [368, 466], [300, 570]], [[446, 320], [478, 365], [522, 365]], [[429, 566], [429, 622], [383, 660], [383, 677]], [[479, 591], [430, 660], [430, 677]],
      [[655, 555], [530, 555], [515, 573], [515, 602], [462, 675]], [[638, 502], [598, 541]], [[618, 553], [638, 528], [672, 528]], [[334, 583], [300, 626]],
    ].map(l => l.map(([x, y]) => [Math.max(x, 500 - (y - 213) * .57 + 13), y]));
    const PONTOS = [[425, 466], [478, 365], [513, 410], [525, 449], [490, 530], [334, 583], [405, 607], [451, 601], [638, 502], [598, 541]], ANEIS = [[455, 444], [444, 353], [429, 553], [487, 580], [349, 657], [293, 634], [668, 555]];
    const segs = [], juntas = [], comprimento = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (const l of LINHAS) for (let i = 0; i < l.length; i++) {
      juntas.push(l[i]); if (!i) continue;
      const a = l[i - 1], b = l[i], n = Math.ceil(comprimento(a, b) / 24);
      for (let k = 0; k < n; k++) { const p = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; segs.push([p(k / n), p((k + 1) / n)]); }
    }
    const matLuz = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), aux = new T.Object3D(), cor = new T.Color(), acesas = [];
    const luzes = (geo, lista, poe) => {
      const o = new T.InstancedMesh(geo, matLuz, lista.length), d = [];
      lista.forEach((v, i) => { aux.position.set(0, 0, 0); aux.rotation.set(0, 0, 0); aux.scale.set(1, 1, 1); const [x, y] = poe(v); aux.updateMatrix(); o.setMatrixAt(i, aux.matrix); o.setColorAt(i, cor.set(VERDE)); d.push(Math.hypot(x - 640, y - 470) / 400); });
      o.frustumCulled = false; trilha.add(o); acesas.push([o, d]);
    };
    const em = (x, y) => { aux.position.set(X(x), Y(y), FRENTE); return [x, y]; };
    luzes(new T.BoxGeometry(1, .022, .024), segs, ([a, b]) => { aux.rotation.z = Math.atan2(a[1] - b[1], b[0] - a[0]); aux.scale.x = comprimento(a, b) * K; return em((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); });
    luzes(new T.CylinderGeometry(.011, .011, .024, 12).rotateX(Math.PI / 2), juntas, v => em(...v));
    luzes(new T.CylinderGeometry(.052, .052, .036, 28).rotateX(Math.PI / 2), PONTOS, v => em(...v));
    luzes(new T.TorusGeometry(.056, .015, 10, 32), ANEIS, v => em(...v));
    // brilho difuso das trilhas sobre o metal
    const halo = textura(1024, 1024, c => {
      c.translate(512, 512); c.scale(1.5, 1.5); c.translate(-470, -450); c.strokeStyle = c.fillStyle = '#4be352'; c.lineCap = c.lineJoin = 'round';
      for (const [b, w, al] of [[26, 16, .55], [9, 9, .7]]) { c.filter = `blur(${b}px)`; c.globalAlpha = al; c.lineWidth = w; for (const l of LINHAS) { c.beginPath(); l.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); } for (const [x, y] of [...PONTOS, ...ANEIS]) { c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill(); } }
    });
    const gh = new T.ShapeGeometry(trilha.userData.f), pv = gh.attributes.position, uv = gh.attributes.uv;
    for (let i = 0; i < pv.count; i++) uv.setXY(i, ((pv.getX(i) / K + 565 - 470) * 1.5 + 512) / 1024, 1 - ((430 - pv.getY(i) / K - 450) * 1.5 + 512) / 1024);
    const matHalo = new T.MeshBasicMaterial({ map: halo, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }); gh.scale(.985, .985, 1); malha(gh, matHalo, X(470) * .015, Y(450) * .015, FRENTE + .002, trilha);
    // linhas de luz nas emendas, presas às peças lisas
    const matEmenda = new T.MeshBasicMaterial({ color: 0x9dffa2, toneMapped: false });
    const emenda = (pai, pts) => pts.forEach((b, i) => { malha(new T.CylinderGeometry(.017, .017, ESP + .05, 14).rotateX(Math.PI / 2), matEmenda, X(b[0]), Y(b[1]), 0, pai); if (!i) return; const a = pts[i - 1], o = caixa(comprimento(a, b) * K, .034, ESP + .05, matEmenda, X((a[0] + b[0]) / 2), Y((a[1] + b[1]) / 2), 0, pai); o.rotation.z = Math.atan2(a[1] - b[1], b[0] - a[0]); });
    emenda(direita, [[663, 289], [606, 395], [704, 570]]); emenda(base3, [[832, 577], [553, 577], [486, 678]]);
    const pecas = [trilha, topo, direita, base3];
    marca3d = { g, mover(sep, acende, t) {
      for (const o of pecas) { const { dir, giro } = o.userData; o.position.set(dir[0] * sep, dir[1] * sep, dir[2] * sep * 1.5); o.rotation.set(giro[0] * sep, giro[1] * sep, giro[2] * sep); }
      // a luz nasce no centro do logo, corre até as bordas e depois segue pulsando
      for (const [o, d] of acesas) { for (let i = 0; i < d.length; i++) { const l = suave(acende * 1.5 - d[i], 0, .35), onda = Math.pow(.5 + .5 * Math.sin((d[i] * 1.6 - t * .32) * 6.283), 6); cor.setRGB(.02 + l * (.06 + onda * .5), .07 + l * (.6 + onda * .33), .025 + l * (.08 + onda * .5)); o.setColorAt(i, cor); } o.instanceColor.needsUpdate = true; }
      matHalo.opacity = acende * (.8 + Math.sin(t * 2) * .08); matEmenda.color.setRGB(.05 + acende * .4, .2 + acende * .8, .06 + acende * .42);
    } };
  }

  // ---------- onda de pontos ----------
  const NX = 110, NZ = 34, pos = new Float32Array(NX * NZ * 3);
  for (let i = 0, k = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { pos[k++] = (i / NX - .5) * 22; pos[k++] = 0; pos[k++] = -j * .4 + 2; }
  const gOnda = new T.BufferGeometry(); gOnda.setAttribute('position', new T.BufferAttribute(pos, 3));
  const mOnda = new T.PointsMaterial({ color: VERDE, size: .035, transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false });
  const onda = new T.Points(gOnda, mOnda); onda.position.y = -MEIA * .92; cena.add(onda);

  // ---------- poses ----------
  // x,y: posição na tela (-1 a 1); s: tamanho; rx,ry: giro; os demais afastam cada peça
  const base = { x: -.46, y: 0, s: 1, rx: .38, ry: .5, rz: 0, abre: 108, tampo: 0, tecla: 0, placa: 0, bat: 0, ssd: 0, ram: 0, fundo: 0, velha: 0, tampa: 0, dob: 0, nb: 1, pc: 0, lg: 0, sep: 0, luz: 0, onda: 1, slot: 0,
    lTela: 0, lTecla: 0, lPlaca: 0, lDob: 0, lMod: 0 };
  const P3 = {
    inicio: { slot: 1, s: .97, rx: .34, ry: .5 },
    tela: { rx: .16, ry: .62, s: .9, abre: 100, velha: 1.5, lTela: 1 },
    teclado: { rx: .72, ry: -.42, s: .98, abre: 118, tecla: .75, lTecla: 1 },
    placa: { rx: .66, ry: .5, s: .72, y: -.2, abre: 100, tampo: 1.95, tecla: 2.35, tampa: 1.95, placa: .55, fundo: -.3, bat: -.05, lPlaca: 1 },
    dobradica: { rx: .34, ry: 2.55, s: .98, x: -.46, y: -.1, abre: 74, dob: .22, tampa: .5, lDob: 1 },
    upgrade: { rx: .7, ry: -.45, s: .74, y: -.3, abre: 100, tampo: 2.5, tecla: 2.7, tampa: 2.5, ssd: .8, ram: .8, lMod: 1 },
    gamer: { nb: 0, pc: 1, rx: .12, ry: .5, s: .84, abre: 5 },
    explodido: { slot: 1, rx: .42, ry: -.55, s: .82, abre: 106, tampo: .62, tecla: .95, tampa: .62, placa: .2, fundo: -.4, bat: -.15, ssd: .2, ram: .2, y: 0, lPlaca: .5, lTecla: .4, lMod: .5 },
    logo: { slot: 1, nb: 0, lg: 1, rx: .1, ry: -.36, s: 1, sep: 0, luz: 1 },
    costas: { slot: 1, rx: .3, ry: 2.62, s: .97, abre: 82 },
    marca: { slot: 1, rx: .2, ry: -.42, s: .97, abre: 104 },
    fora: { y: 2.6, onda: 0 },
  };
  for (const k in P3) P3[k] = { ...base, ...P3[k] };

  let W = 0, H = 0, estreito = false, sujo = true, ultimo = 0, nitidez = 1;
  function medir(forcar) {
    const l = document.documentElement.clientWidth; estreito = l <= 900;
    // a altura vem do CSS: no celular é fixa, para a barra de endereço não redimensionar tudo ao rolar
    const h = tela.clientHeight; if (forcar !== true && l === W && h === H) return;
    W = l; H = h; if (!estreito) tela.style.transform = '';
    render.setPixelRatio(Math.min(devicePixelRatio, estreito ? 1.75 : 2) * nitidez); render.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix(); sujo = true;
  }
  const grau = Math.PI / 180, limitar = v => Math.min(1, Math.max(0, v));
  const suave = (t, a = 0, b = 1) => { const v = limitar((t - a) / (b - a)); return v * v * v * (v * (v * 6 - 15) + 10); };
  const ABERTAS = ['tampo', 'tecla', 'placa', 'bat', 'ssd', 'ram', 'fundo', 'velha', 'tampa', 'dob', 'lTela', 'lTecla', 'lPlaca', 'lDob', 'lMod'];

  // de um serviço ao outro: fecha as peças, gira o aparelho montado e só então abre as próximas
  function misturar(p, q, t) {
    const a = {}, fecha = 1 - suave(t, 0, .52), abre = suave(t, .48, 1), gira = suave(t, .08, .92);
    for (const k in p) a[k] = p[k] + (q[k] - p[k]) * gira;
    for (const k of ABERTAS) a[k] = p[k] * fecha + q[k] * abre;
    if (p.nb !== q.nb) { const sai = 1 - suave(t, 0, .7), entra = suave(t, .14, .9); a.nb = p.nb ? sai : entra; a.pc = p.pc ? sai : entra; }
    return a;
  }

  // Palco: um lugar da página com o seu próprio aparelho, que rola junto com ela. São as molduras e, no celular, também os serviços.
  // Serviços no computador: um só aparelho, que entra e sai com a página e muda de pose entre um trecho e outro.
  let palcos = [], passos = [], u = null, vu = 0, entrada = 0, forcaOnda = 1, limpo = false, chave = '';
  // logo: monta-se ao abrir a página; rolando, as peças se separam, a luz corre pelas trilhas e tudo volta a se encaixar
  let relogio = 0, q = null;
  function verLogo(p, dt, desvio) {
    const r = p.area(), alt = r.bottom - r.top; if (r.bottom < -alt * .3 || r.top > innerHeight * 1.2) return null;
    const alvo = limitar(p.avanco()); q = q == null || calmo ? alvo : q + (alvo - q) * (1 - Math.exp(-dt * 9)); relogio += dt;
    const chega = calmo ? 1 : suave(relogio, .1, 1.9), meio = calmo ? 0 : suave(q, .04, .42) * (1 - suave(q, .52, .94));
    const a = { ...P3.logo, sep: Math.max(1 - chega, meio * .62), luz: calmo ? 1 : Math.min(suave(relogio, .9, 2.6), 1 - .8 * suave(q, 0, .2) + .8 * suave(q, .24, .6)) };
    a.ry += calmo ? .2 : (1 - chega) * -.55 + suave(q, 0, .94) * .78; a.rx += meio * .16;
    a.x = (r.left + r.right) / W - 1; a.y = 1 - ((r.top + r.bottom) / 2 + desvio) / H * 2;
    a.s = Math.min((r.right - r.left) / 4.1, alt / 3.75) / H * 2 * MEIA * (1 - meio * .1); return a;
  }
  function verPalco(p, dt, desvio) {
    if (p.pose === 'logo') return verLogo(p, dt, desvio);
    const r = p.area(), alt = r.bottom - r.top, folga = estreito ? innerHeight * .15 : 0;
    if (r.bottom < -alt * .25 - folga || r.top > innerHeight + alt * .1 + folga) { p.t = null; return null; }
    const c = (r.top + r.bottom) / 2, t = calmo ? 1 : suave((innerHeight * 1.02 - c) / (innerHeight * .56));
    p.t = p.t == null || calmo ? t : p.t + (t - p.t) * (1 - Math.exp(-dt * 12));
    const fim = P3[p.pose], ini = { ...fim, y: 0, s: .95, abre: fim.abre - 45, ry: fim.ry - .5 }, a = {};
    for (const k of ABERTAS) ini[k] = 0;
    // a tampa abre primeiro; as peças se soltam em seguida
    const corpo = limitar(p.t * 1.25), pecas = suave(p.t, .3, 1);
    for (const k in fim) a[k] = ini[k] + (fim[k] - ini[k]) * corpo;
    for (const k of [...ABERTAS, 'y', 's']) a[k] = ini[k] + (fim[k] - ini[k]) * pecas;
    a.ry += calmo ? 0 : (.5 - c / innerHeight) * .3;
    a.x = (r.left + r.right) / W - 1; a.y = 1 - (c + desvio) / H * 2 + (fim.slot ? -.04 : a.y * .45);
    a.s *= Math.min((r.right - r.left) * (fim.slot ? 1 : .86), alt * (fim.slot ? 1.25 : .96)) / H * 2 * MEIA / 4.1;
    return a;
  }
  function verPassos(dt) {
    if (!passos.length) return null;
    const rs = passos.map(p => p.e.getBoundingClientRect()), topo = rs[0].top, base = rs[rs.length - 1].bottom;
    if (topo > H * 1.15 || base < -H * .15) { u = null; return null; }
    const meio = H / 2; let alvo = 0;
    for (let i = 1; i < rs.length; i++) { const f = Math.min(H * .46, rs[i - 1].height / 2, rs[i].height / 2); alvo += limitar((meio + f - rs[i].top) / (2 * f)); }
    const ent = calmo ? 1 : suave(1 - topo / H, .35, 1);
    if (u == null || calmo || Math.abs(alvo - u) > 1.3) { u = alvo; vu = 0; entrada = ent; }
    // mola sem balanço: acelera e freia sem trancos, mesmo com a roda do mouse
    else { const w = 11, d = u - alvo, j = (vu + w * d) * dt, e = Math.exp(-w * dt); vu = (vu - w * j) * e; u = alvo + (d + j) * e; entrada += (ent - entrada) * (1 - Math.exp(-dt * 12)); }
    const i = Math.max(0, Math.min(passos.length - 1, Math.floor(u))), n = Math.min(passos.length - 1, i + 1);
    const a = misturar(P3[passos[i].pose], P3[passos[n].pose], limitar(u - i));
    for (const k of ABERTAS) a[k] *= entrada;
    a.y += -Math.max(0, topo) / H * 2 + Math.max(0, H - base) / H * 2;
    a.s *= Math.min(W * .46, H * .92) / H * 2 * MEIA / 4.1; return a;
  }

  // aparelho lento: baixa a resolução aos poucos até a animação ficar fluida
  let soma = 0, conta = 0, antes = 0, desistiu = false;
  function vigiar(ms) {
    if (ms <= 0 || ms > 200) return;
    soma += ms; if (++conta < 45) return;
    const media = soma / conta; soma = conta = 0;
    // se baixar não ajudou (tela limitada a 30 quadros, por exemplo), volta à nitidez cheia e para de tentar
    if (antes && media > antes * .9) { nitidez = 1; desistiu = true; antes = 0; return medir(true); }
    antes = 0;
    if (!desistiu && media > 21 && nitidez > .55) { antes = media; nitidez *= .8; medir(true); }
  }

  function quadro(ms) {
    requestAnimationFrame(quadro);
    const passou = ms - ultimo, dt = Math.min(.05, passou / 1000 || .016); ultimo = ms;
    // no celular a tela 3D anda com a página e sobra um pouco em cima e embaixo, para rolagens rápidas
    const topo = estreito ? Math.max(0, Math.min(scrollY - (H - innerHeight) / 2, document.body.offsetHeight - H)) : scrollY, desvio = scrollY - topo;
    const vistos = [];
    for (const p of palcos) if (estreito || !p.e) { const a = verPalco(p, dt, desvio); if (a) vistos.push(a); }
    if (!estreito) { const a = verPassos(dt); if (a) vistos.push(a); }
    const querOnda = !estreito && vistos.length ? 1 : 0; forcaOnda = calmo ? querOnda : forcaOnda + (querOnda - forcaOnda) * (1 - Math.exp(-dt * 5));
    const nova = scrollY + '|' + vistos.length; if (calmo && !sujo && nova === chave) return; chave = nova;
    const vazio = !vistos.length && forcaOnda < .02;
    if (vazio && limpo && !sujo) return;
    if (!vazio && !limpo && !sujo) vigiar(passou);
    sujo = false; limpo = vazio;
    if (estreito) tela.style.transform = `translate3d(0,${topo}px,0)`;
    render.clear();
    if (forcaOnda > .02) desenhar(null, ms);
    for (const a of vistos) { render.clearDepth(); desenhar(a, ms); }
  }
  function desenhar(a, ms) {
    const t = calmo ? 0 : ms / 1000, bal = Math.sin(t * .9) * .025;
    onda.visible = !a;
    if (!a) {
      nb.visible = pc.visible = false; if (marca3d) marca3d.g.visible = false; mOnda.opacity = forcaOnda * .42;
      const q = gOnda.attributes.position, s = scrollY * .0016; for (let i = 0, n = 0; i < NX; i++) for (let j = 0; j < NZ; j++, n++) q.array[n * 3 + 1] = Math.sin(i * .16 + t * .5 + s) * .32 + Math.cos(j * .3 + t * .35 + i * .05) * .26; q.needsUpdate = true;
      return render.render(cena, camera);
    }
    // na troca de aparelho, o notebook sai pela lateral e o PC sobe
    for (const [g, v, dx, dy] of [[nb, a.nb, -1.5, 0], [pc, a.pc, 0, -2], ...(marca3d ? [[marca3d.g, a.lg, 0, 0]] : [])]) {
      g.visible = v > .01; g.position.set((a.x + (1 - v) * dx) * MEIA * camera.aspect, (a.y + (1 - v) * dy) * MEIA + bal, 0);
      g.scale.setScalar(a.s); g.rotation.set(a.rx, a.ry + Math.sin(t * .5) * .035, a.rz);
    }
    brilho.intensity = pc.visible ? 9 : 0; if (pc.visible) { pc.updateMatrixWorld(); pc.localToWorld(brilho.position.set(.2, .4, .4)); }
    if (a.lg) { marca3d.mover(a.sep, a.luz, t); brilho.intensity = .4 * a.luz + a.sep * 4; brilho.position.copy(marca3d.g.position).setZ(1.5); return render.render(cena, camera); }
    miolo.position.y = -.75;
    fundo.position.y = a.fundo; bateria.position.y = a.bat; pcb.position.y = a.placa; tampo.position.y = a.tampo; teclado.position.y = a.tecla;
    pcb.visible = bateria.visible = a.tampo > .004 || a.tecla > .004 || a.fundo < -.004;
    eixo.position.y = TY + .012 + a.tampa; dobras.position.y = a.dob * .9 + a.tampa * suave(a.tampa, .5, .8); eixo.rotation.x = (90 - a.abre) * grau;
    ssd.g.position.set(1.08 - a.ssd * 2.1, .075 + a.ssd + a.placa, .1 + a.ssd * .9); ram.g.position.set(1.02 - a.ram * .5, .09 + a.ram + a.placa, .1 + a.ram * .9); ssd.g.scale.setScalar(1 + a.ssd * .5); ram.g.scale.setScalar(1 + a.ram * .5);
    ssd.g.visible = ram.g.visible = a.tampo > .05;
    const vz = a.velha; velha.visible = vz > .02; velha.position.set(-vz * .25, vz * .1, vz); velha.rotation.y = -vz * .12; matVelha.opacity = costas.opacity = Math.min(1, vz * 2.2);
    matLetras.color.setScalar(.62 + a.lTecla * .38);
    fans.forEach(f => f.rotation.z = -t * 5);
    render.render(cena, camera);
  }

  // prepara todos os materiais e texturas antes de mostrar, para nada travar na primeira vez que aparece
  async function iniciar() {
    await Promise.race([document.fonts?.load('700 80px Montserrat'), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
    // a página Sobre só usa o logo: não prepara o notebook nem o desktop
    const soLogo = palcos.length > 0 && palcos.every(p => p.pose === 'logo');
    if (soLogo) montarLogo(); else mostrar(api.texto || '');
    nb.visible = pc.visible = velha.visible = !soLogo; onda.visible = true;
    try { await render.compileAsync(cena, camera); } catch {}
    render.autoClear = false;
    const tudo = soLogo ? { ...P3.logo, x: 0, y: 0, s: .4 } : { ...P3.explodido, ...P3.upgrade, velha: 1.5, pc: 1, x: 0, y: 0, s: .4 };
    render.clear(); desenhar(null, 0); desenhar(tudo, 0); sujo = true;
    requestAnimationFrame(ms => { ultimo = ms; quadro(ms); tela.classList.add('pronta'); });
  }
  const api = { texto: '', palcos(l) { palcos = l; passos = l.filter(p => p.e); }, cor(k) { if (k) aco.color.set(k).multiplyScalar(.85); }, iniciar };
  addEventListener('resize', medir); medir();
  return api;
})();
