/* Productos dados de baja que la web NO expone (2026-10, baja de Cordyceps).
 *
 * Los productos siguen PUBLICADOS y con stock en Tienda Nube a propósito: así las
 * suscripciones activas se siguen renovando. Lo que se corta es la venta desde la
 * web. Este script:
 *
 *   1. Saca de la vista toda tarjeta, ítem de menú o link que lleve a uno de esos
 *      productos o a una página dada de baja (/energia/): listados nativos,
 *      secciones propias, recomendados dentro de las internas, menús, buscador.
 *      Un link suelto dentro de un texto no se borra: se le saca el link y queda
 *      el texto. Si al ocultar una tarjeta una fila de una sola línea queda con
 *      columnas vacías, se reacomoda la grilla.
 *   2. En la ficha de uno de esos productos esconde precio, opciones, botones de
 *      compra y la barra fija, y muestra "Sold out" (antes "Agotado", Sergio 2026-10-31). El stock real no se toca.
 *
 * LA LISTA vive en el seal (snippet BL-BAJA, window.BL_BAJA), junto con el CSS
 * crítico que esconde las cards nativas antes del primer paint. Copia de
 * referencia: data/productos-baja.json. Este archivo es sólo la lógica.
 */
(function () {
  'use strict';
  var B = window.BL_BAJA;
  if (!B || !B.handles || !B.handles.length) return;

  var HANDLES = {};
  B.handles.forEach(function (h) { HANDLES[h] = 1; });
  var PAGINAS = {};
  (B.paginas || []).forEach(function (p) { PAGINAS[p.replace(/\/+$/, '')] = 1; });
  var IDS = {};
  (B.ids || []).forEach(function (id) { IDS[String(id)] = 1; });

  var HOST = /(^|\.)bloomlife\.(co|mitiendanube\.com)$/;

  function dadoDeBaja(href) {
    if (!href || href.charAt(0) === '#') return false;
    var u;
    try { u = new URL(href, location.href); } catch (e) { return false; }
    if (!HOST.test(u.hostname)) return false;
    var p = decodeURIComponent(u.pathname).toLowerCase().replace(/\/+$/, '');
    if (PAGINAS[p]) return true;
    var m = p.match(/^\/productos\/([^/]+)$/);
    return !!(m && HANDLES[m[1]]);
  }

  /* El contenedor "tarjeta" de un link: lo que hay que esconder entero. */
  var TARJETA = /(^|[-_])(card|item|slide|tile|bbc|rprod|pmc|thb)$/;
  // El carrito NO se toca: si un producto dado de baja ya está en un carrito, la línea tiene que
  // seguir viéndose para que el cliente la pueda sacar (y no pagar algo que no ve).
  var CARRITO = '.js-ajax-cart-list, .js-cart-item, .js-ajax-cart-panel, #modal-cart, .cart-table, .js-cart-table, [data-store="cart-page"]';
  function enCarrito(a) { return !!a.closest(CARRITO) || /^\/comprar(\/|$)/.test(location.pathname); }

  function conSlide(el) {
    // Dentro de un carrusel se esconde el slide entero; si no, queda una casilla vacía.
    var s = el.parentElement && el.parentElement.closest ? el.parentElement.closest('.swiper-slide') : null;
    return (s && s.contains(el) && s.querySelectorAll('a[href]').length <= el.querySelectorAll('a[href]').length + 1) ? s : el;
  }
  function tarjetaDe(a) {
    var e = a;
    for (var i = 0; i < 6 && e && e !== document.body; i++) {
      if (e.matches && e.matches('.js-item-product, .item-product, li')) return conSlide(e);
      var cls = (e.className && typeof e.className === 'string') ? e.className.split(/\s+/) : [];
      for (var j = 0; j < cls.length; j++) if (TARJETA.test(cls[j])) return conSlide(e);
      if (/^(MAIN|ARTICLE|SECTION|NAV|HEADER|FOOTER|UL|OL|TABLE|BODY)$/.test(e.tagName)) break;
      e = e.parentElement;
    }
    return null;
  }

  function enTexto(a) {
    // Un link dentro de un párrafo o de una respuesta: se deja el texto.
    return !a.querySelector('img, picture, svg') && !!a.closest('p, .bli-qa, .faq-a, .blp-body, .user-content p');
  }

  var tocados = [];
  function esconder(el) {
    if (el.getAttribute('data-bl-baja') === '1') return;
    el.setAttribute('data-bl-baja', '1');
    el.style.setProperty('display', 'none', 'important');
    if (el.parentElement) tocados.push(el.parentElement);
  }

  var grillas = [];
  function regrilla(p) {
    if (!p) return;
    if (grillas.indexOf(p) < 0) grillas.push(p);
    p.style.removeProperty('grid-template-columns');
    var cs = getComputedStyle(p);
    if (cs.display !== 'grid' && cs.display !== 'inline-grid') return;
    var cols = cs.gridTemplateColumns.split(' ').filter(Boolean).length;
    var vis = 0;
    for (var i = 0; i < p.children.length; i++) {
      if (getComputedStyle(p.children[i]).display !== 'none') vis++;
    }
    // Sólo filas de una línea: si había tantas columnas como tarjetas, se ajusta.
    if (vis > 0 && vis < cols && vis + p.querySelectorAll('[data-bl-baja="1"]').length === cols) {
      p.style.gridTemplateColumns = 'repeat(' + vis + ', minmax(0, 1fr))';
    }
  }
  function rehacerGrillas() { for (var i = 0; i < grillas.length; i++) regrilla(grillas[i]); }
  // Un slide escondido sigue contando para el carrusel: el contador decía "6 / 7" y la flecha se
  // trababa antes del final. Se saca del carrusel (no sólo se esconde) y se recalcula.
  function slideBaja(sl) {
    if (sl.getAttribute('data-bl-baja') === '1' || sl.querySelector('[data-bl-baja="1"]')) return true;
    var it = sl.querySelector('[data-product-id]');
    return !!(it && IDS[String(it.getAttribute('data-product-id'))]);
  }
  function swipers() {
    var s = document.querySelectorAll('.swiper-container, .swiper');
    for (var i = 0; i < s.length; i++) {
      var sw = s[i].swiper;
      if (!sw || !sw.slides) continue;
      try {
        // removeSlide cuenta sólo los slides reales (con loop, saca y rearma los duplicados solo)
        var fuera = [], k = 0;
        for (var j = 0; j < sw.slides.length; j++) {
          var sl = sw.slides[j];
          if (sl.classList.contains('swiper-slide-duplicate')) continue;
          if (slideBaja(sl)) fuera.push(k);
          k++;
        }
        if (!fuera.length) continue;
        if (typeof sw.removeSlide === 'function') sw.removeSlide(fuera);
        else sw.update();
      } catch (e) {}
    }
  }

  // Las cards nativas (.js-item-product) las esconde el CSS del seal antes de que corra esto, así
  // que su fila no pasaba por regrilla: quedaba un hueco al final ("We Love Gummies" 3+2, "combina
  // bien con" 2+1 en mobile). Las filas de Bootstrap son flex con wrap: centrar la última alcanza.
  function centrarFilas() {
    var it = document.querySelectorAll('.js-item-product[data-product-id], .item-product[data-product-id]');
    for (var i = 0; i < it.length; i++) {
      if (!IDS[String(it[i].getAttribute('data-product-id'))]) continue;
      var p = it[i].parentElement;
      if (!p || p.getAttribute('data-bl-centrada') || p.classList.contains('swiper-wrapper')) continue;
      var cs = getComputedStyle(p);
      if (cs.display === 'grid' || cs.display === 'inline-grid') { regrilla(p); continue; }
      if (cs.display.indexOf('flex') < 0 || cs.flexWrap !== 'wrap') continue;
      p.setAttribute('data-bl-centrada', '1');
      p.style.setProperty('justify-content', 'center', 'important');
    }
  }

  function barrer(raiz) {
    var links = (raiz || document).querySelectorAll('a[href]');
    for (var i = 0; i < links.length; i++) {
      var a = links[i];
      if (a.getAttribute('data-bl-baja') || !dadoDeBaja(a.getAttribute('href'))) continue;
      if (a.closest('[data-bl-baja="1"]') || enCarrito(a)) continue;
      // En la propia ficha dada de baja no se tocan los links a sí misma (migas, etc.).
      var t = tarjetaDe(a);
      if (t) { esconder(t); continue; }
      if (enTexto(a)) {
        var span = document.createElement('span');
        span.innerHTML = a.innerHTML;
        span.setAttribute('data-bl-baja', 'texto');
        a.parentNode.replaceChild(span, a);
        continue;
      }
      esconder(a);
    }
    // Opciones de selects/buscadores que apunten a productos dados de baja.
    var regr = tocados.splice(0);
    for (var k = 0; k < regr.length; k++) regrilla(regr[k]);
    if (regr.length) swipers();
    centrarFilas();
  }

  /* ---------- Bloqueo de compra ----------
     Aunque alguien destape un botón escondido, nada de estos productos entra al carrito desde
     la página: se frena el envío del formulario y cualquier pedido a /comprar/ hecho por el
     código de la página (fetch o XMLHttpRequest) que traiga uno de estos productos. El carrito
     en sí no se toca: si ya lo tenía, lo puede ver, cambiar la cantidad o sacar. */
  function pideBaja(datos) {
    try {
      var ids = [];
      if (datos && typeof datos.getAll === 'function') ids = datos.getAll('add_to_cart');
      else if (typeof datos === 'string') {
        var m, re = /(?:^|&)add_to_cart=(\d+)/g;
        while ((m = re.exec(datos))) ids.push(m[1]);
      }
      for (var i = 0; i < ids.length; i++) if (IDS[String(ids[i])]) return true;
    } catch (e) {}
    return false;
  }
  function aComprar(url) { try { return /\/comprar\/?(\?|$)/.test(new URL(url, location.href).pathname + '?'); } catch (e) { return false; } }
  // El tema agrega al carrito desde el clic del botón (no siempre pasa por 'submit'): se frena el clic
  // en fase de captura, antes que cualquier otro manejador.
  ['click', 'touchend', 'keydown'].forEach(function (tipo) {
    document.addEventListener(tipo, function (ev) {
      if (tipo === 'keydown' && ev.key !== 'Enter' && ev.key !== ' ') return;
      var t = ev.target && ev.target.closest ? ev.target.closest('button, input[type=submit], .js-addtocart, a') : null;
      var f = t && (t.form || t.closest('form'));
      if (f && f.querySelector('input[name="add_to_cart"]') && pideBaja(new FormData(f))) {
        ev.preventDefault(); ev.stopImmediatePropagation();
      }
    }, true);
  });
  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (f && f.tagName === 'FORM' && pideBaja(new FormData(f))) { ev.preventDefault(); ev.stopImmediatePropagation(); }
  }, true);
  if (window.fetch) {
    var fetchOrig = window.fetch;
    window.fetch = function (url, opt) {
      var u = (url && url.url) || url;
      if (opt && aComprar(u) && pideBaja(opt.body)) {
        return Promise.resolve(new Response(JSON.stringify({ success: false, errors: ['producto no disponible'] }), { status: 409, headers: { 'Content-Type': 'application/json' } }));
      }
      return fetchOrig.apply(this, arguments);
    };
  }
  var xOpen = XMLHttpRequest.prototype.open, xSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, url) { this.__blUrl = url; return xOpen.apply(this, arguments); };
  XMLHttpRequest.prototype.send = function (body) {
    if (aComprar(this.__blUrl) && pideBaja(body)) { try { this.abort(); } catch (e) {} return; }
    return xSend.apply(this, arguments);
  };

  /* ---------- Ficha de un producto dado de baja ---------- */
  function idDeFicha() {
    try { if (window.LS && LS.product && LS.product.id) return String(LS.product.id); } catch (e) {}
    var m = decodeURIComponent(location.pathname).toLowerCase().replace(/\/+$/, '').match(/^\/productos\/([^/]+)$/);
    return m && HANDLES[m[1]] ? 'handle' : null;
  }
  var esFichaBaja = false;
  function marcarFicha() {
    var id = idDeFicha();
    esFichaBaja = !!id && (id === 'handle' || !!IDS[id]);
    if (esFichaBaja) document.documentElement.classList.add('bl-baja');
  }
  function aviso() {
    if (!esFichaBaja) return;
    if (document.querySelector('.bl-agotado')) return;
    var v = document.querySelector('.bl-bb [data-view]') || document.querySelector('.bl-bb .bb');
    // Ficha nativa (sin buy box propio): el aviso va arriba del formulario, que el CSS esconde.
    var nativo = !v && document.querySelector('.js-product-container .js-product-form, .js-product-form');
    if (!v && !nativo) return;
    var ref = v ? (v.querySelector('.chips') || v.querySelector('.rating') || v.querySelector('.name')) : null;
    var d = document.createElement('div');
    d.className = 'bl-agotado';
    d.innerHTML = '<span class="bl-ag-pill">Sold out</span>' +
      '<p>Este producto no está disponible por el momento.</p>' +
      '<a href="https://www.bloomlife.co/productos/">Ver todos los productos &rarr;</a>';
    if (nativo) { nativo.parentNode.insertBefore(d, nativo); return; }
    if (ref && ref.parentNode === v) v.insertBefore(d, ref.nextSibling); else v.appendChild(d);
  }

  var CSS =
    // Con !important: el buy box de las internas resetea padding/margin de sus hijos.
    'html body .bl-agotado{display:block!important;margin:18px 0 6px!important;padding:16px 18px 18px!important;border-radius:14px!important;background:#F4F0E8!important;border:1px solid rgba(0,56,69,.14)!important;color:#003845}' +
    'html body .bl-agotado .bl-ag-pill{display:inline-block!important;padding:5px 12px!important;border-radius:999px!important;background:#003845!important;color:#fff!important;font-size:12px!important;font-weight:600;letter-spacing:.08em;text-transform:uppercase;line-height:1.2}' +
    'html body .bl-agotado p{margin:12px 0 8px!important;padding:0!important;font-size:15px!important;line-height:1.45!important;color:#003845!important}' +
    'html body .bl-agotado a{display:inline-block;font-size:14px!important;font-weight:500;color:#003845!important;text-decoration:underline;text-underline-offset:3px}';
  function estilos() {
    if (document.getElementById('bl-baja-js-css')) return;
    var s = document.createElement('style');
    s.id = 'bl-baja-js-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* Reseñas de Revie (app NubeSDK) en carruseles: cada reseña es un <button> dentro del track
   * `#revie-…-carouseltrack` y NO tiene link al producto, sólo su nombre como texto. Se esconde
   * la reseña entera si nombra un producto dado de baja (2026-12-01: una de Cordyceps en el home). */
  var NOMBRES_BAJA = /cordyceps|glory gummies|full day stack|all day (stack|mix)|glow & go|fresh flow|high performance|go strong|steady energy|glow & energy|ultimate balance combo/i;
  function resenasRevie() {
    var tracks = document.querySelectorAll('[id$="carouseltrack"]');
    for (var i = 0; i < tracks.length; i++) {
      var r = tracks[i].querySelectorAll('button');
      for (var j = 0; j < r.length; j++) {
        if (r[j].style.display !== 'none' && NOMBRES_BAJA.test(r[j].textContent || '')) r[j].style.display = 'none';
      }
    }
  }

  var pendiente = false;
  function ciclo() {
    pendiente = false;
    try { barrer(); aviso(); } catch (e) {}
    try { resenasRevie(); } catch (e) {}
  }
  function programar() {
    if (pendiente) return;
    pendiente = true;
    (window.requestAnimationFrame || setTimeout)(ciclo);
  }

  function arrancar() {
    estilos();
    marcarFicha();
    ciclo();
    // El CSS de cada sección puede llegar después: se recalculan las grillas al cargar y al cambiar el ancho.
    window.addEventListener('load', function () { rehacerGrillas(); swipers(); });
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(rehacerGrillas, 150); });
    try {
      new MutationObserver(programar).observe(document.body, { childList: true, subtree: true });
    } catch (e) {
      var n = 0, iv = setInterval(function () { ciclo(); if (++n > 40) clearInterval(iv); }, 500);
    }
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
    else arrancar();
  } catch (e) {}
})();
