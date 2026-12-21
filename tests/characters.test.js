import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import express from 'express';
import { startTestServer } from '../test-utils/startTestServer.js';
import createCharactersRouter from '../src/routes/characters.js';
import { findAll, findBySub, save } from '@e12110037/js-npmpackage/server/repositories/characterRepository.js';
import CharacterService from '@e12110037/js-npmpackage/server/services/characterService.js';
import createPicturesRouter from '../src/routes/pictures.js';
import { randomUUID } from 'node:crypto';


async function createTestFile(t) {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'characters-')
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
};


function makeAchille(overrides = {}) {
    return {
        name: 'Achille',
        is_deity: false,
        strength: 60,
        beauty: 45,
        politics: 30,
        vitality: 55,
        ...overrides
    };
}

async function seedAchille(filePath) {
    const service = new CharacterService(filePath);
    return service.create(makeAchille());
}

async function createCharactersTestApp(t) {
    const filePath = await createTestFile(t);

    const picturesDirectory = path.join(
        path.dirname(filePath),
        'pictures'
    );

    await fs.mkdir(picturesDirectory, {
        recursive: true
    });

    const testApp = express();

    testApp.use(express.json());

    testApp.use(
        '/characters',
        createCharactersRouter(filePath, picturesDirectory)
    );

    testApp.use(
        '/pictures',
        createPicturesRouter(picturesDirectory)
    );

    const urlRoot = await startTestServer(t, testApp);

    return { filePath, urlRoot, picturesDirectory };
}

test('GET /characters retourne une liste vide', async (t) => {
    const { urlRoot } = await createCharactersTestApp(t);

    const response = await fetch(`${urlRoot}/characters`);

    assert.equal(response.status, 200);
    assert.deepStrictEqual(await response.json(), []);
});

test('GET /characters retourne tous les personnages', async (t) => {
    const { filePath, urlRoot } = await createCharactersTestApp(t);

    const service = new CharacterService(filePath);

    const achille = await service.create(makeAchille());

    const hector = await service.create(makeAchille({
        name: 'Hector'
    }));

    const response = await fetch(`${urlRoot}/characters`);

    assert.equal(response.status, 200);

    const characters = await response.json();

    assert.equal(characters.length, 2);

    assert.deepStrictEqual(characters, await findAll(filePath));

    assert.notEqual(achille.sub, hector.sub);
});

test('GET /characters retourne les URL absolues des images', async (t) => {
    const { urlRoot } = await createCharactersTestApp(t);

    const achille = await createCharacterWithPicture(urlRoot);

    const response = await fetch(`${urlRoot}/characters`);

    assert.equal(response.status, 200);
    assert.deepStrictEqual(await response.json(), [achille]);
});

test('Get /characters/inexistant retourne 404 character introuvable', async (t) => {
    const filePath = await createTestFile(t);

    const testApp = express();

    testApp.use(
        '/characters',
        createCharactersRouter(filePath)
    );

    const urlRoot = await startTestServer(t, testApp);

    const response = await fetch(`${urlRoot}/characters/inexistant`);

    assert.equal(response.status, 404);

    const data = await response.json();

    assert.deepStrictEqual(data, {
        error: 'Character not found'
    });
});

test('GET /characters/achille renvoie 200 et achille', async (t) => {
    const filePath = await createTestFile(t);

    const testApp = express();
    
    testApp.use(
        '/characters',
        createCharactersRouter(filePath)
    );

    const urlRoot = await startTestServer(t, testApp);

    const achille = {
        "sub": "achille",
        "name": "Achille",
        "is_deity": false
    };

    await save(achille, filePath);

    const response = await fetch(`${urlRoot}/characters/achille`);

    const character = await response.json();

    assert.equal(response.status, 200);
    assert.deepStrictEqual(character, achille);
});

