# C4 nivel 3: componentes vigentes

```mermaid
flowchart LR
 HTTP[Presentación HTTP / Zod] --> U[Usuarios]
 HTTP --> C[Catálogo]
 HTTP --> R[Reservas]
 HTTP --> A[Alquileres]
 R --> P[Pagos simulados]
 C --> RC[Repositorio catálogo / CachePort]
 R --> RR[Repositorio reservas]
 A --> RA[Repositorio alquileres]
 RR --> B[Coordinación por recurso]
 RA --> B
 RC --> B
 B --> DB[(PostgreSQL)]
 C --> Cache[Caché TTL / single-flight]
 DB -->|NOTIFY postcommit| Cache
 W[Worker / outbox] --> DB
```

Dominio y aplicación consumen contratos puros. Adaptadores implementan PostgreSQL y Supabase. Composición conecta implementaciones. Una transacción general no implica bloqueo de inventario: cada mutación identifica los recursos afectados y mantiene el orden de adquisición. [Detalle y límites](../../sprint-2/ARQUITECTURA.md).
