/* VARIANTE SEED del menú — SOLO PARA COMPARAR. No está pinneada en el seal.
 *
 * Misma plomería que js/menu-nav.js (guard invertido, guard por geometría, los
 * 4 JSON de raw.githubusercontent, resolver del propio currentScript.src,
 * drawer propio). Lo único que cambia es el RENDER del panel.
 *
 * QUÉ CAMBIA Y POR QUÉ
 * La versión viva usa 3 columnas simultáneas al estilo Dirtea. Con 8 productos
 * reales eso obliga a rellenar: la columna "Por objetivo" son los mismos 8
 * recortados otra vez, que es justo el pecado del menú nativo que salimos a
 * arreglar.
 *
 * Seed lista 7 productos en UNA columna angosta, con miniatura grande, y mete la
 * profundidad como secciones secundarias bajo labels chicos. Nuestro catálogo
 * tiene ese tamaño, no el de Dirtea. Y usa el inventario de fotos que tenemos:
 * packshots, sin personas.
 *
 * Lo único que Seed puede tirar y nosotros no es el eje de beneficio: sus
 * nombres YA son el beneficio ("Sleep + Restore"), los nuestros son ingredientes
 * ("Reishi"). Así que el eje se queda, pero como lista secundaria de texto — que
 * es un patrón de Seed mismo (su bloque "REFERENCE").
 *
 * Los combos van donde Seed pone su "Daily Essentials Duo" con el pill de
 * "Save 25%": en la misma lista que los simples, con badge. Mejor que una
 * columna aparte, porque pone el combo AL LADO del single, que es donde la
 * comparación pasa de verdad.
 */
