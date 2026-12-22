// Menu, mensagem de sintomas e ligação da rolagem com a cena 3D. O conteúdo já vem pronto no HTML.
{
  const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];

  // corredor de racks desfocado ao fundo da moldura
  function racks(c) {
    const r = c.getBoundingClientRect(), l = c.width = r.width, a = c.height = r.height, x = c.getContext('2d');
    if (!l || !a) return;
    const g = x.createRadialGradient(l * .5, a * .42, 0, l * .5, a * .42, l * .7); g.addColorStop(0, '#1f5923'); g.addColorStop(.35, '#122d14'); g.addColorStop(1, '#040804'); x.fillStyle = g; x.fillRect(0, 0, l, a);
    x.filter = 'blur(3px)'; const vx = l * .5, vy = a * .42;
    for (const lado of [-1, 1]) for (let i = 9; i >= 0; i--) {
      const z = 1 + i * .75, z2 = z + .62, xa = vx + lado * l * .72 / z, xb = vx + lado * l * .72 / z2, h = a * .8;
      x.fillStyle = `rgb(${3 + i},${13 + i * 5},${5 + i * 1.6})`; x.beginPath(); x.moveTo(xa, vy - h / z); x.lineTo(xb, vy - h / z2); x.lineTo(xb, vy + h / z2); x.lineTo(xa, vy + h / z); x.fill();
      for (let k = 0; k < 26; k++) for (let q = 0; q < 3; q++) { if (Math.random() < .45) continue; const zz = z + .1 + q * .18, px = vx + lado * l * .72 / zz, py = vy + (k / 13 - 1) * h * .92 / zz; x.fillStyle = `rgba(75,227,82,${.2 + Math.random() * .75})`; x.fillRect(px, py, 8 / zz, 4 / zz + .6); }
    }
    x.filter = 'none'; const s = x.createLinearGradient(0, a * .5, 0, a); s.addColorStop(0, 'transparent'); s.addColorStop(1, '#040804'); x.fillStyle = s; x.fillRect(0, 0, l, a);
  }

  // onde o 3D aparece: nas molduras e, nos serviços, ao lado do texto (no celular, acima dele)
  const palcos = $$('[data-pose]').map(e => {
    const pose = e.dataset.pose, vaga = $('[data-vaga]', e), texto = $('.conteudo', e);
    if (vaga) return { pose, area: () => vaga.getBoundingClientRect() };
    if (e.matches('.passo')) return { pose, e, area: () => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: texto.getBoundingClientRect().top }; } };
  }).filter(Boolean);

  // menu
  const btMarcas = $('.marcas-menu button'), btMenu = $('.abre-menu'), menu = $('#menu');
  const expandir = (b, v) => b.setAttribute('aria-expanded', v);
  function fechar() { expandir(btMarcas, false); expandir(btMenu, false); menu.classList.remove('aberto'); }
  btMarcas.onclick = () => expandir(btMarcas, btMarcas.getAttribute('aria-expanded') !== 'true');
  btMenu.onclick = () => expandir(btMenu, menu.classList.toggle('aberto'));
  addEventListener('keydown', e => e.key === 'Escape' && fechar());
  addEventListener('pageshow', fechar);
  document.addEventListener('click', e => { if (!e.target.closest('.topo')) fechar(); });

  // sintomas -> mensagem pronta
  const enviar = $('#enviar-sintomas'), [zap, ola] = enviar.href.split('?text=');
  $('.sintomas').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
    const s = $$('.sintomas [aria-pressed=true]').map(x => x.textContent.replace(/^./, c => c.toLowerCase()));
    enviar.href = zap + '?text=' + ola + (s.length ? encodeURIComponent(' O que está acontecendo: ' + s.join(', ') + '.') : '');
  };

  const fundos = () => $$('.moldura canvas').forEach(racks);
  // só quando a largura muda: no celular, a barra de endereço dispara "resize" durante a rolagem
  let largura = innerWidth; addEventListener('resize', () => { if (innerWidth !== largura) { largura = innerWidth; fundos(); } }); fundos();
  if (Cena) { Cena.texto = document.body.dataset.marca || ''; Cena.cor(document.body.dataset.cor); Cena.palcos(palcos); Cena.iniciar(); }
}
