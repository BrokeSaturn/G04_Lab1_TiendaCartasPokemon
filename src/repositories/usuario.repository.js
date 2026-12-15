// REPOSITORIO de usuarios (PostgreSQL)
const prisma = require("../db/prisma");

const buscarPorId = (id) =>
  prisma.user.findUnique({ where: { id }, select: { id: true, name: true } });

module.exports = { buscarPorId };
