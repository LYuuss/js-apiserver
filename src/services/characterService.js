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
        return await characterRepo.findAll(this.filePath);
    }
    
    async getById(sub, filePath) {
        return characterRepo.findBySub(sub, filePath);
    }

    async create(data, file) {
        const character = new Character({
            ...data,
            sub: randomUUID(),
            picture: undefined
        });

        if (file) {
            const filename = await this.pictureService.create(file);

            character.picture = `/pictures/${filename}`;
        }

        return characterRepo.save(character, this.filePath);
    }
    
    async erase(sub) {
        const current = await characterRepo.findBySub(
            sub,
            this.filePath
        );

        if (!current) {
            throw new Error('Character does not exist');
        }

        await characterRepo.remove(sub, this.filePath);

        await this.pictureService.remove(current.picture);
    }
    
    async replace(sub, data, file) {
        const current = await characterRepo.findBySub(
            sub,
            this.filePath
        );

        if (!current) {
            throw new Error('Character does not exist');
        }

        const character = new Character({
            ...data,
            sub,
            picture: undefined
        });

        if (file) {
            const filename = await this.pictureService.create(file);
            character.picture = `/pictures/${filename}`;
        }

        const updated = await characterRepo.fullUpdate(
            sub,
            character,
            this.filePath
        );

        await this.pictureService.remove(current.picture);

        return updated;
    }

    async modify(sub, params, file) {
        const current = await characterRepo.findBySub(
            sub,
            this.filePath
        );

        if (!current) {
            throw new Error('Character does not exist');
        }

        const changes = { ...params };

        delete changes.picture;

        if (file) {
            // Valider les données avant de créer l'image.
            new Character({
                ...current,
                ...changes,
                sub
            });

            const filename = await this.pictureService.create(file);
            changes.picture = `/pictures/${filename}`;
        }

        const updated = await characterRepo.partialUpdate(
            sub,
            changes,
            this.filePath
        );

        if (file) {
            await this.pictureService.remove(current.picture);
        }

        return updated;
    }
}

export default CharacterService;
