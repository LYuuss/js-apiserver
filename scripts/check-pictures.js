import fs from 'node:fs/promises';
import path from 'node:path';

import { findAll } from '@e12110037/js-npmpackage/server/repositories/characterRepository.js';
import {
    getDataDirectory,
    getPicturesDirectory
} from '@e12110037/js-npmpackage/server/config/dataPaths.js';

const picturesDirectory = getPicturesDirectory();

const characters = await findAll();

const referenced = new Set(
    characters
        .map(character => character.picture)
        .filter(picture => picture?.startsWith('/pictures/'))
        .map(picture => picture.slice('/pictures/'.length))
);

const entries = await fs.readdir(picturesDirectory, {
    withFileTypes: true
});

const picturePattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(png|jpeg|webp)$/i;

const stored = new Set(
    entries
        .filter(entry => entry.isFile())
        .filter(entry => picturePattern.test(entry.name))
        .map(entry => entry.name)
);

const orphans = [...stored].filter(
    filename => !referenced.has(filename)
);

const missing = [...referenced].filter(
    filename => !stored.has(filename)
);

console.log('Stored pictures:', stored.size);
console.log('Referenced pictures:', referenced.size);
console.log('Orphan pictures:', orphans);
console.log('Missing pictures:', missing);

if (process.argv.includes('--quarantine') && orphans.length > 0) {
    const quarantineDirectory = await fs.mkdtemp(
        path.join(getDataDirectory(), 'pictures-quarantine-')
    );

    for (const filename of orphans) {
        await fs.rename(
            path.join(picturesDirectory, filename),
            path.join(quarantineDirectory, filename)
        );
    }

    console.log('Pictures moved to:', quarantineDirectory);
}