const rankingRepository = require("../repositories/ranking.repository");
const cartaRepository = require("../repositories/carta.repository");
const HttpError = require("../utils/httpError");
const redondear = (n) => Math.round(n * 10) / 10;
// Convierte un parámetro del query en entero positivo (400 si no lo es)
const entero = (valor, porDefecto, nombre) => {
    if (valor === undefined) return porDefecto;
    const n = Number(valor);
    if (!Number.isInteger(n) || n < 1) throw new HttpError(400, `${nombre} debe ser un entero positivo`);
    return n;
};
// GET /cartas/ranking?minFichas&limit&rareza → DOS consultas: una a MongoDB y una a PostgreSQL
const ranking = async (query) => {
    const minFichas = entero(query.minFichas, 1, "minFichas");
    const limit = entero(query.limit, 5, "limit");
    if (limit > 50) throw new HttpError(400, "limit no puede pasar de 50");
    const rareza = query.rareza;
    const promedios = await rankingRepository.promediosPorCarta(minFichas); // 1. MongoDB
    const ids = promedios.map((p) => p._id);
    const cartas = await cartaRepository.buscarPorIds(ids, rareza); // 2. PostgreSQL, todas a la vez
    // Se recorre en el orden de MongoDB, se saltan las que no vinieron de PostgreSQL
    // (borradas u otra rareza) y el límite se aplica DESPUÉS de filtrar
    const data = [];
    for (const p of promedios) {
        const carta = cartas.find((c) => c.id === p._id);
        if (!carta) continue;
        data.push({ posicion: data.length + 1, carta, promedioHp: redondear(p.promedioHp), total: p.total });
        if (data.length === limit) break;
    }
    return { minFichas, rareza: rareza ?? null, data };
};
// GET /usuarios/me/fichas?page&limit → fichas del usuario del token, con su carta
const misFichas = async (query, userId) => {
    const page = entero(query.page, 1, "page");
    const limit = entero(query.limit, 10, "limit");
    if (limit > 50) throw new HttpError(400, "limit no puede pasar de 50");
    const total = await rankingRepository.contarDeUsuario(userId);
    const fichas = await rankingRepository.buscarDeUsuario(userId, (page - 1) * limit, limit);
    const ids = [...new Set(fichas.map((f) => f.cartaId))];
    const cartas = await cartaRepository.buscarPorIds(ids);
    const data = fichas.map((f) => ({ ...f, carta: cartas.find((c) => c.id === f.cartaId) ?? null }));
    return { data, total, page, limit, pages: Math.ceil(total / limit) };
};
module.exports = { ranking, misFichas };
