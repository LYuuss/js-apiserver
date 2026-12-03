import express from 'express';
import TeamService from '../services/teamService.js';

function createCheckRulesRouter(filePath) {
    const router = express.Router();
    const teamService = new TeamService(filePath);

    router.post('/', async (req, res, next) => {
        try {
            const sum = await teamService.checkRules();

            return res.json({ sum });

        } catch (error) {
            return next(error);
        }
    });

    return router;
}

export default createCheckRulesRouter;