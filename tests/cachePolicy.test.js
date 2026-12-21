import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';

import cachePolicy from '@e12110037/js-npmpackage/server/middlewares/cachePolicy.js';
import { startTestServer } from '../test-utils/startTestServer.js';

test('La politique de cache est appliquée aux réponses HTTP', async (t) => {
    const app = express();

    app.use(cachePolicy);

    app.get('/resource', (req, res) => {
        res.json({ value: 42 });
    });

    app.post('/resource', (req, res) => {
        res.sendStatus(201);
    });

    const urlRoot = await startTestServer(t, app);

    for (const method of ['GET', 'HEAD', 'POST']) {
        const response = await fetch(`${urlRoot}/resource`, {
            method
        });

        const expected = method === 'POST'
            ? 'no-store'
            : 'private, no-cache';

        assert.equal(
            response.headers.get('cache-control'),
            expected
        );

        assert.equal(
            response.headers.get('vary'),
            'Accept-Encoding'
        );
    }

    const missing = await fetch(`${urlRoot}/inexistant`);

    assert.equal(missing.status, 404);
    assert.ok(missing.headers.has('cache-control'));
    assert.ok(missing.headers.has('vary'));
});
