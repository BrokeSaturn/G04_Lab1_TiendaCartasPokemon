const { Router } = require("express");
const ColeccionController = require("../controllers/coleccion.controller");
const { authenticateToken } = require("../middlewares/auth");

const router = Router();
router.use(authenticateToken);
router.post("/", ColeccionController.agregar);
router.get("/", ColeccionController.listar);

module.exports = router;
