const intercambioService = require("../services/intercambio.service");

const crear = async (req, res, next) => {
  try {
    res.status(201).json(await intercambioService.crear(req.user.id, req.body ?? {}));
  } catch (err) {
    next(err);
  }
};

const listar = async (req, res, next) => {
  try {
    res.json(await intercambioService.listar(req.user.id, req.query));
  } catch (err) {
    next(err);
  }
};

const getById = async (req, res, next) => {
  try {
    res.json(await intercambioService.getById(Number(req.params.id), req.user));
  } catch (err) {
    next(err);
  }
};

const aceptar = async (req, res, next) => {
  try {
    res.json(await intercambioService.aceptar(Number(req.params.id), req.user.id));
  } catch (err) {
    next(err);
  }
};

const rechazar = async (req, res, next) => {
  try {
    res.json(await intercambioService.rechazar(Number(req.params.id), req.user.id));
  } catch (err) {
    next(err);
  }
};

const cancelar = async (req, res, next) => {
  try {
    res.json(await intercambioService.cancelar(Number(req.params.id), req.user.id));
  } catch (err) {
    next(err);
  }
};

module.exports = { crear, listar, getById, aceptar, rechazar, cancelar };