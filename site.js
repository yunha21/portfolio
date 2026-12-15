const legacySections = {
  'settlement-etl': 'wooriduri.html#settlement-etl',
  'etl-logging': 'wooriduri.html#etl-logging',
  'payment-report': 'wooriduri.html#payment-report',
  'etl-verification': 'wooriduri.html#etl-verification',
  'wooriduri-service': 'wooriduri.html#architecture',
  'wooriduri-architecture': 'wooriduri.html#architecture',
  'wooriduri-contribution': 'wooriduri.html#features',
  'won-demo-title': 'won-attack.html#screens',
  'won-attack-architecture': 'won-attack.html#architecture',
  'fact-check': 'won-attack.html#fact-check',
  'saved-reports': 'won-attack.html#saved-reports',
};

function followLegacyAnchor() {
  const anchor = location.hash.slice(1);
  if (Object.hasOwn(legacySections, anchor)) {
    location.replace(new URL('./projects/' + legacySections[anchor], location.href));
  }
}

if (document.body.hasAttribute('data-home')) {
  followLegacyAnchor();
  window.addEventListener('hashchange', followLegacyAnchor);
}

// Open folded case studies when a link or the address bar targets something inside them.
function revealHashTarget() {
  const target = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
  const folded = target?.closest('details.study-extra:not([open])');
  if (folded) {
    folded.open = true;
    target.scrollIntoView();
  }
}
revealHashTarget();
window.addEventListener('hashchange', revealHashTarget);

const toc = document.querySelector('.detail-toc details');
if (toc) {
  const compact = window.matchMedia('(max-width: 760px)');
  const syncToc = () => { toc.open = !compact.matches; };
  syncToc();
  compact.addEventListener('change', syncToc);
  toc.querySelector('nav').addEventListener('click', (event) => {
    if (compact.matches && event.target.closest('a')) {
      const heading = document.querySelector(event.target.closest('a').hash + ' h2');
      // Keep keyboard focus on the content after collapsing the navigation.
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
      toc.open = false;
    }
  });
}

const scrollNav = document.querySelector('[data-scroll-nav]');
if (scrollNav) {
  const links = Array.from(scrollNav.querySelectorAll('a[href^="#"]'));
  const sections = links.map((link) => document.getElementById(link.hash.slice(1)));
  let framePending = false;

  function markCurrentSection() {
    framePending = false;
    const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
    const readingLine = Math.max(padding + 4, toc ? window.innerHeight * 0.3 : 0);
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    let current = sections.findLast((section) => section.getBoundingClientRect().top <= readingLine);

    // The final sections may share the same scroll position in a tall viewport.
    if (atBottom) {
      const destination = sections.find((section) => '#' + section.id === location.hash);
      const destinationTop = destination?.getBoundingClientRect().top;
      current = destinationTop >= padding - 4 && destinationTop < window.innerHeight
        ? destination
        : sections.at(-1);
    }

    links.forEach((link, index) => {
      if (sections[index] === current) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function scheduleSectionCheck() {
    if (!framePending) {
      framePending = true;
      requestAnimationFrame(markCurrentSection);
    }
  }

  markCurrentSection();
  window.addEventListener('scroll', scheduleSectionCheck, { passive: true });
  window.addEventListener('resize', scheduleSectionCheck);
  window.addEventListener('hashchange', scheduleSectionCheck);
  window.addEventListener('pageshow', scheduleSectionCheck);
}

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    }
  });

  document.querySelectorAll('[data-reveal]').forEach((section) => observer.observe(section));
}

const zoomLinks = document.querySelectorAll('[data-zoom]');
if (zoomLinks.length && typeof HTMLDialogElement.prototype.showModal === 'function') {
  const dialog = document.createElement('dialog');
  dialog.className = 'image-dialog';
  dialog.setAttribute('aria-labelledby', 'image-dialog-title');
  dialog.innerHTML = `
    <header>
      <h2 id="image-dialog-title">이미지 확대</h2>
      <div class="dialog-controls">
        <button class="button button-outline" type="button" aria-pressed="false">원본 크기</button>
        <button class="button button-outline" type="button" autofocus>닫기</button>
      </div>
    </header>
    <div class="image-viewer" tabindex="0" role="region" aria-label="확대 이미지 스크롤 영역"><img alt=""></div>
  `;
  document.body.append(dialog);

  const title = dialog.querySelector('h2');
  const viewer = dialog.querySelector('.image-viewer');
  const image = viewer.querySelector('img');
  const [sizeButton, closeButton] = dialog.querySelectorAll('button');
  let opener;

  function setOriginalSize(original) {
    viewer.classList.toggle('is-original', original);
    sizeButton.setAttribute('aria-pressed', String(original));
    sizeButton.textContent = original ? '화면에 맞추기' : '원본 크기';
    viewer.scrollTo(0, 0);
  }

  sizeButton.addEventListener('click', () => setOriginalSize(!viewer.classList.contains('is-original')));
  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));

  for (const link of zoomLinks) {
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const preview = link.querySelector('img');
      opener = link;
      image.src = link.href;
      image.alt = preview.alt;
      image.width = Number(preview.getAttribute('width'));
      image.height = Number(preview.getAttribute('height'));
      title.textContent = link.closest('figure').querySelector('figcaption').textContent;
      setOriginalSize(false);
      dialog.showModal();
    });
  }
}
