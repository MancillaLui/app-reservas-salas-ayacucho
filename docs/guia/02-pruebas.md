# 2. Pruebas y evidencias

[Índice](../README.md) · [Anterior: proyecto](01-proyecto.md) · [Siguiente: despliegue](03-despliegue.md)

## Qué herramienta prueba cada cosa

| Tipo | Código | Ejecutar desde la raíz | Resultado nuevo |
|---|---|---|---|
| Tipos | TypeScript y tsconfig | `npm run typecheck` | Terminal. |
| Contrato API | [OpenAPI](../../src/servidor/documentacion/openapi.ts) y [validador](../../scripts/validacion/validar-openapi.ts) | `npm run api:validate` | `test-results/openapi.json`. |
| Unitarias | [tests/unit](../../tests/unit) | `npm run test:unit` | Terminal; dependencias controladas. |
| Unitarias e integración | [tests/integration](../../tests/integration) | `npm run test:verify -- --json --outputFile=test-results/jest-integral.json` | Jest JSON y `coverage/complete`. |
| Interfaz | [tests/browser](../../tests/browser) | `npm run test:ui` | `test-results/browser.json`, capturas y artefactos. |
| E2E real local | [tests/e2e](../../tests/e2e) y [runner](../../scripts/e2e/ejecutar.ts) | `npm run test:e2e` | `test-results/e2e.json`. |
| Carga breve | [negocio.js](../../tests/load/negocio.js) y [runner](../../scripts/carga/local.ts) | `npm run load:local -- --smoke` | `test-results/carga`. |
| Carga completa | Los mismos archivos | `npm run load:local` | 20/50 VUs sostenidos y estrés hasta 2.000. |
| Restauración | [runner de restauración](../../scripts/base-datos/restauracion.ts) | `npm run db:restore:test` | `test-results/recuperacion/resumen.json`. |
| Organización | [validador del repositorio](../../scripts/validacion/verificar-estructura.py) | `npm run repo:validate` | Enlaces, rutas y referencias históricas. |

Node 24 y dependencias del lockfile. Chrome instalado para interfaz en Windows. Docker debe estar funcionando para E2E, carga y restauración; carga también necesita k6. E2E y carga restablecen el proyecto local `ensayaya-e2e`: ejecutarlos secuencialmente. Cerrar la demo de usabilidad antes de ejecutar otros runners que compilen o restablezcan ese entorno. No configurar estos runners contra operación.

## API: Jest y Swagger

Las pruebas automatizadas de API están en integración: construyen solicitudes NextRequest e invocan los handlers con PostgreSQL de pruebas. Verifican validación, 401/403, creación, propiedad y conflictos. Postman no es una dependencia de la entrega.

Swagger permite solicitudes manuales en `/docs`, y `/api/v1/openapi` entrega el contrato. Mostrar GET salas, GET yo sin sesión, creación de reserva y conflicto de horario. Las operaciones privadas requieren token de una cuenta de prueba. La entrega integral documenta 43 operaciones; las cifras anteriores pertenecen a otras revisiones.

## Abrir la cobertura

Después de test:verify, en PowerShell:

```powershell
Start-Process ".\coverage\complete\lcov-report\index.html"
```

Cobertura configurada: módulos del servidor, infraestructura, contratos compartidos, API y OpenAPI. Excluye React, composición, adaptadores llamados cliente.ts, configuración y scripts. Cobertura no equivale a ausencia de defectos.

## Interfaz frente a E2E

Interfaz utiliza fixtures en escenarios privados y lecturas públicas reales. E2E utiliza navegador/API, Supabase Auth local y PostgreSQL reales, cuentas sintéticas y dos procesos Next.js. Pagos y mensajería permanecen simulados por alcance. Ninguna de estas pruebas acredita redirects del proyecto real de Supabase ni sesiones de usabilidad con participantes.

## Dónde ver k6

- [Script integral actual](../../tests/load/negocio.js): consultas y flujos autenticados de reserva, pago simulado y cancelación; umbrales de p95, errores e integridad.
- [Runner y dataset](../../scripts/carga): preparación, ejecución y telemetría.
- [Resultados remotos documentados](../entrega-integral/evidencias/remoto-20261206/carga): k6-20.json, k6-50.json, k6-stress.json, entorno.json y ejecuciones.json.
- [Comparación breve](../entrega-integral/evidencias/comparacion-90ff7d7/procedencia.json): muestra controlada separada de las corridas sostenidas.
- [Script inicial](../../tests/load/reservas.js) y [resultados del Sprint 2](../sprint-2/resultados-finales): referencia histórica.

| Perfil registrado | Solicitudes | p95 | Errores inesperados |
|---|---:|---:|---:|
| 20 VUs sostenidos | 43.107 | 96,39 ms | 0 % |
| 50 VUs sostenidos | 47.036 | 1.115,17 ms | 0 % |
| Estrés hasta 2.000 | 86.029 | 2.105,35 ms | 65,14 % |

El estrés no cumplió el criterio de errores. La carga corresponde a un runner con dataset sintético y no acredita capacidad del hosting gratuito. Consultar [el informe](../entrega-integral/INFORME.md) para entorno, revisiones y límites.

## Evidencia publicada y reportes nuevos

| Referencia | Resultado y procedencia |
|---|---|
| [Versión vigente 0da4942](../entrega-integral/evidencias/publica-0da4942/procedencia.json) | 202 Jest, 2 planes, 47 interfaz y 7 E2E aprobadas. Cobertura de líneas del backend medido del 99,22 %. |
| [Versión anterior f7e34e2](../entrega-integral/MEJORAS-AUTONOMAS.md) | 192 Jest, 47 interfaz y 7 E2E aprobadas. Cobertura de líneas del backend medido del 99,19 %. |
| [Publicación histórica 4b6882b](../entrega-integral/evidencias/publicacion-4b6882b/procedencia.json) | CI: 137 Jest, 38 interfaz y 2 E2E; cobertura de líneas backend 98,63 %. |
| [Validación adicional dfe83eb](../entrega-integral/evidencias/multi-instancia-dfe83eb/procedencia.json) | 137 Jest, 38 interfaz y 3 E2E; dos procesos HTTP y workers concurrentes. Fuentes de aplicación coincidentes con 4b6882b. |
| `test-results` y `coverage` | Salidas locales regenerables e ignoradas por Git; no son automáticamente la evidencia de la publicación. |

Para registrar una corrida nueva, `npm run evidence:delivery` copia reportes disponibles y registra hashes; **actualiza el índice de evidencia**. Ejecutarlo después de revisar qué reportes pertenecen a esa corrida, no como un paso automático de la exposición. No reemplaza ni acredita un CI remoto. La [matriz](../entrega-integral/MATRIZ.md) y los manifests distinguen fuentes, fechas y resultados.
