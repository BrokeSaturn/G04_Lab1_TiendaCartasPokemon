const statsService = require("../services/stats.service");

const resumen = async (req, res, next) => {
  try {
    res.json(await statsService.resumenPorCarta(req.params.id, req.query));
  } catch (err) {
    next(err);
  }
};

const mensual = async (req, res, next) => {
  try {
    res.json(await statsService.mensual(req.query));
  } catch (err) {
    next(err);
  }
};

module.exports = { resumen, mensual };
