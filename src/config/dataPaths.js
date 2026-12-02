import { env } from 'node:process';
import path from 'node:path';

export function getDataDirectory() {
    const directory = env.JS_DATA_DIR_PATH;

    if (!directory || !path.isAbsolute(directory)) {
        throw new Error(
            'JS_DATA_DIR_PATH must be an absolute path'
        );
    }

    return directory;
}

export function getCharactersFilePath() {
    return path.join(
        getDataDirectory(),
        'characters.json'
    );
}

export function getPicturesDirectory() {
    return path.join(getDataDirectory(), 'pictures');
}