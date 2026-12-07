# Operación, instalación y publicación

## Entornos y límites

Operación utiliza Supabase gestionado. Pruebas y carga utilizan el proyecto Docker local `ensayaya-e2e`, sin enlace al proyecto remoto. No ejecutar simultáneamente E2E y carga: cada runner restablece esa base local. Integración usa PostgreSQL temporal independiente. Restauración crea un contenedor efímero con nombres origen_test y destino_test y lo elimina al finalizar.

Node 24 y `npm ci` instalan versiones del lockfile. Operación requiere `.env.local` a partir de `.env.example`, TLS verificado y rol ADMIN asignado por SQL autorizado. No proyectar ni versionar credenciales. Consultar [README](../../README.md) para comandos.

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
