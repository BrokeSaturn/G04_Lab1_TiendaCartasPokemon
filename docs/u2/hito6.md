# Hito 6 · API con PostgreSQL y MongoDB juntos

**Grupo:** 04

**Recurso documental:** fichas técnicas de cartas Pokémon

## 1. Qué se guarda en cada base

| Datos | Base | Motivo |
|---|---|---|
| Usuarios, clientes, cartas, pedidos, detalles de pedidos, reseñas, categorías e historial de pedidos | PostgreSQL | Son datos relacionados que requieren claves foráneas, restricciones de integridad y transacciones dentro de PostgreSQL. |
| Fichas técnicas de cartas (`fichas`) | MongoDB | El contenido varía según el supertipo y contiene arreglos embebidos, como los ataques. |

La unión lógica entre las bases se hace con `cartaId`: cada ficha guarda el ID numérico de la carta en PostgreSQL. En `POST /api/fichas`, `creadoPorId` se toma de `req.user.id`, obtenido del token; no se acepta el valor enviado en el body.

## 2. Endpoints que combinan las dos bases

| Endpoint | PostgreSQL | MongoDB | Operaciones de base de datos |
|---|---|---|---|
| `POST /api/fichas` | Comprueba que exista la carta (`404` si no existe). | Inserta la ficha después de validar el esquema. | 1 lectura en PostgreSQL y 1 inserción en MongoDB. |
| `GET /api/fichas` | Busca en lote las cartas de los `cartaId` encontrados (`getManyByIds`). | Cuenta resultados y obtiene la página solicitada. | 2 operaciones en MongoDB y 1 consulta en PostgreSQL; evita consultar PostgreSQL una vez por ficha. |
| `GET /api/cartas/:id/fichas` | Obtiene la carta (`404` si no existe). | Calcula el resumen por supertipo y obtiene sus fichas. | 1 consulta en PostgreSQL y 2 operaciones en MongoDB (`aggregate` y `find`). |

## 3. Borrado entre bases

Al borrar una carta de PostgreSQL, el servicio elimina después de MongoDB las fichas cuyo `cartaId` coincide con el ID de esa carta.

1. `prisma.carta.deleteMany({ where: { id } })` intenta borrar la carta. Si no existe, la API responde `404`. Si tiene pedidos asociados, la restricción de PostgreSQL impide el borrado y la API responde `409`; MongoDB todavía no se modifica.
2. Si el borrado en PostgreSQL tiene éxito, `fichaRepository.borrarPorCarta(id)` ejecuta `Ficha.deleteMany({ cartaId: id })` en MongoDB.

## 4. Falta de transacción distribuida

PostgreSQL y MongoDB no comparten una transacción en este flujo. Si PostgreSQL elimina la carta y luego falla la operación de MongoDB, pueden quedar fichas huérfanas con un `cartaId` que ya no existe en PostgreSQL.

**Detección:** registrar el `cartaId` y el error cuando falle la limpieza de MongoDB, y ejecutar periódicamente una reconciliación que compare los `cartaId` de las fichas con los IDs existentes en PostgreSQL.

**Corrección:** reintentar de forma idempotente la eliminación de las fichas pendientes. Una tarea de reconciliación puede detectar y borrar los documentos huérfanos. Un mecanismo tipo *outbox* permitiría registrar el trabajo pendiente en PostgreSQL para procesarlo después.

## 5. Conclusión

La solución mantiene en PostgreSQL los datos transaccionales y sus relaciones, mientras MongoDB almacena las fichas técnicas con estructura flexible y ataques embebidos. `cartaId` permite relacionar ambas bases sin duplicar en MongoDB el precio ni el stock de la carta.
