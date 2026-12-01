// REPOSITORIO: único archivo que usa el modelo de Mongoose.
// Si las fichas pasan a otra base, solo cambia este archivo.
const Ficha = require("../models/ficha.model");
const buscar = (filtro, orden, skip, limit) =>
  Ficha.find(filtro).sort(orden).skip(skip).limit(limit);
const contar = (filtro) => Ficha.countDocuments(filtro);
const buscarPorId = (id) => Ficha.findById(id);
const buscarPorCarta = (cartaId) => Ficha.find({ cartaId }).sort({ createdAt: -1 });
const validar = (datos) => new Ficha(datos).validate();
const crear = (datos) => Ficha.create(datos);
const guardar = (ficha) => ficha.save();
const borrar = (id) => Ficha.findByIdAndDelete(id);
const borrarPorCarta = (cartaId) => Ficha.deleteMany({ cartaId });
const resumenPorCarta = (cartaId) =>
  Ficha.aggregate([
    { $match: { cartaId } },
    { $group: { _id: "$supertipo", cantidad: { $sum: 1 }, hpPromedio: { $avg: "$hp" } } },
  ]);
const explicar = (filtro, orden) => Ficha.find(filtro).sort(orden).explain("executionStats");
module.exports = {
  buscar, contar, buscarPorId, buscarPorCarta, validar, crear,
  guardar, borrar, borrarPorCarta, resumenPorCarta, explicar,
};