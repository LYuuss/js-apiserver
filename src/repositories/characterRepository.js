import fs from 'node:fs/promises';
import path from 'node:path';
import lockfile from 'proper-lockfile';

import Character from '../models/Character.js';
import { getCharactersFilePath } from '../config/dataPaths.js';

async function findAll(filePath = getCharactersFilePath()) {
    const content = await fs.readFile(filePath, 'utf8');

    return JSON.parse(content);
}

async function findBySub(sub, filePath = getCharactersFilePath()) {
    const characters = await findAll(filePath);

    return characters.find(c => c.sub === sub) ?? null;
}

async function writeCharacters(filePath, characters) {
    const directory = await fs.mkdtemp(
        path.join(path.dirname(filePath), '.characters-')
    );

    const temporaryFile = path.join(directory, 'characters.json');

    try {
        await fs.writeFile(
            temporaryFile,
            JSON.stringify(characters, null, 2),
            { encoding: 'utf8', flush: true }
        );

        await fs.rename(temporaryFile, filePath);
    } finally {
        await fs.rm(directory, {
            recursive: true,
            force: true
        }).catch(console.error);
    }
}

async function mutate(filePath, operation) {
    const absolutePath = await fs.realpath(filePath);

    const release = await lockfile.lock(absolutePath, {
        stale: 30000,
        retries: {
            retries: 60,
            factor: 1,
            minTimeout: 50,
            maxTimeout: 100,
            randomize: true
        }
    });

    try {
        const characters = await findAll(absolutePath);

        const result = await operation(characters);

        await writeCharacters(absolutePath, characters);

        return result;
    } finally {
        await release().catch(console.error);
    }
}

async function save(character, filePath = getCharactersFilePath()) {
    return mutate(filePath, characters => {
        if (characters.some(c => c.sub === character.sub)) {
            throw new Error('Already exists');
        }

        characters.push(character);

        return character;
    });
}

async function remove(sub, filePath = getCharactersFilePath()) {
    return mutate(filePath, characters => {
        const index = characters.findIndex(c => c.sub === sub);

        if (index === -1) {
            throw new Error('Character does not exist');
        }

        const [previous] = characters.splice(index, 1);

        return previous;
    });
}

async function update(sub, transform, filePath = getCharactersFilePath()) {
    return mutate(filePath, async characters => {
        const index = characters.findIndex(c => c.sub === sub);

        if (index === -1) {
            throw new Error('Character does not exist');
        }

        const previous = characters[index];

        const updated = await transform(previous);

        if (characters.some(
            (c, i) => i !== index && c.sub === updated.sub
        )) {
            throw new Error('Already exists');
        }

        updated.sub = sub;

        characters[index] = updated;

        return { previous, updated };
    });
}

async function fullUpdate(
    sub,
    character,
    filePath = getCharactersFilePath()
) {
    const { updated } = await update(
        sub,
        () => ({ ...character }),
        filePath
    );

    return updated;
}

async function partialUpdate(
    sub,
    params,
    filePath = getCharactersFilePath()
) {
    const { updated } = await update(
        sub,
        previous => new Character({
            ...previous,
            ...params,
            sub
        }),
        filePath
    );

    return updated;
}

export {
    findAll,
    findBySub,
    save,
    remove,
    update,
    fullUpdate,
    partialUpdate
};
