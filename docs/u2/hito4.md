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

## 3. Índices compuestos

El workload consulta las fichas de una carta desde las más recientes (`cartaId` por igualdad y `createdAt` descendente) y filtra fichas por supertipo y rango de HP. El modelo define estos índices:

```javascript
// src/models/ficha.model.js
fichaSchema.index({ cartaId: 1, createdAt: -1 });
fichaSchema.index({ supertipo: 1, hp: -1 });
```

El orden de los campos coincide con las consultas: primero el filtro de igualdad y luego el campo usado para ordenar o acotar el rango.

## 4. Explain de las consultas

Se ejecutó `explain("executionStats")` en `tiendapokemon.fichas`. En ambos casos, el plan ganador tiene `FETCH` como etapa superior y `IXSCAN` como etapa de entrada; por tanto, MongoDB usó el índice indicado y no hizo un `COLLSCAN`.

### Consulta 1: fichas de una carta, más recientes primero

```javascript
db.fichas.find({ cartaId: 1 })
  .sort({ createdAt: -1 })
  .explain("executionStats")
```

- **Índice usado:** `cartaId_1_createdAt_-1` (`{ cartaId: 1, createdAt: -1 }`)
- **Plan ganador:** `FETCH` → `IXSCAN`
- **`nReturned`:** 69
- **`totalKeysExamined`:** 69
- **`totalDocsExamined`:** 69
- **Tiempo reportado:** 0 ms

### Consulta 2: Pokémon entre 50 y 100 HP, ordenados por HP

```javascript
db.fichas.find({
  supertipo: "pokemon",
  hp: { $gte: 50, $lte: 100 }
})
  .sort({ hp: -1 })
  .explain("executionStats")
```

- **Índice usado:** `supertipo_1_hp_-1` (`{ supertipo: 1, hp: -1 }`)
- **Plan ganador:** `FETCH` → `IXSCAN`
- **`nReturned`:** 10
- **`totalKeysExamined`:** 10
- **`totalDocsExamined`:** 10
- **Tiempo reportado:** 2 ms

### Interpretación

Las dos consultas usan `IXSCAN`, lo que confirma que aprovechan sus índices compuestos. En cada ejecución se examinaron tantas claves y documentos como resultados devueltos: 69 en la primera consulta y 10 en la segunda. Los conteos y tiempos corresponden a los datos presentes al ejecutar el explain.
