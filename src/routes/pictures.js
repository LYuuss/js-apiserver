import express from 'express';
import path from 'node:path';
import PictureService from '@e12110037/js-npmpackage/server/services/pictureService.js';

function createPicturesRouter(directory) {
    const router = express.Router();
    const pictureService = new PictureService(directory);

    router.get('/:picture_id', async (req, res, next) => {
        try {
            const id = req.params.picture_id;
            const picture = await pictureService.getById(id);

            if (picture === null) {
                return res.status(404).json({
                    error: 'Picture not found'
                });
            }

            return res
                .type(path.extname(id))
                .send(picture);

        } catch (error) {
            return next(error);
        }
    });

    return router;
}

export default createPicturesRouter;