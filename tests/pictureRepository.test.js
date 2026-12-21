import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { randomUUID } from 'node:crypto';

import {
    save,
    findById,
    remove
} from '@e12110037/js-npmpackage/server/repositories/pictureRepository.js';

async function createTestDirectory(t) {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'pictures-')
    );

    t.after(async () => {
        await fs.rm(directory, {
            recursive: true,
            force: true
        });
    });

    return directory;
}

test('save enregistre une image sur le disque', async (t) => {
    const directory = await createTestDirectory(t);
    const filename = `${randomUUID()}.png`;
    const buffer = Buffer.from([0x89, 0x50, 0x4E, 0x47]);

    await save(filename, buffer, directory);

    const persisted = await fs.readFile(
        path.join(directory, filename)
    );

    assert.deepStrictEqual(persisted, buffer);
});

test('findById retourne le contenu binaire de l’image', async (t) => {
    const directory = await createTestDirectory(t);
    const filename = `${randomUUID()}.jpeg`;
    const buffer = Buffer.from([0xFF, 0xD8, 0xFF]);

    await fs.writeFile(
        path.join(directory, filename),
        buffer
    );

    const result = await findById(filename, directory);

    assert.ok(Buffer.isBuffer(result));
    assert.deepStrictEqual(result, buffer);
});

test('remove supprime une image du disque', async (t) => {
    const directory = await createTestDirectory(t);
    const filename = `${randomUUID()}.png`;
    const buffer = Buffer.from([0x01, 0x02, 0x03]);

    await fs.writeFile(
        path.join(directory, filename),
        buffer
    );

    await remove(filename, directory);

    await assert.rejects(
        () => fs.readFile(path.join(directory, filename)),
        { code: 'ENOENT' }
    );
});

test('findById rejette la lecture d’une image inexistante', async (t) => {
    const directory = await createTestDirectory(t);
    const filename = `${randomUUID()}.png`;

    await assert.rejects(
        () => findById(filename, directory),
        { code: 'ENOENT' }
    );
});

test('save permet deux écritures concurrentes', async (t) => {
    const directory = await createTestDirectory(t);

    const filename1 = `${randomUUID()}.png`;
    const filename2 = `${randomUUID()}.jpeg`;

    const buffer1 = Buffer.from([0x01, 0x02, 0x03]);
    const buffer2 = Buffer.from([0x04, 0x05, 0x06]);

    await Promise.all([
        save(filename1, buffer1, directory),
        save(filename2, buffer2, directory)
    ]);

    const [persisted1, persisted2] = await Promise.all([
        fs.readFile(path.join(directory, filename1)),
        fs.readFile(path.join(directory, filename2))
    ]);

    assert.deepStrictEqual(persisted1, buffer1);
    assert.deepStrictEqual(persisted2, buffer2);

    const files = await fs.readdir(directory);

    assert.equal(files.length, 2);
});