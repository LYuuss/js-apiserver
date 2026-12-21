import { test } from 'node:test';
import assert from 'node:assert/strict';

import app from '../src/app.js';
import { startTestServer } from '../test-utils/startTestServer.js';

test('GET / renvoie les informations de l’API en JSON', async (t) => {
    const urlRoot = await startTestServer(t, app);

    const response = await fetch(urlRoot);

    assert.equal(response.status, 200);

    assert.match(
        response.headers.get('content-type'),
        /^application\/json/
    );

    assert.deepStrictEqual(await response.json(), {
        service: 'js-apiserver',
        status: 'ok'
    });
});

test('Une route inexistante renvoie une erreur JSON', async (t) => {
    const urlRoot = await startTestServer(t, app);

    const response = await fetch(`${urlRoot}/inexistant`);

    assert.equal(response.status, 404);

    assert.deepStrictEqual(await response.json(), {
        error: 'Not Found'
    });
});

test('Un JSON invalide renvoie une erreur JSON', async (t) => {
    const urlRoot = await startTestServer(t, app);

    const response = await fetch(`${urlRoot}/characters`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: '{"name":'
    });

    assert.equal(response.status, 400);

    assert.match(
        response.headers.get('content-type'),
        /^application\/json/
    );

    assert.deepStrictEqual(await response.json(), {
        error: 'Bad Request'
    });
});
