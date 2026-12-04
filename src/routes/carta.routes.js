const { Router } = require("express");
const CartaController = require("../controllers/carta.controller");
const CategoriaController = require("../controllers/categoria.controller");
const ColeccionController = require("../controllers/coleccion.controller");
const { authenticateToken, requireRole } = require("../middlewares/auth");

// RUTAS: conectan cada verbo + URL con una acción del controlador
const router = Router();
const onlyAdmin = [authenticateToken, requireRole("ADMIN")];

const FichaController = require("../controllers/ficha.controller");

router.get("/", CartaController.list);
router.get("/search", CartaController.search);
router.get("/:id", CartaController.getById);
router.get("/:id/fichas", FichaController.porCarta); // Hito 6: PostgreSQL + MongoDB
router.get("/:id/duenos", authenticateToken, ColeccionController.duenos);
router.post("/", onlyAdmin, CartaController.create);
router.post("/lote", onlyAdmin, CartaController.createMany); // Lab 2: transacción
router.put("/:id", onlyAdmin, CartaController.update);
router.delete("/:id", onlyAdmin, CartaController.remove);
router.put("/:id/categorias", onlyAdmin, CategoriaController.setCategorias); // Taller B

module.exports = router;