(function () {
  'use strict';

  var ID = 'bls-menu';
  var ID_DRAWER = 'bls-drawer';
  var COL_NATIVA = '.js-desktop-nav-col';
  var UL_NATIVO = '.js-nav-desktop-list';
  var HEADER = '.js-head-main';
  var FILA = '.js-head-logo-row';
  var BURGER_NATIVO = '.js-head-logo-row .js-utility-col.col-utility';
  var MODAL_NATIVO = '#nav-hamburger';

  var RAW = 'https://raw.githubusercontent.com/BloomLifeArg/bloomlife-static/main/data/';
  var self = document.currentScript;
  function resolver(rel) { try { return new URL(rel, self.src).href; } catch (e) { return null; } }

  var TIMEOUT_MS = 3000;
  var DESKTOP_MIN = 768;
  /* NIVEL 1 de la variante: CUATRO entradas, no tres.
     Al renderizar la primera versión apareció el límite real del modelo Seed: su
     panel angosto entra porque muestran 7 productos y NADA más. Nosotros queríamos
     5 adaptógenos + 3 combos + 5 objetivos + la promo de suscripción: pedía 840px
     contra los 630 de 70vh. Un dropdown de desktop que scrollea es mala UX — el
     mouse se va del panel y se cierra.

     La salida no es recortar: es dividir. Un panel por familia, que es justo lo
     que hace Seed (Shop / Science / Learn, tres paneles). Y de paso resuelve algo
     que ninguna columna resolvía: los combos son el 76% del catálogo y dejan de
     estar subordinados.

     Ojo: "Adaptógenos" y "Combos" NO son dos recortes del mismo catálogo —son
     conjuntos disjuntos—, así que esto no repite el pecado del menú nativo, donde
     los tres ejes eran los mismos 34 productos tres veces.

     La suscripción sale del panel: ya es una entrada del nivel 1, y Seed no mete
     bloques de promo adentro de sus paneles. */
  /* "Tienda" y no "Adaptógenos": decisión de Sergio, y tiene razón — a alguien que
     llega de Instagram sin saber qué es un adaptógeno, "Tienda" le habla y
     "Adaptógenos" no.
     El costo es un agujero lógico: con "Tienda" y "Combos" como pares, se puede
     leer que los combos NO están en la tienda. Se tapa con el label "Los
     adaptógenos" arriba de la lista, así el panel se lee como UNA SECCIÓN de la
     tienda y no como la tienda entera. Es el mismo patrón de labels de Seed. */
  var NIVEL1 = [
    { texto: 'Shop', panel: 'shop' },
    { texto: 'Combos', panel: 'combos' },
    { texto: 'Beneficios', panel: 'beneficios' },
    // finder guiado: la puerta para quien entra sin saber qué elegir (2026-09-13)
    { texto: '¿Cuál es para vos?', href: 'https://www.bloomlife.co/que-suplemento-es-para-vos/' },
    { texto: 'Suscripción mensual', href: 'https://www.bloomlife.co/suscripciones/' },
    { texto: 'Blog', panel: 'blog' }
  ];

  /* Los dos únicos productos que existen en cápsulas. Handles verificados por API.
     La bajada sale de menu-nav.json (columnas.adaptogenos.bajadas_caps), igual que
     las de gummies: ese JSON se lee de raw/main, así que el copy se cambia SIN
     publicar en TN. La de acá es solo el fallback si el JSON no trae la clave. */
  var CAPS = [
    { k: 'caps-melena', href: 'https://www.bloomlife.co/productos/melena-de-leon-claridad-mental-capsulas/',
      bajada: 'El mismo foco, en cápsulas.' },
    { k: 'caps-ashwagandha', href: 'https://www.bloomlife.co/productos/ashwagandha-equilibrio-hormonal-capsulas/',
      bajada: 'La misma calma, en cápsulas.' }
  ];

  var HREFS = {
    melena: 'https://www.bloomlife.co/productos/melena-de-leon-claridad-mental-gummies/',
    ashwagandha: 'https://www.bloomlife.co/productos/ashwagandha-equilibrio-hormonal-gummies/',
    reishi: 'https://www.bloomlife.co/productos/reishi-descanso-profundo-gummies-kjqoe/',
    tremella: 'https://www.bloomlife.co/productos/tremella-hongo-de-la-belleza-gummies-1n9ff/'
  };
  var ORDEN = ['melena', 'ashwagandha', 'reishi', 'tremella'];  // baja de un adaptógeno (2026-10)

  var datos = null;
  var abierta = null; /* índice del panel abierto, o null */

  /* CIERRE DEMORADO + GRACIA POR SCROLL.
     El tema COMPRIME el header al scrollear (clase .compress): el alto pasa de
     128 a 115 y el borde inferior de 128 a 87, porque la adbar se va. El panel
     cuelga del header, así que SALTA 41px hacia arriba mientras el cursor se
     queda donde estaba: se dispara mouseleave y el panel se cierra justo cuando
     el usuario quería leerlo. Reportado por Sergio y reproducido.
     (Desde la Fase 3 de header.js el compacto es propio —top:0 fijo, y desde el
     2026-09-20 la adbar se queda— así que ese salto ya no ocurre; la gracia
     queda como red de seguridad, es inofensiva.)

     Un período de gracia solo no alcanza —el puntero queda genuinamente afuera y
     no vuelve a entrar—, así que mientras haya scroll reciente el mouseleave NO
     cierra. Y de paso se recalcula el alto, que con el header comprimido tiene
     41px más de aire. */
  var tCerrar = null;
  var tScroll = 0;
  var GRACIA_MS = 220;
  var GRACIA_SCROLL_MS = 500;

  function cancelarCierre() { if (tCerrar) { clearTimeout(tCerrar); tCerrar = null; } }

  function cerrarDemorado() {
    cancelarCierre();
    tCerrar = setTimeout(function () {
      tCerrar = null;
      if (Date.now() - tScroll < GRACIA_SCROLL_MS) return; /* está scrolleando */
      abrir(null);
    }, GRACIA_MS);
  }
  var HOVERABLE = !(window.matchMedia && window.matchMedia('(hover: none)').matches);

  var CRITICO =
    '.bls{font-family:Inter,system-ui,sans-serif}' +
    '.bls__velo{position:fixed;opacity:0;pointer-events:none}' +
    '.bls__barra{display:flex;align-items:center;gap:26px;margin:0;padding:0;list-style:none}' +
    '.bls__barra>li{position:relative}' +
    '.bls__n1{display:inline-block;padding:7px 0;border:0;background:none;' +
    'font:500 14px/1 Inter,system-ui,sans-serif;letter-spacing:.01em;color:#1A1A1A;text-decoration:none;' +
    'cursor:pointer;white-space:nowrap;position:relative}' +
    '.bls__panel,.bls__drawer{visibility:hidden}' +
    '.bls__burger{display:none;width:40px;height:40px;border:0;background:none;padding:10px 8px;cursor:pointer}' +
    '.bls__burger span{display:block;height:1.5px;background:#1A1A1A;border-radius:2px}' +
    '.bls__burger span+span{margin-top:5px}' +
    '@media(max-width:767.98px){.bls{display:none}.bls__burger{display:block}}';

  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }

  function estiloCritico() {
    if (document.getElementById('bls-critico')) return;
    var s = document.createElement('style'); s.id = 'bls-critico'; s.textContent = CRITICO;
    document.head.appendChild(s);
  }
  function cargarCSS() {
    if (document.querySelector('link[data-bls]')) return;
    var h = resolver('../css/menu-nav.css'); if (!h) return;
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = h;
    l.setAttribute('data-bls', ''); document.head.appendChild(l);
  }

  function traer(a) {
    var c = typeof AbortController === 'function' ? new AbortController() : null;
    var t = setTimeout(function () { if (c) c.abort(); }, TIMEOUT_MS);
    return fetch(RAW + a, c ? { signal: c.signal } : undefined)
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (j) { clearTimeout(t); return j; })
      .catch(function () { clearTimeout(t); return null; });
  }

  function chico(u) { return u ? u.replace(/-(\d{3,4})-0(\.[a-z]{3,4})(\?.*)?$/i, '-320-0$2$3') : u; }

  /* ── filas ──────────────────────────────────────────────────────────────── */

  function fila(it, badge, sec) {
    var a = el('a', 'bls__item');
    a.href = it.href;
    if (it.img) {
      var f = el('span', 'bls__foto');
      var im = document.createElement('img');
      im.src = it.img; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
      im.width = 80; im.height = 80;
      f.appendChild(im); a.appendChild(f);
    }
    var t = el('span', 'bls__txt');
    if (badge) t.appendChild(el('span', 'bls__badge', badge));
    t.appendChild(el('span', 'bls__nombre', it.nombre));
    if (it.bajada) t.appendChild(el('span', 'bls__bajada', it.bajada));
    a.appendChild(t);
    var li = el('li'); li.appendChild(a); return li;
  }

  function adaptogenos() {
    var d = datos || {};
    var a = d.adaptogenos && d.adaptogenos.items;
    var baj = (d.nav && d.nav.columnas && d.nav.columnas.adaptogenos && d.nav.columnas.adaptogenos.bajadas) || {};
    if (!a) return [];
    return ORDEN.filter(function (k) { return a[k]; }).map(function (k) {
      return { nombre: a[k].nombre, bajada: baj[k] || '', href: HREFS[k] || '#',
               img: resolver('../img/menu/' + a[k].archivo) };
    });
  }

  function combos() {
    var c = datos && datos.combos && datos.combos.items;
    if (!c) return [];
    return c.map(function (i) {
      return { nombre: i.nombre, bajada: i.bajada, href: i.href, img: chico(i.imagen) };
    });
  }

  function objetivos() {
    var b = datos && datos.beneficios && datos.beneficios.cards;
    return b ? b.map(function (i) { return { nombre: i.titulo, href: i.href }; }) : [];
  }

  /* ── panel de Tienda ────────────────────────────────────────────────────── */

  /* SHOP, con los dos formatos separados por título. "Shop" y no "Tienda" es
     decisión de Sergio; los labels GUMMIES / CÁPSULAS hacen además que el panel
     se lea como una sección del catálogo y no como el catálogo entero, que era
     el riesgo de tener "Shop" y "Combos" como pares. */
  function panelShop() {
    var p = el('div', 'bls__panel');
    var meta = (datos && datos.nav && datos.nav.columnas) || {};
    var a = (datos && datos.adaptogenos && datos.adaptogenos.items) || {};

    p.appendChild(el('p', 'bls__label bls__label--top', 'Gummies'));
    var ul = el('ul', 'bls__lista');
    adaptogenos().forEach(function (it) { ul.appendChild(fila(it, null, false)); });
    p.appendChild(ul);

    var caps = CAPS.filter(function (c) { return a[c.k]; });
    if (caps.length) {
      p.appendChild(el('p', 'bls__label', 'Cápsulas'));
      var ul2 = el('ul', 'bls__lista bls__lista--sec');
      var bajCaps = (meta.adaptogenos && meta.adaptogenos.bajadas_caps) || {};
      caps.forEach(function (c) {
        ul2.appendChild(fila({
          nombre: a[c.k].nombre, bajada: bajCaps[c.k] || c.bajada, href: c.href,
          img: resolver('../img/menu/' + a[c.k].archivo)
        }, null, true));
      });
      p.appendChild(ul2);
    }

    /* El pie sale del JSON: si no hay items, no se dibuja. Antes el texto
       "Ver los 8" estaba escrito acá y solo el href venia de los datos, asi que
       sacarlo del JSON no lo sacaba de la pantalla. */
    var itemsPie = (meta.adaptogenos && meta.adaptogenos.pie) || [];
    if (itemsPie.length) {
      var pie = el('div', 'bls__pie');
      itemsPie.forEach(function (it) {
        if (!it || !it.texto || !it.href) return;
        var a = el('a', 'bls__vertodo', it.texto);
        a.href = it.href;
        pie.appendChild(a);
      });
      if (pie.childNodes.length) p.appendChild(pie);
    }
    return p;
  }

  /* BENEFICIOS: sección propia, con foto de PERSONA. Antes eran chips de texto
     dentro del panel de Shop. Las 5 fotos son las originales de la sección del
     home (las de personas, previas a las de naturaleza) y son la única parte del
     menú donde hay gente — que es justo lo que hace Dirtea en su "By Benefit". */
  function panelBeneficios() {
    var b = (datos && datos.beneficios && datos.beneficios.cards) || [];
    if (!b.length) return null;
    var p = el('div', 'bls__panel');
    var ul = el('ul', 'bls__lista');
    b.forEach(function (c) {
      var m = /beneficio-([a-z]+)\./.exec(c.imagen || '');
      ul.appendChild(fila({
        nombre: c.titulo, bajada: c.tagline, href: c.href,
        img: m ? resolver('../img/menu/beneficio-' + m[1] + '.webp') : null
      }, null, false));
    });
    p.appendChild(ul);
    return p;
  }

  function panelCombos() {
    var cs = combos();
    if (!cs.length) return null;
    var p = el('div', 'bls__panel');
    var ul = el('ul', 'bls__lista');
    cs.forEach(function (it) { ul.appendChild(fila(it, null, false)); });
    p.appendChild(ul);
    var pie = el('div', 'bls__pie');
    // el texto sale del JSON, como en el megamenú: escrito acá decía "26" cuando ya eran 12
    var meta = (datos && datos.nav && datos.nav.columnas) || {};
    var pie0 = (meta.combos && meta.combos.pie && meta.combos.pie[0]) || {};
    var v = el('a', 'bls__vertodo', pie0.texto || 'Ver todos los combos');
    v.href = pie0.href || 'https://www.bloomlife.co/elegi-tu-suplemento/combos-bienestar-integral/';
    pie.appendChild(v); p.appendChild(pie);
    return p;
  }

  /* ── panel de Blog: las 3 notas, del JSON que ya se regenera solo ───────── */

  function panelBlog() {
    var posts = (datos && datos.blog && datos.blog.posts) || [];
    if (!posts.length) return null;
    var p = el('div', 'bls__panel');
    p.appendChild(el('p', 'bls__label', 'Últimas notas'));
    var ul = el('ul', 'bls__lista');
    posts.slice(0, 3).forEach(function (n) {
      ul.appendChild(fila({
        nombre: n.title,
        bajada: (n.summary || '').slice(0, 92) + ((n.summary || '').length > 92 ? '…' : ''),
        href: n.url.indexOf('http') === 0 ? n.url : 'https://www.bloomlife.co' + n.url,
        img: n.image
      }, null, false));
    });
    p.appendChild(ul);
    var pie = el('div', 'bls__pie');
    var v = el('a', 'bls__vertodo', 'Ver todo el blog');
    v.href = 'https://www.bloomlife.co/blog/';
    pie.appendChild(v); p.appendChild(pie);
    return p;
  }

  /* ── barra ──────────────────────────────────────────────────────────────── */

  /* El max-height NO puede ser un vh estático: el header es sticky y mide 128px,
     así que 80vh se pasa del borde inferior en viewports bajos. Se calcula contra
     el borde real del header, como hace el propio tema con sus dropdowns — pero
     con listener de resize, que el tema no tiene.
     Residuo conocido y aceptado: en viewports de 768px de alto o menos, el panel
     de Shop (7 filas + 2 labels) scrollea unos 30px. Antes eran 97. */
  function altoPanel() {
    var h = document.querySelector(HEADER);
    if (!h) return;
    var libre = window.innerHeight - h.getBoundingClientRect().bottom - 26;
    [].forEach.call(document.querySelectorAll('#' + ID + ' .bls__panel'), function (p) {
      p.style.maxHeight = Math.max(280, libre) + 'px';
    });
  }

  function abrir(i) {
    abierta = i;
    if (i !== null) altoPanel();
    [].forEach.call(document.querySelectorAll('#' + ID + ' .bls__li'), function (li, k) {
      li.classList.toggle('is-open', k === i);
      var b = li.querySelector('.bls__n1[aria-expanded]');
      if (b) b.setAttribute('aria-expanded', k === i ? 'true' : 'false');
    });
  }

  function pintarBarra() {
    var barra = el('ul', 'bls__barra');
    NIVEL1.forEach(function (it, i) {
      var li = el('li', 'bls__li');
      var panel = it.panel === 'shop' ? panelShop()
                : it.panel === 'combos' ? panelCombos()
                : it.panel === 'beneficios' ? panelBeneficios()
                : it.panel === 'blog' ? panelBlog() : null;
      var nodo;
      if (panel) {
        nodo = el('button', 'bls__n1', it.texto);
        nodo.type = 'button';
        nodo.setAttribute('aria-expanded', 'false');
        nodo.addEventListener('click', function (e) { e.preventDefault(); cancelarCierre(); abrir(abierta === i ? null : i); });
        if (HOVERABLE) nodo.addEventListener('mouseenter', function () { cancelarCierre(); abrir(i); });
        li.appendChild(nodo);
        li.appendChild(panel);
        if (HOVERABLE) {
          li.addEventListener('mouseenter', cancelarCierre);
          li.addEventListener('mouseleave', function () { if (abierta === i) cerrarDemorado(); });
        }
      } else {
        nodo = el('a', 'bls__n1', it.texto);
        nodo.href = it.href;
        if (HOVERABLE) nodo.addEventListener('mouseenter', function () { cancelarCierre(); abrir(null); });
        li.appendChild(nodo);
      }
      barra.appendChild(li);
    });
    return barra;
  }

  /* ── mobile ─────────────────────────────────────────────────────────────── */

  function abrirDrawer(v) {
    var d = document.getElementById(ID_DRAWER); if (!d) return;
    d.classList.toggle('is-open', v);
    d.setAttribute('aria-hidden', v ? 'false' : 'true');
    var velo = document.querySelector('.bls__velo'); if (velo) velo.classList.toggle('is-open', v);
    document.documentElement.style.overflow = v ? 'hidden' : '';
  }

  /* MOBILE CON PESTAÑAS, no con las secciones apiladas.
     La primera versión concatenaba Shop + Combos + Beneficios y daba 1.247px de
     scroll: un choclo. Seed resuelve esto dejando la barra arriba como pill y
     mostrando UNA sección a la vez. Eso conserva lo que me importaba del acordeón
     —los hermanos siguen a la vista— sin el largo.

     Las pestañas son solo las entradas CON panel. "Suscripción mensual" es un
     destino, no una sección, así que va como link al pie: con ella arriba la fila
     de pestañas medía ~430px y no entraba en 375. */
  var mActiva = 0;

  function pintarSeccionMobile(cont, panelId) {
    cont.innerHTML = '';
    var t = panelId === 'shop' ? panelShop()
          : panelId === 'combos' ? panelCombos()
          : panelId === 'beneficios' ? panelBeneficios()
          : panelId === 'blog' ? panelBlog() : null;
    if (!t) return;
    t.className = 'bls__mpanel'; /* acá no es panel flotante: es el contenido */
    cont.appendChild(t);
  }

  function contenidoDrawer(d) {
    d.innerHTML = '';
    var conPanel = NIVEL1.filter(function (i) { return i.panel; });
    if (mActiva >= conPanel.length) mActiva = 0;

    var barra = el('div', 'bls__tabs');
    var cont = el('div', 'bls__mcont');

    conPanel.forEach(function (it, k) {
      var t = el('button', 'bls__tab' + (k === mActiva ? ' is-active' : ''), it.texto);
      t.type = 'button';
      t.setAttribute('aria-selected', k === mActiva ? 'true' : 'false');
      t.addEventListener('click', function () {
        mActiva = k;
        [].forEach.call(barra.querySelectorAll('.bls__tab'), function (o, j) {
          o.classList.toggle('is-active', j === k);
          o.setAttribute('aria-selected', j === k ? 'true' : 'false');
        });
        pintarSeccionMobile(cont, it.panel);
        cont.scrollTop = 0;
      });
      barra.appendChild(t);
    });

    var c = el('button', 'bls__cerrar');
    c.type = 'button';
    c.setAttribute('aria-label', 'Cerrar menú');
    c.innerHTML = '&times;';
    c.addEventListener('click', function () { abrirDrawer(false); });
    barra.appendChild(c);

    d.appendChild(barra);

    /* La puerta guiada, UNA línea arriba del contenido (2026-09-13). No es la
       tira al pie que Sergio sacó: es el primer renglón para quien abre el menú
       sin saber qué elegir. Sale de NIVEL1 (misma URL que la entrada desktop). */
    var fin = NIVEL1.filter(function (i) { return !i.panel && /para vos/i.test(i.texto); })[0];
    if (fin) {
      var fa = el('a', 'bls__mfinder');
      fa.href = fin.href;
      fa.innerHTML = '<span>' + fin.texto + '</span><small>Test guiado de 1 minuto</small>';
      d.appendChild(fa);
    }

    pintarSeccionMobile(cont, (conPanel[mActiva] || {}).panel);
    d.appendChild(cont);

    /* SIN tira de suscripción al pie: decisión de Sergio, le sobraba en mobile.
       ⚠ CONSECUENCIA: /suscripciones/ deja de ser alcanzable desde el menú en
       mobile. En desktop sigue estando como entrada de nivel 1. Si algún día se
       quiere de vuelta, la alternativa es sumarla como PESTAÑA (con label corto,
       porque "Suscripción mensual" hacía que la fila midiera ~430px y no entrara
       en 375) — no como tira al pie. */
  }

  /* ── montaje ────────────────────────────────────────────────────────────── */

  function montar() {
    if (document.getElementById(ID)) return;
    var h = document.querySelector(HEADER);
    if (!h || h.offsetParent === null) return;

    var col = document.querySelector(COL_NATIVA);
    if (col && col.parentNode) {
      var raiz = el('nav', 'bls'); raiz.id = ID;
      raiz.setAttribute('aria-label', 'Navegación principal');
      raiz.appendChild(pintarBarra());
      col.parentNode.insertBefore(raiz, col);
      var ul = document.querySelector(UL_NATIVO); if (ul) ul.style.display = 'none';
      col.style.display = 'none';
    }

    var fila0 = document.querySelector(FILA + ' .row');
    if (fila0 && !document.getElementById(ID_DRAWER)) {
      var b = el('button', 'bls__burger'); b.type = 'button';
      b.setAttribute('aria-label', 'Abrir menú');
      b.innerHTML = '<span></span><span></span><span></span>';
      b.addEventListener('click', function () { abrirDrawer(true); });
      fila0.insertBefore(b, fila0.firstChild);

      var velo = el('div', 'bls__velo');
      velo.addEventListener('click', function () { abrirDrawer(false); });
      var dr = el('div', 'bls__drawer'); dr.id = ID_DRAWER; dr.setAttribute('aria-hidden', 'true');
      contenidoDrawer(dr);
      document.body.appendChild(velo); document.body.appendChild(dr);

      var bn = document.querySelector(BURGER_NATIVO); if (bn) bn.style.display = 'none';
      var mn = document.querySelector(MODAL_NATIVO); if (mn) mn.style.display = 'none';
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { abrir(null); abrirDrawer(false); }
    });
    document.addEventListener('click', function (e) {
      var r = document.getElementById(ID);
      if (abierta !== null && r && !r.contains(e.target)) abrir(null);
    });
    window.addEventListener('resize', function () {
      altoPanel();
      if (window.innerWidth >= DESKTOP_MIN) abrirDrawer(false);
    });
    /* passive: este handler corre en cada scroll de todas las páginas del sitio;
       no debe poder bloquear el hilo de composición. */
    window.addEventListener('scroll', function () {
      tScroll = Date.now();
      if (abierta === null) return;
      cancelarCierre();
      altoPanel();
    }, { passive: true });
  }

  function refrescar() {
    var r = document.getElementById(ID);
    if (r) { var v = r.querySelector('.bls__barra'); if (v) r.replaceChild(pintarBarra(), v); }
    var d = document.getElementById(ID_DRAWER); if (d) contenidoDrawer(d);
  }

  function arrancar() {
    estiloCritico(); cargarCSS(); montar(); cargarHeader();
    Promise.all([traer('menu-nav.json'), traer('menu-adaptogenos.json'),
                 traer('combos-menu.json'), traer('beneficios-home.json'),
                 traer('blog-latest.json')])
      .then(function (r) {
        datos = { nav: r[0], adaptogenos: r[1], combos: r[2], beneficios: r[3], blog: r[4] };
        if (!document.getElementById(ID)) montar(); else refrescar();
        compartir();
      });
  }

  /* Los mismos datos, ya normalizados, para js/header.js (overlay de búsqueda):
     un solo fetch de los JSON y una sola fuente de nombres/bajadas/fotos. */
  function compartir() {
    var a = (datos && datos.adaptogenos && datos.adaptogenos.items) || {};
    var meta = (datos && datos.nav && datos.nav.columnas) || {};
    var bajCaps = (meta.adaptogenos && meta.adaptogenos.bajadas_caps) || {};
    window.blsData = {
      adaptogenos: adaptogenos(),
      capsulas: CAPS.filter(function (c) { return a[c.k]; }).map(function (c) {
        return { nombre: a[c.k].nombre, bajada: bajCaps[c.k] || c.bajada, href: c.href, img: resolver('../img/menu/' + a[c.k].archivo) };
      }),
      combos: combos(),
      objetivos: objetivos()
    };
    try { document.dispatchEvent(new CustomEvent('bls:datos')); } catch (e) {}
  }

  /* Fase 2 del header (íconos + overlay de búsqueda), del mismo commit. */
  function cargarHeader() {
    if (document.querySelector('script[data-blh]')) return;
    var h = resolver('header.js'); if (!h) return;
    var s = document.createElement('script'); s.src = h; s.async = true; s.setAttribute('data-blh', '');
    document.head.appendChild(s);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();
})();
