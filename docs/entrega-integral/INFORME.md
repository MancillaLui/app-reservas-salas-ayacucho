# Informe final de la entrega integral de EnsayaYa

## Problema y alcance

La coordinación manual de ensayos y equipos dificulta conocer horarios y existencias. EnsayaYa centraliza reservas de sala por duración real y alquileres externos independientes para un local de Ayacucho. CLIENTE opera sus pedidos; ADMIN configura recursos, bloqueos y operaciones. La necesidad se deriva del caso académico; el protocolo con participantes está preparado y no se presenta como investigación ya realizada.

Sala inicial S/20/h, con posibilidad de configurar más salas. Alquiler por unidad/evento de hasta 24 h, con tarifa configurada por ADMIN. Pago de sala y mensajería simulados. Alquiler registra el pago presencial/manual, sin cobro bancario automático.

## Diseño e implementación

[Arquitectura vigente](../sprint-2/ARQUITECTURA.md): monolito modular con Usuarios, Catálogo, Reservas, Pagos y Alquileres. Dominio y aplicación dependen de contratos; adaptadores implementan PostgreSQL/Supabase. [SDD](../sprint-2/SDD.md) define RF01–RF16 y [trazabilidad](../sprint-2/TRAZABILIDAD.md) vincula sus pruebas.

Mejoras: coordinación por recursos, lecturas sin bloqueo global, disponibilidad externa SQL por conjunto, páginas por cursor y filtros autorizados, cargas compartidas de caché e invalidación NOTIFY, procesamiento de una ejecución con heartbeat, lifecycle temporal acotado y separación de interfaz con fixtures frente a E2E reales. Reprogramación conserva pago e historial; atrasos conservan inventario.

## Validación y resultados

La evidencia vigente se organiza en [la matriz de 16 criterios](MATRIZ.md) y `evidencias/actual.json`. Cada manifest identifica SHA base, árbol de trabajo, hashes de fuentes, fecha/entorno y artefactos disponibles. Los resultados no disponibles permanecen pendientes. Las evidencias anteriores conservan sus métricas históricas, incluido el incumplimiento de 2.000 VUs.

Las suites cubren reglas, permisos, aislamiento arquitectónico, transacciones, dos instancias de servicios, invalidación entre instancias, worker concurrente, paginación precisa y recorridos reales con Auth local. La cobertura configurada excluye React, composición y scripts; los E2E complementan ese alcance. Carga y restauración usan dataset grande sintético y no acceden a producción.

## Entrega y operación

[Operación y publicación](OPERACION.md) describe instalación, variables, migraciones protegidas, backup cifrado, artefactos de la misma compilación para CDN/web y verificaciones posteriores. Los workflows definidos se distinguen de ejecuciones remotas verificadas. El plan gratuito admite suspensión y cron con retrasos; no acredita 99,9 % mensual.

[Demostración y defensa](DEFENSA.md) y [evaluación de usabilidad](USABILIDAD.md) completan la preparación académica. La presentación breve de esta entrega reemplaza las cifras antiguas para exposición; el PPTX de Sprint 2 se conserva como histórico.

## Límites y conclusiones verificables

La corrección funcional se demuestra en los escenarios ejecutados, no como ausencia absoluta de defectos. Una medición local no acredita capacidad del hosting público. Publicación requiere configuración y acceso a cuentas, y solo se declara terminada después de comprobar SHA, migraciones y rutas. Usabilidad con cinco personas, dominio oral y observación mensual permanecen pendientes hasta realizarse. La rúbrica y la nota final pertenecen al docente.
