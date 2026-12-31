/**
 * N.A.N.A Smooth Scroll-Reveal Utility
 * Mengaktifkan animasi masuk yang halus dan ringan untuk Landing Page, Privacy, dan Terms.
 * Menghormati preferensi `prefers-reduced-motion` dan aman jika halaman sempat tersembunyi.
 */
(function initNanaReveal() {
  window.NANA = window.NANA || {};

  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let observer = null;

  function revealAllImmediately() {
    document.querySelectorAll('[data-reveal]').forEach((el) => {
      el.classList.add('is-revealed');
    });
  }

  function applyDelay(el) {
    const delay = el.getAttribute('data-reveal-delay');
    if (delay !== null && delay !== '') {
      el.style.setProperty('--reveal-delay', `${Number(delay) || 0}ms`);
    }
  }

  function observeElements() {
    const elements = document.querySelectorAll('[data-reveal]:not(.is-revealed)');
    if (elements.length === 0) return;

    if (prefersReducedMotion || typeof IntersectionObserver !== 'function') {
      revealAllImmediately();
      return;
    }

    if (!observer) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-revealed');
              observer.unobserve(entry.target);
            }
          });
        },
        {
          threshold: 0.08,
          rootMargin: '0px 0px -32px 0px',
        }
      );
    }

    elements.forEach((el) => {
      applyDelay(el);
      const rect = el.getBoundingClientRect();
      const isVisibleLayout = rect.width > 0 || rect.height > 0;

      // Jika elemen sudah ada di dalam viewport (terutama hero / header), langsung animasikan
      if (isVisibleLayout && rect.top < window.innerHeight * 0.94 && rect.bottom > 0) {
        requestAnimationFrame(() => {
          el.classList.add('is-revealed');
        });
      } else {
        observer.observe(el);
      }
    });
  }

  function init() {
    if (prefersReducedMotion) {
      revealAllImmediately();
      return;
    }
    document.documentElement.classList.add('has-reveal');
    // Force reflow agar browser mengunci state awal (opacity: 0) sebelum animasi dimulai
    void document.documentElement.offsetHeight;
    requestAnimationFrame(() => {
      observeElements();
    });
  }

  // Pasang class has-reveal segera saat script dieksekusi untuk menghindari kedipan awal
  if (!prefersReducedMotion) {
    document.documentElement.classList.add('has-reveal');
  }

  window.NANA.Reveal = {
    refresh() {
      if (prefersReducedMotion) {
        revealAllImmediately();
        return;
      }
      document.documentElement.classList.add('has-reveal');
      void document.documentElement.offsetHeight;
      requestAnimationFrame(() => {
        observeElements();
      });
    },
    revealAll: revealAllImmediately,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
