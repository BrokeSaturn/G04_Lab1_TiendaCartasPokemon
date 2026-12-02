# Hito 5 · Capas con repositorio

**Grupo:** 04

**Recurso:** fichas técnicas de cartas Pokémon

## 1. Capas del recurso

| Capa | Archivos | Responsabilidad |
|---|---|---|
| Presentación | `src/routes/ficha.routes.js`, `src/controllers/ficha.controller.js` | Las rutas declaran URL, verbo y permisos. El controlador lee `params`, `query`, `body` y `req.user`, llama al servicio y responde con el código HTTP y el JSON correspondiente. |
| Negocio | `src/services/ficha.service.js` | Valida filtros, orden y paginación; aplica reglas de negocio; toma `creadoPorId` del usuario autenticado; consulta la carta en PostgreSQL y coordina la respuesta con las fichas de MongoDB. |
| Persistencia | `src/repositories/ficha.repository.js` | Centraliza las operaciones de Mongoose sobre fichas: búsqueda, conteo, validación, creación, actualización, borrado, agregación y explicación de índices. |
| Datos | `src/models/ficha.model.js` y MongoDB | Define el esquema, campos requeridos, validaciones, ataques embebidos, virtual `resumen`, hook `pre("validate")` e índices. |

La ruta es la única capa que declara los permisos HTTP. El controlador no consulta bases de datos y el repositorio no decide respuestas HTTP ni reglas de negocio.

## 2. Funciones del repositorio

| Función | Operación de Mongoose | Uso desde el servicio |
|---|---|---|
| `buscar(filtro, orden, skip, limit)` | `Ficha.find(filtro).sort(orden).skip(skip).limit(limit)` | Listado paginado (`list`). |
| `contar(filtro)` | `Ficha.countDocuments(filtro)` | Total de resultados (`list`). |
| `buscarPorId(id)` | `Ficha.findById(id)` | Detalle, actualización y borrado. |
| `buscarPorCarta(cartaId)` | `Ficha.find({ cartaId }).sort({ createdAt: -1 })` | Fichas de una carta (`porCarta`). |
| `validar(datos)` | `new Ficha(datos).validate()` | Valida antes de crear (`create`). |
| `crear(datos)` | `Ficha.create(datos)` | Inserta una ficha (`create`). |
| `guardar(ficha)` | `ficha.save()` | Persiste cambios validados (`update`). |
| `borrar(id)` | `Ficha.findByIdAndDelete(id)` | Elimina una ficha (`remove`). |
| `borrarPorCarta(cartaId)` | `Ficha.deleteMany({ cartaId })` | Limpia fichas cuando se elimina una carta (`cartaService.remove`). |
| `resumenPorCarta(cartaId)` | `Ficha.aggregate(...)` | Agrupa cantidad y HP promedio por supertipo (`porCarta`). |
| `explicar(filtro, orden)` | `Ficha.find(filtro).sort(orden).explain("executionStats")` | Inspecciona el plan de consulta y el uso de índices. |

## 3. Ventaja: mantenimiento

El repositorio concentra las consultas de MongoDB. Si cambia la forma de persistir las fichas, sus consultas y operaciones se pueden reemplazar en `src/repositories/ficha.repository.js` sin moverlas a rutas o controladores. El modelo o la conexión también se adaptarían al nuevo almacenamiento.

El servicio coordina la consulta paginada con la búsqueda de cartas en PostgreSQL. Por ejemplo, obtiene los IDs únicos de las fichas y hace una sola consulta por lote a `cartaService.getManyByIds(ids)`, evitando una consulta PostgreSQL por cada ficha.

En la implementación actual, el servicio convierte cada documento de Mongoose con `f.toJSON()`, y `update` entrega el documento al repositorio para `save()`. Por ello, el aislamiento de persistencia no es total: al cambiar de motor también habría que adaptar ese contrato o hacer que el repositorio devuelva y reciba objetos planos.

```javascript
const ids = [...new Set(fichas.map((f) => f.cartaId))];
const cartas = await cartaService.getManyByIds(ids);
const data = fichas.map((f) => ({
  ...f.toJSON(),
  carta: cartas.find((c) => c.id === f.cartaId) ?? null,
}));
```
