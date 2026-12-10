// 프로젝트 상세 화면 — 목차 · 지금 위치 · 휴대폰 서랍 · 그림 크게 보기 · 전환 버튼
// 프로젝트 위치(id)와 "이력서에서 보기"는 HTML에 직접 쓴다. 여기서 만드는 것은 목차뿐이다.
(function () {
  'use strict';

  function buildToc() {
    const groups = [...document.querySelectorAll('.co')].map((co) => {
      const items = [...co.querySelectorAll('.proj')].map((p) =>
        `<a href="#${p.id}" data-target="${p.id}">${p.dataset.toc}</a>`).join('');
      return `<p class="grp">${co.dataset.toc}</p>${items}`;
    }).join('');
    document.querySelectorAll('.toc').forEach((nav) => { nav.innerHTML = groups; });
  }

  function markCurrent(id) {
    document.querySelectorAll('.toc a').forEach((a) => {
      if (a.dataset.target === id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    const cur = document.querySelector('.mcur');
    const proj = document.getElementById(id);
    if (cur && proj) cur.textContent = proj.dataset.toc;
  }

  function watchPosition() {
    const projs = [...document.querySelectorAll('.proj')];
    if (!projs.length) return;
    markCurrent(projs[0].id);
    if (!('IntersectionObserver' in window)) return;
    const seen = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e) => markCurrent(e.target.id));
    }, { rootMargin: '-15% 0px -75% 0px', threshold: 0 });
    projs.forEach((p) => seen.observe(p));
  }

  // <dialog>를 열고 닫는다 — 뒤 화면 스크롤 잠금, 바깥 누르면 닫기, 닫으면 연 버튼으로 초점 복귀.
  // close 이벤트는 늦게 오므로, 닫은 뒤 할 일(then)이 있으면 초점 복귀 대신 그것을 한다.
  // 초점 복귀는 preventScroll — 진행 중인 스크롤을 끊지 않게 한다.
  function modal(dialog) {
    let opener = null;
    let then = null;
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    dialog.querySelectorAll('.x').forEach((b) => b.addEventListener('click', () => dialog.close()));
    dialog.addEventListener('close', () => {
      document.documentElement.style.overflow = '';
      const next = then;
      then = null;
      if (next) next();
      else if (opener) opener.focus({ preventScroll: true });
    });
    return {
      open(from) {
        opener = from;
        then = null;
        document.documentElement.style.overflow = 'hidden';
        dialog.showModal();
      },
      closeThen(fn) {
        then = fn;
        dialog.close();
      },
    };
  }

  // 프로젝트로 이동 — 주소에 #위치를 남기고, 초점도 그 프로젝트로 옮겨 다음 Tab이 거기서 이어지게 한다
  function goTo(id) {
    const target = document.getElementById(id);
    if (!target) return;
    history.pushState(null, '', `#${id}`);
    target.scrollIntoView({ block: 'start' });
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }

  function setupDrawer() {
    const drawer = document.getElementById('drawer');
    const button = document.querySelector('.mbtn');
    if (!drawer || !button) return;
    const dlg = modal(drawer);
    button.addEventListener('click', () => dlg.open(button));
    drawer.addEventListener('click', (e) => {
      const link = e.target.closest('a[href^="#"]');
      if (!link) return;
      e.preventDefault();
      dlg.closeThen(() => goTo(link.getAttribute('href').slice(1)));
    });
  }

  function setupLightbox() {
    const box = document.getElementById('lightbox');
    if (!box) return;
    const body = box.querySelector('.lb-body');
    const cap = box.querySelector('.lb-cap');
    const dlg = modal(box);
    document.querySelectorAll('.zoom').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fig = btn.closest('figure');
        body.replaceChildren(btn.firstElementChild.cloneNode(true));
        cap.textContent = fig.querySelector('figcaption')?.textContent || '';
        dlg.open(btn);
      });
    });
  }

  // 그림 넘기기 — 이전 · 다음 · 점, 끝에서 처음으로 돌아감. 칸 안에 초점이 있으면 ← → 키로도 넘긴다
  function setupSliders() {
    document.querySelectorAll('.slider').forEach((slider) => {
      const slides = [...slider.querySelectorAll('.slide')];
      const dots = [...slider.querySelectorAll('.sl-dot')];
      const count = slider.querySelector('.sl-count');
      let cur = 0;
      function show(i) {
        cur = (i + slides.length) % slides.length;
        slides.forEach((s, k) => {
          s.classList.toggle('is-active', k === cur);
          if (k === cur) s.removeAttribute('aria-hidden'); else s.setAttribute('aria-hidden', 'true');
        });
        dots.forEach((d, k) => d.setAttribute('aria-current', String(k === cur)));
        if (count) count.textContent = `${cur + 1} / ${slides.length}`;
      }
      slider.querySelector('.sl-btn.prev').addEventListener('click', () => show(cur - 1));
      slider.querySelector('.sl-btn.next').addEventListener('click', () => show(cur + 1));
      dots.forEach((d, k) => d.addEventListener('click', () => show(k)));
      slider.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); show(cur + 1); }
      });
    });
  }

  // 전환 버튼 — 휴대폰에서는 첫 누름에 이름을 펼치고 두 번째 누름에 이동(이력서 화면과 같은 동작)
  function setupFab() {
    const fab = document.querySelector('.page-fab');
    if (!fab) return;
    fab.addEventListener('click', (e) => {
      if (!fab.classList.contains('expanded')) { e.preventDefault(); fab.classList.add('expanded'); }
    });
    document.addEventListener('click', (e) => {
      if (fab.classList.contains('expanded') && !fab.contains(e.target)) fab.classList.remove('expanded');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && fab.classList.contains('expanded')) { fab.classList.remove('expanded'); fab.blur(); }
    });
  }

  buildToc();
  watchPosition();
  setupDrawer();
  setupLightbox();
  setupSliders();
  setupFab();
})();
