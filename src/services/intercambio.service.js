const prisma = require("../db/prisma");
const HttpError = require("../utils/httpError");

const ESTADOS = ["PENDIENTE", "ACEPTADO", "RECHAZADO", "CANCELADO"];

// POST /intercambios: el proponente sale del token; ambos deben tener las cartas
const crear = async (proponenteId, body) => {
  const receptorId = Number(body.receptorId);
  const cartaOfrecidaId = Number(body.cartaOfrecidaId);
  const cartaSolicitadaId = Number(body.cartaSolicitadaId);
  for (const n of [receptorId, cartaOfrecidaId, cartaSolicitadaId])
    if (!Number.isInteger(n)) throw new HttpError(400, "Los ids deben ser enteros");
  if (receptorId === proponenteId) throw new HttpError(400, "No puedes intercambiar contigo mismo");
  if (cartaOfrecidaId === cartaSolicitadaId) throw new HttpError(400, "Las dos cartas deben ser distintas");
  if (body.mensaje && String(body.mensaje).length > 200)
    throw new HttpError(400, "mensaje: máximo 200 caracteres");

  const receptor = await prisma.user.findUnique({ where: { id: receptorId } });
  if (!receptor) throw new HttpError(404, "Usuario receptor no encontrado");

  const mia = await prisma.coleccionCarta.findUnique({
    where: { userId_cartaId: { userId: proponenteId, cartaId: cartaOfrecidaId } },
  });
  if (!mia) throw new HttpError(409, "No tienes la carta que ofreces");

  const suya = await prisma.coleccionCarta.findUnique({
    where: { userId_cartaId: { userId: receptorId, cartaId: cartaSolicitadaId } },
  });
  if (!suya) throw new HttpError(409, "El otro usuario no tiene la carta que pides");

  return prisma.intercambio.create({
    data: {
      proponenteId,
      receptorId,
      cartaOfrecidaId,
      cartaSolicitadaId,
      mensaje: body.mensaje ?? null,
    },
  });
};

// GET /intercambios?tipo=enviados|recibidos&estado=PENDIENTE&page=1&limit=10
const listar = async (userId, query) => {
  const tipo = String(query.tipo ?? "recibidos");
  if (!["enviados", "recibidos"].includes(tipo))
    throw new HttpError(400, "tipo debe ser enviados o recibidos");
  const where = tipo === "enviados" ? { proponenteId: userId } : { receptorId: userId };
  if (query.estado !== undefined) {
    if (!ESTADOS.includes(String(query.estado))) throw new HttpError(400, "estado inválido");
    where.estado = String(query.estado);
  }
  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 10);
  if (!Number.isInteger(page) || page < 1) throw new HttpError(400, "page debe ser entero >= 1");
  if (!Number.isInteger(limit) || limit < 1 || limit > 50)
    throw new HttpError(400, "limit debe ser entre 1 y 50");

  const [total, data] = await prisma.$transaction([
    prisma.intercambio.count({ where }),
    prisma.intercambio.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        cartaOfrecida: { select: { id: true, name: true } },
        cartaSolicitada: { select: { id: true, name: true } },
        proponente: { select: { id: true, name: true } },
        receptor: { select: { id: true, name: true } },
      },
    }),
  ]);
  return { data, total, page, limit, pages: Math.ceil(total / limit) };
};

// Solo participantes o ADMIN pueden ver un intercambio
const getById = async (id, user) => {
  if (!Number.isInteger(id)) throw new HttpError(400, "El id debe ser numérico");
  const it = await prisma.intercambio.findUnique({ where: { id } });
  if (!it) throw new HttpError(404, "Intercambio no encontrado");
  const participa = it.proponenteId === user.id || it.receptorId === user.id;
  if (!participa && user.role !== "ADMIN") throw new HttpError(403, "No participas en este intercambio");
  return it;
};

// Rechazar (receptor) y cancelar (proponente): solo si sigue PENDIENTE
const cerrar = async (id, userId, quien, estado) => {
  const it = await getById(id, { id: userId, role: "USER" });
  if (it[quien] !== userId) throw new HttpError(403, "No puedes realizar esta acción");
  const r = await prisma.intercambio.updateMany({
    where: { id, estado: "PENDIENTE" },
    data: { estado },
  });
  if (r.count === 0) throw new HttpError(409, "El intercambio ya no está pendiente");
  return prisma.intercambio.findUnique({ where: { id } });
};
const rechazar = (id, userId) => cerrar(id, userId, "receptorId", "RECHAZADO");
const cancelar = (id, userId) => cerrar(id, userId, "proponenteId", "CANCELADO");

// ACEPTAR: todo en una transacción; si algo falla, no cambia nada
const aceptar = async (id, userId) => {
  const it = await getById(id, { id: userId, role: "USER" });
  if (it.receptorId !== userId) throw new HttpError(403, "Solo el receptor puede aceptar");

  return prisma.$transaction(async (tx) => {
    // 1. pasa a ACEPTADO solo si sigue PENDIENTE (evita aceptar dos veces)
    const r = await tx.intercambio.updateMany({
      where: { id, estado: "PENDIENTE" },
      data: { estado: "ACEPTADO" },
    });
    if (r.count === 0) throw new HttpError(409, "El intercambio ya no está pendiente");

    // 2. cada uno entrega su carta (solo si todavía la tiene)
    const a = await tx.coleccionCarta.updateMany({
      where: { userId: it.proponenteId, cartaId: it.cartaOfrecidaId, cantidad: { gte: 1 } },
      data: { cantidad: { decrement: 1 } },
    });
    const b = await tx.coleccionCarta.updateMany({
      where: { userId: it.receptorId, cartaId: it.cartaSolicitadaId, cantidad: { gte: 1 } },
      data: { cantidad: { decrement: 1 } },
    });
    if (a.count === 0 || b.count === 0)
      throw new HttpError(409, "Alguno ya no tiene la carta"); // la transacción se revierte

    // 3. cada uno recibe la carta del otro
    await tx.coleccionCarta.upsert({
      where: { userId_cartaId: { userId: it.proponenteId, cartaId: it.cartaSolicitadaId } },
      update: { cantidad: { increment: 1 } },
      create: { userId: it.proponenteId, cartaId: it.cartaSolicitadaId, cantidad: 1 },
    });
    await tx.coleccionCarta.upsert({
      where: { userId_cartaId: { userId: it.receptorId, cartaId: it.cartaOfrecidaId } },
      update: { cantidad: { increment: 1 } },
      create: { userId: it.receptorId, cartaId: it.cartaOfrecidaId, cantidad: 1 },
    });

    // 4. se borran las filas que quedaron en 0
    await tx.coleccionCarta.deleteMany({
      where: { cantidad: 0, userId: { in: [it.proponenteId, it.receptorId] } },
    });

    return tx.intercambio.findUnique({ where: { id } });
  });
};

module.exports = { crear, listar, getById, aceptar, rechazar, cancelar };