import express from 'express';

import FightService from '@e12110037/js-npmpackage/server/services/fightService.js';

function normalizeBaseUrl(value) {
    if (typeof value !== 'string') {
        throw new TypeError('Invalid team base URL');
    }

    const url = new URL(value);

    if (!['http:', 'https:'].includes(url.protocol)) {
        throw new TypeError('Invalid protocol');
    }

    if (url.username || url.password) {
        throw new TypeError('Invalid team base URL');
    }

    if (url.search || url.hash) {
        throw new TypeError('Invalid team base URL');
    }

    return url.href.replace(/\/+$/, '');
}

function createFightRouter(service = new FightService()) {
    const router = express.Router();

    router.post('/', async (req, res) => {
        let team1;
        let team2;

        try {
            team1 = normalizeBaseUrl(
                req.body.team_1_base_url
            );

            team2 = normalizeBaseUrl(
                req.body.team_2_base_url
            );

        } catch {
            return res.status(400).json({
                error: 'Invalid team base URLs'
            });
        }

        try {
            const result = await service.fight(
                team1,
                team2
            );

            return res.json(result);

        } catch {
            return res.status(502).json({
                error: 'Unable to retrieve remote team data'
            });
        }
    });

    return router;
}

export default createFightRouter;