test('POST /characters enregistre achille et le renvoie', async (t) => {
    const filePath = await createTestFile(t);

    const testApp = express();
    testApp.use(express.json());
    testApp.use('/characters',
        createCharactersRouter(filePath)
    );

    const urlRoot = await startTestServer(t, testApp);

    const achille = {
        name: "Achille",
        is_deity: false,
        strength: 60,
        beauty: 45,
        politics: 30,
        vitality: 55
    };

    const response = await fetch(
        `${urlRoot}/characters`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(achille)
        }
    );

    const saved = await response.json();
    const expected = {
            ...achille,
            parent_subs: [],
            sibling_subs: [],
            love_subs: [],
            hate_subs: [],
            tutelary_deity_subs: []
        };

    assert.equal(response.status, 201);
    assert.equal(saved.name, expected.name);

});

test('POST /characters refuse un personnage invalide avec 400', async (t) => {
    const filePath = await createTestFile(t);

    const testApp = express();
    testApp.use(express.json());
    testApp.use('/characters',
        createCharactersRouter(filePath)
    );

    const urlRoot = await startTestServer(t, testApp);

    const achille = {
        name: "Achille",
        is_deity: false,
        strength: 61,
        beauty: 45,
        politics: 30,
        vitality: 55
    };

    const response = await fetch(
        `${urlRoot}/characters`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(achille)
        }
    );
    
    const error = await response.json();

    assert.equal(response.status, 400);
    assert.deepStrictEqual(error, {
        error: 'strength must be between 0 and 60'
    });

    const characters = await findAll(filePath);

    assert.equal(characters.length, 0);
});

test('PUT /characters/inexistant retourne 404', async (t) => {
    const { filePath, urlRoot } = await createCharactersTestApp(t);

    const response = await fetch(`${urlRoot}/characters/inexistant`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(makeAchille())
    });

    assert.equal(response.status, 404);

    const characters = await findAll(filePath);
    assert.equal(characters.length, 0);
});

test('PUT /characters/achille remplace un personnage', async (t) => {
    const { filePath, urlRoot } = await createCharactersTestApp(t);

    const achille = await seedAchille(filePath);

    const updatedAchille = makeAchille({
        name: 'Achille le héros',
        strength: 50
    });

    const response = await fetch(
        `${urlRoot}/characters/${achille.sub}`, 
        {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(updatedAchille)
        });

    assert.equal(response.status, 200);

    const result = await response.json();

    assert.equal(result.sub, achille.sub);
    assert.equal(result.name, 'Achille le héros');
    assert.equal(result.strength, 50);

    const persisted = await findBySub(achille.sub, filePath);
    assert.deepStrictEqual(persisted, result);
});

test('PATCH /characters/achille modifie uniquement les propriétés fournies', async (t) => {
    const { filePath, urlRoot } = await createCharactersTestApp(t);

    const achille = await seedAchille(filePath);

    const response = await fetch(
        `${urlRoot}/characters/${achille.sub}`, 
        {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                strength: 40
            })
        });

    assert.equal(response.status, 200);

    const updated = await response.json();

    assert.equal(updated.sub, achille.sub);
    assert.equal(updated.strength, 40);
    assert.equal(updated.name, 'Achille');
    assert.equal(updated.beauty, 45);
    assert.equal(updated.politics, 30);
    assert.equal(updated.vitality, 55);

    const persisted = await findBySub(achille.sub, filePath);

    assert.deepStrictEqual(persisted, updated);
});

test('PATCH /characters/achille refuse des statistiques invalides', async (t) => {
    const { filePath, urlRoot } = await createCharactersTestApp(t);

    const achille = await seedAchille(filePath);

    const response = await fetch(`${urlRoot}/characters/${achille.sub}`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            strength: 90
        })
    });

    assert.equal(response.status, 400);

    const error = await response.json();

    assert.deepStrictEqual(error, {
        error: 'strength must be between 0 and 60'
    });

    const persisted = await findBySub(achille.sub, filePath);

    assert.equal(persisted.strength, 60);
});


test('DELETE /characters/achille supprime le personnage', async (t) => {
    const { filePath, urlRoot } = await createCharactersTestApp(t);

    await seedAchille(filePath);

    const characters = await findAll(filePath);
    const response = await fetch(`${urlRoot}/characters/${characters[0].sub}`, {
        method: 'DELETE'
    });

    assert.equal(response.status, 204);

    const body = await response.text();
    assert.equal(body, '');

    const deleted = await findAll(filePath);

    assert.deepStrictEqual(deleted, []);
});

