const nav = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  if (window.scrollY > 50) nav.classList.add('scrolled');
  else nav.classList.remove('scrolled');
});

// Mobile menu
document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('.menu-toggle');
  const links = document.getElementById('navLinks');
  toggle?.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  links?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => links.classList.remove('open')));
});

// Lightbox
document.addEventListener('DOMContentLoaded', () => {
  const box = document.getElementById('lightbox');
  const img = document.getElementById('lightboxImg');
  const cap = document.getElementById('lightboxCaption');
  if (!box || !img) return;
  const close = () => { box.classList.remove('open'); box.setAttribute('aria-hidden', 'true'); };
  document.querySelectorAll('[data-lightbox]').forEach(el => {
    el.addEventListener('click', () => {
      img.src = el.src;
      img.alt = el.alt;
      cap.textContent = el.closest('figure')?.querySelector('figcaption')?.textContent || '';
      box.classList.add('open');
      box.setAttribute('aria-hidden', 'false');
    });
  });
  box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('.lightbox-close')) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
});

// Contact form: GitHub Pages has no backend, so send via WhatsApp or email directly.
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('contactForm');
  const sendWhatsappBtn = document.getElementById('sendWhatsapp');
  const statusEl = document.getElementById('formStatus');
  if (!form) return;
  const siteWhatsAppNumber = '16269443531';
  const siteEmail = 'abbasniaz89@gmail.com';

  const collect = () => {
    const fd = new FormData(form);
    return Object.fromEntries(fd.entries());
  };
  const messageText = (d) => [
    `Hi, my name is ${d.name || ''}.`,
    `Shoot: ${d.service || 'Photography'}`,
    d.date ? `Date: ${d.date}` : '',
    d.location ? `Location: ${d.location}` : '',
    `Email: ${d.email || ''}`,
    d.phone ? `Phone: ${d.phone}` : '',
    '',
    d.message || ''
  ].filter(Boolean).join('\n');

  const valid = (d, needEmail) => {
    if (d.hp_field) return false; // honeypot
    if (!String(d.name || '').trim() || !String(d.message || '').trim() || (needEmail && !String(d.email || '').trim())) {
      statusEl.textContent = needEmail
        ? 'Please fill name, email, and message before sending.'
        : 'Please enter your name and message before sending via WhatsApp.';
      return false;
    }
    return true;
  };

  const openWhatsApp = (d) => {
    window.open(`https://wa.me/${siteWhatsAppNumber}?text=${encodeURIComponent(messageText(d))}`, '_blank', 'noopener');
    statusEl.textContent = 'Opening WhatsApp with your inquiry ready to send…';
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = collect();
    if (d.method === 'whatsapp') {
      if (valid(d, false)) openWhatsApp(d);
      return;
    }
    if (!valid(d, true)) return;
    const subject = encodeURIComponent(`Booking inquiry — ${d.service || 'Photography'} — ${d.name}`);
    const body = encodeURIComponent(messageText(d));
    window.location.href = `mailto:${siteEmail}?subject=${subject}&body=${body}`;
    statusEl.textContent = 'Opening your mail app with your inquiry ready to send…';
  });

  sendWhatsappBtn?.addEventListener('click', () => {
    const d = collect();
    if (valid(d, false)) openWhatsApp(d);
  });
});

// Instagram feed: relative path so it works on GitHub Pages project sites.
async function loadInstagramFromRepo() {
  const grid = document.querySelector('.gallery-grid');
  if (!grid) return;
  try {
    const resp = await fetch('data/instagram.json', { cache: 'no-cache' });
    if (!resp.ok) return;
    const json = await resp.json();
    const items = (json.items || []).filter(it => it.media_url && !String(it.id).startsWith('placeholder')).slice(0, 12);
    if (!items.length) return; // keep the signature portfolio photos
    grid.innerHTML = '';
    items.forEach(it => {
      const imgSrc = (it.media_type === 'VIDEO') ? (it.thumbnail_url || it.media_url) : it.media_url;
      const figure = document.createElement('figure');
      figure.className = 'gallery-item';
      const a = document.createElement('a');
      a.href = it.permalink || 'https://www.instagram.com/thetasveerhouse';
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      const img = document.createElement('img');
      img.src = imgSrc;
      img.loading = 'lazy';
      img.alt = (it.caption || 'The Tasveer House on Instagram').slice(0, 120);
      a.appendChild(img);
      figure.appendChild(a);
      grid.appendChild(figure);
    });
  } catch (err) {
    console.error('Failed to load Instagram JSON', err);
  }
}
document.addEventListener('DOMContentLoaded', loadInstagramFromRepo);

// Portfolio filters
document.addEventListener('DOMContentLoaded', () => {
  const buttons = document.querySelectorAll('.filter-btn');
  const items = document.querySelectorAll('.gallery-item[data-category]');
  buttons.forEach(btn => btn.addEventListener('click', () => {
    buttons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const f = btn.dataset.filter;
    items.forEach(it => { it.style.display = (f === 'all' || it.dataset.category === f) ? '' : 'none'; });
  }));
  // Package buttons pre-fill the inquiry message
  document.querySelectorAll('[data-package]').forEach(a => a.addEventListener('click', () => {
    const msg = document.getElementById('message');
    if (msg && !msg.value) msg.value = `Hi, I am interested in the ${a.dataset.package} package. `;
  }));
});
