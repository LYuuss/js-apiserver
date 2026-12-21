import { test } from 'node:test';
import assert from 'node:assert/strict';
import PictureService from '@e12110037/js-npmpackage/server/services/pictureService.js';

const pictureService = new PictureService();

function makeFile(mimetype, bytes) {
    const buffer = Buffer.from(bytes);

    return {
        size: buffer.length,
        mimetype,
        buffer
    };
}

test('validate accepte une absence de fichier', () => {
    assert.doesNotThrow(() => {
        pictureService.validate(undefined);
    });
});

test('validate accepte une signature PNG valide', () => {
    const file = makeFile('image/png', [
        0x89, 0x50, 0x4E, 0x47,
        0x0D, 0x0A, 0x1A, 0x0A
    ]);

    assert.doesNotThrow(() => {
        pictureService.validate(file);
    });
});

test('validate accepte une signature JPEG valide', () => {
    const file = makeFile('image/jpeg', [
        0xFF, 0xD8, 0xFF
    ]);

    assert.doesNotThrow(() => {
        pictureService.validate(file);
    });
});

test('validate accepte une signature WebP valide', () => {
    const file = makeFile('image/webp', [
        0x52, 0x49, 0x46, 0x46,
        0x00, 0x00, 0x00, 0x00,
        0x57, 0x45, 0x42, 0x50
    ]);

    assert.doesNotThrow(() => {
        pictureService.validate(file);
    });
});

test('validate refuse une image vide', () => {
    const file = makeFile('image/png', []);

    assert.throws(() => {
        pictureService.validate(file);
    }, {
        name: 'RangeError',
        message: 'File is empty'
    });
});

test('validate refuse un type de fichier non autorisé', () => {
    const file = makeFile('application/pdf', [
        0x25, 0x50, 0x44, 0x46
    ]);

    assert.throws(() => {
        pictureService.validate(file);
    }, {
        name: 'TypeError',
        message: 'Unsupported file type'
    });
});

test('validate refuse une signature invalide', () => {
    const file = makeFile('image/png', [
        0x00, 0x01, 0x02
    ]);

    assert.throws(() => {
        pictureService.validate(file);
    }, {
        name: 'TypeError',
        message: 'Invalid image signature'
    });
});

test('validate refuse une image dont le type MIME ne correspond pas', () => {
    const file = makeFile('image/png', [
        0xFF, 0xD8, 0xFF
    ]);

    assert.throws(() => {
        pictureService.validate(file);
    }, {
        name: 'TypeError',
        message: 'Invalid image signature'
    });
});