import express from 'express';
import logger from 'morgan';
import { STATUS_CODES } from 'node:http';

import infoRouter from './routes/info.js';
import createCharactersRouter from './routes/characters.js';
import createPicturesRouter from './routes/pictures.js';
import createCheckRulesRouter from './routes/checkRules.js';
import createFightRouter from './routes/fight.js';
import cachePolicy from '@e12110037/js-npmpackage/server/middlewares/cachePolicy.js';

const app = express();

app.use(cachePolicy);
app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.get('/', (req, res) => {
    res.json({
        service: 'js-apiserver',
        status: 'ok'
    });
});

app.use('/info', infoRouter);
app.use('/characters', createCharactersRouter());
app.use('/pictures', createPicturesRouter());
app.use('/check_rules', createCheckRulesRouter());
app.use('/fight', createFightRouter());

// Route inexistante.
app.use((req, res) => {
    res.status(404).json({
        error: 'Not Found'
    });
});

// Gestionnaire global des erreurs.
app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    const code = err.status ?? err.statusCode;

    const status = Number.isInteger(code)
        && code >= 400 && code <= 599
        ? code
        : 500;

    if (status >= 500) {
        console.error(err);
    }

    return res.status(status).json({
        error: STATUS_CODES[status] ?? 'Request failed'
    });
});

export default app;