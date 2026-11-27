# Modelo híbrido entidad-relación: PostgreSQL + MongoDB

**Proyecto:** Tienda online de cartas Pokémon · Grupo G04

## Tablas y colecciones

### PostgreSQL

| Tabla | Campos principales |
|---|---|
| `users` | `id` (PK), `email` (único), `password`, `name`, `role`, `created_at` |
| `clientes` | `id` (PK), `user_id` (FK único), `nombre`, `email`, `telefono`, `direccion` |
| `cartas` | `id` (PK), `name` (único), `expansion`, `rarity`, `price`, `stock` |
| `categorias` | `id` (PK), `name` (único) |
| `pedidos` | `id` (PK), `cliente_id` (FK), `fecha`, `total`, `estado` |
| `pedido_cartas` | `pedido_id` (PK/FK), `carta_id` (PK/FK), `cantidad`, `precio_unitario` |
| `resenas` | `id` (PK), `user_id` (FK), `carta_id` (FK), `rating`, `comment`, `created_at` |
| `historial_pedidos` | `id` (PK), `pedido_id` (FK), `cambiado_por_id` (FK), `estado_anterior`, `estado_nuevo`, `nota`, `created_at` |

### MongoDB

| Colección | Campos principales |
|---|---|
| `fichas` | `_id`, `cartaId`, `nombre`, `numero`, `supertipo`, `hp`, `tipos[]`, `ataques[]`, `expansion`, `slug`, timestamps |
| `expansiones` | `_id`, `codigo`, `nombre`, `anio`, `totalCartas` |

## Diagrama de relaciones

Las tablas y colecciones están agrupadas por base de datos. Las flechas sólidas muestran relaciones dentro de PostgreSQL; las punteadas indican referencias lógicas entre bases o colecciones MongoDB.

```mermaid
flowchart LR
    subgraph PG["PostgreSQL"]
        direction TB
        USER["users<br/>PK id · UK email<br/>name · role"]
        CLIENTE["clientes<br/>PK id · FK/UK user_id<br/>nombre · email · telefono · direccion"]
        CARTA["cartas<br/>PK id · UK name<br/>expansion · rarity · price · stock"]
        CATEGORIA["categorias<br/>PK id · UK name"]
        PEDIDO["pedidos<br/>PK id · FK cliente_id<br/>fecha · total · estado"]
        PEDIDO_CARTA["pedido_cartas<br/>PK/FK pedido_id · PK/FK carta_id<br/>cantidad · precio_unitario"]
        RESENA["resenas<br/>PK id · FK user_id · FK carta_id<br/>rating · comment"]
        HISTORIAL["historial_pedidos<br/>PK id · FK pedido_id<br/>FK cambiado_por_id · estados · nota"]
    end

    subgraph MDB["MongoDB"]
        direction TB
        FICHA["fichas<br/>_id: ObjectId · cartaId<br/>nombre · numero · supertipo · hp<br/>tipos[] · ataques[] · expansion · slug"]
        EXPANSION["expansiones<br/>_id: ObjectId · codigo<br/>nombre · anio · totalCartas"]
    end

    USER -->|"1 a 0..1"| CLIENTE
    CLIENTE -->|"1 a muchos"| PEDIDO
    PEDIDO -->|"1 a muchos"| PEDIDO_CARTA
    CARTA -->|"1 a muchos"| PEDIDO_CARTA
    CARTA -->|"N a M"| CATEGORIA
    USER -->|"1 a muchos"| RESENA
    CARTA -->|"1 a muchos"| RESENA
    PEDIDO -->|"1 a muchos"| HISTORIAL
    USER -->|"1 a muchos"| HISTORIAL
    CARTA -.->|"cartas.id → fichas.cartaId"| FICHA
    EXPANSION -.->|"expansion.codigo → fichas.expansion · lookup"| FICHA

    classDef pg fill:#eaf2ff,stroke:#3264a8,color:#172b4d
    classDef mongo fill:#eaf7ed,stroke:#39834a,color:#173d20
    class USER,CLIENTE,CARTA,CATEGORIA,PEDIDO,PEDIDO_CARTA,RESENA,HISTORIAL pg
    class FICHA,EXPANSION mongo
```

## Lectura de las relaciones

- `pedido_cartas` conecta `pedidos` y `cartas` en una relación N:M y conserva la cantidad y el precio unitario de la compra.
- `fichas.cartaId` guarda el valor de `cartas.id`. La aplicación valida esta referencia; no es una clave foránea entre bases. Se recomienda un índice único en `fichas.cartaId` si cada carta debe tener como máximo una ficha.
- `fichas.expansion` se empareja con `expansiones.codigo` mediante `$lookup`.
- `ataques[]` son subdocumentos dentro de `fichas`, no una colección separada.

**Leyenda:** PK = clave primaria · FK = clave foránea · UK = único. Flecha punteada = referencia lógica sin FK física.
