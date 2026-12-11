# Operación, instalación y publicación

## Entornos y límites

Operación utiliza Supabase gestionado. Pruebas y carga utilizan el proyecto Docker local `ensayaya-e2e`, sin enlace al proyecto remoto. No ejecutar simultáneamente E2E y carga: cada runner restablece esa base local. Integración usa PostgreSQL temporal independiente. Restauración crea un contenedor efímero con nombres origen_test y destino_test y lo elimina al finalizar.

Node 24 y `npm ci` instalan versiones del lockfile. Operación requiere `.env.local` a partir de `.env.example`, TLS verificado y rol ADMIN asignado por SQL autorizado. No proyectar ni versionar credenciales. Consultar [README](../../README.md) para comandos.

El runner de integración cierra exclusivamente sus procesos temporales. En Windows, `taskkill` tiene un plazo máximo y, si falla, se intenta detener el proceso mediante su handle de Node; se confirma su salida y se eliminan los listeners de espera. Después de detener PostgreSQL se libera su referencia en embedded-postgres para impedir que el hook de salida espere otra vez un evento ya ocurrido. Los fallos de cierre se conservan como errores; no se borran directorios ni se cierran procesos por nombre.

## E2E con dos instancias

Para sesiones humanas, `npm run test:e2e -- --usabilidad` conserva abierta una demo local con Auth/PostgreSQL reales y worker continuo, usando únicamente cuentas y datos sintéticos. Ctrl+C detiene sus procesos y después Supabase local. Ese modo no ejecuta Playwright ni publica datos en operación. Seguir [el protocolo](USABILIDAD.md).

`npm run test:e2e` prepara Supabase local, compila una vez y Playwright inicia procesos Next independientes en 3108 y 3109. La tercera prueba verifica dos conexiones LISTEN antes de cambiar el catálogo, propaga cambios antes del TTL, enfrenta reservas/pagos/aprobaciones de stock y ejecuta dos workers `--once`. Los fixtures de inventario histórico y de devolución atrasada se modifican exclusivamente con URL de base loopback; el runner detiene los procesos y contenedores de pruebas al cerrar. [Evidencia real](evidencias/multi-instancia-dfe83eb/procedencia.json).

## Worker

`npm run worker:once` procesa un lote, escribe heartbeat y termina con código significativo y timeout de 55 s. `npm run worker` conserva el modo continuo local. Outbox reclama filas con SKIP LOCKED; dos workers no reclaman el mismo lote. `/api/v1/admin/operacion` requiere ADMIN y devuelve heartbeat y estado del pool de esa instancia, sin credenciales.

GitHub Actions programa el worker cada cinco minutos con `concurrency` y timeout. Solo se activa al establecer `WORKER_ENABLED=true` después de desplegar migraciones y configurar `DATABASE_URL` en el entorno production. Una programación de GitHub puede retrasarse o no ejecutarse; no se promete entrega puntual ni SLA. La disponibilidad ignora pendientes vencidas independientemente del scheduler.

## Publicación de la misma compilación

1. CI valida el SHA de main: tipos, OpenAPI, Jest/PostgreSQL, interfaz, E2E/Supabase local, carga breve y restauración. Reportes disponibles como artefactos.
2. El workflow manual publicar exige éxito de CI para ese SHA. Compila una vez con claves públicas y ASSET_PREFIX del entorno de producción. BUILD_ID es el SHA.
3. Empaqueta web y assets desde la misma carpeta `.next`. La CDN recibe exclusivamente estáticos; nunca `.next/server`, configuración privada ni `.env`. Publica archivos tar.gz y manifest con hashes en una release identificada por SHA.
4. Antes de migrar operación, pg_dump PostgreSQL 17 verifica TLS y produce un backup cifrado AES-256-GCM. Solo el archivo cifrado se guarda como artefacto durante siete días. Conservar BACKUP_ENCRYPTION_KEY de 32 bytes base64 fuera del repositorio. Formato: cabecera ENSAYAYA1, IV de 12 bytes, tag de 16 bytes y ciphertext.
5. Migrador serializado con bloqueo de sesión, checksum y transacción por archivo. Un fallo impide desplegar. Las migraciones son aditivas para mantener operable la revisión anterior; no automatizar reversión destructiva.
6. Configurar ambos servicios Render gratuitos con autodespliegue desactivado. El workflow actualiza RELEASE_SHA y despliega CDN primero. Descarga y verifica los hashes de la release, después despliega web y comprueba HTTP/DNS/HTTPS.

Variables GitHub production: `ASSET_PREFIX`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `DEPLOY_URL`, `RENDER_CDN_SERVICE`, `RENDER_WEB_SERVICE`. Secretos: `DATABASE_URL`, `RENDER_API_KEY`, `BACKUP_ENCRYPTION_KEY`. El token de Render se guarda únicamente como secreto. Render necesita RELEASE_SHA en ambos servicios, ASSET_PREFIX y conexión privada en web. No crear servicios que tengan un plan distinto de free/static.

