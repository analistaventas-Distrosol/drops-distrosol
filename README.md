# Drops por cliente · Distrosol Cuyo

## 🔗 Links
- **App para promotores y supervisores:** https://analistaventas-distrosol.github.io/drops-distrosol/
- **Generador de datos (uso interno):** https://analistaventas-distrosol.github.io/drops-distrosol/generador.html

App informativa para promotores y supervisores: elegís tu nombre → ruta → cliente y ves qué acciones
tiene asignadas en cada segmento (VALUE, CORE, PREMIUM, INNOVACIONES), con las escalas por bultos,
los adicionales y el total por tramo. La alerta principal es **"Sin drop en CORE"**.

## Archivos del repositorio
| Archivo | Qué es | ¿Se toca cada mes? |
|---|---|---|
| `index.html` | La app de promotores | No |
| `datos.enc.json` | La base del mes, **cifrada** con la contraseña | **Sí** (lo único) |
| `generador.html` | Arma `datos.enc.json` a partir de los Excel | No |
| `core.js` | Catálogo de acciones: nombre para el promotor, segmento, escalas y sumas | Solo si cambia la estrategia comercial |

Las bases crudas (universo, listados, PTC) **nunca** se suben: el `.gitignore` las bloquea.

## Actualización mensual
1. Bajá de Chess el universo y pegá el "Detalle aplicado" de cada acción en su hoja
   (NUEVO ACCIONAMIENTO K+T, NUEVO ACCIONAMIENTO AS, BBD REF BASE). Si el texto es muy largo, repartilo en A1, A2…
2. Abrí el generador, cargá los **5 archivos**: UNIVERSO ACTUALIZADO, NUEVO ACCIONAMIENTO K+T,
   NUEVO ACCIONAMIENTO AS, BBD REF BASE y REVISION PTC PROMO RETORNABLE.
3. Poné la contraseña (dos veces) y tocá **Generar**.
4. Revisá los controles: clientes, sin drop en CORE, avisos y la tabla **Control PTC vs. listado de Chess**.
5. Descargá `datos.enc.json` y subilo al repo: **Add file → Upload files** → reemplaza el anterior → **Commit changes**.
6. En 1–2 minutos la app ya muestra los datos nuevos (abrila con **Ctrl + F5**).

## Escalas y acciones
Están en `core.js`, en el bloque `CATALOGO`: cada acción se reconoce por el nombre de la hoja de Chess
y tiene su segmento, línea, nombre para el promotor, tipo (base / adicional) y tramos de bultos.
