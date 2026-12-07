# Matriz de los 16 criterios

Fecha de preparación: 6 de diciembre de 2026, Lima. La referencia ejecutable se conserva en los manifests de evidencias. SHA base y hashes del árbol permiten distinguir resultados locales de CI remoto. Una definición de workflow no cuenta como ejecución aprobada.

| N.º | Criterio | Evidencia y reproducción | Estado / límite |
|---|---|---|---|
| 1 | Problema y requisitos | README, historias y SDD RF01–RF16 | Alcance documentado; validación con participantes pendiente |
| 2 | Análisis y diseño | Arquitectura, decisiones y modelo de datos | Implementado; revisar cambios mediante Git |
| 3 | Alto y bajo nivel | C4 en docs/arquitectura y secuencia transaccional | Cinco módulos y coordinación por recurso |
| 4 | Desarrollo SDD | ESPECIFICACION.md y commit previo a mejoras | Secuencia comprobable; sin atribuir metodología al pasado |
| 5 | Unitarias e integración | test:verify y jest-integral.json | CI de 4b6882b aprobado: 137/137; 98,63 % líneas; excluye React/scripts |
| 6 | E2E | test:e2e y e2e.json | 3/3 en dfe83eb, Auth/API/BD locales reales y dos procesos; proveedores simulados por alcance |
| 7 | Interfaz y UX | test:ui, capturas, USABILIDAD.md | Teclado/contraste/responsividad; participantes pendientes |
| 8 | Escalabilidad frontend/backend | entrega.integration, páginas, locks y perfiles k6 | Dos procesos Next y dos workers verificados; capacidad del hosting no inferida |
| 9 | Escalabilidad BD | carga/entorno.json, planes y restauración | Dataset 100k/10k; medir y justificar nuevos índices |
| 10 | DNS y CDN | render.yaml, paquetes de mismo build y verificar.ts | Web/CDN 4b6882b en línea: HTTPS, DNS y HIT de CDN observados |
| 11 | Caché | cache.unit y entrega.integration | TTL 30 s, single-flight, NOTIFY y fallback por TTL |
| 12 | CI/CD | validacion.yml/publicar.yml/worker.yml y ejecuciones GitHub | CI, publicación manual y worker aprobados; Render verificado; modo API requiere clave adicional |
| 13 | k6 | load:local y carga.yml | 20/50 VUs sostenidos y estrés; conservar umbrales fallidos |
| 14 | Código y BD en GitHub | Rama codex/entrega-integral, migraciones y seed | Esquema reproducible; sin datos/credenciales de operación |
| 15 | Informe final | INFORME.md y manifests | Resultados disponibles separados de pendientes |
| 16 | Presentación y dominio | Presentación breve y DEFENSA.md | Material preparado; defensa oral por observar |

## Lectura de resultados

El resumen de Jest indica aprobadas/fallidas y alcance de cobertura. Browser corresponde a interfaz con fixtures privados y lecturas públicas reales. E2E corresponde a Supabase local real. Carga registra perfiles, errores inesperados, p95 y comprobaciones de integridad de los flujos medidos. Restauración compara hashes y cantidades del dataset sintético.

Los resultados históricos del Sprint 2 no se sustituyen. En particular, 82,97 % de errores en la corrida histórica de 2.000 VUs sigue siendo un objetivo incumplido para esa ejecución. Cada nueva corrida se juzga por sus propios umbrales y entorno.

## Pendientes externos que impiden afirmar 5/5 completo

La [evidencia de publicación](evidencias/publicacion-4b6882b/procedencia.json) identifica CI, workflow, worker y revisión desplegada. La web es https://ensaya-web.onrender.com y la CDN https://ensayaya-assets.onrender.com. Se comprobaron doce assets, nueve rutas, las 43 operaciones OpenAPI y la coincidencia de manifests. La publicación de Render se realizó por conexión manual después del workflow, sin API key.

Falta comprobar Site URL y retorno `/ingresar` en el proyecto real de Supabase: la conexión de gestión disponible no tiene acceso a ese proyecto. La API pública de Auth responde, pero esa respuesta no revela su lista de redirects. Faltan cinco sesiones de usabilidad y la defensa oral. El objetivo confirmado es unas 20 personas simultáneas; 2.000 VUs es estrés exploratorio y su corrida fallida se conserva. La [comparación breve controlada](evidencias/comparacion-90ff7d7/procedencia.json) incluye consultas y adquisición de conexiones; no sustituye las corridas de diez minutos, que no registraron esta telemetría. No se atribuye un porcentaje causal de mejora de latencia. La programación del worker está configurada y su ejecución manual aprobada; no se acredita puntualidad del cron ni uptime mensual. No se garantiza una nota académica.
