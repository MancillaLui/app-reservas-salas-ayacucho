# 6. Arquitectura de EnsayaYa

[Índice](../README.md) · [Datos y seguridad](08-datos-seguridad.md) · [Operación](03-despliegue.md)

Las vistas siguen los niveles de C4. Se usan diagramas de flujo Mermaid para que GitHub los muestre directamente. Las flechas indican quién inicia la interacción.

## Nivel 1. Contexto

```mermaid
flowchart LR
  C["Músico"] -->|Reservas y alquileres| E["EnsayaYa"]
  A["Administrador"] -->|Revisión y entrega| E
  E -->|Identidad y persistencia| S["Supabase"]
  C -.->|Transfiere| Y["Yape"]
  A -.->|Comprueba el ingreso| Y
```

Las líneas discontinuas representan acciones humanas externas. La aplicación registra el reporte y la decisión. La confirmación bancaria no llega por una API de Yape.

## Nivel 2. Contenedores y canales

```mermaid
flowchart TB
  B["Navegador con React"]
  subgraph Render
    C["CDN de archivos estáticos"]
    W["Next.js y API REST"]
  end
  subgraph Supabase
    A["Auth"]
    D[("PostgreSQL")]
  end
  B -->|HTTPS| C
  B -->|Sesión| A
  B -->|Peticiones a /api/v1| W
  W -->|Verificación de identidad| A
  W -->|SQL| D
  D -.->|NOTIFY| W
  J["Tareas programadas"] -->|Vencimientos y avisos| D
```

Next.js reúne la interfaz y el servidor en una unidad desplegable. Separar la distribución de archivos públicos reduce las solicitudes repetidas a la aplicación. Los formularios envían operaciones al servidor, que aplica permisos y calcula precios con datos vigentes.

## Nivel 3. Componentes del servidor

```mermaid
flowchart LR
  H["Ruta HTTP"] --> U["Usuarios y autorización"]
  H --> R["Reservas"]
  H --> P["Pagos"]
  H --> L["Alquileres"]
  H --> C["Catálogo"]
  R --> X["Repositorios y transacciones"]
  P --> X
  L --> X
  C --> X
  U --> X
  X --> D[("PostgreSQL")]
```

El [punto de composición](../../src/servidor/composicion.ts) conecta los cinco [módulos](../../src/servidor/modulos) con la infraestructura. Reservas y alquileres comparten restricciones de disponibilidad. Pagos actualiza el turno y registra el resultado de la revisión en una misma transacción.

## Nivel 4. Un pago desde el formulario hasta la base

```mermaid
sequenceDiagram
  participant C as Cliente
  participant API as API de Next.js
  participant P as PgPagosManuales
  participant D as PostgreSQL
  participant A as Administrador
  C->>API: Reportar Yape con clave de reintento
  API->>P: Validar entrada y delegar el caso
  P->>D: Bloquear turno y verificar titular y plazo
  P->>D: Guardar reporte y adjunto opcional
  API-->>C: Turno en revisión
  A->>API: Consultar comprobante
  API-->>A: Imagen o ausencia de adjunto
  A->>API: Registrar decisión y motivo
  API->>P: Revisar como ADMIN
  P->>D: Resolver pago y reserva y retirar imagen
  API-->>A: Estado resultante
```

El [servicio](../../src/servidor/modulos/pagos/aplicacion/pagos-manuales-service.ts) depende del [contrato](../../src/servidor/modulos/pagos/dominio/manual-port.ts). El [repositorio SQL](../../src/servidor/modulos/pagos/infraestructura/pg-pagos-manuales.ts) controla reintentos y revisiones concurrentes. Si la transacción falla, se revierten sus escrituras. Consulta las [reglas de Yape](../entrega-integral/PAGOS-MANUALES.md).

## Cómo cambia el diseño al crecer

La caché del catálogo comparte lecturas simultáneas y recibe invalidaciones entre procesos por PostgreSQL. Si se interrumpe la escucha, las entradas caducan a los 30 segundos. Los permisos y la asignación se validan de nuevo. Antes de añadir instancias hay que medir esperas de conexión y reservar capacidad para las tareas. Las [pruebas con dos procesos](../../tests/e2e/zz-multi-instancia.spec.ts) verifican coordinación, sin establecer un límite de usuarios de producción.
