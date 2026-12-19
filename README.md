# Drops por cliente · Distrosol Cuyo

App informativa para promotores y supervisores: elegís tu nombre → ruta → cliente y ves qué drops
tiene asignados en cada segmento (VALUE, CORE, LATONES, PREMIUM), con alertas de clientes sin CORE o sin LATONES.

## Archivos del repositorio
| Archivo | Qué es | ¿Se toca cada mes? |
|---|---|---|
| `index.html` | La app de promotores | No |
| `datos.enc.json` | La base del mes, **cifrada** con la contraseña | **Sí** (lo único) |
| `generador.html` | Arma `datos.enc.json` a partir de los Excel | No |
| `core.js` | Lógica que usa el generador (lectura de grupos, clasificación, escalas) | Solo si cambian escalas o aparecen acciones nuevas |

Las bases crudas (universo, listados) **nunca** se suben: el `.gitignore` las bloquea.

## Actualización mensual
1. Bajá de Chess el universo y armá los archivos de acciones (una hoja por acción, "Detalle aplicado" en la columna A;
   si el texto es muy largo, repartilo en A1, A2…).
2. Abrí `generador.html` (desde la página publicada: `.../generador.html`), cargá los Excel, poné la contraseña y tocá **Generar**.
3. Revisá los controles (cantidad de clientes por acción y avisos en rojo).
4. Descargá `datos.enc.json` y subilo al repo: **Add file → Upload files** → reemplaza el anterior → **Commit changes**.
5. En 1–2 minutos la app ya muestra los datos nuevos.

## Escalas
Están en `core.js`, en el bloque `ESCALAS` (nombre de la acción en Chess → texto de la escala).
