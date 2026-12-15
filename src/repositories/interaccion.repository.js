// Persistencia de respuestas y votos embebidos en MongoDB.
const Ficha = require("../models/ficha.model");

const buscarFicha = (id) => Ficha.findById(id);
const agregarRespuesta = (id, respuesta) =>
  Ficha.findByIdAndUpdate(id, { $push: { respuestas: respuesta } }, { new: true, runValidators: true });
const buscarRespuesta = (id, respuestaId) =>
  Ficha.findOne(
    { _id: id, "respuestas._id": respuestaId },
    { creadoPorId: 1, respuestas: { $elemMatch: { _id: respuestaId } } }
  );
const quitarRespuesta = (id, respuestaId) =>
  Ficha.findByIdAndUpdate(id, { $pull: { respuestas: { _id: respuestaId } } }, { new: true });
const agregarUtil = (id, userId) =>
  Ficha.findByIdAndUpdate(id, { $addToSet: { utilPor: userId } }, { new: true }).select("utilPor");
const quitarUtil = (id, userId) =>
  Ficha.findByIdAndUpdate(id, { $pull: { utilPor: userId } }, { new: true }).select("utilPor");

module.exports = { buscarFicha, agregarRespuesta, buscarRespuesta, quitarRespuesta, agregarUtil, quitarUtil };
