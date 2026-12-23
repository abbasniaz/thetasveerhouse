// The Tasveer House Print Studio
// Photos are previewed locally in the browser only. The order itself is sent
// via WhatsApp/email, where the customer attaches the original files.
(function () {
  'use strict';

  var WHATSAPP = '16269443531';
  var EMAIL = 'abbasniaz89@gmail.com';
  var MAX_PHOTOS = 50;

  var SIZES = [
    { id: '4x4', label: '4×4″ Square — $3', w: 4, h: 4, price: 3, note: 'Instagram square' },
    { id: '4x6', label: '4×6″ — $3', w: 4, h: 6, price: 3, note: 'Classic snapshot' },
    { id: '5x7', label: '5×7″ — $6', w: 5, h: 7, price: 6, note: 'Desk frame favorite' },
    { id: '8x8', label: '8×8″ Square — $10', w: 8, h: 8, price: 10, note: 'Square wall print' },
    { id: '8x10', label: '8×10″ — $12', w: 8, h: 10, price: 12, note: 'Most popular' },
    { id: '8x12', label: '8×12″ Full-frame — $15', w: 8, h: 12, price: 15, note: 'No crop for camera photos' },
    { id: '11x14', label: '11×14″ — $20', w: 11, h: 14, price: 20, note: 'Statement print' },
    { id: '12x18', label: '12×18″ Full-frame — $26', w: 12, h: 18, price: 26, note: 'Large, no crop' },
    { id: '13x19', label: '13×19″ — $30', w: 13, h: 19, price: 30, note: 'Largest studio size' }
  ];
  var FINISHES = ['Luster (semi-gloss)', 'Glossy', 'Matte'];
  var STYLES = [
    { id: 'full', label: 'Full-bleed (edge to edge)' },
    { id: 'border', label: 'White border' },
    { id: 'fit', label: 'Fit whole photo (no crop)' }
  ];

  var items = [];
  var nextId = 1;
  var orderRef = makeOrderRef();

  var $ = function (id) { return document.getElementById(id); };
  var dropzone = $('dropzone'), photoInput = $('photoInput'), photoList = $('photoList');
  var defaultSize = $('defaultSize'), defaultFinish = $('defaultFinish'), applyAllBtn = $('applyAllBtn');

  function makeOrderRef() {
    var d = new Date();
    var stamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    return 'THP-' + stamp + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  }
  function money(n) { return '$' + (Math.round(n * 100) / 100).toFixed(n % 1 ? 2 : 0); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function sizeById(id) { return SIZES.find(function (s) { return s.id === id; }) || SIZES[4]; }
  function oriented(item) {
    var s = sizeById(item.sizeId);
    if (item.width && item.height && item.width > item.height && s.w < s.h) return { w: s.h, h: s.w, price: s.price, id: s.id };
    return s;
  }
  function quality(item) {
    if (!item.width || !item.height) return { cls: 'unknown', label: 'Quality checked by Abbas', dpi: 0 };
    var s = oriented(item);
    var dpi = Math.round(Math.min(item.width / s.w, item.height / s.h) / item.zoom);
    if (dpi >= 200) return { cls: 'excellent', label: 'Excellent quality · ' + dpi + ' DPI', dpi: dpi };
    if (dpi >= 150) return { cls: 'good', label: 'Good quality · ' + dpi + ' DPI', dpi: dpi };
    if (dpi >= 100) return { cls: 'fair', label: 'Fair — may look soft at this size · ' + dpi + ' DPI', dpi: dpi };
    return { cls: 'low', label: 'Low resolution for this size · ' + dpi + ' DPI — smaller size recommended', dpi: dpi };
  }
  function totals() {
    var prints = 0, subtotal = 0;
    items.forEach(function (it) { prints += it.qty; subtotal += sizeById(it.sizeId).price * it.qty; });
    return { photos: items.length, prints: prints, subtotal: subtotal };
  }

  // ---------- defaults + saved details ----------
  SIZES.forEach(function (s) {
    var o = document.createElement('option');
    o.value = s.id; o.textContent = s.label + ' · ' + s.note;
    defaultSize.appendChild(o);
  });
  defaultSize.value = '8x10';
  try {
    var saved = JSON.parse(localStorage.getItem('tasveerPrintStudio') || '{}');
    if (saved.size) defaultSize.value = saved.size;
    if (saved.finish) defaultFinish.value = saved.finish;
    ['custName', 'custPhone', 'custEmail'].forEach(function (id) { if (saved[id]) $(id).value = saved[id]; });
  } catch (e) { /* private mode */ }
  function savePrefs() {
    try {
      localStorage.setItem('tasveerPrintStudio', JSON.stringify({
        size: defaultSize.value, finish: defaultFinish.value,
        custName: $('custName').value, custPhone: $('custPhone').value, custEmail: $('custEmail').value
      }));
    } catch (e) { /* ignore */ }
  }
  ['custName', 'custPhone', 'custEmail'].forEach(function (id) { $(id).addEventListener('input', savePrefs); });
  defaultSize.addEventListener('change', savePrefs);
  defaultFinish.addEventListener('change', savePrefs);
  $('needDate').min = new Date().toISOString().slice(0, 10);

  // ---------- mobile menu ----------
  var toggle = document.querySelector('.menu-toggle'), links = $('navLinks');
  toggle.addEventListener('click', function () {
    var open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  links.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { links.classList.remove('open'); }); });

  // ---------- adding photos ----------
  function setStatus(msg) { $('orderStatus').textContent = msg || ''; }
  function addItem(fileName, url, isSample) {
    var item = {
      id: nextId++, fileName: fileName, url: url, width: 0, height: 0, sample: !!isSample,
      sizeId: defaultSize.value, finish: defaultFinish.value, style: 'full',
      enhance: 'Free color check by Abbas', frame: 'No frame',
      qty: 1, zoom: 1, posX: 50, posY: 50
    };
    items.push(item);
    var img = new Image();
    img.onload = function () { item.width = img.naturalWidth; item.height = img.naturalHeight; render(); };
    img.onerror = function () { render(); };
    img.src = url;
    render();
    return item;
  }
  function addFiles(fileList) {
    var files = Array.from(fileList || []).filter(function (f) { return f.type.indexOf('image/') === 0 || /\.(heic|heif)$/i.test(f.name); });
    if (!files.length) { setStatus('Please choose photo files.'); return; }
    if (items.length + files.length > MAX_PHOTOS) {
      setStatus('You can add up to ' + MAX_PHOTOS + ' photos per order. For bigger orders, message Abbas on WhatsApp.');
      files = files.slice(0, MAX_PHOTOS - items.length);
    } else setStatus('');
    files.forEach(function (f) { addItem(f.name, URL.createObjectURL(f), false); });
    $('photoListHead').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  dropzone.addEventListener('click', function (e) { if (e.target.id !== 'sampleBtn') photoInput.click(); });
  dropzone.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); photoInput.click(); } });
  photoInput.addEventListener('change', function () { addFiles(photoInput.files); photoInput.value = ''; });
  ['dragenter', 'dragover'].forEach(function (ev) { dropzone.addEventListener(ev, function (e) { e.preventDefault(); dropzone.classList.add('drag'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { dropzone.addEventListener(ev, function (e) { e.preventDefault(); dropzone.classList.remove('drag'); }); });
  dropzone.addEventListener('drop', function (e) { addFiles(e.dataTransfer.files); });
  $('sampleBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    addItem('sample-photo.jpg', 'photo1.jpeg', true);
    setStatus('Sample photo added — try changing size, paper and crop. Remove it before a real order.');
  });
  $('clearAllBtn').addEventListener('click', function () {
    items.forEach(revokeIfUnused); items = []; render();
  });
  function revokeIfUnused(item) {
    if (item.url.indexOf('blob:') === 0 && !items.some(function (i) { return i !== item && i.url === item.url; })) {
      try { URL.revokeObjectURL(item.url); } catch (e) { /* ignore */ }
    }
  }
  applyAllBtn.addEventListener('click', function () {
    items.forEach(function (it) { it.sizeId = defaultSize.value; it.finish = defaultFinish.value; });
    render();
    setStatus('Applied ' + sizeById(defaultSize.value).label.split(' — ')[0] + ' · ' + defaultFinish.value + ' to all photos.');
  });

  // ---------- rendering ----------
  function options(list, current, labelFn) {
    return list.map(function (v) {
      var value = typeof v === 'string' ? v : v.id;
      var label = labelFn ? labelFn(v) : value;
      return '<option value="' + esc(value) + '"' + (value === current ? ' selected' : '') + '>' + esc(label) + '</option>';
    }).join('');
  }
  function render() {
    $('photoListHead').hidden = !items.length;
    applyAllBtn.disabled = !items.length;
    photoList.innerHTML = items.map(function (item, idx) {
      var s = oriented(item), q = quality(item);
      var previewCls = 'preview' + (item.style === 'fit' ? ' fit' : '') + (item.style === 'border' ? ' border-style' : '');
      var dims = item.width ? item.width + '×' + item.height + ' px' : 'Preview may not show for this file type — Abbas will check the original';
      return '<article class="photo-card" data-id="' + item.id + '">' +
        '<div class="preview-wrap">' +
          '<div class="' + previewCls + '" data-preview style="aspect-ratio:' + s.w + '/' + s.h + '" title="Drag to reposition">' +
            '<img src="' + esc(item.url) + '" alt="Print preview for ' + esc(item.fileName) + '" style="object-position:' + item.posX + '% ' + item.posY + '%;transform:scale(' + item.zoom + ')">' +
          '</div>' +
          '<div class="quality ' + q.cls + '">' + esc(q.label) + '</div>' +
          '<div class="crop-controls"><label>Zoom <input type="range" min="100" max="220" value="' + Math.round(item.zoom * 100) + '" data-field="zoom" aria-label="Zoom crop"></label>' +
          '<span>Drag the photo to reposition the crop.</span></div>' +
        '</div>' +
        '<div class="photo-meta">' +
          '<div class="photo-title"><div><h3>Photo ' + (idx + 1) + ' · ' + esc(item.fileName) + '</h3><small>' + esc(dims) + (item.sample ? ' · sample' : '') + '</small></div>' +
          '<div class="photo-actions"><button type="button" class="icon-btn" data-action="duplicate">Duplicate</button>' +
          '<button type="button" class="icon-btn remove" data-action="remove">Remove</button></div></div>' +
          '<div class="option-grid">' +
            '<label>Print size<select data-field="sizeId">' + options(SIZES, item.sizeId, function (x) { return x.label + ' · ' + x.note; }) + '</select></label>' +
            '<label>Paper finish<select data-field="finish">' + options(FINISHES, item.finish) + '</select></label>' +
            '<label>Border / crop style<select data-field="style">' + options(STYLES, item.style, function (x) { return x.label; }) + '</select></label>' +
            '<label>Color<select data-field="enhance">' + options(['Free color check by Abbas', 'Print exactly as sent'], item.enhance) + '</select></label>' +
            '<label>Framing<select data-field="frame">' + options(['No frame', 'Add a frame — quote on WhatsApp'], item.frame) + '</select></label>' +
            '<div><label>Quantity</label><div class="qty-row"><button type="button" class="qty-btn" data-action="minus" aria-label="One less">−</button>' +
            '<span class="qty-value">' + item.qty + '</span><button type="button" class="qty-btn" data-action="plus" aria-label="One more">+</button></div></div>' +
          '</div>' +
          '<div class="line-total"><span>' + item.qty + ' × ' + esc(s.w + '×' + s.h + '″') + ' · ' + esc(item.finish) + '</span><strong>' + money(sizeById(item.sizeId).price * item.qty) + '</strong></div>' +
        '</div></article>';
    }).join('');
    renderSummary();
  }
  function fulfillment() {
    var el = document.querySelector('input[name=fulfillment]:checked');
    return el ? el.value : 'Local pickup (Rosemont / Chicago area)';
  }
  function renderSummary() {
    var t = totals(), ship = fulfillment() === 'Shipping';
    $('summaryEmpty').hidden = !!items.length;
    $('summaryBody').hidden = !items.length;
    $('summaryLines').innerHTML = items.map(function (item, idx) {
      var s = oriented(item);
      return '<li><span>Photo ' + (idx + 1) + ' — ' + item.qty + ' × ' + s.w + '×' + s.h + '″ ' + esc(item.finish.split(' ')[0]) + '</span><strong>' + money(sizeById(item.sizeId).price * item.qty) + '</strong></li>';
    }).join('');
    $('subtotalEl').textContent = money(t.subtotal);
    $('fulfillmentEl').textContent = ship ? 'Shipping' : 'Local pickup';
    $('fulfillmentCostEl').textContent = ship ? 'Confirmed before payment' : 'Free';
    $('totalEl').textContent = money(t.subtotal) + (ship ? ' + shipping' : '');
    var bar = $('mobileBar');
    bar.hidden = !items.length;
    $('mobileTotal').textContent = money(t.subtotal);
    $('mobileCount').textContent = t.prints + (t.prints === 1 ? ' print' : ' prints') + ' · ' + t.photos + (t.photos === 1 ? ' photo' : ' photos');
  }
  document.querySelectorAll('input[name=fulfillment]').forEach(function (r) { r.addEventListener('change', renderSummary); });

  function itemFromEvent(e) {
    var card = e.target.closest('.photo-card');
    if (!card) return null;
    return items.find(function (i) { return i.id === Number(card.dataset.id); }) || null;
  }
  photoList.addEventListener('change', function (e) {
    var item = itemFromEvent(e), field = e.target.dataset.field;
    if (!item || !field) return;
    item[field] = e.target.value;
    render();
  });
  photoList.addEventListener('input', function (e) {
    var item = itemFromEvent(e);
    if (!item || e.target.dataset.field !== 'zoom') return;
    item.zoom = Number(e.target.value) / 100;
    var img = e.target.closest('.photo-card').querySelector('.preview img');
    if (img) img.style.transform = 'scale(' + item.zoom + ')';
  });
  photoList.addEventListener('change', function (e) {
    if (e.target.dataset.field === 'zoom') render(); // refresh quality badge after zoom
  });
  photoList.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-action]');
    if (!btn) return;
    var item = itemFromEvent(e);
    if (!item) return;
    var action = btn.dataset.action;
    if (action === 'plus') item.qty = Math.min(99, item.qty + 1);
    if (action === 'minus') item.qty = Math.max(1, item.qty - 1);
    if (action === 'remove') { revokeIfUnused(item); items = items.filter(function (i) { return i !== item; }); }
    if (action === 'duplicate') {
      var copy = Object.assign({}, item, { id: nextId++ });
      items.splice(items.indexOf(item) + 1, 0, copy);
      setStatus('Duplicated — now change its size to order the same photo in two sizes.');
    }
    render();
  });

  // Drag to reposition crop
  var drag = null;
  photoList.addEventListener('pointerdown', function (e) {
    var preview = e.target.closest('[data-preview]');
    if (!preview) return;
    var item = itemFromEvent(e);
    if (!item) return;
    drag = { item: item, x: e.clientX, y: e.clientY, posX: item.posX, posY: item.posY, w: preview.clientWidth, h: preview.clientHeight, img: preview.querySelector('img') };
    preview.setPointerCapture(e.pointerId);
  });
  photoList.addEventListener('pointermove', function (e) {
    if (!drag) return;
    drag.item.posX = Math.max(0, Math.min(100, drag.posX - (e.clientX - drag.x) / drag.w * 100));
    drag.item.posY = Math.max(0, Math.min(100, drag.posY - (e.clientY - drag.y) / drag.h * 100));
    if (drag.img) drag.img.style.objectPosition = drag.item.posX + '% ' + drag.item.posY + '%';
  });
  ['pointerup', 'pointercancel'].forEach(function (ev) { photoList.addEventListener(ev, function () { drag = null; }); });

  // ---------- order message ----------
  function styleLabel(id) { var s = STYLES.find(function (x) { return x.id === id; }); return s ? s.label : id; }
  function buildMessage() {
    var t = totals();
    var lines = [
      'Hi Abbas! I would like to order prints from The Tasveer House Print Studio.',
      'Order ref: ' + orderRef,
      '',
      'Name: ' + $('custName').value.trim(),
      'WhatsApp: ' + $('custPhone').value.trim()
    ];
    if ($('custEmail').value.trim()) lines.push('Email: ' + $('custEmail').value.trim());
    lines.push('Fulfillment: ' + fulfillment());
    if ($('needDate').value) lines.push('Needed by: ' + $('needDate').value);
    if ($('rushCheck').checked) lines.push('RUSH ORDER — please share fastest ready time.');
    lines.push('', 'PRINTS (' + t.prints + ' prints from ' + t.photos + ' photos):');
    items.forEach(function (item, idx) {
      var s = oriented(item), q = quality(item);
      lines.push(
        (idx + 1) + '. ' + item.fileName + (item.sample ? ' (SAMPLE — please ignore/remove)' : ''),
        '   ' + item.qty + ' × ' + s.w + '×' + s.h + ' inch · ' + item.finish + ' · ' + styleLabel(item.style),
        '   Crop: zoom ' + Math.round(item.zoom * 100) + '%, position ' + Math.round(item.posX) + '% across / ' + Math.round(item.posY) + '% down',
        '   Color: ' + item.enhance + ' · Frame: ' + item.frame,
        '   Quality: ' + q.label + (item.width ? ' (' + item.width + '×' + item.height + ' px)' : ''),
        '   Line total: ' + money(sizeById(item.sizeId).price * item.qty)
      );
    });
    lines.push('', 'Estimated prints subtotal: ' + money(t.subtotal) + (fulfillment() === 'Shipping' ? ' + shipping (to confirm)' : ' · local pickup free'));
    if ($('orderNotes').value.trim()) lines.push('', 'Notes: ' + $('orderNotes').value.trim());
    lines.push('', 'I will attach my original photos in this chat now (as Document for full quality). Please confirm ready time, final total and payment. Thank you!');
    return lines.join('\n');
  }
  function validate() {
    if (!items.length) { setStatus('Add at least one photo first.'); dropzone.scrollIntoView({ behavior: 'smooth' }); return false; }
    if (!$('custName').value.trim() || !$('custPhone').value.trim()) {
      setStatus('Please add your name and WhatsApp number so Abbas can confirm your order.');
      $('detailsCard').scrollIntoView({ behavior: 'smooth' });
      return false;
    }
    setStatus('');
    return true;
  }
  function sendWhatsApp() {
    if (!validate()) return;
    savePrefs();
    window.open('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(buildMessage()), '_blank', 'noopener');
    setStatus('Opening WhatsApp with order ' + orderRef + ' ready — press send there, then attach your original photos.');
  }
  $('sendWhatsAppBtn').addEventListener('click', sendWhatsApp);
  $('mobileSendBtn').addEventListener('click', sendWhatsApp);
  $('emailOrderBtn').addEventListener('click', function () {
    if (!validate()) return;
    savePrefs();
    window.location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Print order ' + orderRef + ' — The Tasveer House') + '&body=' + encodeURIComponent(buildMessage());
    setStatus('Opening your mail app — please attach your original photos to that email.');
  });
  $('copyOrderBtn').addEventListener('click', function () {
    if (!validate()) return;
    var text = buildMessage();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { setStatus('Order summary copied.'); }, function () { setStatus('Copy failed — use WhatsApp or Email instead.'); });
    } else setStatus('Copy is not available here — use WhatsApp or Email instead.');
  });

  render();
})();
