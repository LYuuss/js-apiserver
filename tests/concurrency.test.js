import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import { findAll } from '@e12110037/js-npmpackage/server/repositories/characterRepository.js';

const execFileAsync = promisify(execFile);

test('Deux processus peuvent écrire dans le même fichier JSON', async (t) => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'concurrency-')
    );

    t.after(() => fs.rm(directory, {
        recursive: true,
        force: true
    }));

    const filePath = path.join(directory, 'characters.json');

    await fs.writeFile(filePath, '[]', 'utf8');

    const repositoryURL = import.meta.resolve(
        '@e12110037/js-npmpackage/server/repositories/characterRepository.js'
    );

    const script = `
        import { save } from ${JSON.stringify(repositoryURL)};
        import { randomUUID } from 'node:crypto';

        const [filePath, prefix] = process.argv.slice(1);

        for (let i = 0; i < 10; i++) {
            await save({
                sub: randomUUID(),
                name: prefix + '-' + i
            }, filePath);
        }
    `;

    await Promise.all(
        ['A', 'B'].map(prefix =>
            execFileAsync(process.execPath, [
                '--input-type=module',
                '-e',
                script,
                filePath,
                prefix
            ])
        )
    );

    const characters = await findAll(filePath);

    assert.equal(characters.length, 20);

    const identifiers = new Set(
        characters.map(c => c.sub)
    );

    assert.equal(identifiers.size, 20);

    for (const prefix of ['A', 'B']) {
        for (let i = 0; i < 10; i++) {
            assert.ok(
                characters.some(c => c.name === `${prefix}-${i}`)
            );
        }
    }
});
