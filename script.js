(() => {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

  // Ano do rodapé
  const currentYear = $('#currentYear');
  if (currentYear) currentYear.textContent = new Date().getFullYear();

  // Menu mobile
  const menuToggle = $('#menuToggle');
  const mobileMenu = $('#mobileMenu');

  const closeMenu = ({ restoreFocus = false } = {}) => {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute('aria-expanded', 'false');
    mobileMenu.hidden = true;
    document.body.classList.remove('nav-open');
    if (restoreFocus) menuToggle.focus();
  };

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!isOpen));
      mobileMenu.hidden = isOpen;
      document.body.classList.toggle('nav-open', !isOpen);
    });

    $$('a', mobileMenu).forEach(link => link.addEventListener('click', () => closeMenu()));

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        closeMenu({ restoreFocus: true });
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 1180) closeMenu();
    });
  }

  // Barra de progresso e botão de voltar ao topo
  const progress = $('#scrollProgress');
  const backTop = $('#backTop');
  const siteHeader = $('.site-header');

  const updateScrollUI = () => {
    const doc = document.documentElement;
    const scrollable = doc.scrollHeight - doc.clientHeight;
    const ratio = scrollable > 0 ? (doc.scrollTop / scrollable) : 0;
    if (progress) progress.style.width = `${Math.min(100, Math.max(0, ratio * 100))}%`;
    if (backTop) backTop.classList.toggle('is-visible', doc.scrollTop > 700);
    if (siteHeader) siteHeader.classList.toggle('is-scrolled', doc.scrollTop > 24);
  };

  updateScrollUI();
  window.addEventListener('scroll', updateScrollUI, { passive: true });

  // Animação de entrada respeitando prefers-reduced-motion
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const revealItems = $$('.reveal');

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach(el => el.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    revealItems.forEach(el => observer.observe(el));
  }

  // WhatsApp: preserva o número e injeta a mensagem contextual.
  $$('[data-whatsapp]').forEach(link => {
    const message = link.dataset.message;
    if (!message) return;
    const base = 'https://wa.me/5516991940396';
    link.href = `${base}?text=${encodeURIComponent(message)}`;
  });

  // Navegação ativa: ajuda o visitante a entender em que parte da narrativa está.
  const navLinks = $$('.desktop-nav a[href^="#"]');
  const navTargets = navLinks
    .map(link => ({ link, target: $(link.getAttribute('href')) }))
    .filter(item => item.target);

  if ('IntersectionObserver' in window && navTargets.length) {
    const navObserver = new IntersectionObserver((entries) => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      navTargets.forEach(item => item.link.classList.toggle('is-active', item.target === visible.target));
    }, { rootMargin: '-25% 0px -62% 0px', threshold: [0, .1, .35, .6] });

    navTargets.forEach(item => navObserver.observe(item.target));
  }

  // FAQ: mantém a leitura limpa abrindo uma resposta por vez.
  const faqDetails = $$('.faq-list details');
  faqDetails.forEach(detail => {
    detail.addEventListener('toggle', () => {
      if (!detail.open) return;
      faqDetails.forEach(other => {
        if (other !== detail) other.open = false;
      });
    });
  });

  // Links internos: compensa header sticky em navegadores onde scroll-margin não basta.
  $$('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (event) => {
      const id = link.getAttribute('href');
      if (!id || id === '#') return;
      const target = $(id);
      if (!target) return;
      event.preventDefault();
      const headerHeight = $('.site-header')?.offsetHeight || 0;
      const top = target.getBoundingClientRect().top + window.scrollY - headerHeight - 10;
      window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
      history.replaceState(null, '', id);
    });
  });
})();