test('DELETE /characters/inexistant retourne 404', async (t) => {
    const { filePath, urlRoot } = await createCharactersTestApp(t);

    const response = await fetch(`${urlRoot}/characters/inexistant`, {
        method: 'DELETE'
    });

    assert.equal(response.status, 404);

    const characters = await findAll(filePath);
    assert.deepStrictEqual(characters, []);
});

test('POST /characters enregistre une image accessible par GET', async (t) => {
    const { filePath, urlRoot, picturesDirectory } =
        await createCharactersTestApp(t);

    const image = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
        'base64'
    );

    const form = new FormData();

    form.append('name', 'Achille');
    form.append('is_deity', 'false');
    form.append('strength', '60');
    form.append('beauty', '45');
    form.append('politics', '30');
    form.append('vitality', '55');

    form.append(
        'picture',
        new Blob([image], { type: 'image/png' }),
        'achille.png'
    );

    const response = await fetch(`${urlRoot}/characters`, {
        method: 'POST',
        body: form
    });

    assert.equal(response.status, 201);

    const character = await response.json();

    assert.equal(character.name, 'Achille');
    assert.ok(character.picture.startsWith(`${urlRoot}/pictures/`));

    const persisted = await findBySub(character.sub, filePath);

    const pictureUrl = new URL(character.picture);

    assert.equal(persisted.picture, pictureUrl.pathname);

    const filename = path.basename(pictureUrl.pathname);

    const storedImage = await fs.readFile(
        path.join(picturesDirectory, filename)
    );

    assert.deepStrictEqual(storedImage, image);

    const imageResponse = await fetch(character.picture);

    assert.equal(imageResponse.status, 200);

    assert.equal(
        imageResponse.headers.get('content-type'),
        'image/png'
    );

    const downloadedImage = Buffer.from(
        await imageResponse.arrayBuffer()
    );

    assert.deepStrictEqual(downloadedImage, image);

    const getResponse = await fetch(
        `${urlRoot}/characters/${character.sub}`
    );

    assert.equal(getResponse.status, 200);

    const retrieved = await getResponse.json();

    assert.deepStrictEqual(retrieved, character);
});

test('GET /pictures retourne 404 pour une image inexistante', async (t) => {
    const { urlRoot } = await createCharactersTestApp(t);

    const filename = `${randomUUID()}.png`;

    const response = await fetch(
        `${urlRoot}/pictures/${filename}`
    );

    assert.equal(response.status, 404);

    assert.deepStrictEqual(await response.json(), {
        error: 'Picture not found'
    });
});

const pngImage = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
    'base64'
);

function makeCharacterForm(data, image) {
    const form = new FormData();

    for (const [key, value] of Object.entries(data)) {
        form.append(key, String(value));
    }

    if (image) {
        form.append(
            'picture',
            new Blob([image], { type: 'image/png' }),
            'picture.png'
        );
    }

    return form;
}

async function createCharacterWithPicture(urlRoot) {
    const form = makeCharacterForm(makeAchille(), pngImage);

    const response = await fetch(`${urlRoot}/characters`, {
        method: 'POST',
        body: form
    });

    assert.equal(response.status, 201);

    return response.json();
}

test('PUT remplace également l’image du personnage', async (t) => {
    const { urlRoot } = await createCharactersTestApp(t);

    const achille = await createCharacterWithPicture(urlRoot);

    const form = makeCharacterForm(
        makeAchille({ strength: 50 }),
        pngImage
    );

    const response = await fetch(
        `${urlRoot}/characters/${achille.sub}`,
        {
            method: 'PUT',
            body: form
        }
    );

    assert.equal(response.status, 200);

    const updated = await response.json();

    assert.equal(updated.sub, achille.sub);
    assert.equal(updated.strength, 50);
    assert.ok(updated.picture);
    assert.notEqual(updated.picture, achille.picture);

    const oldPicture = await fetch(
        achille.picture
    );

    assert.equal(oldPicture.status, 404);

    const newPicture = await fetch(
        updated.picture
    );

    assert.equal(newPicture.status, 200);

    assert.deepStrictEqual(
        Buffer.from(await newPicture.arrayBuffer()),
        pngImage
    );
});

