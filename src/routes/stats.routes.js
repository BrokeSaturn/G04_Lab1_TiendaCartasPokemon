const { Router } = require("express");
const StatsController = require("../controllers/stats.controller");

const router = Router();

router.get("/cartas/:id/fichas/resumen", StatsController.resumen);
router.get("/fichas/stats/mensual", StatsController.mensual);

module.exports = router;
