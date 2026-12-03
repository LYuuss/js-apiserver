import { randomUUID } from 'node:crypto';
import Character from '../models/Character.js';
import * as characterRepo from '../repositories/characterRepository.js';

const humans = [
    ['Achille', 60, 45, 35, 60],
    ['Hector', 60, 50, 50, 60],
    ['Ulysse', 50, 45, 60, 55],
    ['Pénélope', 35, 55, 60, 45],
    ['Télémaque', 50, 45, 45, 50],
    ['Agamemnon', 55, 45, 60, 55],
    ['Ménélas', 55, 50, 50, 50],
    ['Hélène', 35, 60, 50, 45],
    ['Andromaque', 35, 50, 50, 45],
    ['Priam', 35, 40, 60, 60]
];

const deities = [
    ['Zeus', 90, 75, 95, 80],
    ['Héra', 60, 80, 90, 50],
    ['Athéna', 75, 65, 95, 65],
    ['Poséidon', 90, 55, 65, 80],
    ['Hadès', 65, 55, 80, 80],
    ['Apollon', 65, 95, 55, 65],
    ['Artémis', 75, 70, 50, 75],
    ['Arès', 95, 45, 45, 75],
    ['Hermès', 55, 65, 80, 50],
    ['Aphrodite', 35, 100, 70, 45]
];

function makeCharacter(stats, is_deity) {
    const [name, strength, beauty, politics, vitality] = stats;

    return new Character({
        sub: randomUUID(),
        name,
        given_name: name,
        is_deity,
        strength,
        beauty,
        politics,
        vitality
    });
}

async function seedCharacters(filePath) {
    const existing = await characterRepo.findAll(filePath);

    if (existing.length !== 0) {
        console.log('Characters already initialized');
        return;
    }

    const characters = [
        ...humans.map(stats => makeCharacter(stats, false)),
        ...deities.map(stats => makeCharacter(stats, true))
    ];

    setRelationships(characters);

    for (const character of characters) {
        await characterRepo.save(character, filePath);
    }

    console.log(`${characters.length} characters initialized`);
}

function setRelationships(characters) {
    const byName = new Map(
        characters.map(character => [character.name, character])
    );

    function link(name, property, ...targets) {
        const character = byName.get(name);

        character[property] = targets.map(
            target => byName.get(target).sub
        );
    }

    // Parents
    link('Télémaque', 'parent_subs', 'Ulysse', 'Pénélope');
    link('Hector', 'parent_subs', 'Priam');

    link('Athéna', 'parent_subs', 'Zeus');
    link('Arès', 'parent_subs', 'Zeus', 'Héra');
    link('Hermès', 'parent_subs', 'Zeus');
    link('Apollon', 'parent_subs', 'Zeus');
    link('Artémis', 'parent_subs', 'Zeus');

    // Frères et sœurs
    link('Zeus', 'sibling_subs', 'Poséidon', 'Hadès', 'Héra');
    link('Poséidon', 'sibling_subs', 'Zeus', 'Hadès', 'Héra');
    link('Hadès', 'sibling_subs', 'Zeus', 'Poséidon', 'Héra');
    link('Héra', 'sibling_subs', 'Zeus', 'Poséidon', 'Hadès');

    link('Apollon', 'sibling_subs', 'Artémis');
    link('Artémis', 'sibling_subs', 'Apollon');

    // Amour
    link('Ulysse', 'love_subs', 'Pénélope');
    link('Pénélope', 'love_subs', 'Ulysse');

    link('Hector', 'love_subs', 'Andromaque');
    link('Andromaque', 'love_subs', 'Hector');

    link('Ménélas', 'love_subs', 'Hélène');
    link('Hélène', 'love_subs', 'Ménélas');

    link('Zeus', 'love_subs', 'Héra');
    link('Héra', 'love_subs', 'Zeus');

    link('Arès', 'love_subs', 'Aphrodite');
    link('Aphrodite', 'love_subs', 'Arès');

    // Rivalités
    link('Achille', 'hate_subs', 'Hector', 'Agamemnon');
    link('Hector', 'hate_subs', 'Achille');
    link('Agamemnon', 'hate_subs', 'Achille');

    // Divinités tutélaires
    link('Ulysse', 'tutelary_deity_subs', 'Athéna');
    link('Télémaque', 'tutelary_deity_subs', 'Athéna');
    link('Hector', 'tutelary_deity_subs', 'Apollon');
}

export { seedCharacters, setRelationships };

