import { performance } from 'node:perf_hooks';

import {
    STAT_FIELDS,
    evaluateTeam
} from './teamService.js';

function sample(characters, count, random = Math.random) {
    const copy = [...characters];

    for (let i = 0; i < count; i++) {
        const j = i + Math.floor(
            random() * (copy.length - i)
        );

        [copy[i], copy[j]] = [copy[j], copy[i]];
    }

    return copy.slice(0, count);
}

function fightTeams(team1, team2, random = Math.random) {
    const rules1 = evaluateTeam(team1.characters);
    const rules2 = evaluateTeam(team2.characters);

    const result = {
        team_1: {
            name: team1.name,
            duration_ms: team1.duration_ms,
            rules: rules1
        },
        team_2: {
            name: team2.name,
            duration_ms: team2.duration_ms,
            rules: rules2
        },
        status: null,
        matches: [],
        wins: {
            team_1: 0,
            team_2: 0,
            draws: 0
        },
        winner: null
    };

    // Vérification des règles avant le combat.
    if (!rules1.valid || !rules2.valid) {
        if (!rules1.valid && !rules2.valid) {
            result.status = 'double_disqualification';

        } else {
            result.status = 'disqualification';

            result.winner = rules1.valid
                ? 'team_1'
                : 'team_2';
        }

        return result;
    }

    const fighters1 = sample(team1.characters, 9, random);
    const fighters2 = sample(team2.characters, 9, random);

    for (let i = 0; i < 9; i++) {
        const character1 = fighters1[i];
        const character2 = fighters2[i];

        const property = STAT_FIELDS[
            Math.floor(random() * STAT_FIELDS.length)
        ];

        const percentage1 = character1[property];
        const percentage2 = character2[property];

        const score1 = percentage1 / team1.duration_ms;
        const score2 = percentage2 / team2.duration_ms;

        let winner = null;

        if (score1 > score2) {
            winner = 'team_1';
            result.wins.team_1++;

        } else if (score2 > score1) {
            winner = 'team_2';
            result.wins.team_2++;

        } else {
            result.wins.draws++;
        }

        result.matches.push({
            round: i + 1,
            property,

            team_1: {
                sub: character1.sub,
                name: character1.name,
                percentage: percentage1,
                duration_ms: team1.duration_ms,
                score: score1
            },

            team_2: {
                sub: character2.sub,
                name: character2.name,
                percentage: percentage2,
                duration_ms: team2.duration_ms,
                score: score2
            },

            winner
        });
    }

    if (result.wins.team_1 > result.wins.team_2) {
        result.winner = 'team_1';

    } else if (result.wins.team_2 > result.wins.team_1) {
        result.winner = 'team_2';
    }

    result.status = 'completed';

    return result;
}

class FightService {
    constructor(
        fetchImpl = fetch,
        random = Math.random,
        now = () => performance.now()
    ) {
        this.fetchImpl = fetchImpl;
        this.random = random;
        this.now = now;
    }

    async getJson(url) {
        const response = await this.fetchImpl(url, {
            signal: AbortSignal.timeout(10000),
            redirect: 'error',
            cache: 'no-store'
        });

        if (!response.ok) {
            throw new Error(
                `Remote server returned HTTP ${response.status}`
            );
        }

        return await response.json();
    }

    async getTeam(baseUrl) {
        const info = await this.getJson(
            `${baseUrl}/info`
        );

        const start = this.now();

        const characters = await this.getJson(
            `${baseUrl}/characters`
        );

        const duration_ms = Math.max(
            this.now() - start,
            0.001
        );

        if (!Array.isArray(characters)) {
            throw new Error('Invalid character list');
        }

        return {
            name: info.team,
            characters,
            duration_ms
        };
    }

    async fight(team1BaseUrl, team2BaseUrl) {
        const [team1, team2] = await Promise.all([
            this.getTeam(team1BaseUrl),
            this.getTeam(team2BaseUrl)
        ]);

        return fightTeams(
            team1,
            team2,
            this.random
        );
    }
}

export { sample, fightTeams };

export default FightService;

