# Hito 6 · API con PostgreSQL y MongoDB juntos

**Grupo:** ______

## 1. Qué va a cada base

| Dato | Base | Por qué |
|---|---|---|
| Usuarios, cartas, pedidos e intercambios | PostgreSQL | Requieren relaciones fuertes (claves foráneas), integridad referencial y transacciones ACID (como en pedidos e intercambios). |
| Fichas técnicas de cartas (`fichas`) | MongoDB | Tienen estructura variable según el `supertipo` (`pokemon`, `entrenador`, `energia`) y arreglos embebidos de ataques. |

Referencia entre bases: el documento de MongoDB guarda `____Id` (id de PostgreSQL). El usuario sale de `req.user.id`.

## 2. Endpoints que usan las dos bases

| Endpoint | Lee de PostgreSQL | Lee/escribe en MongoDB | Consultas en total (con 50 documentos) |
|---|---|---|---|
| `POST /api/fichas` | ¿Existe la `carta`? (`404` si no existe) | Valida esquema y crea la ficha | 2 consultas (1 lectura en PostgreSQL + 1 inserción en MongoDB) |
| `GET /api/cartas/:id/fichas` | Obtiene la `carta` (`404` si no existe) | `aggregate` (resumen por supertipo) + lista de fichas | 3 consultas (1 lectura en PostgreSQL + `aggregate` y `find` en MongoDB) |
| `GET /api/fichas` | Cartas en lote con `in` (`getManyByIds`) | `countDocuments` + lista paginada de fichas | 3 consultas (2 en MongoDB + **1 sola** consulta `in` en PostgreSQL, evitando N+1) |
## 3. Borrado entre bases

Al borrar un `____` de PostgreSQL, sus documentos de MongoDB: se borran después / se rechaza con 409.

Orden de las operaciones:
1. Se ejecuta `prisma.carta.deleteMany({ where: { id } })` en PostgreSQL (si `count === 0` lanza `404`; si tiene pedidos asociados, la restricción relacional lanza `409` antes de tocar MongoDB).
2. Si el borrado en PostgreSQL tuvo éxito, se ejecuta `fichaRepository.borrarPorCarta(id)` (`Ficha.deleteMany({ cartaId })`) en MongoDB para eliminar todas las fichas asociadas a esa carta.

## 4. Sin transacción

¿Qué pasa si la segunda escritura falla? 
Como no existe una transacción distribuida entre PostgreSQL y MongoDB, si la carta se borra en PostgreSQL (paso 1) y luego falla la conexión o escritura en MongoDB al ejecutar `deleteMany` (paso 2), la carta desaparecería de PostgreSQL pero quedarían **fichas huérfanas** en MongoDB apuntando a un `cartaId` inexistente[cite: 8]. Por eso se ordenan las operaciones validando primero antes de escribir y ejecutando primero la operación que puede fallar por reglas de negocio (`409` en PostgreSQL)[cite: 8].

**¿Cómo lo detectaría y lo corregiría?**

* **Detección:** Registrando el error en logs estructurados con el `cartaId` afectado cuando falla la segunda operación, o mediante una consulta periódica que compare los `cartaId` distintos en MongoDB contra los `id` existentes en la tabla `cartas` de PostgreSQL.

* **Corrección:** Implementando una cola de reintentos (o patrón *Outbox*) para reejecutar `deleteMany({ cartaId })` hasta que confirme éxito, complementado con una tarea programada de limpieza que elimine fichas huérfanas.