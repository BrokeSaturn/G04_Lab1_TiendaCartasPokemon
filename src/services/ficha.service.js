const fichaRepository = require("../repositories/ficha.repository");
const cartaService = require("./carta.service");
const HttpError = require("../utils/httpError");

const CAMPOS = ["nombre", "numero", "supertipo", "hp", "tipos", "ataques", "expansion"];
const ORDENES = ["nombre", "hp", "createdAt"];
const SUPERTIPOS = ["pokemon", "entrenador", "energia"];

// Arma el filtro, el orden y la paginación a partir del query string. 400 si algo no vale
const armarConsulta = (query) => {
  const filtro = {};

  if (query.supertipo !== undefined) {
    if (!SUPERTIPOS.includes(String(query.supertipo))) throw new HttpError(400, "supertipo inválido");
    filtro.supertipo = String(query.supertipo);
  }
  if (query.cartaId !== undefined) {
    if (!Number.isInteger(Number(query.cartaId))) throw new HttpError(400, "cartaId debe ser entero");
    filtro.cartaId = Number(query.cartaId);
  }
  if (query.tipo !== undefined) filtro.tipos = String(query.tipo).toLowerCase();
  if (query.expansion !== undefined) filtro.expansion = String(query.expansion);
  if (query.nombre !== undefined) {
    const texto = String(query.nombre).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filtro.nombre = { $regex: texto, $options: "i" };
  }
  if (query.hpMin !== undefined || query.hpMax !== undefined) {
    filtro.hp = {};
    if (query.hpMin !== undefined) {
      if (Number.isNaN(Number(query.hpMin))) throw new HttpError(400, "hpMin debe ser numérico");
      filtro.hp.$gte = Number(query.hpMin);
    }
    if (query.hpMax !== undefined) {
      if (Number.isNaN(Number(query.hpMax))) throw new HttpError(400, "hpMax debe ser numérico");
      filtro.hp.$lte = Number(query.hpMax);
    }
  }

  // sort=-hp (descendente) o sort=nombre (ascendente); solo campos de la lista blanca
  const sort = String(query.sort ?? "-createdAt");
  const campo = sort.replace("-", "");
  if (!ORDENES.includes(campo)) throw new HttpError(400, "sort debe ser nombre, hp o createdAt");
  const orden = { [campo]: sort.startsWith("-") ? -1 : 1 };

  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 10);
  if (!Number.isInteger(page) || page < 1) throw new HttpError(400, "page debe ser entero >= 1");
  if (!Number.isInteger(limit) || limit < 1 || limit > 50)
    throw new HttpError(400, "limit debe ser un entero entre 1 y 50");

  return { filtro, orden, page, limit };
};

// GET /fichas → { data, total, page, limit, pages }; cada ficha con los datos de su carta
const list = async (query) => {
  const { filtro, orden, page, limit } = armarConsulta(query);
  const total = await fichaRepository.contar(filtro);
  const saltar = (page - 1) * limit;
  const fichas = await fichaRepository.buscar(filtro, orden, saltar, limit);

  // UNA sola consulta a PostgreSQL con "in" para todas las cartas (no una por ficha)
  const ids = [...new Set(fichas.map((f) => f.cartaId))];
  const cartas = await cartaService.getManyByIds(ids);
  const data = fichas.map((f) => ({
    ...f.toJSON(),
    carta: cartas.find((c) => c.id === f.cartaId) ?? null,
  }));
  return { data, total, page, limit, pages: Math.ceil(total / limit) };
};

const getById = async (id) => {
  const ficha = await fichaRepository.buscarPorId(id); // id mal formado → CastError → 400
  if (!ficha) throw new HttpError(404, "Ficha no encontrada");
  return ficha;
};

// POST: el usuario sale del token (userId), nunca del body
const create = async (body, userId) => {
  const datos = { cartaId: body.cartaId, creadoPorId: userId };
  for (const c of CAMPOS) datos[c] = body[c];
  await fichaRepository.validar(datos); // 400 por campo antes de tocar PostgreSQL
  await cartaService.getById(Number(datos.cartaId)); // 404 si la carta no existe en PostgreSQL
  return fichaRepository.crear(datos);
};

// PATCH: solo los campos de la lista blanca; findById + save() para que corran las validaciones
const update = async (id, body) => {
  const ficha = await getById(id);
  for (const c of CAMPOS) if (body[c] !== undefined) ficha[c] = body[c];
  return fichaRepository.guardar(ficha);
};

const remove = async (id) => {
  await getById(id);
  await fichaRepository.borrar(id);
};

// GET /cartas/:id/fichas → carta (PostgreSQL) + resumen con aggregate + fichas (MongoDB)
const porCarta = async (cartaId) => {
  const carta = await cartaService.getById(cartaId); // 404 si no existe
  const resumen = await fichaRepository.resumenPorCarta(cartaId);
  const fichas = await fichaRepository.buscarPorCarta(cartaId);
  return { carta, resumen, fichas };
};

module.exports = { list, getById, create, update, remove, porCarta };