# EnsayaYa: reservas y alquiler de instrumentos en Ayacucho

Aplicación académica con Next.js, TypeScript, Supabase Auth y PostgreSQL. Reserva de sala por duración real y alquiler externo independiente, con aprobación, pago manual, entrega y devolución. Pago de sala por Yape con revisión manual (simulador configurable para pruebas); mensajería simulada.

## Empieza aquí

| Necesitas | Abrir |
|---|---|
| Entender carpetas, funcionalidades y arquitectura | [1. Proyecto actual](docs/guia/01-proyecto.md) |
| Encontrar API, Jest, E2E, k6 y cobertura | [2. Pruebas y evidencias](docs/guia/02-pruebas.md) |
| Revisar Render, Supabase, CDN y worker | [3. Despliegue y operación](docs/guia/03-despliegue.md) |
| Distinguir entregas y cifras anteriores | [4. Histórico y versiones](docs/guia/04-historico.md) |
| Preparar qué decir, abrir y ejecutar | [5. Guía única de exposición](docs/guia/05-exposicion.md) |

[Índice completo de documentación](docs/README.md). Las fuentes y evidencias originales conservan sus rutas y procedencia.

[Abrir EnsayaYa](https://ensaya-web.onrender.com). Consultar el [cierre académico vigente](docs/entrega-integral/CIERRE-ACADEMICO.md) para versión publicada, pruebas, carga, HTTPS, DNS y CDN. Correo de prueba confirmado por el propietario y acceso autenticado verificado; detalles y límites en el cierre académico.

La documentación vigente está en [la entrega integral](docs/entrega-integral/INFORME.md), su [matriz de 16 criterios](docs/entrega-integral/MATRIZ.md) y la [especificación previa a las mejoras](docs/entrega-integral/ESPECIFICACION.md). Las evidencias de Sprint 1 y Sprint 2 conservan fecha, alcance y resultados históricos; no certifican automáticamente esta revisión.

## Inicio

Requisitos: Node 24, npm y una cuenta/proyecto Supabase para operación. Copiar `.env.example` a `.env.local` y completar la configuración privada. No versionar credenciales. `npm ci`, `npm run db:migrate`, `npm run db:seed`, `npm run dev`. Ejecutar migraciones de operación solo después de revisar backup y compromisos existentes. El seed no inventa tarifas de alquiler ni sobrescribe las configuradas.

Público: `/`, `/reservar`, `/instrumentos`. Acceso: `/ingresar`. Cliente: `/cliente`. Administrador: `/admin`. API REST: `/api/v1`. OpenAPI y Swagger: `/api/v1/openapi` y `/docs`. El rol ADMIN se asigna en el servidor, nunca por metadatos editables del usuario.

## Verificación

| Comando | Alcance |
|---|---|
| `npm run typecheck` | Tipos de todo el proyecto |
| `npm run test:unit` | Unitarias con dependencias controladas |
| `npm run test:verify -- --json --outputFile=test-results/jest-integral.json` | Unitarias e integración con PostgreSQL temporal local |
| `npm run test:ui` | Compilación e interfaz Playwright; fixtures privados identificados |
| `npm run test:e2e` | Supabase local en Docker, Auth/API/BD reales, datos desechables |
| `npm run api:validate` | OpenAPI y referencias |
| `npm run repo:validate` | Enlaces, estructura y evidencias históricas protegidas |
| `npm run db:restore:test` | Backup/restauración en contenedor PostgreSQL desechable |
| `npm run load:local -- --smoke` | Dataset grande y carga breve local |
| `npm run load:objetivo` | 20/50 VUs durante diez minutos y administrador 1 VU/60 s; también es el valor predeterminado de load:local |
| `npm run load:stress` | Estrés exploratorio independiente hasta 2.000 VUs |
| `gh workflow run comparacion.yml --ref main` | Comparación secuencial de 5 VUs/60 s con consultas y adquisición de conexiones |
| `npm run evidence:delivery` | Manifest con hashes y copias de reportes disponibles |

Docker debe funcionar para E2E, restauración y carga. E2E y carga comparten el proyecto local `ensayaya-e2e`: ejecutarlos secuencialmente. Los runners no cargan `.env.local` y obtienen las conexiones de la CLI local. Nunca apuntar pruebas destructivas al proyecto de operación. En Windows la interfaz usa Chrome instalado; CI instala sus navegadores.

La cobertura global de Jest mide módulos del servidor, infraestructura, contratos compartidos, API REST y OpenAPI. Excluye React, composición, adaptadores llamados `cliente.ts`, configuración y scripts; se complementa con interfaz, E2E y comprobaciones operativas. E2E arranca dos procesos Next.js y verifica también workers concurrentes sobre datos sintéticos.

## Arquitectura y operación

Monolito modular: Usuarios, Catálogo, Reservas, Pagos y Alquileres. Separación de dominio, aplicación e infraestructura verificada por pruebas. Consultar [arquitectura](docs/sprint-2/ARQUITECTURA.md), [SDD](docs/sprint-2/SDD.md) y [trazabilidad](docs/sprint-2/TRAZABILIDAD.md).

La coordinación de inventario bloquea recursos afectados en orden determinista. Las lecturas no toman un bloqueo global. El catálogo tiene TTL de 30 s, cargas compartidas e invalidación entre instancias por PostgreSQL NOTIFY. Disponibilidad e importes finales consultan la base.

Listados paginados `{items,nextCursor}`: límite predeterminado 25, máximo 100, filtros antes de paginar. El historial completo queda en el detalle. Los indicadores de inicio describen una página; Reportes agrega el período completo.

`npm run worker` ejecuta procesamiento continuo local; `npm run worker:once` permite ejecuciones periódicas remotas. Consultar [operación y publicación](docs/entrega-integral/OPERACION.md). El alojamiento gratuito y los cron de GitHub no acreditan un SLA. La revisión pública identificada y sus comprobaciones se conservan en la matriz; los commits posteriores de pruebas y documentación no cambian por sí solos el despliegue.

Autor: Luis Alejandro Mancilla Apcho. Curso: Arquitectura de Software.

## Pago y objetivo actual

El objetivo del proyecto es unas 20 personas simultáneas; 2.000 VUs se conservan como estrés exploratorio. [Corrección de pago y escenarios locales](docs/entrega-integral/PAGO-RECUPERACION.md): consulta autorizada de estado, recuperación sin repetir cobro y separación del comprobante. Los escenarios avanzados no se habilitan en operación.