test('PUT sans image supprime l’ancienne image', async (t) => {
    const { urlRoot } = await createCharactersTestApp(t);

    const achille = await createCharacterWithPicture(urlRoot);

    const response = await fetch(
        `${urlRoot}/characters/${achille.sub}`,
        {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(makeAchille())
        }
    );

    assert.equal(response.status, 200);

    const updated = await response.json();

    assert.equal(updated.picture, undefined);

    const oldPicture = await fetch(
        achille.picture
    );

    assert.equal(oldPicture.status, 404);
});

test('PATCH remplace l’image sans modifier les autres propriétés', async (t) => {
    const { urlRoot } = await createCharactersTestApp(t);

    const achille = await createCharacterWithPicture(urlRoot);

    const form = makeCharacterForm({}, pngImage);

    const response = await fetch(
        `${urlRoot}/characters/${achille.sub}`,
        {
            method: 'PATCH',
            body: form
        }
    );

    assert.equal(response.status, 200);

    const updated = await response.json();

    assert.ok(updated.picture);
    assert.notEqual(updated.picture, achille.picture);

    assert.deepStrictEqual(updated, {
        ...achille,
        picture: updated.picture
    });

    const oldPicture = await fetch(
        achille.picture
    );

    assert.equal(oldPicture.status, 404);

    const newPicture = await fetch(
        updated.picture
    );

    assert.equal(newPicture.status, 200);

    assert.deepStrictEqual(
        Buffer.from(await newPicture.arrayBuffer()),
        pngImage
    );
});

test('PATCH sans image conserve l’image existante', async (t) => {
    const { urlRoot } = await createCharactersTestApp(t);

    const achille = await createCharacterWithPicture(urlRoot);

    const response = await fetch(
        `${urlRoot}/characters/${achille.sub}`,
        {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                strength: 40
            })
        }
    );

    assert.equal(response.status, 200);

    const updated = await response.json();

    assert.equal(updated.strength, 40);
    assert.equal(updated.picture, achille.picture);

    const pictureResponse = await fetch(
        updated.picture
    );

    assert.equal(pictureResponse.status, 200);

    assert.deepStrictEqual(
        Buffer.from(await pictureResponse.arrayBuffer()),
        pngImage
    );
});

test('DELETE supprime le personnage et son image', async (t) => {
    const { filePath, urlRoot, picturesDirectory } =
        await createCharactersTestApp(t);

    const achille = await createCharacterWithPicture(urlRoot);

    const response = await fetch(
        `${urlRoot}/characters/${achille.sub}`,
        {
            method: 'DELETE'
        }
    );

    assert.equal(response.status, 204);

    const character = await findBySub(
        achille.sub,
        filePath
    );

    assert.equal(character, null);

    const pictureResponse = await fetch(
        achille.picture
    );

    assert.equal(pictureResponse.status, 404);

    const files = await fs.readdir(picturesDirectory);

    assert.deepStrictEqual(files, []);
});

test('Deux PATCH simultanés ne laissent aucune image orpheline', async (t) => {
    const { filePath, urlRoot, picturesDirectory } =
        await createCharactersTestApp(t);

    const achille = await createCharacterWithPicture(urlRoot);

    const responses = await Promise.all(
        [40, 50].map(strength =>
            fetch(`${urlRoot}/characters/${achille.sub}`, {
                method: 'PATCH',
                body: makeCharacterForm({ strength }, pngImage)
            })
        )
    );

    for (const response of responses) {
        assert.equal(response.status, 200);
        await response.json();
    }

    const persisted = await findBySub(achille.sub, filePath);

    const files = await fs.readdir(picturesDirectory);

    assert.deepStrictEqual(files, [
        path.basename(persisted.picture)
    ]);
});

test('Un échec de persistance ne laisse pas une image orpheline', async (t) => {
    const { filePath, picturesDirectory } =
        await createCharactersTestApp(t);

    const service = new CharacterService(
        path.join(path.dirname(filePath), 'inexistant.json'),
        picturesDirectory
    );

    await assert.rejects(
        service.create(makeAchille(), {
            mimetype: 'image/png',
            size: pngImage.length,
            buffer: pngImage
        })
    );

    assert.deepStrictEqual(
        await fs.readdir(picturesDirectory),
        []
    );
});