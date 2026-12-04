const { Router } = require("express");
const IntercambioController = require("../controllers/intercambio.controller");
const { authenticateToken } = require("../middlewares/auth");

const router = Router();

// Todo el módulo exige sesión (401 sin token)
router.use(authenticateToken);

router.post("/", IntercambioController.crear);
router.get("/", IntercambioController.listar);
router.get("/:id", IntercambioController.getById);
router.patch("/:id/aceptar", IntercambioController.aceptar);
router.patch("/:id/rechazar", IntercambioController.rechazar);
router.patch("/:id/cancelar", IntercambioController.cancelar);

module.exports = router;