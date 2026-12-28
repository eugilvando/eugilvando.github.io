// Motor do site: monta a página a partir do modelo (<template>) e refaz só o que muda.
(() => {
  const CHAVE = 'gil-prefs', guarda = ['tema', 'idioma', 'pop'];
  const le = () => { try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch { return {}; } };
  const grava = (s) => { try { localStorage.setItem(CHAVE, JSON.stringify(Object.fromEntries(guarda.filter((k) => s[k] !== undefined).map((k) => [k, s[k]])))); } catch {} };
  const pega = (e, s) => { e = e.trim(); return e === 'true' ? true : e === 'false' ? false : e.split('.').reduce((o, k) => o == null ? undefined : o[k], s); };
  const troca = (t, s) => { const m = t.match(/^\s*\{\{([^}]+)\}\}\s*$/); return m ? pega(m[1], s) : t.replace(/\{\{([^}]+)\}\}/g, (_, e) => pega(e, s) ?? ''); };
  const cria = (n, s, pai) => {
    if (n.nodeType === 3) { pai.append(n.data.includes('{{') ? String(troca(n.data, s) ?? '') : n.data); return; }
    if (n.nodeType !== 1) return;
    const tag = n.localName;
    if (tag === 'sc-if') { if (troca(n.getAttribute('value'), s)) n.childNodes.forEach((x) => cria(x, s, pai)); return; }
    if (tag === 'sc-for') { const as = n.getAttribute('as'); for (const it of troca(n.getAttribute('list'), s) || []) n.childNodes.forEach((x) => cria(x, { ...s, [as]: it }, pai)); return; }
    const el = document.createElementNS(n.namespaceURI, tag); el.__e = {};
    for (const a of n.attributes) {
      const v = a.value.includes('{{') ? troca(a.value, s) : a.value;
      if (/^on/.test(a.name)) el.__e[a.name.slice(2)] = v;
      else if (a.name === 'ref') el.__r = v;
      else if (v && typeof v === 'object') el.setAttribute(a.name, Object.entries(v).map(([k, x]) => k + ':' + x).join(';'));
      else if (v === false && !a.name.startsWith('aria')) continue;
      else el.setAttribute(a.name, v ?? '');
    }
    n.childNodes.forEach((x) => cria(x, s, el)); pai.append(el);
  };
  const ouve = (el, ev) => { el.__o ??= {}; for (const k in ev) if (!el.__o[k]) { el.__o[k] = 1; el.addEventListener(k, (e) => el.__e[k]?.(e)); } el.__e = ev; };
  const liga = (el) => { if (el.nodeType !== 1) return; ouve(el, el.__e || {}); el.__r?.(el); el.childNodes.forEach(liga); };
  const junta = (a, b) => {
    const A = [...a.childNodes], B = [...b.childNodes];
    B.forEach((n, i) => {
      const v = A[i];
      if (!v) { a.append(n); liga(n); return; }
      if (v.nodeType !== n.nodeType || v.nodeName !== n.nodeName) { v.replaceWith(n); liga(n); return; }
      if (v.nodeType === 3) { if (v.data !== n.data) v.data = n.data; return; }
      for (const x of n.attributes) if (v.getAttribute(x.name) !== x.value) v.setAttribute(x.name, x.value);
      for (const x of [...v.attributes]) if (!n.hasAttribute(x.name)) v.removeAttribute(x.name);
      if (v.localName === 'input' && v.value !== n.getAttribute('value')) v.value = n.getAttribute('value') ?? '';
      ouve(v, n.__e || {}); if (n.__r && !v.__r) { v.__r = n.__r; v.__r(v); }
      junta(v, n);
    });
    A.slice(B.length).forEach((x) => x.remove());
  };
  window.DCLogic = class { constructor(p) { this.props = p; } setState(q) { Object.assign(this.state, q); if (guarda.some((k) => k in q)) grava(this.state); if (!this.__f) { this.__f = 1; queueMicrotask(() => { this.__f = 0; this.__pinta(); }); } } };
  window.montaSite = (Pagina, titulos) => {
    const raiz = document.getElementById('site'), modelo = document.getElementById('modelo').content, c = new Pagina({}), p = le(); if (p.pop === true) delete p.pop;
    const pedido = new URLSearchParams(location.search).get('lang'), lingua = pedido || (navigator.language || 'pt');
    c.state = { ...c.state, idioma: /^pt/i.test(lingua) ? 'Português' : 'English', ...p };
    if (pedido) c.state.idioma = /^pt/i.test(pedido) ? 'Português' : 'English';
    c.__pinta = () => {
      const v = c.renderVals(), f = document.createElement('div'); modelo.childNodes.forEach((n) => cria(n, v, f));
      junta(raiz, f); const en = v.idioma.sigla === 'EN'; document.documentElement.lang = v.idioma.lang; document.title = titulos[en ? 1 : 0];
      document.documentElement.style.background = v.vars['--surface']; document.querySelector('meta[name=theme-color]')?.setAttribute('content', v.vars['--surface']);
    };
    c.__pinta(); c.componentDidMount?.(); document.documentElement.classList.remove('espera'); window.pagina = c;
  };
})();
