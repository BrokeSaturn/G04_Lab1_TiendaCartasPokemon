const Ficha = require("../models/ficha.model");

const resumenPorCarta = (cartaId, desde, hasta) =>
  Ficha.aggregate([
    { $match: { cartaId, createdAt: { $gte: desde, $lte: hasta } } },
    {
      $facet: {
        general: [
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              promedioHp: { $avg: "$hp" },
              ultimaFichaAt: { $max: "$createdAt" },
            },
          },
        ],
        porSupertipo: [{ $group: { _id: "$supertipo", cantidad: { $sum: 1 } } }],
        porExpansion: [
          { $group: { _id: { $ifNull: ["$expansion", "sin expansión"] }, cantidad: { $sum: 1 } } },
        ],
        topTipos: [
          { $unwind: "$tipos" },
          { $group: { _id: "$tipos", cantidad: { $sum: 1 } } },
          { $sort: { cantidad: -1, _id: 1 } },
          { $limit: 3 },
        ],
      },
    },
  ]);

const porMes = (year, cartaId) => {
  const inicio = new Date(Date.UTC(year, 0, 1));
  const fin = new Date(Date.UTC(year + 1, 0, 1));
  const filtro = { createdAt: { $gte: inicio, $lt: fin } };
  if (cartaId !== undefined) filtro.cartaId = cartaId;
  return Ficha.aggregate([
    { $match: filtro },
    { $group: { _id: { $month: "$createdAt" }, total: { $sum: 1 }, promedioHp: { $avg: "$hp" } } },
    { $sort: { _id: 1 } },
  ]);
};

module.exports = { resumenPorCarta, porMes };
