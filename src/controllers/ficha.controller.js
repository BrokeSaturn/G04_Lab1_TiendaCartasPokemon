const fichaService = require("../services/ficha.service");
const HttpError = require("../utils/httpError");

const list = async (req, res, next) => {
    try {
        res.json(await fichaService.list(req.query));
    } catch (err) {
        next(err);
    }
};

const getById = async (req, res, next) => {
    try {
        res.json(await fichaService.getById(req.params.id));
    } catch (err) {
        next(err);
    }
};

const create = async (req, res, next) => {
    try {
        res.status(201).json(await fichaService.create(req.body ?? {}, req.user.id));
    } catch (err) {
        next(err);
    }
};

const update = async (req, res, next) => {
    try {
        res.json(await fichaService.update(req.params.id, req.body ?? {}));
    } catch (err) {
        next(err);
    }
};

const remove = async (req, res, next) => {
    try {
        await fichaService.remove(req.params.id);
        res.status(204).end();
    } catch (err) {
        next(err);
    }
};

const porCarta = async (req, res, next) => {
    try {
        const id = Number.parseInt(req.params.id, 10);
        if (Number.isNaN(id)) throw new HttpError(400, "El id debe ser numérico");
        res.json(await fichaService.porCarta(id));
    } catch (err) {
        next(err);
    }
};

module.exports = { list, getById, create, update, remove, porCarta };