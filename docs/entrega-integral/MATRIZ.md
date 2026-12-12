# Matriz de los 16 criterios

Preparación original: 6 de diciembre de 2026, Lima. Estado actualizado: [cierre académico](CIERRE-ACADEMICO.md), revisión publicada f7e34e2 ([cierre autónomo](MEJORAS-AUTONOMAS.md)); carga 48922342665 medida sobre 92bc012, con equivalencia de código registrada. Los primeros 13 criterios corresponden a los puntos solicitados; 14–16 conservan la rúbrica ampliada. La referencia ejecutable se conserva en los manifests de evidencias. SHA base y hashes del árbol permiten distinguir resultados locales de CI remoto. Una definición de workflow no cuenta como ejecución aprobada.

| N.º | Criterio | Evidencia y reproducción | Estado / límite |
|---|---|---|---|
| 1 | Problema y requisitos | README, historias y SDD RF01–RF16 | Alcance documentado; validación con participantes pendiente |
| 2 | Análisis y diseño | Arquitectura, decisiones y modelo de datos | Implementado; revisar cambios mediante Git |
| 3 | Alto y bajo nivel | C4 en docs/arquitectura y secuencia transaccional | Cinco módulos y coordinación por recurso |
| 4 | Desarrollo SDD | ESPECIFICACION.md y commit previo a mejoras | Secuencia comprobable; sin atribuir metodología al pasado |
| 5 | Unitarias e integración | CI 48931651348 y resumen de mejoras autónomas | 192/192 Jest; 99,19 % líneas del backend medido; excluye React/scripts |
| 6 | E2E | CI 48931651348 y resumen E2E | 7/7 con Auth/API/BD locales reales; incluye Yape con datos sintéticos, dos procesos y workers; sin transferencia real |
| 7 | Interfaz y UX | 47/47 interfaz, capturas y USABILIDAD.md | Parcial: revisión técnica aprobada; cero sesiones humanas, cinco pendientes |
| 8 | Escalabilidad frontend/backend | E2E, DNS/CDN, pool configurable y carga 48922342665 | Cubierto en alcance académico: 20/50 VUs aprobados en runner; no capacidad del hosting |
| 9 | Escalabilidad BD | Índices, planes antes/después, telemetría y restauración | Cubierto para dataset 100k/10k y perfiles medidos; sin atribuir mejora causal ni capacidad ilimitada |
| 10 | DNS y CDN | Publicación 48932467567 y evidencias/autonomas-92bc | Cubierto: DNS/HTTPS/CDN, Site URL y retorno configurado; correo confirmado por el propietario y acceso autenticado observado (auth-config.json) |
| 11 | Caché | cache.unit y entrega.integration | TTL 30 s, single-flight, NOTIFY y fallback por TTL |
| 12 | CI/CD | validacion.yml/publicar.yml y ejecuciones enlazadas en cierre autónomo | Cubierto: publicación iniciada manualmente y despliegue Render automatizado por API, respaldo y verificación aprobados |
| 13 | k6 | load:objetivo y corrida 48922342665 | Aprobado: 20/50 VUs durante 10 min y ADMIN 1 VU/60 s y mixto 20+1 VUs/60 s; estrés 2.000 separado y fallos históricos conservados |
| 14 | Código y BD en GitHub | main, migraciones, seed y manifests | Esquema reproducible; sin datos/credenciales de operación |
| 15 | Informe final | INFORME.md y manifests | Resultados disponibles separados de pendientes |
| 16 | Presentación y dominio | Presentación breve y DEFENSA.md | Material preparado; defensa oral por observar |

## Lectura de resultados

El resumen de Jest indica aprobadas/fallidas y alcance de cobertura. Browser corresponde a interfaz con fixtures privados y lecturas públicas reales. E2E corresponde a Supabase local real. Carga registra perfiles, errores inesperados, p95 y comprobaciones de integridad de los flujos medidos. Restauración compara hashes y cantidades del dataset sintético.

Los resultados históricos del Sprint 2 no se sustituyen. En particular, 82,97 % de errores en la corrida histórica de 2.000 VUs sigue siendo un objetivo incumplido para esa ejecución. Cada nueva corrida se juzga por sus propios umbrales y entorno.

## Antecedentes del 6 de diciembre y pendientes externos

El [cierre vigente](CIERRE-ACADEMICO.md) detalla las comprobaciones actuales y los pendientes humanos. Los párrafos siguientes describen la publicación histórica del 6 de diciembre y sus limitaciones.

La [evidencia de publicación](evidencias/publicacion-4b6882b/procedencia.json) identifica CI, workflow, worker y revisión desplegada. La web es https://ensaya-web.onrender.com y la CDN https://ensayaya-assets.onrender.com. Se comprobaron doce assets, nueve rutas, las 43 operaciones OpenAPI y la coincidencia de manifests. La publicación de Render se realizó por conexión manual después del workflow, sin API key.

Falta comprobar Site URL y retorno `/ingresar` en el proyecto real de Supabase: la conexión de gestión disponible no tiene acceso a ese proyecto. La API pública de Auth responde, pero esa respuesta no revela su lista de redirects. Faltan cinco sesiones de usabilidad y la defensa oral. El objetivo confirmado es unas 20 personas simultáneas; 2.000 VUs es estrés exploratorio y su corrida fallida se conserva. La [comparación breve controlada](evidencias/comparacion-90ff7d7/procedencia.json) incluye consultas y adquisición de conexiones; no sustituye las corridas de diez minutos, que no registraron esta telemetría. No se atribuye un porcentaje causal de mejora de latencia. La programación del worker está configurada y su ejecución manual aprobada; no se acredita puntualidad del cron ni uptime mensual. No se garantiza una nota académica.
