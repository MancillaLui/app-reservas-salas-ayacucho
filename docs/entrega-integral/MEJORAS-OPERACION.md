# Mejora de operaciones y recuperación — 11 de diciembre de 2026 (Lima)

Versión técnica y publicada: `ac8b823a42ddf1cfe53920c89dfd1eccfccf71bc`. [CI aprobado](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/48718304575) antes de [publicación por API aprobada](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/48719286521).

## Cambios

- Pagos y comprobantes: páginas de 25, filtros en SQL, cursor estable por fecha e ID y búsqueda por identificador completo de reserva. Los endpoints antiguos conservan su contrato de array. Prueba con 231 registros sin duplicados y recuperación de un pago incierto antiguo. Nuevos índices con tiempos de espera acotados, sin cambios a datos ni permisos.
- Red: un único intento, timeout de 20 segundos y errores legibles para desconexión, cancelación y respuesta no JSON. Una mutación interrumpida pide comprobar su estado antes de volver a enviarla; no se reintentan pagos ni reservas automáticamente.
- Respaldo: producción y prueba comparten ENSAYAYA1/AES-256-GCM. El ensayo guarda y lee el archivo cifrado, descifra en memoria y restaura en PostgreSQL desechable. Rechaza clave incorrecta y archivo alterado; compara las 13 tablas public, incluyendo pagos, comprobantes e historiales con datos sintéticos.

## Resultados

[Resumen de CI](evidencias/operaciones-ac8b823/ci-resumen.json): 178 pruebas Jest, 44 de interfaz y 5 E2E aprobadas, sin omitidas ni fallidas. También aprobaron TypeScript, OpenAPI, planes SQL, comprobación técnica de demo y [carga breve](evidencias/operaciones-ac8b823/carga-smoke.json).

[Restauración cifrada](evidencias/operaciones-ac8b823/restauracion-cifrada.json): cantidades y hashes coincidentes en todas las tablas public; rechazo de clave y alteración confirmado. Los tiempos pertenecen al runner con datos sintéticos, no acreditan RTO/RPO ni recuperación de Auth gestionado.

[Despliegue](evidencias/operaciones-ac8b823/despliegue.json): DNS, HTTPS, salud, coincidencia de manifests y respuestas de assets registradas. [Comprobación pública posterior](evidencias/operaciones-ac8b823/rutas-publicas.json): 12 assets, 9 rutas y 46 operaciones OpenAPI; SHA esperado verificado. La publicación ejecutó respaldo cifrado y migraciones antes de desplegar CDN y web.

La corrida 20/50 VUs de diez minutos sigue correspondiendo a `3c05349`; no se presenta como repetida para esta versión. Los [resultados académicos previos](CIERRE-ACADEMICO.md) se conservan con su procedencia. Continúan pendientes la validación humana de requisitos y las cinco sesiones de usabilidad. [Manifest y hashes de estas evidencias](evidencias/operaciones-ac8b823/procedencia.json).
