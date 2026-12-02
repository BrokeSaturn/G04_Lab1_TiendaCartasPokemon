const { Router } = require("express");
const FichaController = require("../controllers/ficha.controller");
const { authenticateToken, requireRole } = require("../middlewares/auth");

const router = Router();
const onlyAdmin = [authenticateToken, requireRole("ADMIN")];

// Leer es público; crear, editar y borrar es solo ADMIN
router.get("/", FichaController.list);
router.get("/:id", FichaController.getById);
router.post("/", onlyAdmin, FichaController.create);
router.patch("/:id", onlyAdmin, FichaController.update);
router.delete("/:id", onlyAdmin, FichaController.remove);

module.exports = router;