import fs from 'node:fs/promises';
import path from 'node:path';
import { getPicturesDirectory } from '../config/dataPaths.js';

async function save(
    filename,
    buffer,
    directory = getPicturesDirectory()
) {
    const filePath = path.join(directory, filename);

    return await fs.writeFile(filePath, buffer, { flag: 'wx' });

}

async function findById(
    filename,
    directory = getPicturesDirectory()
) {
    const filePath = path.join(directory, filename);

    return await fs.readFile(filePath);
}

async function remove(
    filename,
    directory = getPicturesDirectory()
) {
    const filePath = path.join(directory, filename);
    await fs.unlink(filePath);
}

export { save, findById, remove };