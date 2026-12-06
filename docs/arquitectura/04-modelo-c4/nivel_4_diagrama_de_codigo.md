# C4 nivel 4: código y secuencia de asignación

```mermaid
classDiagram
 class ReservasService
 class AlquileresService
 class ReservaRepository
 class AlquilerRepository
 class PgReservaRepository
 class PgAlquilerRepository
 class Database
 ReservasService --> ReservaRepository
 AlquileresService --> AlquilerRepository
 PgReservaRepository ..|> ReservaRepository
 PgAlquilerRepository ..|> AlquilerRepository
 PgReservaRepository --> Database
 PgAlquilerRepository --> Database
```

```mermaid
sequenceDiagram
 participant API
 participant S as Servicio
 participant R as Repositorio
 participant DB as PostgreSQL
 API->>S: actor autorizado + entrada validada
 S->>R: mutación
 R->>DB: BEGIN
 R->>DB: bloqueos por recurso en orden determinista
 R->>DB: releer estado / stock / tarifa
 R->>DB: persistir pedido e historial
 R->>DB: COMMIT
 DB-->>API: resultado o conflicto sin escritura parcial
```

Sala: PENDIENTE, pago simulado fuera de la transacción, posterior CONFIRMADA e intención de notificación atómica. Alquiler: SOLICITADO no asigna; ADMIN aprueba revalidando inventario y después registra pago manual, entrega y devolución. Reprogramación conserva sala, equipos históricos, duración e importe. [SDD](../../sprint-2/SDD.md).
