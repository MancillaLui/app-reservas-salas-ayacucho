# 5. Guía única de exposición

[Índice](../README.md) · [Anterior: histórico](04-historico.md)

Guion de 20–25 minutos, desde Sprint 2 hasta publicación. El [resumen de defensa](../entrega-integral/DEFENSA.md) conserva una alternativa de doce minutos y preguntas frecuentes. Esta es la entrada para preparar archivos, comandos y evidencias.

## Antes de comenzar

Para mostrar Yape, utiliza solo una reserva sintética en modo manual local. Adjunta una imagen de prueba, comprueba que el turno sigue en revisión y abre el comprobante con una sesión ADMIN separada. Explica por qué la captura no confirma un depósito. En modo simulado, identifica la decisión del simulador como un escenario distinto. [Flujo de verificación](../entrega-integral/PAGOS-MANUALES.md).

Usa la [matriz técnica](../entrega-integral/MATRIZ.md) para respaldar las cifras. Las diapositivas de cortes anteriores pueden conservar resultados históricos.

En VS Code, abrir la raíz del proyecto. Los comandos siguientes se ejecutan allí:

```powershell
cd "C:\Users\ALEJANDRO\Desktop\Lab Arquitectura de software\Proyecto\app-reservas-salas-ayacucho"
node --version
docker version
```

Node 24 y dependencias instaladas con `npm ci`. Docker funcionando para E2E, recuperación y carga; Chrome para interfaz y k6 para carga. Preparar cuentas sintéticas y resultados antes de exponer. Mantener cerrados `.env.local`, tokens, paneles de secretos y backups privados.

## Recorrido por partes

| Orden y tiempo | Abrir o mostrar | Explicación central |
|---|---|---|
| 1 · 1 min | [README](../../README.md) e inicio de la web | Problema, CLIENTE/ADMIN, sala a S/20 y alquiler externo independiente. |
| 2 · 2 min | [SDD](../sprint-2/SDD.md) y [trazabilidad](../sprint-2/TRAZABILIDAD.md) | Requisito → criterio → tarea → prueba. Ejemplo: 90 minutos S/30. |
| 3 · 2 min | [Arquitectura](../sprint-2/ARQUITECTURA.md), [módulos](../../src/servidor/modulos) y [composición](../../src/servidor/composicion.ts) | Monolito modular, cinco módulos, Clean Architecture y dependencias por contratos. |
| 4 · 4 min | Demo local preparada | Cliente reserva, paga con simulador, consulta, reprograma y cancela. ADMIN aprueba alquiler, registra pago manual, entrega y devolución. |
| 5 · 2 min | [Migraciones](../../supabase/migrations), [bloqueos](../../src/servidor/infraestructura/persistencia/bloqueos.ts) y [ocupación](../../src/servidor/infraestructura/persistencia/ocupacion.ts) | Transacciones, exclusión GiST, coordinación por recursos e inventario compartido. |
| 6 · 2 min | [Route handler](../../src/app/api/v1/%5B...ruta%5D/route.ts), [OpenAPI](../../src/servidor/documentacion/openapi.ts) y Swagger | Entrada HTTP, validación, permisos, servicios y JSON; 43 operaciones documentadas. |
| 7 · 1 min | [Caché](../../src/servidor/infraestructura/cache) y [servicio Catálogo](../../src/servidor/modulos/catalogo/aplicacion/catalogo-service.ts) | TTL 30 s, cargas compartidas e invalidación entre instancias; disponibilidad en BD. |
| 8 · 2 min | [Unitarias](../../tests/unit), [integración](../../tests/integration) y cobertura HTML | Reglas, arquitectura, permisos, concurrencia y alcance medido. |
| 9 · 1 min | [Interfaz](../../tests/browser), [E2E](../../tests/e2e) y reportes | Diferenciar fixtures de Auth/API/PostgreSQL reales locales. |
| 10 · 2 min | [k6 actual](../../tests/load/negocio.js) y [resultados](../entrega-integral/evidencias/remoto-20261206/carga) | Patrón, VUs, p95, errores y estrés que no alcanzó su umbral. |
| 11 · 1 min | [Worker](../../scripts/operacion/worker.ts) y restauración sintética | Procesamiento diferido, heartbeat, fallos y recuperación probada. |
| 12 · 2 min | [Workflows](../../.github/workflows), [render.yaml](../../render.yaml), Render y [publicación](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/49063780510) | CI aprobado, mismo build web/CDN y comprobación de revisión. |
| 13 · 1 min | [Matriz](../entrega-integral/MATRIZ.md) | Qué se demostró, qué falló y qué permanece pendiente. |

## Qué decir y demostrar

**Introducción:** “En el Sprint 1 diseñamos la arquitectura; en el Sprint 2 la implementamos y validamos. Las mejoras posteriores separaron la sala y el alquiler externo y reforzaron operación y pruebas.”

**Arquitectura:** mostrar Reservas: presentación valida con Zod, aplicación coordina, dominio define reglas/contratos e infraestructura implementa PostgreSQL. Señalar Repository, Adapter e inyección en composición. [SOLID](../arquitectura/03-diseño-de-software/principios-de-diseno.md) sirve para explicar responsabilidad única y dependencia hacia interfaces.

