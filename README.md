# EnsayaYa

**Reservas de salas de ensayo y alquiler de instrumentos para Salas de ensayo Joe.**

[![Validación integral](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/workflows/validacion.yml/badge.svg?branch=main)](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/workflows/validacion.yml)
[![Publicación](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/workflows/publicar.yml/badge.svg?branch=main)](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/workflows/publicar.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-161b22)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-336791)
![Pruebas](https://img.shields.io/badge/Jest_%2B_Playwright_%2B_k6-00695c)

[**Abrir la aplicación**](https://ensaya-web.onrender.com) · [Reservar una sala](https://ensaya-web.onrender.com/reservar) · [Alquilar instrumentos](https://ensaya-web.onrender.com/instrumentos) · [Documentación](docs/README.md)

![Portada de EnsayaYa con el acceso a reservas y la tarifa por hora](docs/imagenes/inicio.jpg)

## Del cuaderno a una agenda compartida

El propietario gestionaba los turnos de una sola sala en un cuaderno y cobraba al finalizar el ensayo. Dos bandas podían recibir el mismo horario y los pagos pendientes eran difíciles de seguir. EnsayaYa comprueba la disponibilidad al guardar, protege el turno durante la revisión del pago y conserva el historial de decisiones.

| Operación | Músico | Administración |
| --- | --- | --- |
| Ensayos | Consulta horarios, reserva, reprograma o cancela. | Mantiene salas, bloquea horarios, revisa la agenda y registra ausencias. |
| Pago de sala | Reporta la operación de Yape y puede adjuntar una imagen. | Contrasta el ingreso en la cuenta receptora y aprueba o rechaza con motivo. |
| Equipo para eventos | Selecciona unidades y fechas sin reservar una sala. | Comprueba stock, aprueba, registra el pago al retiro y controla la devolución. |

**Ejemplo.** Un ensayo de 18:00 a 19:30 a S/ 20 por hora cuesta S/ 30. El cliente tiene diez minutos para reportar el pago. Una vez reportado, el turno sigue protegido hasta la decisión del administrador. La imagen por sí sola no confirma el pago.

| Selección del turno | Alquiler externo |
| --- | --- |
| [![Reserva con fecha, hora y resumen del costo](docs/imagenes/reserva.jpg)](https://ensaya-web.onrender.com/reservar) | [![Catálogo externo en preparación](docs/imagenes/instrumentos.jpg)](https://ensaya-web.onrender.com/instrumentos) |
| El precio depende de la duración. | Solo se ofrecen equipos activos, habilitados y con tarifa por evento. |

Las capturas proceden de páginas públicas. El catálogo externo estaba vacío al capturarlo. [Cómo habilitar instrumentos y gestionar su entrega](docs/guia/07-alquileres.md).

## Arquitectura

```mermaid
flowchart LR
  UI["Navegador · React"] -->|HTTPS| WEB["Next.js · Web y API"]
  UI -->|Sesión| AUTH["Supabase Auth"]
  UI -->|Archivos públicos| CDN["CDN en Render"]
  WEB -->|Transacciones| DB[("PostgreSQL · Supabase")]
  JOB["Proceso de tareas"] -->|Vencimientos y avisos| DB
```

TypeScript conecta las pantallas con la API de un monolito modular. PostgreSQL impide solapamientos incluso si dos procesos intentan reservar el mismo turno. La caché acelera la lectura del catálogo. Las decisiones de autorización y disponibilidad se verifican en el servidor.

| Directorio | Qué encontrarás |
| --- | --- |
| [src/cliente](src/cliente) y [src/app](src/app) | Interfaz, rutas web y entrada HTTP de la API. |
| [src/servidor](src/servidor) y [src/compartido](src/compartido) | Servicios, reglas de negocio, contratos y persistencia. |
| [supabase/migrations](supabase/migrations) | Esquema SQL, permisos, restricciones e índices. |
| [tests](tests) y [scripts](scripts) | Pruebas, preparación de datos y herramientas de operación. |
| [docs](docs/README.md) | Guías para desarrollo, operación y exposición. |

[Diagramas C4](docs/guia/06-arquitectura.md) · [Datos y seguridad](docs/guia/08-datos-seguridad.md) · [Yape manual](docs/entrega-integral/PAGOS-MANUALES.md)

## Desarrollo local

Usa Node.js 24, npm y un proyecto de Supabase de desarrollo con Auth y PostgreSQL. Los comandos siguientes se ejecutan en PowerShell.

```powershell
git clone https://github.com/MancillaLui/app-reservas-salas-ayacucho.git
cd app-reservas-salas-ayacucho
npm ci
Copy-Item .env.example .env.local
```

Completa en privado las variables de [configuración](.env.example). Usa la URL y clave pública de Supabase, la conexión de PostgreSQL del mismo proyecto y los parámetros TLS que correspondan. Conserva `PAGOS_MODO=simulado` para probar sin transferencias. Comprueba que la conexión apunte a una **base de desarrollo** antes de inicializarla.

```powershell
npm run db:migrate
npm run db:seed
npm run dev
```

Abre [localhost:3000](http://localhost:3000). Crea una cuenta de prueba en el flujo de acceso. El rol administrativo se gestiona en el servidor. En otra terminal, `npm run worker:once` procesa un ciclo de tareas en la base configurada. [Instalación, operación y publicación](docs/guia/03-despliegue.md).

## Verificación y entrega

| Comando | Qué comprueba |
| --- | --- |
| `npm run repo:validate` | Enlaces y estructura documental con Python. |
| `npm run typecheck` y `npm run api:validate` | Tipos de TypeScript y contrato OpenAPI. |
| `npm run test:verify` | Reglas e integración con PostgreSQL de prueba. |
| `npm run test:ui` | Interfaz en navegador con Playwright. |
| `npm run test:e2e` | Recorridos con Auth, API y Supabase local. |
| `npm run load:local -- --smoke` | Perfil breve de k6 en entorno aislado. |

Para E2E y carga se necesita Docker. Consulta los [requisitos y resultados de cada suite](docs/guia/02-pruebas.md) antes de ejecutarlas.

La [validación de fd0a1d1](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/49063096356) aprobó 202 pruebas Jest, 2 de planes SQL, 50 de interfaz y 7 E2E. La [publicación en Render](https://github.com/MancillaLui/app-reservas-salas-ayacucho/actions/runs/49063780510) incluyó respaldo cifrado y migración. Se verificaron 9 rutas, 14 recursos estáticos y 53 operaciones de API. Estos resultados identifican una versión concreta del sistema.

**Autor** — Luis Alejandro Mancilla Apcho, curso de Arquitectura de Software.

[Matriz de los 16 criterios](docs/entrega-integral/MATRIZ.md) · [Guía de exposición](docs/guia/05-exposicion.md) · [Historial de evidencias](docs/guia/04-historico.md)
