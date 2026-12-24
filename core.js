/* =====================================================================
   core.js · Generador de datos de la app "Drops por cliente" (Distrosol)
   Lee: universo de Chess + archivos de acciones (una hoja por acción, con el
   "Detalle aplicado" de Chess en la columna A, repartido en A1, A2… si es largo)
   + (opcional) la revisión de tareas PTC. Funciona en el navegador y en Node.
   ===================================================================== */
(function (root) {
  'use strict';

  /* ---------------------------------------------------------------------
     CATÁLOGO DE ACCIONES K+T (estrategia comercial 12/12/2026)
     Cada entrada reconoce una hoja de Chess por su nombre (patrón) y dice:
       seg   → segmento que ve el promotor
       lin   → línea de producto dentro del segmento (agrupa base + adicionales)
       nom   → nombre que ve el promotor
       tipo  → 'base' (la acción principal de la línea) o 'adic' (se suma)
       tr    → tramos [desde, hasta, % o texto]. hasta = null → "desde X B"
       sumar → en esa línea se muestra el TOTAL por tramo (base + adicionales)
       canal → la acción define que el cliente "aplica" al K+T (para alertas)
       ptc   → la acción depende de la tarea PTC de esa marca (QUILMES / ANDES)
     Para corregir una escala o un nombre, se edita acá.
     --------------------------------------------------------------------- */
  const CATALOGO = [
    // ===== REF BASE (On Premise · subcanales base) — escalas a confirmar =====
    { re: /REF BASE.*ACCI.N CORE$/, seg: 'CORE', lin: 'Drop CORE', nom: 'Drop CORE · REF base', tipo: 'base', tier: 'REF base', canal: true, tr: [] },
    { re: /REF BASE.*ACCI.N LATONES/, seg: 'CORE', lin: 'Latones REF base', nom: 'Latones REF base', tipo: 'base', tr: [] },
    { re: /REF BASE.*SA&AO&PAT/, seg: 'PREMIUM', lin: 'SA · AO · Patagonia', nom: 'SA · AO · Patagonia · REF base', tipo: 'base', canal: true, tr: [] },
    { re: /CORONA 710 Y 473 REF BASE/, seg: 'PREMIUM', lin: 'Corona 710 y 473', nom: 'Corona 710 y 473 · REF base', tipo: 'base', tr: [] },
    { re: /REF BASE.*CORONA 330/, seg: 'PREMIUM', lin: 'Corona 330', nom: 'Corona 330 · REF base', tipo: 'base', tr: [] },
    { re: /REF BASE.*ACCI.N MUL/, seg: 'PREMIUM', lin: 'Michelob Ultra', nom: 'Michelob Ultra · REF base', tipo: 'base', tr: [] },

    // ===== VALUE · K+T =====
    { re: /^1890 LITRO K\+T/, seg: 'VALUE', lin: 'Litro 1890 y Bajo Cero', nom: 'Litro 1890 y Bajo Cero', tipo: 'base', canal: true, sumar: true, tr: [[0.25, 200, 10]] },
    { re: /^VALUE LITRO K\+T P1/, seg: 'VALUE', lin: 'Litro 1890 y Bajo Cero', nom: 'Adicional P1 + P4', tipo: 'adic', tr: [[15, 25, 2.5], [25, 200, 5]] },
    { re: /^VALUE ?LATA K\+T SUR\.?$/, seg: 'VALUE', lin: 'Lata 1890', nom: 'Lata 1890', tipo: 'base', canal: true, sumar: true, tr: [[0.25, 200, 15]] },
    { re: /^VALUE ?LATA K\+T SUR P1/, seg: 'VALUE', lin: 'Lata 1890', nom: 'Adicional P1 + P4', tipo: 'adic', tr: [[25, 50, 4], [50, 200, 8]] },
    // ===== VALUE · AS =====
    { re: /^VALUE LITRO AS$/, seg: 'VALUE', lin: 'Litro 1890 y Bajo Cero', nom: 'Litro 1890 y Bajo Cero', tipo: 'base', canal: true, sumar: true, tr: [[0.25, 500, 10]] },
    { re: /^VALUE LITRO AS SUR P1/, seg: 'VALUE', lin: 'Litro 1890 y Bajo Cero', nom: 'Adicional P1 + P4', tipo: 'adic', tr: [[15, 25, 2.5], [25, 200, 5]] },
    { re: /^VALUE ?LATA AS SUR\.?$/, seg: 'VALUE', lin: 'Lata 1890', nom: 'Lata 1890', tipo: 'base', canal: true, sumar: true, tr: [[0.25, 200, 15]] },
    { re: /^LATA 1890 AS SUR P1/, seg: 'VALUE', lin: 'Lata 1890', nom: 'Adicional P1 + P4', tipo: 'adic', tr: [[25, 50, 4], [50, 500, 8]] },
    // ===== VALUE · Latón (K+T y AS: todas las hojas de latón se unen en una sola línea) =====
    { re: /PLAN 1890 710|LATON SC|ADICIONAL LATON|VALUE LATON/, seg: 'VALUE', lin: 'Latón 1890 y Bajo Cero', nom: 'Latón 1890 y Bajo Cero', tipo: 'base', tr: [[0.25, 2.99, '27,5%'], [3, 5000, '3 + 1 bandeja sin cargo + 6%']] },

    // ===== CORE · K+T =====
    { re: /CORE K\+T \(TIER 1\)/, seg: 'CORE', lin: 'Drop CORE', nom: 'Drop 1', tipo: 'base', tier: 1, tr: [[2, 4, 4], [4, 200, 5]] },
    { re: /CORE K\+T \(TIER 2\)/, seg: 'CORE', lin: 'Drop CORE', nom: 'Drop 2', tipo: 'base', tier: 2, tr: [[3, 5, 3], [5, 200, 5]] },
    { re: /CORE K\+T \(TIER 3\)/, seg: 'CORE', lin: 'Drop CORE', nom: 'Drop 3', tipo: 'base', tier: 3, tr: [[6, 10, 4], [10, 400, 5]] },
    { re: /CORE KA/, seg: 'CORE', lin: 'Drop CORE', nom: 'Drop KA · tiendas bajo drop', tipo: 'base', tier: 'KA', tr: [[1, 1500, 5]] },
    // ===== CORE · AS =====
    { re: /CORE AS \(TIER 1\)|CORE ESCALA 1 AS/, seg: 'CORE', lin: 'Drop CORE', nom: 'Drop 1', tipo: 'base', tier: 1, tr: [[5, 7, 3], [7, 10, 4], [10, 500, 5]] },
    { re: /CORE AS \(TIER 2\)|CORE ESCALA 2 AS/, seg: 'CORE', lin: 'Drop CORE', nom: 'Drop 2', tipo: 'base', tier: 2, tr: [[7, 20, 3], [20, 40, 4], [40, 500, 5]] },
    { re: /CORE AS \(TIER 3\)|CORE ESCALA 3 AS/, seg: 'CORE', lin: 'Drop CORE', nom: 'Drop 3', tipo: 'base', tier: 3, tr: [[20, 50, 3], [50, 80, 4], [80, 700, 5]] },
    // ===== CORE · Plan Bomba (K+T y AS) =====
    { re: /RP ANDES QC 473/, seg: 'CORE', lin: 'Plan Bomba', nom: 'Plan Bomba lata · Andes y Quilmes', tipo: 'adic', tr: [[0.25, null, 8.5]] },
    { re: /RP ANDES QC LITRO/, seg: 'CORE', lin: 'Plan Bomba', nom: 'Plan Bomba litro · Andes y Quilmes', tipo: 'adic', tr: [[0.25, null, 2.5]] },
    { re: /PLAN ANDES LITRO/, seg: 'CORE', lin: 'Plan Bomba', nom: 'Extra Plan Bomba litro · Andes', tipo: 'adic', ptc: 'ANDES', tr: [[1, 100, 5.5]] },
    { re: /PLAN QC ?LITRO/, seg: 'CORE', lin: 'Plan Bomba', nom: 'Extra Plan Bomba litro · Quilmes', tipo: 'adic', ptc: 'QUILMES', tr: [[1, 100, 4.5]] },

    // ===== PREMIUM · AS =====
    { re: /^AC AS/, seg: 'PREMIUM', lin: 'SA · AO · Patagonia · Corona', nom: 'Drop único (todos los calibres)', tipo: 'base', canal: true, tr: [[1, 15, 5], [15, 26, 8], [26, 250, 10]] },
    { re: /ADICIONAL CORONA 710 Y 473 AS/, seg: 'PREMIUM', lin: 'SA · AO · Patagonia · Corona', nom: 'Adicional Corona 473 y 710', tipo: 'adic', tr: [[1, 15, 4], [15, 169, 6]] },
    { re: /SA LATA Y 710 CUYO AS/, seg: 'PREMIUM', lin: 'SA · AO · Patagonia · Corona', nom: 'Adicional Stella lata y 710', tipo: 'adic', tr: [[1, 16, 6], [16, 251, 5]] },
    { re: /ANDES ORIGEN 473 AUTOSERV/, seg: 'PREMIUM', lin: 'SA · AO · Patagonia · Corona', nom: 'Adicional Andes Origen lata', tipo: 'adic', tr: [[1, 251, 6]] },
    // ===== PREMIUM · K+T =====
    { re: /^AC KT/, seg: 'PREMIUM', lin: 'SA · AO · Patagonia · Corona', nom: 'Drop único (todos los calibres)', tipo: 'base', canal: true, tr: [[1, 6, 5], [6, 26, 8], [26, 150, 10]] },
    { re: /ADIC COR ?710 ?Y ?473/, seg: 'PREMIUM', lin: 'SA · AO · Patagonia · Corona', nom: 'Adicional Corona 473 y 710', tipo: 'adic', tr: [[1, 6, 4], [6, 84, 6]] },
    { re: /SA LATA Y 710/, seg: 'PREMIUM', lin: 'SA · AO · Patagonia · Corona', nom: 'Adicional Stella lata y 710', tipo: 'adic', tr: [[0.25, 5, 4], [5, 150, 6]] },
    { re: /ANDES ORIGEN 473/, seg: 'PREMIUM', lin: 'SA · AO · Patagonia · Corona', nom: 'Adicional Andes Origen lata', tipo: 'adic', tr: [[1, 150, 6]] },
    // ===== PREMIUM · planes de marca (K+T y AS) =====
    { re: /PLAN STELLA CUYO 8,5/, seg: 'PREMIUM', lin: 'Planes de marca', nom: 'Plan Stella lata y 710', tipo: 'adic', tr: [[0.25, 50, 8.5]] },
    { re: /PLAN STELLA CUYO 13,5/, seg: 'PREMIUM', lin: 'Planes de marca', nom: 'Plan Stella litro', tipo: 'adic', tr: [[0.25, 25, 13.5]] },
    { re: /PLAN AO 473/, seg: 'PREMIUM', lin: 'Planes de marca', nom: 'Plan Andes Origen lata', tipo: 'adic', tr: [[0.25, 25, 10]] },
    { re: /PLAN AO LT Y 710/, seg: 'PREMIUM', lin: 'Planes de marca', nom: 'Plan Andes Origen litro y 710', tipo: 'adic', tr: [[0.25, 25, 14]] },

    // ===== INNOVACIONES =====
    { re: /269/, seg: 'INNOVACIONES', lin: 'Latas 269 + Flying Fish + 0.0% + Michelob Ultra', nom: 'Latas 269 + Flying Fish + 0.0% + Michelob Ultra', tipo: 'base', tr: [[1, 5, 15], [6, 10, 18], [11, 200, 21]] },
    { re: /TIENDAS KA INNOVACIONES/, seg: 'INNOVACIONES', lin: 'Innovaciones · tiendas KA', nom: 'Innovaciones · tiendas KA', tipo: 'base', tr: [] },
    { re: /BRAH FT/, seg: 'INNOVACIONES', lin: 'Brahma FT limón y pomelo', nom: 'Brahma FT limón y pomelo', tipo: 'base', tr: [[1, 5, 15], [6, 200, 18]] }
  ];
  const SEGMENTOS = ['VALUE', 'CORE', 'PREMIUM', 'INNOVACIONES', 'OTRAS'];
  const DIAS_RUTA = { '11': 'LUN · JUE', '12': 'MAR · VIE', '13': 'MIE · SAB', '14': 'DOM', '01': 'LUN' };

  const norm = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().toUpperCase();

  function clasificar(nombreHoja) {
    const base = norm(nombreHoja).replace(/\s*\(\d+\)\s*$/, '');
    const c = CATALOGO.find(x => x.re.test(base));
    if (!c) return { nombre: base, orden: 999, seg: 'OTRAS', lin: base, nom: base, tipo: 'base', tr: [], desconocida: true };
    return Object.assign({ nombre: base, orden: CATALOGO.indexOf(c) }, c, { re: undefined });
  }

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

  const esUniverso = f => { const h = (f[0] || []).map(norm); return h.includes('CLIENTE') && h.includes('RAZON SOCIAL') && h.includes('SUBCANAL'); };
  function filaEncabezadoPTC(f) {
    for (let i = 0; i < Math.min(f.length, 15); i++) {
      const h = (f[i] || []).map(norm);
      if (h.includes('POC ID') && h.includes('MARCA FAMILIA')) return i;
    }
    return -1;
  }
  function fechaISO(v) {
    if (v == null || v === '') return '';
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    if (typeof v === 'number') return new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10);
    const s = String(v); const m = s.match(/(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0];
    const d = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return d ? `${d[3]}-${d[2].padStart(2, '0')}-${d[1].padStart(2, '0')}` : s;
  }

  // ---------- Lectura de la revisión PTC ----------
  // Devuelve { 'cliente|MARCA': {e:'OK'|'MAL'|'PEND', f:'AAAA-MM-DD'} } tomando la revisión más reciente.
  function leerPTC(filas, avisos) {
    const hi = filaEncabezadoPTC(filas);
    const h = filas[hi].map(norm);
    const ci = n => h.indexOf(n);
    const iF = ci('FECHA'), iP = ci('POC ID'), iM = ci('MARCA FAMILIA'), iV = ci('VALIDADA');
    // columna de la revisión manual: la que tiene solo valores SI / NO
    let iR = -1;
    for (let j = 0; j < h.length && iR < 0; j++) {
      if (j <= iV) continue;
      const vals = filas.slice(hi + 1).map(f => norm(f && f[j])).filter(Boolean);
      if (vals.length && vals.every(v => v === 'SI' || v === 'NO')) iR = j;
    }
    if (iR < 0) avisos.push({ tipo: 'aviso', msg: 'Revisión PTC: no encontré la columna con SI / NO de la revisión; se toma como "pendiente de revisión".' });
    const out = {};
    for (let i = hi + 1; i < filas.length; i++) {
      const f = filas[i]; if (!f || f[iP] == null || f[iP] === '') continue;
      const poc = String(Math.round(Number(f[iP]))).slice(-8).replace(/^0+/, '');
      const marca = norm(f[iM]); const fe = fechaISO(f[iF]);
      const validada = Number(f[iV]) === 1;
      const rev = iR >= 0 ? norm(f[iR]) : '';
      const e = !validada ? 'MAL' : rev === 'SI' ? 'OK' : rev === 'NO' ? 'MAL' : 'PEND';
      const k = poc + '|' + marca;
      if (!out[k] || fe >= out[k].f) out[k] = { e, f: fe };
    }
    return out;
  }

  // ---------- Armado de la base ----------
  function construir(libros, estructura, opciones) {
    opciones = opciones || {};
    const avisos = [];
    let universo = null, ptc = null;
    const acciones = [];

    for (const lib of libros) {
      for (const hoja of lib.hojas) {
        if (!universo && esUniverso(hoja.filas)) { universo = { archivo: lib.archivo, filas: hoja.filas }; continue; }
        if (!ptc && filaEncabezadoPTC(hoja.filas) >= 0) { ptc = leerPTC(hoja.filas, avisos); continue; }
        const celdas = hoja.filas.map(f => f && f[0]).filter(v => v != null && String(v).trim() !== '');
        if (!celdas.length) { if (!esUniverso(hoja.filas)) avisos.push({ tipo: 'aviso', msg: `"${hoja.nombre}" (${lib.archivo}): la hoja está vacía, no se leyó ningún cliente.` }); continue; }
        const texto = celdas.map(String).join(' ');
        if (!/igual a/i.test(texto)) continue;
        if (celdas.some(c => String(c).length >= 32767)) {
          avisos.push({ tipo: 'aviso', msg: `"${hoja.nombre}": una celda llega al máximo de Excel (32.767 caracteres). Revisá que no se haya cortado ningún cliente entre una celda y la siguiente.` });
        }
        const g = leerGrupo(texto);
        if (!g.atributo || !g.codigos.length) { avisos.push({ tipo: 'aviso', msg: `"${hoja.nombre}": no se pudo leer el grupo.` }); continue; }
        if (!['CLIENTE', 'SUBCANAL MKT'].includes(g.atributo)) { avisos.push({ tipo: 'aviso', msg: `"${hoja.nombre}": atributo "${g.atributo}" no soportado todavía.` }); continue; }
        const c = clasificar(hoja.nombre);
        const prev = acciones.find(a => a.atributo === g.atributo && (c.desconocida ? a.nombre === c.nombre : a.orden === c.orden));
        if (prev) { prev.codigos = Array.from(new Set(prev.codigos.concat(g.codigos))); continue; }
        acciones.push(Object.assign(c, { hoja: hoja.nombre, archivo: lib.archivo, atributo: g.atributo, codigos: g.codigos }));
        if (c.desconocida) avisos.push({ tipo: 'aviso', msg: `"${hoja.nombre}": acción que no está en el catálogo; se muestra en OTRAS con su nombre de Chess.` });
      }
    }
    if (!universo) throw new Error('No encontré el universo de clientes (hoja con columnas Cliente, Razon social, Subcanal).');
    if (!ptc) avisos.push({ tipo: 'aviso', msg: 'No se cargó la revisión de tareas PTC: los extras de Plan Bomba se muestran sin estado de PTC.' });

    const h = universo.filas[0].map(norm);
    const col = n => { const i = h.indexOf(norm(n)); if (i < 0) throw new Error('Falta la columna "' + n + '" en el universo.'); return i; };
    const C = {
      cli: col('Cliente'), rs: col('Razon social'), fan: col('Nombre de fantasia'), dom: col('Domicilio'),
      loc: col('Descripcion localidad'), sub: col('Subcanal'), subd: col('Descripcion subcanal'),
      prom: col('Fuerza de venta 1 Personal comercial'), promd: col('Fuerza de venta 1 Descripcion personal comercial'),
      ruta: col('Fuerza de venta 1 Ruta de venta'), orden: col('Fuerza de venta 1 Orden de visita'), anul: col('Anulado')
    };
    const estr = {}; (estructura || []).forEach(e => { estr[String(e.zona)] = e; });

    const porCliente = {}, porSubcanal = {};
    acciones.forEach((a, i) => {
      const idx = a.atributo === 'CLIENTE' ? porCliente : porSubcanal;
      a.codigos.forEach(cod => { (idx[cod] = idx[cod] || []).push(i); });
    });

    const enUniverso = new Set(), clientes = [], promotores = {}, infoCli = {};
    for (let i = 1; i < universo.filas.length; i++) {
      const f = universo.filas[i];
      if (!f || f[C.cli] == null || f[C.cli] === '') continue;
      if (norm(f[C.anul]) === 'SI') continue;
      const cod = String(f[C.cli]).trim();
      enUniverso.add(cod);
      const zona = String(f[C.prom] == null ? '' : f[C.prom]).trim();
      infoCli[cod] = { rs: norm(f[C.rs]), z: zona };
      if (zona === '' || zona === '0' || zona === '99') continue;
      const rutaN = String(f[C.ruta] == null ? '' : f[C.ruta]).trim().slice(-2);
      const ids = Array.from(new Set([].concat(porCliente[cod] || [], porSubcanal[String(f[C.sub]).trim()] || [])));
      const e = estr[zona];
      const p = promotores[zona] = promotores[zona] || { zona: Number(zona), nombre: (e && e.promotor) || norm(f[C.promd]) || ('PROMOTOR ' + zona), spv: (e && e.spv) || '', rutas: {} };
      p.rutas[rutaN] = p.rutas[rutaN] || { ruta: rutaN, dias: DIAS_RUTA[rutaN] || '', n: 0 };
      p.rutas[rutaN].n++;
      const cl = { c: cod, rs: norm(f[C.rs]), fa: norm(f[C.fan]), d: norm(f[C.dom]), l: norm(f[C.loc]),
        sc: String(f[C.sub] || ''), sd: norm(f[C.subd]), z: Number(zona), r: rutaN, o: Number(f[C.orden]) || 0, a: ids };
      if (ptc) {
        const pq = ptc[cod + '|QUILMES'], pa = ptc[cod + '|ANDES'];
        if (pq || pa) cl.p = { Q: pq || null, A: pa || null };
      }
      clientes.push(cl);
    }

    // controles
    acciones.forEach(a => {
      if (a.atributo === 'CLIENTE') {
        const fuera = a.codigos.filter(c => !enUniverso.has(c)).length;
        if (fuera) avisos.push({ tipo: 'aviso', msg: `"${a.hoja}": ${fuera} cliente(s) del listado no están en el universo.` });
      }
      a.n = 0;
    });
    clientes.forEach(cl => cl.a.forEach(i => acciones[i].n++));
    clientes.forEach(cl => {
      const tiers = cl.a.filter(i => acciones[i].tier);
      if (tiers.length > 1) avisos.push({ tipo: 'aviso', msg: `Cliente ${cl.c}: está en ${tiers.length} drops de CORE.` });
    });

    // cruce listado de Chess (extras Plan Bomba) vs revisión PTC
    const controlPTC = [];
    if (ptc) {
      ['QUILMES', 'ANDES'].forEach(marca => {
        const acc = acciones.find(a => a.ptc === marca);
        const hab = new Set(acc ? acc.codigos : []);
        const cods = new Set(hab);
        Object.keys(ptc).forEach(k => { const [c, m] = k.split('|'); if (m === marca) cods.add(c); });
        cods.forEach(c => {
          const r = ptc[c + '|' + marca];
          const estado = !r ? 'SIN TAREA' : r.e === 'OK' ? 'CORRECTO' : r.e === 'MAL' ? 'INCORRECTO' : 'PENDIENTE';
          const habilitado = hab.has(c);
          if (!habilitado || estado !== 'SIN TAREA') {
            const inf = infoCli[c] || {};
            controlPTC.push({ cliente: c, razon: inf.rs || '', promotor: inf.z || '', marca, chess: habilitado ? 'SI' : 'NO', ptc: estado, fecha: r ? r.f : '' });
          }
        });
      });
    }

    return {
      version: 2,
      generado: opciones.fecha || new Date().toISOString(),
      segmentos: SEGMENTOS,
      acciones: acciones.map(a => ({ o: a.orden, n: a.nombre, s: a.seg, l: a.lin, m: a.nom, b: a.tipo === 'base' ? 1 : 0, t: a.tier || null,
        tr: a.tr, su: a.sumar ? 1 : 0, ca: a.canal ? 1 : 0, pt: a.ptc || null, k: a.atributo === 'CLIENTE' ? 'L' : 'S', q: a.n })),
      promotores: Object.values(promotores).sort((x, y) => x.zona - y.zona)
        .map(p => ({ z: p.zona, n: p.nombre, s: p.spv, r: Object.values(p.rutas).sort((a, b) => a.ruta.localeCompare(b.ruta)) })),
      clientes,
      avisos,
      controlPTC
    };
  }

  // ---------- Cifrado (AES-GCM + PBKDF2, con gzip) ----------
  const ITER = 150000;
  const enc = new TextEncoder();
  const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0));
  function cryptoObj() { return (typeof crypto !== 'undefined' && crypto.subtle) ? crypto : require('crypto').webcrypto; }
  async function derivar(clave, sal) {
    const c = cryptoObj();
    const base = await c.subtle.importKey('raw', enc.encode(clave), 'PBKDF2', false, ['deriveKey']);
    return c.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  }
  async function gzip(bytes) {
    const out = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
    return new Uint8Array(await new Response(out).arrayBuffer());
  }
  async function cifrar(obj, clave) {
    const c = cryptoObj();
    const sal = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12));
    const key = await derivar(clave, sal);
    const datos = Object.assign({}, obj); delete datos.controlPTC; delete datos.avisos;
    const ct = await c.subtle.encrypt({ name: 'AES-GCM', iv }, key, await gzip(enc.encode(JSON.stringify(datos))));
    return { formato: 'drops-distrosol-v2', gzip: true, iter: ITER, sal: b64(sal), iv: b64(iv), datos: b64(ct) };
  }

  const API = { CATALOGO, SEGMENTOS, clasificar, leerGrupo, construir, cifrar, derivar, b64, unb64 };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.DropsCore = API;
})(typeof window !== 'undefined' ? window : globalThis);