El servicio web gratuito puede suspenderse. CDN cubre JS/CSS bajo `/_next/static`, con caché inmutable de archivos versionados. `assetPrefix` no cambia automáticamente las URLs de public. El script verificar registra cabeceras reales y no interpreta la ausencia de una cabecera HIT como acierto demostrado.

### Adopción inicial del servicio existente

Primero se revisa y aprueba el plan de Render que desactiva el autodespliegue. Si main todavía es la revisión histórica sin descargador, el comando conserva su compilación habitual y el estático muestra un marcador; ese marcador no acredita entrega mediante CDN. Después se integra una revisión aprobada por CI, se publica su release y se despliegan los paquetes verificables en orden CDN/web. Las revisiones nuevas que incluyen el descargador fallan si falta la release; no compilan silenciosamente otra versión.

La conexión Render permite publicar manualmente mediante sus herramientas. El workflow ofrece `deployment=manual` (predeterminado): publica los paquetes, respalda y migra, pero deja explícitamente pendiente el despliegue y su verificación. `deployment=api` automatiza también Render y requiere `RENDER_API_KEY`, que la conexión no permite generar. No confundir una preparación aprobada con un despliegue verificado.

## Recuperación y estado real

Comparación breve reproducible: `gh workflow run comparacion.yml --ref main`. Ejecuta secuencialmente `05b5bf0` y la versión actual con el mismo Node, dependencias fijadas y dataset, cinco VUs y 60 s por revisión. El preload `scripts/carga/telemetria.cjs` se activa únicamente en el servidor de carga: mide consultas del cliente PG y adquisición de conexiones, sin guardar SQL ni parámetros. Los JSON de inicio/fin permiten calcular diferencias; el tiempo SQL incluye red/decodificación y la adquisición incluye conexiones nuevas. También se conserva el máximo de solicitudes en cola. No se instala en Render.

El runner admite `CARGA_APP_DIR` y `CARGA_RESULT_DIR` solo dentro del workspace; el destino debe estar bajo `test-results`. Los perfiles habituales y el smoke también registran telemetría a partir de esta mejora. Las corridas históricas sin ella conservan ese límite. La comparación breve no acredita capacidad sostenida ni superioridad estadística; el listado anterior tiene un tope fijo de 200 y el actual solicita una página de 25.

Para repetir las comprobaciones de solo lectura, configurar `RELEASE_SHA`, `DEPLOY_URL` y `ASSET_PREFIX`, y ejecutar `node --import tsx scripts/despliegue/verificar.ts` y `node scripts/despliegue/comprobar-publico.mjs`. El primer comando comprueba identidad de web/CDN, HTTPS, DNS y cabeceras; el segundo verifica los assets enlazados desde el inicio, rutas públicas y rechazo de rutas protegidas sin token. Los JSON quedan en `test-results/despliegue`.

