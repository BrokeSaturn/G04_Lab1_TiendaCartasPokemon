const interaccionService = require("../services/interaccion.service");

const responder = async (req, res, next) => {
  try {
    res.status(201).json(await interaccionService.responder(req.params.id, req.body ?? {}, req.user.id));
  } catch (err) {
    next(err);
  }
};

const borrarRespuesta = async (req, res, next) => {
  try {
    await interaccionService.borrarRespuesta(req.params.id, req.params.respuestaId, req.user);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
};

const marcarUtil = async (req, res, next) => {
  try {
    res.json(await interaccionService.marcarUtil(req.params.id, req.user.id));
  } catch (err) {
    next(err);
  }
};

const quitarUtil = async (req, res, next) => {
  try {
    res.json(await interaccionService.quitarUtil(req.params.id, req.user.id));
  } catch (err) {
    next(err);
  }
};

module.exports = { responder, borrarRespuesta, marcarUtil, quitarUtil };
