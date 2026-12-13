# 7. Alquiler externo de instrumentos

[Índice](../README.md) · [Catálogo público](https://ensaya-web.onrender.com/instrumentos) · [Módulo de alquileres](../../src/servidor/modulos/alquileres)

El alquiler permite retirar equipos para un evento sin reservar una sala. La tarifa se cobra por unidad y evento de hasta 24 horas. En la sala, en cambio, se cobra por duración del ensayo.

## Habilitar un instrumento

1. En el catálogo administrativo, comprobar el nombre, las unidades que realmente pueden salir del local y el estado activo.
2. Configurar la tarifa por evento y habilitar el alquiler externo. Conservar los compromisos de stock ya existentes.
3. Consultar el catálogo público y probar fechas de retiro y devolución. Un catálogo vacío puede indicar que aún faltan tarifas o recursos habilitados.

La carga inicial conserva las tarifas existentes. Las cantidades de la entrevista no determinan cuántas unidades pueden retirarse. Evita convertir importes de demostración en precios públicos.

## De la solicitud al retorno

```mermaid
stateDiagram-v2
  [*] --> SOLICITADO
  SOLICITADO --> APROBADO: Hay stock
  SOLICITADO --> RECHAZADO: Rechazo motivado
  SOLICITADO --> CANCELADO: Desistimiento
  APROBADO --> CANCELADO: Antes de entregar
  APROBADO --> ENTREGADO: Pago completo registrado
  ENTREGADO --> DEVUELTO: Retorno completo
```

| Momento | Comprobación |
| --- | --- |
| Solicitud | El cliente introduce fechas y cantidades. Solicitar aún no aparta unidades. |
| Aprobación | El administrador vuelve a comprobar el stock frente a otras operaciones. |
| Retiro | Se registra el pago completo antes de entregar. El pago es un atributo del alquiler. |
| Devolución | Se registra la recepción física de todas las unidades. Un atraso mantiene el compromiso. |
| Cancelación | Si hubo pago, queda pendiente el reembolso manual. Una entrega en curso requiere devolución. |

**Ejemplo de disponibilidad.** Si hay cuatro micrófonos y dos están comprometidos de 10:00 a 12:00 y otros dos de 12:00 a 14:00, el máximo simultáneo es dos. En ausencia de otros compromisos caben dos unidades adicionales durante todo el intervalo. Una devolución tardía obliga a revisar el cálculo.

## Verificación

[Pruebas de navegador](../../tests/browser/alquileres.spec.ts) cubren selección, disponibilidad, catálogo vacío y conflictos. El [recorrido integrado](../../tests/e2e/negocio.spec.ts) comprueba persistencia, permisos e historial. Para una exposición usa el entorno aislado con datos ficticios.
