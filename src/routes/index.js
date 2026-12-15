const { Router } = require("express");
const authRoutes = require("./auth.routes");
const pedidoRoutes = require("./pedido.routes");
const CartaRoutes = require("./carta.routes");
const adminRoutes = require("./admin.routes");
const resenaRoutes = require("./resenas.routes");
const categoriaRoutes = require("./categoria.routes"); // Taller B
const fichaRoutes = require("./ficha.routes"); 
const coleccionRoutes = require("./coleccion.routes");
const intercambioRoutes = require("./intercambio.routes");
const interaccionRoutes = require("./interaccion.routes"); // Taller U2 · A
const statsRoutes = require("./stats.routes"); // Taller U2 · B
const rankingRoutes = require("./ranking.routes"); // Taller U2 · C

// Archivo principal de rutas: cada recurso se monta en su propio prefijo
const router = Router();
router.use("/auth", authRoutes);
router.use("/pedidos", pedidoRoutes);
router.use("/orders", pedidoRoutes);
// Taller U2: van ANTES de /cartas y /fichas para que /cartas/ranking no caiga en /cartas/:id
router.use(statsRoutes);
router.use(rankingRoutes);
router.use("/fichas", interaccionRoutes);
router.use("/cartas", CartaRoutes);
router.use("/products", CartaRoutes);
router.use("/admin", adminRoutes);
router.use("/fichas", fichaRoutes);
router.use("/coleccion", coleccionRoutes);
router.use("/intercambios", intercambioRoutes);
router.use(resenaRoutes);
router.use("/categorias", categoriaRoutes); // Taller B

module.exports = router;
