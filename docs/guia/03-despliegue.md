# 3. Despliegue y operación

[Índice](../README.md) · [Anterior: pruebas](02-pruebas.md) · [Siguiente: histórico](04-historico.md)

## Componentes y configuración

| Parte | Dónde revisarla | Función |
|---|---|---|
| Web Node en Render | [render.yaml](../../render.yaml) | Next.js y API REST. |
| Sitio estático/CDN | Mismo Blueprint | Assets versionados de la misma compilación. |
| Supabase | [Operación](../entrega-integral/OPERACION.md) y configuración privada local | Auth y PostgreSQL de operación. |
| Worker periódico | [worker.yml](../../.github/workflows/worker.yml) | Procesamiento de un lote, heartbeat y cierre. |
| Validación CI | [validacion.yml](../../.github/workflows/validacion.yml) | Comprobaciones ante push y pull request. |
| Publicación | [publicar.yml](../../.github/workflows/publicar.yml) y [scripts](../../scripts/despliegue) | Empaquetado, respaldo, migraciones y publicación. |

## Instalación local de operación

Configurar `.env.local` a partir de `.env.example` de forma privada. Node 24 y `npm ci`. Revisar respaldo y compromisos antes de aplicar `npm run db:migrate`; una instalación nueva puede preparar catálogo con `npm run db:seed`. Estos comandos modifican la base configurada y no forman parte de la demostración de pruebas aisladas.

`npm run dev` inicia desarrollo; `npm run build` y `npm start` usan compilación de producción. `npm run worker` procesa continuamente la conexión configurada y `npm run worker:once` procesa un lote. No proyectar claves ni backups. La demo aislada se prepara con el comando indicado en [exposición](05-exposicion.md).

## Flujo de publicación

1. Exigir CI aprobado para el SHA.
2. Compilar una vez y empaquetar web y assets desde ese build.
3. Publicar paquetes y manifest con hashes.
4. Respaldar cifrado antes de migrar; migraciones con exclusión de migradores, checksum y transacción por archivo.
5. Desplegar CDN y después web; comprobar manifests, SHA, HTTPS, DNS y rutas.

El modo manual del workflow prepara paquetes, respaldo y migraciones; Render se despliega y verifica por separado. El modo API requiere una clave adicional. Un workflow aprobado de preparación no acredita por sí solo un despliegue terminado. Procedimiento completo: [OPERACION.md](../entrega-integral/OPERACION.md).

## Publicación documentada

- [Web pública](https://ensaya-web.onrender.com) y [Swagger](https://ensaya-web.onrender.com/docs).
- [CDN](https://ensayaya-assets.onrender.com).
- Revisión publicada: `0da49420120f71878437dc970b530c8f13691389`, comprobación del 12 de diciembre de 2026.
- [Procedencia](../entrega-integral/evidencias/publica-0da4942/procedencia.json), [CI](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/49022618807) y [publicación](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/49023457196).

Son referencias registradas; abrir esta guía no verifica disponibilidad actual ni publica cambios locales.

## Repetir comprobaciones públicas de solo lectura

Ejecutar desde la raíz, utilizando el SHA que se desea comprobar. Para la publicación documentada:

```powershell
$env:DEPLOY_URL="https://ensaya-web.onrender.com"
$env:ASSET_PREFIX="https://ensayaya-assets.onrender.com"
$env:RELEASE_SHA="0da49420120f71878437dc970b530c8f13691389"
node --import tsx scripts/despliegue/verificar.ts
node scripts/despliegue/comprobar-publico.mjs
```

Los JSON nuevos quedan en `test-results/despliegue`. Un SHA distinto debe investigarse y relacionarse con su release; no asumir que los commits documentales locales son la aplicación publicada.

## Límites de operación

El plan gratuito puede suspender la web y la programación del worker puede retrasarse. El heartbeat acredita una ejecución, no uptime mensual. La [matriz](../entrega-integral/MATRIZ.md) registra la configuración de Supabase y el acceso confirmado. Quedan pendientes las sesiones con participantes. Las pruebas E2E locales no sustituyen esa comprobación de operación. Backup cifrado y prueba de restauración sintética no acreditan un incidente de producción.
