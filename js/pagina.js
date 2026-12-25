/* © 2026 Nuvrix Group. Uso reservado: veja a LICENSE. */
/* Movimento da página e a troca de preço ao vivo. Sem este arquivo a página continua completa. */
(function () {
  'use strict';
  const raiz = document.documentElement, calmo = raiz.classList.contains('calmo'), g = window.gsap, ST = window.ScrollTrigger, C = window.Cena;
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ---------- copiar o e-mail: serve a quem não tem programa de e-mail aberto ---------- */
  const copiar = $('.endereco button'); let volta = 0;
  if (copiar && navigator.clipboard) { copiar.hidden = false; copiar.addEventListener('click', () => navigator.clipboard.writeText($('.endereco span').textContent).then(() => { copiar.textContent = 'Copiado'; clearTimeout(volta); volta = setTimeout(() => { copiar.textContent = 'Copiar'; }, 2400); }, () => {})); }

  const corteDe = () => parseFloat(getComputedStyle(raiz).getPropertyValue('--corte')) / 100 * innerWidth;
  const voo = () => !calmo && !raiz.classList.contains('sem-3d');

  /* ---------- topo: cor, aba atual e recolhimento durante o voo ---------- */
  const topo = $('.topo'), areas = $$('[data-topo]'), abas = $$('.topo nav a'), abertura = $('.abertura'); let marcado = false;
  const cuidarTopo = () => { marcado = false; const vh = innerHeight, corte = corteDe();
    let a = areas[0]; for (const s of areas) if (s.getBoundingClientRect().top + (s === abertura || s.id === 'servicos' ? 0 : corte * .6) <= 36) a = s;
    const r = abertura.getBoundingClientRect(), p = lim(-r.top / Math.max(1, r.height - vh)), ini = a === abertura, v = voo();
    topo.classList.toggle('claro', a.dataset.topo === 'claro' || (ini && v && p > .84)); topo.classList.toggle('solto', ini || a.id === 'contato'); topo.classList.toggle('sumido', ini && v && p > .1 && p < .84);
    let n = areas[0]; for (const s of areas) if (s.getBoundingClientRect().top <= vh * .45) n = s; for (const b of abas) b.getAttribute('href') === '#' + n.id ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); };
  addEventListener('scroll', () => { if (!marcado) { marcado = true; requestAnimationFrame(cuidarTopo); } }, { passive: true }); addEventListener('resize', cuidarTopo); cuidarTopo();

  /* ---------- projetos: fatias ---------- */
  const caixa = $('.fatias'), fat = $$('.fatias a'), largo = matchMedia('(min-width: 1000px) and (hover: hover)'); let ativa = 0, aberto = calmo;
  const arrumar = () => { if (!largo.matches) { fat.forEach((a) => a.classList.remove('ativa')); return; }
    const W = caixa.clientWidth, H = caixa.clientHeight, s = H * .106, vao = 7, n = fat.length, gr = W * .57, pq = (W - gr - vao * (n - 1)) / (n - 1); caixa.style.setProperty('--s', s + 'px'); caixa.style.setProperty('--larg', gr + s * 2 + 'px');
    let x = 0; fat.forEach((a, i) => { const l = i === ativa ? gr : pq, e = aberto ? x : W + s, d = aberto ? x + l : W + s; a.style.setProperty('--e', e + 'px'); a.style.setProperty('--d', d + 'px'); a.classList.toggle('ativa', aberto && i === ativa); x += l + vao; }); };
  const abrir = (i) => { if (i !== ativa && largo.matches) { ativa = i; arrumar(); } };
  fat.forEach((a, i) => { a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') abrir(i); }); a.addEventListener('focus', () => abrir(i)); });
  const bordas = () => { if (largo.matches) $$('.fatias picture').forEach((q) => { const i = $('img', q); q.style.backgroundImage = `url("${i.src}")`; }); }; new IntersectionObserver((v, o) => { if (v[0].isIntersecting) { o.disconnect(); bordas(); } }, { rootMargin: '600px' }).observe(caixa);
  addEventListener('resize', arrumar); largo.addEventListener('change', arrumar);
  if (!aberto) { fat.forEach((a, i) => { a.style.transitionDelay = i * .06 + 's'; }); new IntersectionObserver((v, o) => { if (v[0].isIntersecting) { o.disconnect(); aberto = true; arrumar(); setTimeout(() => fat.forEach((a) => { a.style.transitionDelay = ''; }), 1300); } }, { threshold: .3 }).observe(caixa); }
  arrumar();

  /* ---------- área da loja: o que muda no celular muda no site ---------- */
  const saida = $('.conta output'), preco = $('.produto-preco span'), foto = $('.produto-foto img'), fora = $('.fora'), chave = $('.chave'), pulso = $('.feixe i'), janela = $('.janela'); let valor = 0;
  const texto = (v) => 'R$ ' + String(v).padStart(2, '0') + ',00';
  const mandar = (f) => { if (calmo || !pulso.animate) return f(); pulso.animate([{ transform: 'translateX(-260px)', opacity: 0 }, { opacity: 1, offset: .25 }, { transform: 'translateX(620px)', opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.45,0,.4,1)' }); setTimeout(f, 300); };
  const trocar = (el, f, dy) => { if (calmo || !el.animate) return f(); el.animate([{ transform: 'none' }, { transform: `translateY(${-dy}%)` }], { duration: 130, easing: 'ease-in' }).onfinish = () => { f(); el.animate([{ transform: `translateY(${dy}%)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' }); }; };
  $$('[data-soma]').forEach((b) => b.addEventListener('click', () => { const s = +b.dataset.soma, novo = lim(valor + s, 0, 999); if (novo === valor) return; valor = novo; saida.textContent = texto(valor); mandar(() => trocar(preco, () => { preco.textContent = texto(valor); }, 110 * s)); }));
  $$('[data-foto]').forEach((b) => b.addEventListener('click', () => { if (b.getAttribute('aria-pressed') === 'true') return; $$('[data-foto]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); const n = b.dataset.foto; mandar(() => trocar(foto, () => { foto.src = `img/foto-${n}.webp`; }, 125)); }));
  const mostrar = (v) => { fora.hidden = v; if (!calmo && fora.animate) (v ? $('.produto-foto') : fora).animate([{ clipPath: 'polygon(0 0,0 0,0 100%,0 100%)' }, { clipPath: 'polygon(0 0,140% 0,100% 100%,0 100%)' }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' }); };
  chave.addEventListener('click', () => { const v = chave.getAttribute('aria-checked') !== 'true'; chave.setAttribute('aria-checked', String(v)); mandar(() => mostrar(chave.getAttribute('aria-checked') === 'true')); });

  /* ---------- movimento ---------- */
  const acender = () => { if (C) { Object.assign(C.est, { luz: [1, 1, 1, 1, 1, 1], linha: 1, feixe: 1, sobe: 1 }); C.pedir(); } };
  if (calmo || !g || !ST) { acender(); return; }
  g.registerPlugin(ST); g.defaults({ ease: 'power3.out' });
  if (C) { C.est.sobe = 1; const e = C.est, l = { ...e.luz }, pisca = (x) => x < .14 ? x * 5 : x < .3 ? .16 : x < .42 ? .85 : x < .56 ? .3 : 1, t = g.timeline({ onUpdate() { for (const k in l) e.luz[k] = l[k]; C.pedir(); } }); t.to(e, { linha: 1, duration: 1.25, ease: 'power2.inOut' }, .1).to(e, { feixe: 1, duration: 1.5 }, .55);
    [[2, .5], [0, .72], [3, .86], [1, 1], [4, 1.08], [5, 1.3]].forEach(([i, em]) => t.to(l, { [i]: 1, duration: .5, ease: pisca }, em)); }

  if (voo()) { const s = { trigger: abertura, start: 'top top', end: () => '+=' + innerHeight * .5, scrub: .4 };
    g.timeline({ scrollTrigger: s }).to('.abertura .texto > *', { xPercent: -16, y: -70, autoAlpha: 0, ease: 'power1.in', stagger: .06, duration: .7 }, 0).to('.role', { autoAlpha: 0, duration: .2 }, 0).to('.abertura .palco', { '--veu': 0, ease: 'none', duration: 1 }, 0); }

  /* serviços: cada serviço traz a sua peça; a faixa do meio trava o N no fim */
  const pecas = $$('.pecas path'), artigos = $$('.servicos article'), vem = { 0: [-520, -359], 1: [430, -297], 3: [520, 359], 4: [-430, 297], 2: [-760, -524] };
  const planta = $$('.planta path'), chega = (i, st) => (g.fromTo(pecas[i], { x: vem[i][0], y: vem[i][1], opacity: 0 }, { x: 0, y: 0, opacity: 1, ease: 'power2.out', scrollTrigger: { scrub: .5, ...st } }), g.to(planta[i], { opacity: 0, ease: 'power4.in', scrollTrigger: { scrub: .5, ...st } }));
  [0, 1, 3, 4].forEach((i, k) => { chega(i, { trigger: artigos[k], start: 'top 82%', end: 'top 34%' }); ST.create({ trigger: artigos[k], start: 'top 48%', end: 'bottom 48%', onToggle: (s) => { artigos[k].classList.toggle('vale', s.isActive); pecas[i].classList.toggle('acesa', s.isActive); } }); });
  chega(2, { trigger: '.lista', start: 'bottom 128%', end: 'bottom 100%' });

  g.fromTo('.faixas i', { xPercent: 100, y: () => -corteDe() }, { xPercent: 0, y: 0, ease: 'none', stagger: .18, scrollTrigger: { trigger: '.projetos', start: 'top 96%', end: 'top 34%', scrub: .5, invalidateOnRefresh: true } });
  g.matchMedia().add('(min-width: 1000px) and (hover: hover)', () => { let ult = 0; ST.create({ trigger: '.projetos', start: 'top top', end: 'bottom bottom', onUpdate: (s) => { const i = Math.min(fat.length - 1, Math.floor(s.progress * fat.length)); if (i !== ult) { ult = i; abrir(i); } } }); });
  g.matchMedia().add('(max-width: 999px), (hover: none)', () => { g.from('.fatias li', { x: 190, opacity: 0, duration: .9, stagger: .08, scrollTrigger: { trigger: '.fatias', start: 'top 82%', once: true } }); });

  g.timeline({ scrollTrigger: { trigger: '.mesa', start: 'top 74%', once: true } }).from('.feixe', { scaleX: 0, transformOrigin: '0 50%', duration: 1.1, ease: 'power3.inOut' }, 0).from('.celular', { x: -110, y: 76, opacity: 0, duration: 1 }, .15).from('.janela', { x: 110, y: -76, opacity: 0, duration: 1 }, .28).call(() => mandar(() => {}), null, 1.15);
  g.from('.contato .texto > *', { y: 46, opacity: 0, duration: .9, stagger: .1, scrollTrigger: { trigger: '.contato .texto', start: 'top 88%', toggleActions: 'play none none reverse' } });
  if (document.fonts) document.fonts.ready.then(() => ST.refresh());
})();
