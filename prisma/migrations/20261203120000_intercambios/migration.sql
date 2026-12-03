-- CreateEnum
CREATE TYPE "EstadoIntercambio" AS ENUM ('PENDIENTE', 'ACEPTADO', 'RECHAZADO', 'CANCELADO');

-- CreateTable
CREATE TABLE "coleccion_cartas" (
    "user_id" INTEGER NOT NULL,
    "carta_id" INTEGER NOT NULL,
    "cantidad" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "coleccion_cartas_pkey" PRIMARY KEY ("user_id", "carta_id")
);

-- CreateTable
CREATE TABLE "intercambios" (
    "id" SERIAL NOT NULL,
    "estado" "EstadoIntercambio" NOT NULL DEFAULT 'PENDIENTE',
    "mensaje" VARCHAR(200),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "proponente_id" INTEGER NOT NULL,
    "receptor_id" INTEGER NOT NULL,
    "carta_ofrecida_id" INTEGER NOT NULL,
    "carta_solicitada_id" INTEGER NOT NULL,

    CONSTRAINT "intercambios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "coleccion_cartas_carta_id_cantidad_idx" ON "coleccion_cartas"("carta_id", "cantidad");

-- CreateIndex
CREATE INDEX "intercambios_receptor_id_estado_idx" ON "intercambios"("receptor_id", "estado");

-- CreateIndex
CREATE INDEX "intercambios_proponente_id_estado_idx" ON "intercambios"("proponente_id", "estado");

-- AddForeignKey
ALTER TABLE "coleccion_cartas" ADD CONSTRAINT "coleccion_cartas_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coleccion_cartas" ADD CONSTRAINT "coleccion_cartas_carta_id_fkey" FOREIGN KEY ("carta_id") REFERENCES "cartas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intercambios" ADD CONSTRAINT "intercambios_proponente_id_fkey" FOREIGN KEY ("proponente_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intercambios" ADD CONSTRAINT "intercambios_receptor_id_fkey" FOREIGN KEY ("receptor_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intercambios" ADD CONSTRAINT "intercambios_carta_ofrecida_id_fkey" FOREIGN KEY ("carta_ofrecida_id") REFERENCES "cartas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intercambios" ADD CONSTRAINT "intercambios_carta_solicitada_id_fkey" FOREIGN KEY ("carta_solicitada_id") REFERENCES "cartas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
