import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { seedCharacters } from '@e12110037/js-npmpackage/server/seeds/characters.js';
import { findAll } from '@e12110037/js-npmpackage/server/repositories/characterRepository.js';
import TeamService from '@e12110037/js-npmpackage/server/services/teamService.js';

async function createTestFile(t) {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'seed-')
    );

    t.after(async () => {
        await fs.rm(directory, {
            recursive: true,
            force: true
        });
    });

    const filePath = path.join(directory, 'characters.json');

    await fs.writeFile(filePath, '[]', 'utf8');

    return filePath;
}

test('Le seed initialise 20 personnages avec des UUID uniques', async (t) => {
    const filePath = await createTestFile(t);

    await seedCharacters(filePath);

    const characters = await findAll(filePath);

    assert.equal(characters.length, 20);

    const ids = new Set(
        characters.map(character => character.sub)
    );

    assert.equal(ids.size, 20);

    for (const id of ids) {
        assert.match(id,
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
        );
    }
});

test('Le seed initialise 10 humains et 10 divinités', async (t) => {
    const filePath = await createTestFile(t);

    await seedCharacters(filePath);

    const characters = await findAll(filePath);

    assert.equal(
        characters.filter(c => !c.is_deity).length,
        10
    );

    assert.equal(
        characters.filter(c => c.is_deity).length,
        10
    );
});

test('Le seed respecte le budget de 4800 points', async (t) => {
    const filePath = await createTestFile(t);

    await seedCharacters(filePath);

    const teamService = new TeamService(filePath);

    assert.equal(await teamService.checkRules(), 4800);
});

test('Toutes les relations référencent des personnages existants', async (t) => {
    const filePath = await createTestFile(t);

    await seedCharacters(filePath);

    const characters = await findAll(filePath);

    const ids = new Set(
        characters.map(c => c.sub)
    );

    const properties = [
        'parent_subs',
        'sibling_subs',
        'love_subs',
        'hate_subs',
        'tutelary_deity_subs'
    ];

    let relationCount = 0;

    for (const character of characters) {
        for (const property of properties) {
            for (const sub of character[property]) {
                assert.ok(ids.has(sub));
                assert.notEqual(character.sub, sub);
                relationCount++;
            }
        }
    }

    assert.ok(relationCount > 0);
});

test('Le seed est idempotent', async (t) => {
    const filePath = await createTestFile(t);

    await seedCharacters(filePath);

    const before = await findAll(filePath);

    await seedCharacters(filePath);

    const after = await findAll(filePath);

    assert.deepStrictEqual(after, before);
});