const statsRepository = require("../repositories/stats.repository");
const cartaRepository = require("../repositories/carta.repository");
const HttpError = require("../utils/httpError");

const SUPERTIPOS = ["pokemon", "entrenador", "energia"];

const redondear = (n) => (n === null || n === undefined ? null : Math.round(n * 10) / 10);

const leerFecha = (valor, porDefecto, nombre) => {
  if (valor === undefined) return porDefecto;
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime()))
    throw new HttpError(400, `${nombre} no es una fecha válida`);
  return fecha;
};

const resumenPorCarta = async (id, query) => {
  const cartaId = Number(id);
  if (!Number.isInteger(cartaId) || cartaId < 1)
    throw new HttpError(400, "El id debe ser un entero positivo");
  const desde = leerFecha(query.desde, new Date(0), "desde");
  const hasta = leerFecha(query.hasta, new Date("2100-01-01"), "hasta");
  if (desde > hasta) throw new HttpError(400, "desde no puede ser mayor que hasta");

  const carta = await cartaRepository.buscarPorId(cartaId);
  if (!carta) throw new HttpError(404, "Carta no encontrada");

  const [r] = await statsRepository.resumenPorCarta(cartaId, desde, hasta);
  const general = r.general[0];

  const distribucion = {};
  for (const s of SUPERTIPOS) distribucion[s] = 0;
  for (const x of r.porSupertipo) distribucion[x._id] = x.cantidad;

  return {
    carta,
    total: general ? general.total : 0,
    promedioHp: general ? redondear(general.promedioHp) : null,
    ultimaFichaAt: general ? general.ultimaFichaAt : null,
    distribucion,
    porExpansion: r.porExpansion.map((x) => ({ expansion: x._id, cantidad: x.cantidad })),
    topTipos: r.topTipos.map((x) => ({ tipo: x._id, cantidad: x.cantidad })),
  };
};

const mensual = async (query) => {
  const year = query.year === undefined ? new Date().getFullYear() : Number(query.year);
  if (!Number.isInteger(year) || year < 2000 || year > 2100)
    throw new HttpError(400, "year debe estar entre 2000 y 2100");
  let cartaId;
  if (query.cartaId !== undefined) {
    cartaId = Number(query.cartaId);
    if (!Number.isInteger(cartaId) || cartaId < 1)
      throw new HttpError(400, "cartaId debe ser un entero positivo");
  }

  const filas = await statsRepository.porMes(year, cartaId);
  const meses = [];
  for (let mes = 1; mes <= 12; mes++) {
    const fila = filas.find((f) => f._id === mes);
    meses.push({
      mes,
      total: fila ? fila.total : 0,
      promedioHp: fila ? redondear(fila.promedioHp) : null,
    });
  }
  return { year, meses };
};

module.exports = { resumenPorCarta, mensual };
