# Hito 5 · Capas con repositorio

**Grupo:** ______

## 1. Capas de su recurso

| Capa (2.3.1) | Archivo | Qué hace | Qué NO hace |
|---|---|---|---|
| Presentación | `routes/ficha.routes.js` + `controllers/ficha.controller.js` | Define URLs, verbos HTTP y middlewares de autenticación/rol (`ADMIN`); extrae `params`, `query`, `body` y `req.user`, llama al servicio y responde el código HTTP + JSON. | No contiene reglas de negocio, validaciones de listas blancas ni consultas a bases de datos. |
| Negocio | `services/ficha.service.js` | Valida parámetros de consulta y listas blancas (`CAMPOS`, `ORDENES`, `SUPERTIPOS`), aplica reglas de negocio (`404`, `creadoPorId` desde el token) y une datos de MongoDB con PostgreSQL (`cartaService`). | No importa ni conoce el modelo de Mongoose (`require("../models/...")`) ni manipula `req`/`res` de HTTP. |
| Persistencia | `repositories/ficha.repository.js` | Encapsula todas las operaciones de acceso a datos de fichas (`find`, `countDocuments`, `save`, `aggregate`, `explain`, etc.) usando el modelo de Mongoose. | No aplica reglas de negocio HTTP ni consulta PostgreSQL directamente. |
| Datos | `models/ficha.model.js` + MongoDB | Define el esquema de Mongoose, validaciones por campo, campo virtual `resumen`, hooks `pre("validate")` e índices compuestos en MongoDB. | No expone rutas HTTP ni orquesta lógica entre servicios. |

## 2. Funciones del repositorio

| Función | Llamada a Mongoose | La usa el servicio en… |
|---|---|---|
| `buscar(filtro, orden, skip, limit)` | `Ficha.find(filtro).sort(orden).skip(skip).limit(limit)` | `fichaService.list` |
| `contar(filtro)` | `Ficha.countDocuments(filtro)` | `fichaService.list` |
| `buscarPorId(id)` | `Ficha.findById(id)` | `fichaService.getById` (y reutilizado en `update` y `remove`) |
| `buscarPorCarta(cartaId)` | `Ficha.find({ cartaId }).sort({ createdAt: -1 })` | `fichaService.porCarta` |
| `validar(datos)` | `new Ficha(datos).validate()` | `fichaService.create` |
| `crear(datos)` | `Ficha.create(datos)` | `fichaService.create` |
| `guardar(ficha)` | `ficha.save()` | `fichaService.update` |
| `borrar(id)` | `Ficha.findByIdAndDelete(id)` | `fichaService.remove` |
| `borrarPorCarta(cartaId)` | `Ficha.deleteMany({ cartaId })` | `cartaService.remove` |
| `resumenPorCarta(cartaId)` | `Ficha.aggregate([{ $match: { cartaId } }, { $group: { _id: "$supertipo", cantidad: { $sum: 1 }, hpPromedio: { $avg: "$hp" } } }])` | `fichaService.porCarta` |
| `explicar(filtro, orden)` | `Ficha.find(filtro).sort(orden).explain("executionStats")` | Diagnóstico y pruebas de rendimiento (`explain` de índices) |

## 3. Una ventaja de las capas (2.3.2), con su código

Elija una y explíquela con un ejemplo de **su** proyecto:
**Mantenimiento:** Si en el futuro la colección `fichas` tuviera que migrarse a otra base de datos (por ejemplo, de MongoDB a PostgreSQL o DynamoDB), **únicamente cambia `src/repositories/ficha.repository.js`** (y el modelo/conexión correspondiente). **No cambian** `src/services/ficha.service.js`, `src/controllers/ficha.controller.js`, `src/routes/ficha.routes.js` ni `src/services/carta.service.js`, porque todos interactúan contra la interfaz del repositorio sin depender de Mongoose.

Ejemplo en `src/services/ficha.service.js` donde el servicio orquesta la búsqueda y unión con PostgreSQL sin conocer Mongoose:

```javascript
const list = async (query) => {
  const { filtro, orden, page, limit } = armarConsulta(query);
  const total = await fichaRepository.contar(filtro);
  const saltar = (page - 1) * limit;
  const fichas = await fichaRepository.buscar(filtro, orden, saltar, limit);

  const ids = [...new Set(fichas.map((f) => f.cartaId))];
  const cartas = await cartaService.getManyByIds(ids);
  const data = fichas.map((f) => ({
    ...f.toJSON(),
    carta: cartas.find((c) => c.id === f.cartaId) ?? null,
  }));
  return { data, total, page, limit, pages: Math.ceil(total / limit) };
};
