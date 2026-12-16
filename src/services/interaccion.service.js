const mongoose = require("mongoose");
const interaccionRepository = require("../repositories/interaccion.repository");
const usuarioRepository = require("../repositories/usuario.repository");
const HttpError = require("../utils/httpError");

const validarId = (id, nombre) => {
  if (!mongoose.isObjectIdOrHexString(id)) throw new HttpError(400, `${nombre} no tiene un formato válido`);
};

const responder = async (fichaId, body, userId) => {
  validarId(fichaId, "El id de la ficha");
  const texto = body?.texto;
  if (typeof texto !== "string" || texto.trim().length < 3 || texto.trim().length > 300)
    throw new HttpError(400, "texto debe tener entre 3 y 300 caracteres");

  if (!(await interaccionRepository.buscarFicha(fichaId))) throw new HttpError(404, "Ficha no encontrada");
  const usuario = await usuarioRepository.buscarPorId(userId);
  if (!usuario) throw new HttpError(401, "El usuario del token ya no existe");

  const ficha = await interaccionRepository.agregarRespuesta(fichaId, {
    userId: usuario.id,
    autor: usuario.name,
    texto: texto.trim(),
  });
  if (!ficha) throw new HttpError(404, "Ficha no encontrada");
  return ficha.respuestas[ficha.respuestas.length - 1];
};

const borrarRespuesta = async (fichaId, respuestaId, user) => {
  validarId(fichaId, "El id de la ficha");
  validarId(respuestaId, "El id de la respuesta");

  const ficha = await interaccionRepository.buscarRespuesta(fichaId, respuestaId);
  if (!ficha) throw new HttpError(404, "Ficha o respuesta no encontrada");
  const respuesta = ficha.respuestas[0];
  if (respuesta.userId !== user.id && user.role !== "ADMIN")
    throw new HttpError(403, "Solo quien respondió o un ADMIN puede borrarla");

  await interaccionRepository.quitarRespuesta(fichaId, respuestaId);
};

const marcarUtil = async (fichaId, userId) => {
  validarId(fichaId, "El id de la ficha");
  const ficha = await interaccionRepository.buscarFicha(fichaId);
  if (!ficha) throw new HttpError(404, "Ficha no encontrada");
  if (ficha.creadoPorId === userId) throw new HttpError(403, "No puedes marcar como útil tu propia ficha");

  const actualizada = await interaccionRepository.agregarUtil(fichaId, userId);
  if (!actualizada) throw new HttpError(404, "Ficha no encontrada");
  return { fichaId, totalUtiles: actualizada.utilPor.length, marcadaPorMi: true };
};

const quitarUtil = async (fichaId, userId) => {
  validarId(fichaId, "El id de la ficha");
  const actualizada = await interaccionRepository.quitarUtil(fichaId, userId);
  if (!actualizada) throw new HttpError(404, "Ficha no encontrada");
  return { fichaId, totalUtiles: actualizada.utilPor.length, marcadaPorMi: false };
};

module.exports = { responder, borrarRespuesta, marcarUtil, quitarUtil };
