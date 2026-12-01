# Hito 4 · CRUD, filtros, orden, paginación e índices

**Grupo:** G04  **Emprendimiento:** Tienda de cartas Pokémon  **Colección (hito 3):** `fichas`

## 1. Endpoints

| Verbo | Ruta | Protegida | Respuestas |
|---|---|---|---|
| GET | `/api/fichas` | No | `200` · `400` |
| GET | `/api/fichas/:id` | No | `200` · `400` · `404` |
| POST | `/api/fichas` | Sí (`ADMIN`) | `201` · `400` · `401` · `403` · `404` |
| PATCH | `/api/fichas/:id` | Sí (`ADMIN`) | `200` · `400` · `401` · `403` · `404` |
| DELETE | `/api/fichas/:id` | Sí (`ADMIN`) | `204` · `400` · `401` · `403` · `404` |

## 2. Parámetros de la lista

| Parámetro | Ejemplo | Filtro de MongoDB que arma el servicio |
|---|---|---|
| `supertipo`, `cartaId`, `tipo`, `expansion` (igualdad) | `?supertipo=pokemon&cartaId=1` | `{ supertipo: "pokemon", cartaId: 1 }` (`tipo` filtra en minúsculas sobre `tipos` y `expansion` por igualdad exacta) |
| `hpMin`, `hpMax` (rango) y `nombre` (texto) | `?hpMin=50&hpMax=100&nombre=pika` | `{ hp: { $gte: 50, $lte: 100 }, nombre: { $regex: "pika", $options: "i" } }` (escapando caracteres especiales de regex) |
| `sort` | `?sort=-hp` | `{ hp: -1 }` (`-` indica descendente; sin `-` es `1` ascendente). Campos permitidos: `nombre`, `hp`, `createdAt` (por defecto `-createdAt`) |
| `page`, `limit` | `?page=2&limit=10` | `skip((page - 1) * limit).limit(limit)`; máximo de `limit`: `50` (retorna `{ data, total, page, limit, pages }`) |

Campos que se pueden cambiar con `PATCH` (lista blanca): `nombre`, `numero`, `supertipo`, `hp`, `tipos`, `ataques`, `expansion` (no se permite modificar `cartaId` ni `creadoPorId`).

## 3. Índice

Consulta más frecuente del workload (hito 2): obtener las fichas de una carta ordenadas de la más reciente a la más antigua (`cartaId` por igualdad y `createdAt` por orden), seguida del filtrado por `supertipo` y rango de `hp`.

```js
// src/models/ficha.model.js
fichaSchema.index({ cartaId: 1, createdAt: -1 }); // fichas de una carta, más recientes primero
fichaSchema.index({ supertipo: 1, hp: 1 });        // filtro por supertipo y rango de HP

## 4. explain

Pegue la consulta y el `winningPlan` (o una captura de Compass → Explain Plan):

```
db.<coleccion>.find({ ... }).sort({ ... }).explain("executionStats")
```

- Etapa ganadora: `IXSCAN` / `COLLSCAN`
- `totalDocsExamined`: ____  ·  `nReturned`: ____