Entrega comprobada: SHA `4b6882b7c20fce1697041feaecb5f1ac1fbf7360`, [release y paquetes](https://github.com/MancillaLui/app-reservas-salas-ayacucho/releases/tag/entrega-4b6882b7c20fce1697041feaecb5f1ac1fbf7360), [CI de main](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/47702315926), [publicación manual](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/47702985569) y [worker](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/47702454320). La misma revisión está en web y CDN; los commits posteriores de documentación registran la comprobación, sin cambiar la aplicación desplegada. El backup de Actions está cifrado; no asumir que un artefacto de este repositorio público es privado. Mantener la clave separada.

`npm run db:restore:test` compara cantidades y hashes de siete grupos de datos tras restaurar 100.000 reservas y 10.000 alquileres sintéticos. El tiempo técnico medido no constituye RTO/RPO de operación.

La infraestructura y los workflows preparados no equivalen a un despliegue ejecutado. El estado comprobado se registra en [matriz](MATRIZ.md) y en los manifests de evidencia. Las validaciones con participantes, la exposición oral y el uptime mensual requieren observación humana o tiempo adicional.

## Criterios para ampliar capacidad

Objetivo académico: 20 personas simultáneas. VUs de k6 representan el perfil programado, no equivalen automáticamente a personas. Antes de ampliar, repetir el perfil de diez minutos en un entorno comparable al alojamiento previsto, con p95 < 3 s, errores inesperados < 1 % y cero violaciones de integridad instrumentadas. Conservar SHA, hardware, dataset y resultados; no sustituir las corridas históricas.

`npm run load:objetivo` (también `npm run load:local`) ejecuta secuencialmente 20 VUs/10 min, 50 VUs/10 min y administrador 1 VU/60 s. `npm run load:stress` ejecuta únicamente las etapas de estrés hasta 2.000 VUs. El workflow Carga representativa y estrés permite elegir objetivo (predeterminado) o stress; el fallo de estrés no cambia el resultado guardado de una corrida objetivo distinta. `--smoke` verifica clientes 2 VUs/15 s y administrador 1 VU/5 s. `--comparison` conserva 5 VUs/60 s del cliente. Se rechazan opciones desconocidas o combinadas.

El dataset mantiene 200 clientes sintéticos y añade un administrador independiente (201 perfiles totales), con rol asignado en PostgreSQL local. Su credencial desechable se guarda únicamente bajo tmp, no en artefactos. La carga administrativa consulta las primeras dos páginas de reservas y alquileres, comprueba el tamaño máximo de página y ausencia de identificadores repetidos dentro de cada par de páginas. No crea ni modifica reservas o alquileres; la autenticación puede actualizar el perfil. No representa todos los flujos administrativos. Los perfiles son secuenciales, no una mezcla simultánea de roles. Se guardan plan-ejecucion.json y resultados por perfil al terminar cada ejecución, además de telemetría y logs; un fallo conserva los reportes anteriores.

Frontend: comprobar tiempos de navegación y descarga en móvil, tamaño de JS/CSS y cabeceras de los assets. La CDN cubre `/_next/static`, no todas las respuestas de la API. Repetir los recorridos de reserva y alquiler después de cualquier cambio.

Backend: ampliar instancias solo si el plan lo permite y las mediciones lo justifican. Antes, repetir E2E de dos procesos, confirmar NOTIFY y workers concurrentes. Mantener los mismos secretos/configuración por instancia y comprobar salud y versión tras desplegar. Las pruebas locales no demuestran balanceo de tráfico en Render.

Base de datos: cada proceso Database tiene un pool máximo de 10 conexiones por defecto; LISTEN ocupa una mientras está conectado. Presupuestar `DATABASE_POOL_MAX × procesos web + pools de workers y scripts + margen administrativo` contra el límite real del proveedor. No aumentar instancias sin ese cálculo. Registrar cola del pool, timeouts y consultas lentas antes de modificar límites.

Configuración del backend (solo servidor, nunca `NEXT_PUBLIC_`):

| Variable | Predeterminado | Valores permitidos | Efecto |
|---|---|---|---|
| `DATABASE_POOL_MAX` | 10 | Entero de 2 a 100 | Máximo de conexiones por proceso; mínimo 2 para permitir LISTEN y consultas |
| `DATABASE_POOL_MAX_WAITING` | 100 | Entero de 1 a 10000 | Rechaza nuevas consultas/transacciones con 503 cuando la cola alcanza el límite |

Omitir las variables conserva el comportamiento anterior. Valores vacíos, decimales o fuera de rango producen `CONFIGURACION_INVALIDA`, sin incluir su contenido en el mensaje. Tras cambiar configuración, reiniciar/desplegar los procesos. El endpoint autorizado `GET /api/v1/admin/operacion` informa el máximo configurado de esa instancia junto con conexiones totales, libres y en espera; no agrega otros procesos. El guard de cola es una protección de admisión, no un límite de usuarios concurrentes ni una garantía de latencia. Cambiar estos límites exige repetir mediciones; no acredita por sí solo mayor capacidad.

Para justificar índices, usar EXPLAIN (ANALYZE, BUFFERS) sobre lecturas representativas en la base sintética, con el mismo dataset antes/después. Revisar filas examinadas, buffers y tiempo; no crear índices solo por intuición. Réplicas y particionamiento quedan como opciones futuras si el volumen y las mediciones lo requieren, no como requisitos para 20 personas.

### Diagnóstico reproducible de consultas

`npm run db:plans:local` crea un PostgreSQL temporal independiente, aplica las migraciones y genera 100.000 reservas y 10.000 alquileres sintéticos. No necesita Docker, credenciales ni `.env.local`. Guarda `test-results/planes/resumen.json` con SHA, cambios locales, hash del lockfile, equipo, dataset, SQL parametrizado y planes completos de seis consultas: primera página de reservas y alquileres para CLIENTE/ADMIN y próximas reservas para ambos roles. El SQL se obtiene de los repositorios actuales, evitando mantener consultas simplificadas separadas. El runner cierra su proceso al terminar y conserva el directorio temporal para inspección.

Los planes se ejecutan con `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)` en una transacción READ ONLY y timeout de 15 segundos por consulta. La herramienta rechaza conexiones no locales. El test confirma que se mantienen las cantidades de reservas y alquileres. Las corridas de `load:local` también incorporan estos planes en `entorno.json`, bajo `planes.aplicacion`, antes de la carga; no se atribuyen estos datos a corridas históricas.

Comparar `Execution Time`, buffers, filas y nodos del plan dentro del mismo entorno. La muestra usa un histórico sin compromisos futuros, por lo que las consultas de próximas reservas pueden devolver cero filas. Es una muestra por consulta en orden fijo: no demuestra capacidad, contención, ni una reducción estadística de latencia. Para justificar un índice nuevo, repetir el diagnóstico con dataset y entorno equivalentes, y conservar ambos reportes. No trasladar conclusiones de este equipo al plan gratuito de Render.

La migración `20261211022604_optimizar_listados_admin.sql` añade índices de páginas administrativas por `(creada_en DESC,id DESC)` en reservas y alquileres, y de agenda por `(fin,inicio,id)` en reservas. Los índices de reservas incluyen únicamente `tipo='RESERVA'`. Se conserva el filtro por fin para ensayos que cruzan medianoche. No cambia los datos, permisos, reglas de vencimiento ni los cursores. Los índices ocupan espacio adicional y añaden trabajo a las escrituras; no se ha medido aquí su impacto bajo carga sostenida.

El diagnóstico ahora mide antes/después de la migración en la misma base, con calentamiento en ambas fases y verificación de las dos primeras páginas. CI ejecuta `db:plans:local` y conserva el reporte en sus artefactos. La creación de índices ocurre en la transacción del migrador, con `lock_timeout=5s` y `statement_timeout=60s`; puede bloquear escrituras durante su construcción. Si encuentra actividad incompatible o excede el plazo, revierte el archivo y el despliegue falla para reintentar después. No se promete migración sin bloqueo. [Muestra local inicial](evidencias/listados-admin-local/resumen.json).

## Cierre operativo y pendientes con el propietario

- GitHub y Render: configuración y despliegue por API aprobados para `3c05349`. Las ejecuciones y comprobaciones se enlazan en [CIERRE-ACADEMICO.md](CIERRE-ACADEMICO.md).
- Supabase: Site URL y retorno `/ingresar` verificados; el propietario confirmó el correo el 10 de diciembre de 2026 (Lima) y se observó acceso autenticado a la aplicación. [Evidencia y límites](evidencias/cierre-academico-3c05349/auth-config.json).
- Requisitos: entrevistar al responsable del local y músicos; confirmar tarifas, duración, cancelaciones, aprobación y devolución. Registrar acuerdos y discrepancias antes de cambiar reglas.
- Usabilidad: ejecutar las cinco sesiones del protocolo USABILIDAD.md. Completar el registro solo con observaciones reales y priorizar bloqueos encontrados. Las pruebas automáticas no reemplazan estas sesiones.
- Dominio propio: únicamente si la rúbrica lo exige, aportar el nombre de dominio y acceso al proveedor DNS. Los subdominios existentes permiten documentar DNS/CDN sin comprar otro dominio.

Los reportes de verificación del despliegue por API se conservan como artefactos de Actions durante 14 días. En modo manual no se genera automáticamente evidencia de que Render haya desplegado.

## Paginación de operaciones, transporte y recuperación cifrada

Las pantallas de pagos y comprobantes usan `GET /api/v1/admin/pagos/pagina` y `GET /api/v1/admin/notificaciones/pagina`, con `{items,nextCursor}`, 25 resultados por defecto y máximo 100. Los filtros de estado se aplican en SQL antes del límite. Pagos admite `REEMBOLSO`; comprobantes permite `reservaId` completo. Ambos admiten `desde`/`hasta` inclusivos por fecha de creación en Lima y cursor estable por fecha e ID. Cambiar filtros reinicia la navegación. Los indicadores son de la página actual. Los endpoints antiguos conservan su respuesta de array limitada a 200 para compatibilidad; las pantallas ya no dependen de ellos.

La migración de índices de operaciones usa límites de espera de 5 s y ejecución de 60 s; añade coste de almacenamiento/escritura y puede bloquear durante su creación. No modifica datos ni permisos. El smoke administrativo incluye las nuevas páginas.

El transporte del cliente realiza un único intento y limita a 20 s la petición y lectura del cuerpo. Distingue error de red, timeout, cancelación y respuesta no JSON. Una mutación interrumpida puede haberse aplicado: el mensaje pide comprobar el estado antes de enviarla otra vez. No introduce reintentos de reservas ni pagos.

`db:restore:test` ahora usa las mismas funciones de cifrado que la publicación (ENSAYAYA1, AES-256-GCM), guarda y vuelve a leer únicamente el archivo cifrado, descifra en memoria y restaura en una base desechable. Rechaza clave incorrecta y alteración del archivo; compara cantidades y hashes de todas las tablas del esquema public. Genera pagos, notificaciones e historiales sintéticos con los servicios del negocio. No acredita recuperación del servicio Auth gestionado ni RTO/RPO de producción. El reporte se conserva en `test-results/recuperacion/resumen.json`; nunca se utiliza la clave real de producción en esta prueba.
