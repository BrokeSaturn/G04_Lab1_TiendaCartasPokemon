// REPOSITORIO de cartas: el único archivo que habla con PostgreSQL para las tarjetas del taller
const prisma = require("../db/prisma");

const buscarPorId = (id) => prisma.carta.findUnique({ where: { id } });

// UNA sola consulta con "in". Si rarity es undefined, Prisma ignora ese filtro
const buscarPorIds = (ids, rarity) =>
  prisma.carta.findMany({ where: { id: { in: ids }, rarity } });

module.exports = { buscarPorId, buscarPorIds };
