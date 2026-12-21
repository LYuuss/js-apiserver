import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

import {
    sample,
    fightTeams
} from '@e12110037/js-npmpackage/server/services/fightService.js';
import express from 'express';
import app from '../src/app.js';
import { startTestServer } from '../test-utils/startTestServer.js';

function makeTeam(name, duration_ms) {
    return {
        name,
        duration_ms,
        characters: Array.from({ length: 20 }, (_, i) => ({
            sub: randomUUID(),
            name: `Character ${i + 1}`,
            is_deity: i >= 10,
            strength: 60,
            beauty: 60,
            politics: 60,
            vitality: 60
        }))
    };
}

async function startTeamServer(t, name, characters) {
    const teamApp = express();

    teamApp.get('/info', (req, res) => {
        res.json({
            version: '1.0.0',
            team: name
        });
    });

    teamApp.get('/characters', (req, res) => {
        res.json(characters);
    });

    return startTestServer(t, teamApp);
}

async function requestFight(urlRoot, team1, team2) {
    return fetch(`${urlRoot}/fight`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            team_1_base_url: team1,
            team_2_base_url: team2
        })
    });
}

test('sample sélectionne 9 personnages distincts', () => {
    const team = makeTeam('Team 1', 10);

    const selected = sample(team.characters, 9);

    assert.equal(selected.length, 9);

    assert.equal(
        new Set(selected.map(c => c.sub)).size,
        9
    );
});

test('sample ne modifie pas le tableau original', () => {
    const team = makeTeam('Team 1', 10);

    const before = structuredClone(team.characters);

    sample(team.characters, 9);

    assert.deepStrictEqual(team.characters, before);
});

test('Une bataille conforme comporte 9 duels', () => {
    const result = fightTeams(
        makeTeam('Team 1', 10),
        makeTeam('Team 2', 20)
    );

    assert.equal(result.matches.length, 9);
    assert.equal(result.status, 'completed');
});

test('Le serveur le plus rapide gagne à statistiques égales', () => {
    const result = fightTeams(
        makeTeam('Team 1', 10),
        makeTeam('Team 2', 20)
    );

    assert.equal(result.winner, 'team_1');
    assert.equal(result.wins.team_1, 9);
    assert.equal(result.wins.team_2, 0);
});

test('Les scores correspondent à la formule du professeur', () => {
    const result = fightTeams(
        makeTeam('Team 1', 10),
        makeTeam('Team 2', 20)
    );

    for (const match of result.matches) {
        assert.equal(match.team_1.score, 60 / 10);
        assert.equal(match.team_2.score, 60 / 20);
    }
});

test('Une équipe non conforme est disqualifiée', () => {
    const team1 = makeTeam('Team 1', 10);
    const team2 = makeTeam('Team 2', 20);

    team1.characters.pop();

    const result = fightTeams(team1, team2);

    assert.equal(result.status, 'disqualification');
    assert.equal(result.winner, 'team_2');
    assert.equal(result.matches.length, 0);
});

test('Deux équipes non conformes sont disqualifiées', () => {
    const team1 = makeTeam('Team 1', 10);
    const team2 = makeTeam('Team 2', 20);

    team1.characters.pop();
    team2.characters.pop();

    const result = fightTeams(team1, team2);

    assert.equal(result.status, 'double_disqualification');
    assert.equal(result.winner, null);
});

test('Deux équipes identiques avec la même durée font égalité', () => {
    const result = fightTeams(
        makeTeam('Team 1', 10),
        makeTeam('Team 2', 10)
    );

    assert.equal(result.winner, null);
    assert.equal(result.wins.draws, 9);
});

test('POST /fight réalise une bataille entre deux serveurs', async (t) => {
    const team1 = makeTeam('Olympiens', 10);
    const team2 = makeTeam('Titans', 20);

    const team1Url = await startTeamServer(
        t,
        team1.name,
        team1.characters
    );

    const team2Url = await startTeamServer(
        t,
        team2.name,
        team2.characters
    );

    const urlRoot = await startTestServer(t, app);

    const response = await requestFight(
        urlRoot,
        team1Url,
        team2Url
    );

    assert.equal(response.status, 200);

    const result = await response.json();

    assert.equal(result.status, 'completed');
    assert.equal(result.team_1.name, 'Olympiens');
    assert.equal(result.team_2.name, 'Titans');

    assert.ok(result.team_1.duration_ms > 0);
    assert.ok(result.team_2.duration_ms > 0);

    assert.equal(result.matches.length, 9);

    assert.equal(
        result.wins.team_1 +
        result.wins.team_2 +
        result.wins.draws,
        9
    );

    for (const match of result.matches) {
        assert.equal(
            match.team_1.score,
            match.team_1.percentage / result.team_1.duration_ms
        );

        assert.equal(
            match.team_2.score,
            match.team_2.percentage / result.team_2.duration_ms
        );
    }

    assert.equal(
        new Set(result.matches.map(m => m.team_1.sub)).size,
        9
    );

    assert.equal(
        new Set(result.matches.map(m => m.team_2.sub)).size,
        9
    );
});

test('POST /fight disqualifie une équipe distante non conforme', async (t) => {
    const team1 = makeTeam('Olympiens', 10);
    const team2 = makeTeam('Titans', 20);

    team2.characters.pop();

    const team1Url = await startTeamServer(
        t,
        team1.name,
        team1.characters
    );

    const team2Url = await startTeamServer(
        t,
        team2.name,
        team2.characters
    );

    const urlRoot = await startTestServer(t, app);

    const response = await requestFight(
        urlRoot,
        team1Url,
        team2Url
    );

    assert.equal(response.status, 200);

    const result = await response.json();

    assert.equal(result.status, 'disqualification');
    assert.equal(result.winner, 'team_1');
    assert.equal(result.team_2.rules.valid, false);
    assert.equal(result.matches.length, 0);
});

test('POST /fight refuse une URL invalide', async (t) => {
    const urlRoot = await startTestServer(t, app);

    const response = await requestFight(
        urlRoot,
        'invalid-url',
        'http://localhost:8082'
    );

    assert.equal(response.status, 400);

    assert.deepStrictEqual(await response.json(), {
        error: 'Invalid team base URLs'
    });
});

test('POST /fight retourne 502 si un serveur distant échoue', async (t) => {
    const failingApp = express();

    failingApp.get('/info', (req, res) => {
        res.json({ team: 'Titans' });
    });

    failingApp.get('/characters', (req, res) => {
        res.sendStatus(503);
    });

    const failingUrl = await startTestServer(t, failingApp);

    const team = makeTeam('Olympiens', 10);

    const validUrl = await startTeamServer(
        t,
        team.name,
        team.characters
    );

    const urlRoot = await startTestServer(t, app);

    const response = await requestFight(
        urlRoot,
        validUrl,
        failingUrl
    );

    assert.equal(response.status, 502);

    assert.deepStrictEqual(await response.json(), {
        error: 'Unable to retrieve remote team data'
    });
});


