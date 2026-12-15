const rankingService = require("../services/ranking.service");
const ranking = async (req, res, next) => {
    try {
        res.json(await rankingService.ranking(req.query));
    } catch (err) {
        next(err);
    }
};
const misFichas = async (req, res, next) => {
    try {
        res.json(await rankingService.misFichas(req.query, req.user.id));
    } catch (err) {
        next(err);
    }
};
module.exports = { ranking, misFichas };