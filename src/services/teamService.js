import * as characterRepo from '../repositories/characterRepository.js';

const STAT_FIELDS = [
    'strength',
    'beauty',
    'politics',
    'vitality'
];

function sumStats(characters) {
    return characters.reduce((total, character) => {
        return total + STAT_FIELDS.reduce(
            (sum, field) => sum + character[field],
            0
        );
    }, 0);
}

function evaluateTeam(characters) {
    const errors = [];

    const humans = characters.filter(
        c => c.is_deity === false
    ).length;

    const deities = characters.filter(
        c => c.is_deity === true
    ).length;

    const sum = sumStats(characters);

    if (characters.length !== 20) {
        errors.push('The team must contain 20 characters');
    }

    if (humans !== 10) {
        errors.push('The team must contain 10 humans');
    }

    if (deities !== 10) {
        errors.push('The team must contain 10 deities');
    }

    if (sum !== 4800) {
        errors.push('The total statistics must equal 4800');
    }

    for (const character of characters) {
        const max = character.is_deity ? 100 : 60;

        for (const field of STAT_FIELDS) {
            const value = character[field];

            if (
                !Number.isFinite(value) ||
                value < 0 ||
                value > max
            ) {
                errors.push(
                    `${character.name}: invalid ${field}`
                );
            }
        }
    }

    return {
        valid: errors.length === 0,
        humans,
        deities,
        sum,
        errors
    };
}

class TeamService {
    constructor(filePath) {
        this.filePath = filePath;
    }

    async checkRules() {
        const characters = await characterRepo.findAll(
            this.filePath
        );

        return sumStats(characters);
    }
}

export { STAT_FIELDS, sumStats, evaluateTeam };

export default TeamService;