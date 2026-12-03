import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { randomUUID } from 'node:crypto';
import express from 'express';

import createCheckRulesRouter from '../src/routes/checkRules.js';
import { startTestServer } from '../test-utils/startTestServer.js';

async function createTestApp(t, characters = []) {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'team-')
    );

    t.after(async () => {
        await fs.rm(directory, {
            recursive: true,
            force: true
        });
    });

    const filePath = path.join(directory, 'characters.json');

    await fs.writeFile(
        filePath,
        JSON.stringify(characters)
    );

    const app = express();

    app.use('/check_rules', createCheckRulesRouter(filePath));

    return startTestServer(t, app);
}

test('POST /check_rules retourne 0 pour une équipe vide', async (t) => {
    const urlRoot = await createTestApp(t);

    const response = await fetch(`${urlRoot}/check_rules`, {
        method: 'POST'
    });

    assert.equal(response.status, 200);
    assert.deepStrictEqual(await response.json(), {
        sum: 0
    });
});

test('POST /check_rules calcule la somme des statistiques', async (t) => {
    const characters = [
        {
            name: 'Achille',
            strength: 60,
            beauty: 45,
            politics: 30,
            vitality: 55
        },
        {
            name: 'Zeus',
            strength: 90,
            beauty: 70,
            politics: 80,
            vitality: 80
        }
    ];

    const urlRoot = await createTestApp(t, characters);

    const response = await fetch(`${urlRoot}/check_rules`, {
        method: 'POST'
    });

    assert.equal(response.status, 200);
    assert.deepStrictEqual(await response.json(), {
        sum: 510
    });
});

test('POST /check_rules retourne 4800 pour une équipe équilibrée', async (t) => {
    const characters = Array.from({ length: 20 }, (_, i) => ({
        sub: randomUUID(),
        name: `Character ${i + 1}`,
        is_deity: i >= 10,
        strength: 60,
        beauty: 60,
        politics: 60,
        vitality: 60
    }));

    const urlRoot = await createTestApp(t, characters);

    const response = await fetch(`${urlRoot}/check_rules`, {
        method: 'POST'
    });

    assert.equal(response.status, 200);
    assert.deepStrictEqual(await response.json(), {
        sum: 4800
    });
});