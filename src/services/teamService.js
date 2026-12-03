import * as characterRepo from '../repositories/characterRepository.js';

class TeamService {
    constructor(filePath) {
        this.filePath = filePath;
    }

    async checkRules() {
        const characters = await characterRepo.findAll(
            this.filePath
        );

        return characters.reduce((total, character) => {
            return total
                + character.strength
                + character.beauty
                + character.politics
                + character.vitality;
        }, 0);
    }
}

export default TeamService;