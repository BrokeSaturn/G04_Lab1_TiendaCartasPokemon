const { Router } = require("express");
const RankingController = require("../controllers/ranking.controller");
const { authenticateToken } = require("../middlewares/auth");
// Montado en la raíz de /api, ANTES de /cartas, para que /cartas/ranking no caiga en /cartas/:id
const router = Router();
router.get("/cartas/ranking", RankingController.ranking);
router.get("/usuarios/me/fichas", authenticateToken, RankingController.misFichas);
module.exports = router;