// REPOSITORIO · Tarjeta C: ranking y "mis fichas" (MongoDB)
const Ficha = require("../models/ficha.model");
// Promedio de HP por carta, ordenado. _id desempata para que el orden sea siempre el mismo
const promediosPorCarta = (minFichas) =>
    Ficha.aggregate([
        { $match: { hp: { $gt: 0 } } },
        { $group: { _id: "$cartaId", promedioHp: { $avg: "$hp" }, total: { $sum: 1 } } },
        { $match: { total: { $gte: minFichas } } },
        { $sort: { promedioHp: -1, total: -1, _id: 1 } },
    ]);
const contarDeUsuario = (userId) => Ficha.countDocuments({ creadoPorId: userId });
// Sin respuestas ni útiles. lean() devuelve objetos simples (sin virtuales)
const buscarDeUsuario = (userId, saltar, limit) =>
    Ficha.find({ creadoPorId: userId })
        .select("-respuestas -utilPor")
        .sort({ createdAt: -1 })
        .skip(saltar)
        .limit(limit)
        .lean();
module.exports = { promediosPorCarta, contarDeUsuario, buscarDeUsuario };