**Demo:** la reserva es solo de sala. La solicitud externa no garantiza unidades hasta aprobarse. Entrega exige pago manual registrado; atraso conserva unidades hasta devolución. Cancelar la reserva de ensayo al terminar libera su horario. Mostrar historial e importes persistidos.

**Base de datos:** buscar `reservas_sala_sin_cruces` en migraciones y mostrar la relación con una respuesta 409. Explicar céntimos y hora de Lima. Los equipos usan pico simultáneo de ocupación y protocolo transaccional, no una restricción SQL agregada equivalente a la de sala.

**API:** en Swagger ejecutar GET salas (200), GET yo sin sesión (401), ruta administrativa con CLIENTE (403), creación válida (201) y repetición de sala/horario activo (409). Mostrar método, URL, cuerpo, código y JSON. Autorizar con token sintético sin proyectarlo. La API se prueba automáticamente con Jest; Swagger es documentación y exploración manual.

**Caché:** mostrar `get` y `invalidate`. Se reutilizan listas de salas/equipos, se comparte carga simultánea y NOTIFY comunica cambios. Las decisiones de asignación consultan PostgreSQL.

**Pruebas:** elegir una regla, una comprobación de permisos y una concurrencia. Mostrar resultado y cobertura. La cobertura backend no incluye React ni certifica ausencia de errores. Interfaz con fixtures y E2E reales de pruebas tienen alcances distintos.

**k6:** mostrar opciones, solicitudes, umbrales y resumen. Las corridas sostenidas de 20 y 50 VUs aprobaron en el entorno medido. El estrés hasta 2.000 registró 65,14 % de errores inesperados y falló. No inferir capacidad de Render gratuito.

**Publicación:** abrir CI del SHA publicado, release, servicios Render y manifests. La publicación manual del workflow y la comprobación posterior de Render son pasos distintos. Explicar que HTTPS y un heartbeat no acreditan disponibilidad mensual.

## Qué ejecutar antes de exponer

Ejecutar secuencialmente y conservar la fecha de cada resultado:

```powershell
npm run typecheck
npm run api:validate
npm run repo:validate
npm run test:verify -- --json --outputFile=test-results/jest-integral.json
npm run test:ui
npm run test:e2e
npm run db:restore:test
```

Si se necesita una comprobación nueva de carga breve:

```powershell
npm run load:local -- --smoke
```

La carga completa (`npm run load:local`) incluye diez minutos por nivel sostenido y estrés, además de preparación; ejecutarla antes, no esperar su final durante una defensa breve. E2E y carga restablecen el mismo Supabase local y no deben correr juntos.

Abrir cobertura después de Jest:

```powershell
Start-Process ".\coverage\complete\lcov-report\index.html"
```

## Qué mantener abierto para la demostración

Después de terminar las pruebas anteriores:

```powershell
npm run test:e2e -- --usabilidad
```

Mantiene una demo en http://127.0.0.1:3108 con cuentas sintéticas indicadas en terminal, Auth/PostgreSQL locales y worker continuo. No ejecuta la suite Playwright. Ctrl+C y esperar el cierre antes de otros runners que compilen o restablezcan el entorno.

Para mostrar una comprobación breve en vivo puede ejecutarse `npm run api:validate`. Para publicación, usar las comprobaciones de solo lectura de [despliegue](03-despliegue.md). Los comandos `db:migrate`, `db:seed`, `worker` y `worker:once` operan sobre la conexión configurada: no usarlos como si fueran pruebas aisladas ni republicar para enseñar una ejecución ya documentada.

## Qué resultados puedes citar

- La validación de `fd0a1d1` aprobó 202 Jest, 2 planes SQL, 50 pruebas de interfaz y 7 E2E.
- La versión vigente aprobó la carga breve. En la revisión f7e34e2, el perfil mixto de 20 clientes y un administrador registró un p95 de 617,10 ms en 60 segundos en el entorno de pruebas.
- Carga sostenida de f7e34e2: 20 VUs, p95 88,13 ms; 50 VUs, p95 1.015,34 ms; cero errores inesperados en esas corridas.
- Estrés: hasta 2.000 VUs, 65,14 % de errores inesperados; objetivo no cumplido en esa corrida.
- Publicación comprobada el 12 de diciembre de 2026. Una corrida nueva debe presentarse con su fecha y entorno propios.

Fuentes: [pruebas](02-pruebas.md), [arquitectura](06-arquitectura.md) y [matriz](../entrega-integral/MATRIZ.md). Para diapositivas usar la [presentación integral](../entrega-integral/presentacion/EnsayaYa-entrega-integral.pptx).

**Cierre:** “La entrega conecta requisito, implementación, prueba y resultado. Se reconocen el estrés fallido y los pendientes de participantes y observación prolongada de disponibilidad.” Si una operación no está disponible en vivo, mostrar su evidencia identificada y explicar su procedencia.
