# Cierre académico: UX, capacidad y operación

Corte histórico. Consulta la [validación de fd0a1d1](../guia/02-pruebas.md) para los resultados posteriores. Esta página documenta las [mejoras autónomas](MEJORAS-AUTONOMAS.md) de `f7e34e2`. La siguiente entrega añadió [Yape con revisión manual](PAGOS-MANUALES.md), SHA `ea2d5ec`. Antecedente de mejora posterior: [paginación, red y recuperación cifrada](MEJORAS-OPERACION.md), SHA `ac8b823`. Las mediciones de carga sostenida y los reportes que siguen corresponden a la revisión técnica de cierre: `3c05349b8b2b8e18143f9e983b17c4901fcdd537`. Infraestructura gratuita y subdominios de Render. El objetivo de carga es 20 VUs del perfil programado; no equivale automáticamente a 20 personas reales. Las evidencias de entregas anteriores se conservan como históricas.

## 7. Interfaz y experiencia de usuario — parcial

[CI aprobado](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/48701427347): 167 pruebas Jest, 42 de interfaz y 5 E2E, sin fallidas ni omitidas. Cobertura de líneas del backend medido: 98,66 %; no incluye React ni scripts. El [resumen de CI](evidencias/cierre-academico-3c05349/ci-resumen.json) identifica los reportes y sus hashes.

Se comprobaron móvil (390 px), tableta (768 px), escritorio (1365 px), ancho, foco visible, teclado, carga, errores y estados vacíos. La nueva prueba abre el formulario de catálogo con Enter, lo cierra con Escape y confirma el retorno del foco sin enviar cambios. Los muestreos de contraste de paneles registraron mínimo 7,33:1 sobre 384 elementos ADMIN y 195 CLIENTE; no representan todos los estados ni una auditoría WCAG completa.

Se inspeccionaron visualmente las capturas de [inicio móvil](evidencias/cierre-academico-3c05349/inicio-390.png), [reserva](evidencias/cierre-academico-3c05349/reserva-390.png), [cliente](evidencias/cierre-academico-3c05349/cliente-390.png) y [administrador](evidencias/cierre-academico-3c05349/admin-390.png). Son fixtures de interfaz identificados, no sesiones humanas ni capturas que acrediten el catálogo de operación.

Pendiente: cinco participantes. El [protocolo](USABILIDAD.md), demo y registro están preparados; sus observaciones permanecen en cero hasta realizar las sesiones. No se asignan resultados ficticios.

## 8. Frontend y backend — cubierto para el objetivo académico

E2E verifica dos procesos Next.js, invalidación de caché, asignaciones y pagos concurrentes y dos workers sobre datos locales reales. Los listados usan páginas de 25 y pruebas de permisos y precisión de cursor. Los perfiles sostenidos de 20 y 50 VUs aprobaron; la carga usa un proceso Next instrumentado, no dos instancias bajo carga. El resultado no acredita capacidad ni autoescalado de Render.

El [diagnóstico de conexiones](evidencias/cierre-academico-3c05349/conexiones.json) de solo lectura observó PostgreSQL 17.12, pool de aplicación de 10 conexiones por proceso y cola de 100; el servidor informa max_connections=60 y se accede mediante pooler. Ese máximo no es el cupo libre del proyecto ni el límite de clientes del pooler. La instantánea de conexiones incluye servicios y el propio diagnóstico.

Presupuesto máximo de pools: un proceso web + un worker = 20 conexiones; dos procesos web + un worker = 30. LISTEN ocupa una conexión dentro del pool web. Reservar además margen para servicios gestionados, migraciones y administración, y confirmar límites del proyecto/pooler antes de ampliar instancias. No se configuró autoescalado ni se acredita capacidad del hosting con resultados de CI.

## 9. Base de datos — cubierto para el dataset y perfiles medidos

Los índices de páginas administrativas y agenda están desplegados. El [reporte de planes en CI](evidencias/cierre-academico-3c05349/planes-ci.json) conserva SQL, parámetros sintéticos, entorno, hashes y comparación antes/después con 100.000 reservas y 10.000 alquileres. Se verifican dos páginas idénticas antes/después y 50 identificadores distintos para cada listado administrativo.

La comparación usa una muestra por consulta con calentamiento previo. No demuestra una mejora estadística ni mide aisladamente el coste de escritura de los índices. La muestra histórica no tiene compromisos futuros; próximas puede devolver cero filas. Las pruebas E2E complementan la verificación de concurrencia e inventario.

