const prisma = require("../db/prisma");
const cartaService = require("./carta.service");
const HttpError = require("../utils/httpError");

const agregar = async (userId, body) => {
  const cartaId = Number(body?.cartaId);
  const cantidad = Number(body?.cantidad ?? 1);

  if (!Number.isInteger(cartaId) || cartaId < 1)
    throw new HttpError(400, "cartaId debe ser un entero positivo");
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 99)
    throw new HttpError(400, "cantidad debe ser un entero entre 1 y 99");

  await cartaService.getById(cartaId); // 404 si la carta no existe

  return prisma.coleccionCarta.upsert({
    where: { userId_cartaId: { userId, cartaId } },
    update: { cantidad: { increment: cantidad } },
    create: { userId, cartaId, cantidad },
  });
};

const listar = (userId) =>
  prisma.coleccionCarta.findMany({
    where: { userId },
    include: { carta: true },
    orderBy: { cartaId: "asc" },
  });

const duenos = async (cartaId) => {
  if (!Number.isInteger(cartaId) || cartaId < 1)
    throw new HttpError(400, "El id debe ser numérico");

  await cartaService.getById(cartaId); // 404 si la carta no existe

  return prisma.coleccionCarta.findMany({
    where: { cartaId },
    select: {
      cantidad: true,
      user: { select: { id: true, name: true } },
    },
    orderBy: { userId: "asc" },
  });
};

module.exports = { agregar, listar, duenos };
