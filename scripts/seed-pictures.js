import fs from 'node:fs/promises';
import path from 'node:path';
import { argv } from 'node:process';

const directory = argv[2];
const baseUrl = argv[3] ?? 'http://localhost:8080';

const mimeTypes = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp'
};

if (!directory) {
    throw new Error('Pictures directory is required');
}

const response = await fetch(`${baseUrl}/characters`);

if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
}

function normalizeName(name) {
    return name.normalize('NFC').trim().toLowerCase();
}

const characters = await response.json();

const files = await fs.readdir(directory);

for (const character of characters) {
    if (character.picture) {
        console.log(`${character.name}: already has a picture`);
        continue;
    }

    const filename = files.find(file =>
        normalizeName(path.parse(file).name) ===
        normalizeName(character.name) &&
        mimeTypes[path.extname(file).toLowerCase()]
    );

    if (!filename) {
        console.log(`${character.name}: no picture found`);
        continue;
    }

    const buffer = await fs.readFile(
        path.join(directory, filename)
    );

    const mimeType = mimeTypes[
        path.extname(filename).toLowerCase()
    ];

    const form = new FormData();

    form.append(
        'picture',
        new Blob([buffer], { type: mimeType }),
        filename
    );

    const updated = await fetch(
        `${baseUrl}/characters/${character.sub}`,
        {
            method: 'PATCH',
            body: form
        }
    );

    if (!updated.ok) {
        throw new Error(
            `${character.name}: ${await updated.text()}`
        );
    }

    console.log(`${character.name}: picture uploaded`);
}