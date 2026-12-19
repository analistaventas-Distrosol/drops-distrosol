/* =====================================================================
   core.js · Lógica del generador de datos (Drops Distrosol)
   Lee el universo de Chess + los archivos de grupos de acciones (una hoja
   por acción, texto del "Detalle aplicado" en la columna A) y arma la base
   que usa la app de promotores. Funciona en el navegador y en Node.
   ===================================================================== */
(function (root) {
  'use strict';

  // ---------- Escalas conocidas (Book 2026.12), por nombre de acción en Chess ----------
  // Si cambia una escala o aparece una acción nueva, se agrega/edita acá.
  const ESCALAS = {
    '1890 LITRO K+T': '0,25 a 200 B → 10%',
    'VALUE LITRO AS': '0,25 a 500 B → 10%',
    'VALUE LITRO K+T P1 Y P4': '15 a 24,99 B → 2,5% | 25 a 200 B → 5%',
    'VALUE LITRO AS SUR P1-P4': '15 a 24,99 B → 2,5% | 25 a 200 B → 5%',
    'VALUE LATA K+T SUR.': '0,25 a 200 B → 15%',
    'VALUELATA AS SUR.': '0,25 a 200 B → 15%',
    'VALUELATA K+T SUR P1-P4': '25 a 49,99 B → 4% | 50 a 201 B → 8%',
    'LATA 1890 AS SUR P1-P4': '25 a 49,99 B → 4% | 50 a 501 B → 8%',
    'SUR- CORE K+T (TIER 1)': '2 a 3,99 B → 4% | 4 a 200 B → 5%',
    'SUR- CORE K+T (TIER 2)': '3 a 4,99 B → 3% | 5 a 200 B → 5%',
    'SUR- CORE K+T (TIER 3)': '6 a 9,99 B → 4% | 10 a 400 B → 5%',
    'SUR- CORE AS (TIER 1)': '5 a 6,99 B → 3% | 7 a 9,99 B → 4% | 10 a 500 B → 5%',
    'SUR- CORE AS (TIER 2)': '7 a 19,99 B → 3% | 20 a 39,99 B → 4% | 40 a 500 B → 5%',
    'CORE ESCALA 3 AS CUYO.': '20 a 49,99 B → 3% | 50 a 79,99 B → 4% | 80 a 700,99 B → 5%',
    'ESCALONADA SA AO PATAGONIA -KTS': '2 a 4,99 B → 2% | 5 a 9,99 B → 3,5% | 10 a 150 B → 5%',
    'ESCALONADA SA AO PATAGONIA -KT': '2 a 4,99 B → 2% | 5 a 9,99 B → 3,5% | 10 a 150 B → 5%',
    'ESCALONADA SA AO PATAGONIA - AS': '5 a 9,99 B → 2% | 10 a 19,99 B → 3,5% | 20 a 400 B → 5%',
    'SUR CORONA 710 Y 473 K+T!': '0,25 a 4,99 B → 10% | 5 a 85 B → 12%',
    'SUR CORONA 710 Y 473 AS-': '3 a 19,99 B → 10% | 20 a 169 B → 12%',
    'CORONA 330 K+T SUR-': '0,25 a 9,99 B → 5% | 10 a 85 B → 7%',
    'CORONA 330 AS SUR-': '3 a 14,99 B → 5% | 15 a 85 B → 7%'
  };

  // ---------- Segmentos que muestra la app (en este orden) ----------
  const SEGMENTOS = ['VALUE', 'CORE', 'LATONES', 'PREMIUM', 'OTRAS'];

  const norm = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().toUpperCase();

  // ---------- Clasificación de una acción por su nombre de Chess ----------
  // Devuelve {seg, grupo, tier, drop}. La pestaña puede traer "(2)", "(3)" para
  // diferenciar hojas con el mismo nombre: se ignora.
  function clasificar(nombreHoja) {
    const base = norm(nombreHoja).replace(/\s*\(\d+\)\s*$/, '');
    const r = { nombre: base, seg: 'OTRAS', grupo: base, tier: null, drop: null };
    const refBase = base.includes('REF BASE');
    let m;
    if ((m = base.match(/^LATONES CUYO\s*-\s*(\d+)/))) {
      return Object.assign(r, { seg: 'LATONES', grupo: 'LATONES', drop: Number(m[1]) });
    }
    if (base.includes('LATONES')) return Object.assign(r, { seg: 'LATONES', grupo: refBase ? 'LATONES REF BASE' : 'LATONES' });
    if (base.includes('CORE') && !base.includes('ABOVE')) {
      m = base.match(/TIER\s*(\d)/) || base.match(/ESCALA\s*(\d)/);
      return Object.assign(r, { seg: 'CORE', grupo: refBase ? 'CORE REF BASE' : 'CORE', tier: m ? Number(m[1]) : null });
    }
    if (base.includes('269')) return Object.assign(r, { seg: 'OTRAS', grupo: 'LATA 269 + FF + 0.0% + MUL' });
    if (base.includes('PATAGONIA') || base.includes('SA&AO')) return Object.assign(r, { seg: 'PREMIUM', grupo: 'SA · AO · PATAGONIA' });
    if (base.includes('CORONA') && base.includes('330')) return Object.assign(r, { seg: 'PREMIUM', grupo: 'CORONA 330' });
    if (base.includes('CORONA')) return Object.assign(r, { seg: 'PREMIUM', grupo: 'CORONA 710 Y 473' });
    if (base.includes('MICHELOB') || /\bMUL\b/.test(base)) return Object.assign(r, { seg: 'PREMIUM', grupo: 'MICHELOB ULTRA' });
    if (base.includes('VALUE') || base.includes('1890')) {
      const lata = base.includes('LATA');
      const mh = base.includes('P1');
      return Object.assign(r, { seg: 'VALUE', grupo: (lata ? 'LATA 1890' : 'LITRO') + (mh ? ' (P1-P4)' : '') });
    }
    r.desconocida = true;
    return r;
  }

  // ---------- Lectura del texto del grupo ----------
  // "SUBCANAL MKT igual a "1 - ALMACEN" , ..."  /  "CLIENTE igual a "1002 - X" , ..."
  function leerGrupo(texto) {
    const t = String(texto || '');
    const m = t.match(/^\s*([A-ZÁÉÍÓÚÑ ]+?)\s+igual a/i);
    const atributo = m ? norm(m[1]) : null;
    const codigos = [];
    const re = /"(\d+) - /g;
    let x;
    while ((x = re.exec(t))) codigos.push(x[1]);
    return { atributo, codigos: Array.from(new Set(codigos)) };
  }

  // ---------- Detección del universo ----------
  function esUniverso(filas) {
    const h = (filas[0] || []).map(norm);
    return h.includes('CLIENTE') && h.includes('RAZON SOCIAL') && h.includes('SUBCANAL');
  }

  const DIAS_RUTA = { '11': 'LUN · JUE', '12': 'MAR · VIE', '13': 'MIE · SAB', '14': 'DOM', '01': 'LUN' };

  // ---------- Armado de la base ----------
  // libros: [{archivo, hojas:[{nombre, filas:[[...],...]}]}]
  // estructura: [{zona, promotor, spv}] (opcional)
  function construir(libros, estructura, opciones) {
    opciones = opciones || {};
    const avisos = [];
    let universo = null;
    const acciones = [];

    for (const lib of libros) {
      for (const hoja of lib.hojas) {
        if (!universo && esUniverso(hoja.filas)) { universo = { archivo: lib.archivo, filas: hoja.filas }; continue; }
        const celdas = hoja.filas.map(f => f && f[0]).filter(v => v != null && String(v).trim() !== '');
        if (!celdas.length) continue;
        const texto = celdas.map(String).join(' ');
        if (!/igual a/i.test(texto)) continue;
        if (celdas.some(c => String(c).length >= 32767)) {
          avisos.push({ tipo: 'error', msg: `"${hoja.nombre}" (${lib.archivo}): una celda tiene 32.767 caracteres, el máximo de Excel. El listado está CORTADO: pegalo repartido en varias celdas (A1, A2, …).` });
        }
        const g = leerGrupo(texto);
        if (!g.atributo || !g.codigos.length) { avisos.push({ tipo: 'aviso', msg: `"${hoja.nombre}": no se pudo leer el grupo.` }); continue; }
        const c = clasificar(hoja.nombre);
        // misma acción en dos archivos (ej. una que aplica a K+T y AS): se unen los códigos
        const prev = acciones.find(a => a.nombre === c.nombre && a.atributo === g.atributo && a.drop === c.drop);
        if (prev && !/\(\d+\)\s*$/.test(hoja.nombre)) { prev.codigos = Array.from(new Set(prev.codigos.concat(g.codigos))); continue; }
        acciones.push(Object.assign(c, { hoja: hoja.nombre, archivo: lib.archivo, atributo: g.atributo, codigos: g.codigos,
          escala: ESCALAS[c.nombre] || null }));
        if (c.desconocida) avisos.push({ tipo: 'aviso', msg: `"${hoja.nombre}": acción no reconocida, se muestra en OTRAS.` });
        if (!['CLIENTE', 'SUBCANAL MKT'].includes(g.atributo)) avisos.push({ tipo: 'aviso', msg: `"${hoja.nombre}": atributo "${g.atributo}" no soportado todavía.` });
      }
    }
    if (!universo) throw new Error('No encontré el universo de clientes (hoja con columnas Cliente, Razon social, Subcanal).');

    // columnas del universo
    const h = universo.filas[0].map(norm);
    const col = n => { const i = h.indexOf(norm(n)); if (i < 0) throw new Error('Falta la columna "' + n + '" en el universo.'); return i; };
    const C = {
      cli: col('Cliente'), rs: col('Razon social'), fan: col('Nombre de fantasia'), dom: col('Domicilio'),
      loc: col('Descripcion localidad'), sub: col('Subcanal'), subd: col('Descripcion subcanal'),
      ramo: col('Descripcion ramo'), prom: col('Fuerza de venta 1 Personal comercial'),
      promd: col('Fuerza de venta 1 Descripcion personal comercial'), ruta: col('Fuerza de venta 1 Ruta de venta'),
      dias: col('Fuerza de venta 1 Dias de visita'), orden: col('Fuerza de venta 1 Orden de visita'), anul: col('Anulado')
    };

    const estr = {};
    (estructura || []).forEach(e => { estr[String(e.zona)] = e; });

    // índice de acciones por cliente y por subcanal
    const porCliente = {}, porSubcanal = {};
    acciones.forEach((a, i) => {
      const idx = a.atributo === 'CLIENTE' ? porCliente : a.atributo === 'SUBCANAL MKT' ? porSubcanal : null;
      if (!idx) return;
      a.codigos.forEach(cod => { (idx[cod] = idx[cod] || []).push(i); });
    });

    const enUniverso = new Set();
    const clientes = [];
    const promotores = {};
    for (let i = 1; i < universo.filas.length; i++) {
      const f = universo.filas[i];
      if (!f || f[C.cli] == null || f[C.cli] === '') continue;
      if (norm(f[C.anul]) === 'SI') continue;
      const cod = String(f[C.cli]).trim();
      enUniverso.add(cod);
      const zona = String(f[C.prom] == null ? '' : f[C.prom]).trim();
      if (zona === '' || zona === '0' || zona === '99') continue; // sin promotor / depósito
      const rutaCod = String(f[C.ruta] == null ? '' : f[C.ruta]).trim();
      const rutaN = rutaCod.slice(-2);
      const ids = [].concat(porCliente[cod] || [], porSubcanal[String(f[C.sub]).trim()] || []);
      const acc = ids.map(j => j);
      const e = estr[zona];
      const p = promotores[zona] = promotores[zona] || {
        zona: Number(zona), nombre: (e && e.promotor) || norm(f[C.promd]) || ('PROMOTOR ' + zona),
        spv: (e && e.spv) || '', rutas: {}
      };
      p.rutas[rutaN] = p.rutas[rutaN] || { ruta: rutaN, dias: DIAS_RUTA[rutaN] || '', n: 0 };
      p.rutas[rutaN].n++;
      clientes.push({
        c: cod, rs: norm(f[C.rs]), fa: norm(f[C.fan]), d: norm(f[C.dom]), l: norm(f[C.loc]),
        sc: String(f[C.sub] || ''), sd: norm(f[C.subd]), ra: norm(f[C.ramo]),
        z: Number(zona), r: rutaN, o: Number(f[C.orden]) || 0, a: Array.from(new Set(acc))
      });
    }

    // controles
    acciones.forEach(a => {
      a.n = 0;
      if (a.atributo === 'CLIENTE') {
        const fuera = a.codigos.filter(c => !enUniverso.has(c)).length;
        if (fuera) avisos.push({ tipo: 'aviso', msg: `"${a.hoja}": ${fuera} cliente(s) del listado no están en el universo.` });
      }
    });
    clientes.forEach(cl => cl.a.forEach(i => acciones[i].n++));
    // duplicados de tier CORE / drop LATONES
    clientes.forEach(cl => {
      const core = cl.a.filter(i => acciones[i].grupo === 'CORE' && acciones[i].tier);
      const lat = cl.a.filter(i => acciones[i].grupo === 'LATONES' && acciones[i].drop);
      if (core.length > 1) avisos.push({ tipo: 'aviso', msg: `Cliente ${cl.c}: está en ${core.length} tiers de CORE.` });
      if (lat.length > 1) avisos.push({ tipo: 'aviso', msg: `Cliente ${cl.c}: está en ${lat.length} drops de LATONES.` });
    });

    return {
      version: 1,
      generado: opciones.fecha || new Date().toISOString(),
      segmentos: SEGMENTOS,
      acciones: acciones.map(a => ({ n: a.nombre, s: a.seg, g: a.grupo, t: a.tier, d: a.drop, e: a.escala, k: a.atributo === 'CLIENTE' ? 'L' : 'S', q: a.n })),
      promotores: Object.values(promotores).sort((x, y) => x.zona - y.zona)
        .map(p => ({ z: p.zona, n: p.nombre, s: p.spv, r: Object.values(p.rutas).sort((a, b) => a.ruta.localeCompare(b.ruta)) })),
      clientes,
      avisos
    };
  }

  // ---------- Cifrado (AES-GCM + PBKDF2) ----------
  const ITER = 150000;
  const enc = new TextEncoder();
  const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0));
  function cryptoObj() { return (typeof crypto !== 'undefined' && crypto.subtle) ? crypto : require('crypto').webcrypto; }
  async function derivar(clave, sal) {
    const c = cryptoObj();
    const base = await c.subtle.importKey('raw', enc.encode(clave), 'PBKDF2', false, ['deriveKey']);
    return c.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: ITER, hash: 'SHA-256' }, base,
      { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  }
  async function gzip(bytes) {
    const cs = new CompressionStream('gzip');
    const out = new Blob([bytes]).stream().pipeThrough(cs);
    return new Uint8Array(await new Response(out).arrayBuffer());
  }
  async function cifrar(obj, clave) {
    const c = cryptoObj();
    const sal = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12));
    const key = await derivar(clave, sal);
    const plano = await gzip(enc.encode(JSON.stringify(obj)));
    const ct = await c.subtle.encrypt({ name: 'AES-GCM', iv }, key, plano);
    return { formato: 'drops-distrosol-v1', gzip: true, iter: ITER, sal: b64(sal), iv: b64(iv), datos: b64(ct) };
  }

  const API = { ESCALAS, SEGMENTOS, clasificar, leerGrupo, construir, cifrar, derivar, b64, unb64 };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.DropsCore = API;
})(typeof window !== 'undefined' ? window : globalThis);
