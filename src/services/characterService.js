import { randomUUID } from 'node:crypto';

import Character from '../models/Character.js';
import * as characterRepo from '../repositories/characterRepository.js';
import PictureService from './pictureService.js';

class CharacterService {
    constructor(filePath, picturesDirectory) {
        this.filePath = filePath;
        this.pictureService = new PictureService(picturesDirectory);
    }

    async getAll() {
        return characterRepo.findAll(this.filePath);
    }

    async getById(sub, filePath = this.filePath) {
        return characterRepo.findBySub(sub, filePath);
    }

    async createPicture(file) {
        if (!file) {
            return undefined;
        }

        const filename = await this.pictureService.create(file);

        return `/pictures/${filename}`;
    }

    async cleanupPicture(reference) {
        try {
            await this.pictureService.remove(reference);
        } catch (error) {
            console.error('Picture cleanup failed:', error);
        }
    }

    async create(data, file) {
        const character = new Character({
            ...data,
            sub: randomUUID(),
            picture: undefined
        });

        try {
            character.picture = await this.createPicture(file);

            return await characterRepo.save(
                character,
                this.filePath
            );
        } catch (error) {
            await this.cleanupPicture(character.picture);

            throw error;
        }
    }

    async erase(sub) {
        const previous = await characterRepo.remove(
            sub,
            this.filePath
        );

        await this.cleanupPicture(previous.picture);
    }

    async replace(sub, data, file) {
        let newPicture;

        try {
            const { previous, updated } = await characterRepo.update(
                sub,
                async () => {
                    const character = new Character({
                        ...data,
                        sub,
                        picture: undefined
                    });

                    newPicture = await this.createPicture(file);

                    character.picture = newPicture;

                    return character;
                },
                this.filePath
            );

            await this.cleanupPicture(previous.picture);

            return updated;
        } catch (error) {
            await this.cleanupPicture(newPicture);

            throw error;
        }
    }

    async modify(sub, params, file) {
        const changes = { ...params };

        delete changes.picture;

        let newPicture;

        try {
            const { previous, updated } = await characterRepo.update(
                sub,
                async current => {
                    const character = new Character({
                        ...current,
                        ...changes,
                        sub
                    });

                    if (file) {
                        newPicture = await this.createPicture(file);

                        character.picture = newPicture;
                    }

                    return character;
                },
                this.filePath
            );

            if (file) {
                await this.cleanupPicture(previous.picture);
            }

            return updated;
        } catch (error) {
            await this.cleanupPicture(newPicture);

            throw error;
        }
    }
}

export default CharacterService;