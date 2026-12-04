const coleccionService = require("../services/coleccion.service");

const agregar = async (req, res, next) => {
  try {
    res.status(201).json(await coleccionService.agregar(req.user.id, req.body ?? {}));
  } catch (err) {
    next(err);
  }
};

const listar = async (req, res, next) => {
  try {
    res.json(await coleccionService.listar(req.user.id));
  } catch (err) {
    next(err);
  }
};

const duenos = async (req, res, next) => {
  try {
    const cartaId = Number(req.params.id);
    res.json(await coleccionService.duenos(cartaId));
  } catch (err) {
    next(err);
  }
};

module.exports = { agregar, listar, duenos };
