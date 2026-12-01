import express from 'express';
import multer from 'multer';
import CharacterService from '../services/characterService.js';
import PictureService from '../services/pictureService.js';

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 2 * 1024 * 1024
    }
});

function normalizeMultipartBody(body) {
    const data = { ...body };

    const numericFields = [
        'strength',
        'beauty',
        'politics',
        'vitality'
    ];

    if (typeof data.is_deity === 'string') {
        if (data.is_deity === 'true') {
            data.is_deity = true;
        } else if (data.is_deity === 'false') {
            data.is_deity = false;
        }
    }

    for (const field of numericFields) {
        if (typeof data[field] === 'string') {
            data[field] = data[field].trim() === ''
                ? NaN
                : Number(data[field]);
        }
    }

    return data;
};

function createCharactersRouter(filePath, picturesDirectory) {
    const router = express.Router();
    const characterService = new CharacterService(filePath, picturesDirectory);

    router.get('/:character_id', async (req, res) => {
        const character = await characterService.getById(
            req.params.character_id,
            filePath
        );

        if (character === null) {
            return res.status(404).json({
                error: 'Character not found'
            });
        }

        return res.json(character);
    });

    router.post('/', upload.single('picture'), async (req, res, next) => {

        try{   
            const data = req.is('multipart/form-data')
                ? normalizeMultipartBody(req.body)
                : req.body;

            const saved = await characterService.create(data, req.file);

            return res.status(201).json(saved);
        } 
        catch(error) {
            if(error.name === "TypeError" || error.name === "RangeError") {
                return res.status(400).json({
                    error: error.message
                });
            }
            if(error.message === 'Already exists'){
                return res.status(409).json({
                    error: "Character already exists"
                });
            }

            return next(error);
        }
    });

    router.delete('/:character_id', async (req, res, next) => {
        const id = req.params.character_id;

        try {
            await characterService.erase(id, filePath);

            return res.status(204).end();

        } catch (error) {
            if (error.message === 'Character does not exist') {
                return res.status(404).json({
                    error: 'Character not found'
                });
            }

            return next(error);
        }
    });

    router.put(
        '/:character_id',
        upload.single('picture'),
        async (req, res, next) => {

            const id = req.params.character_id;

            const data = req.is('multipart/form-data')
                ? normalizeMultipartBody(req.body)
                : req.body;

            // Dans le bloc try existant :
            const updated = await characterService.replace(
                id,
                data,
                req.file
            );

            return res.status(200).json(updated);
        }
    );

    router.patch(
        '/:character_id',
        upload.single('picture'),
        async (req, res, next) => {
            // Conserver notre gestion actuelle des erreurs.

            const id = req.params.character_id;

            const data = req.is('multipart/form-data')
                ? normalizeMultipartBody(req.body)
                : req.body;

            // Dans le bloc try existant :
            const updated = await characterService.modify(
                id,
                data,
                req.file
            );

            return res.status(200).json(updated);
        }
    );

    return router;
}

export default createCharactersRouter;