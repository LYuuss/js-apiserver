import { randomUUID } from 'node:crypto';
import * as pictureRepo from '../repositories/pictureRepository.js';

class PictureService {
    constructor(directory) {
        this.directory = directory;
    }
    
    validateSignature(file) {
        const signatures = {
            'image/png': [
                {
                    offset: 0,
                    bytes: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]
                }
            ],
            'image/jpeg': [
                {
                    offset: 0,
                    bytes: [0xFF, 0xD8, 0xFF]
                }
            ],
            'image/webp': [
                {
                    offset: 0,
                    bytes: [0x52, 0x49, 0x46, 0x46]
                },
                {
                    offset: 8,
                    bytes: [0x57, 0x45, 0x42, 0x50]
                }
            ]
        };

        const sequences = signatures[file.mimetype];

        if (!sequences || !Buffer.isBuffer(file.buffer)) {
            throw new TypeError('Invalid image signature');
        }

        for (const { offset, bytes } of sequences) {
            const expected = Buffer.from(bytes);

            const actual = file.buffer.subarray(
                offset,
                offset + expected.length
            );

            if (!actual.equals(expected)) {
                throw new TypeError('Invalid image signature');
            }
        }
    }

    validate(file) {
        if(!file){
            return;
        }
        if(file.size === 0){
            throw new RangeError("File is empty");
        }
        const allowedTypeFile =  new Set(['image/png', 'image/jpeg', 'image/webp']);

        if(!allowedTypeFile.has(file.mimetype)){
            throw new TypeError('Unsupported file type');
        }

        this.validateSignature(file);   
    }

    async create(file) {
        if (!file) {
            return undefined;
        }

        this.validate(file);

        const extensions = {
            'image/png': 'png',
            'image/jpeg': 'jpeg',
            'image/webp': 'webp'
        };

        const extension = extensions[file.mimetype];
        const filename = `${randomUUID()}.${extension}`;

        await pictureRepo.save(
            filename,
            file.buffer,
            this.directory
        );

        return filename;
    }
}

export default PictureService;