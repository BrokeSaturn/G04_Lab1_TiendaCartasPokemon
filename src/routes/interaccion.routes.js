const { Router } = require("express");
const interaccionController = require("../controllers/interaccion.controller");
const { authenticateToken } = require("../middlewares/auth");

const router = Router();

router.post("/:id/respuestas", authenticateToken, interaccionController.responder);
router.delete("/:id/respuestas/:respuestaId", authenticateToken, interaccionController.borrarRespuesta);
router.put("/:id/util", authenticateToken, interaccionController.marcarUtil);
router.delete("/:id/util", authenticateToken, interaccionController.quitarUtil);

module.exports = router;