La [telemetría sostenida](evidencias/cierre-academico-3c05349/carga-resumen.json) registró 193.160 consultas del proceso Next en 20 VUs y 215.156 en 50 VUs, sin errores SQL ni de adquisición de conexiones. Medias de consulta: 5,73 y 24,54 ms; medias de adquisición: 0,33 y 142,02 ms, respectivamente. Se observaron hasta 10 conexiones y el máximo acumulado de cola pasó de 11 a 41. Esa espera justifica mantener el presupuesto del pool y medir antes de ampliarlo, sin aumentar automáticamente conexiones sobre el plan gratuito. Las medias no son percentiles ni tiempo exclusivo de CPU de PostgreSQL. El perfil administrativo registró 708 consultas, media 0,72 ms y adquisición media 0,0083 ms. Los máximos de pool son acumulados desde el arranque, no específicos de ese último perfil.

## 10. Subdominios, DNS, CDN y acceso — cubierto para el alcance acordado

[Publicación por API aprobada](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/48702441594), con respaldo y comprobaciones posteriores. La [verificación](evidencias/cierre-academico-3c05349/despliegue.json) registra DNS, HTTPS, manifests de la misma compilación y HIT de CDN. Se comprobaron [12 assets, 9 rutas y 44 operaciones OpenAPI](evidencias/cierre-academico-3c05349/rutas-publicas.json); las rutas protegidas rechazan consultas sin token. Son comprobaciones HTTP de lectura.

La [configuración real de Supabase](evidencias/cierre-academico-3c05349/auth-config.json) se verificó en la sesión del propietario del proyecto de operación: Site URL `https://ensaya-web.onrender.com` y un único retorno autorizado, `https://ensaya-web.onrender.com/ingresar`. No requirió cambios. El 10 de diciembre de 2026 (Lima), el propietario confirmó la recepción y apertura del correo de prueba. Se observó directamente una sesión autenticada con rol Músico en `/cliente` y el acceso correcto a `/cliente/reservas`, con estado vacío y sin error. La recepción del correo y la apertura del enlace son confirmación del usuario; no se observó directamente el buzón ni el paso intermedio por `/ingresar`. No se desactivó la confirmación ni se registraron datos personales o tokens en la evidencia. No se requiere dominio propio para el alcance acordado.

## 13. k6 — aprobado para el objetivo académico

[Corrida objetivo aprobada](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/48701447992): 20 VUs/10 min, 50 VUs/10 min y administrador 1 VU/60 s, secuenciales y en Supabase local del runner. Umbrales por perfil: p95 < 3.000 ms, errores inesperados < 1 % y cero violaciones de integridad instrumentadas. Los tres perfiles terminaron con código 0 y el entorno cerró correctamente.

| Perfil | Duración de carga | Solicitudes, incluido setup | p95 global | Errores inesperados | Violaciones instrumentadas |
|---|---|---:|---:|---:|---:|
| Cliente 20 VUs | 10 min | 43.063 | 97,63 ms | 0 % | 0 % sobre 5.368 muestras |
| Cliente 50 VUs | 10 min | 47.704 | 1.121,91 ms | 0 % | 0 % sobre 5.992 muestras |
| Administrador 1 VU | 60 s | 237 | 10,91 ms | 0 % | 0 % sobre 236 muestras |

El [resumen](evidencias/cierre-academico-3c05349/carga-resumen.json) y los [reportes completos](evidencias/cierre-academico-3c05349/carga/ejecuciones.json) conservan las métricas sin redondear. Entorno: Node v24.22.3, Linux, cuatro hilos AMD EPYC 7763 y aproximadamente 16 GB compartidos. Dataset inicial: 100.000 reservas, 10.000 alquileres, 20 salas, 100 instrumentos, 200 clientes y un administrador sintéticos. Los tiempos totales, incluido setup, superaron 600 s en cada perfil de cliente y 60 s en administrador. Los perfiles añaden reservas canceladas al dataset a medida que avanzan; no se restablece entre niveles.

El perfil de cliente consulta, reserva, paga de forma simulada y cancela. El administrativo consulta dos páginas de reservas y alquileres y comprueba tamaño e identificadores repetidos. No representa todos los flujos ni una mezcla simultánea de roles. Auth, aplicación, PostgreSQL y k6 comparten el equipo. Se conservan logs, telemetría y resultados incluso cuando falla un perfil.

El estrés hasta 2.000 VUs queda como opción independiente; sus fallos históricos siguen vigentes para aquellas corridas. No se exige alcanzar 2.000 VUs para validar el objetivo académico de 20.
