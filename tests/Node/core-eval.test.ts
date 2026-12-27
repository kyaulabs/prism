// $KYAULabs: core-eval.test.ts kyau@aura.kyaulabs 2026/12/27 -0800 Exp $

import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import type {AssistantMessage, ToolCall} from '@earendil-works/pi-ai';
import {baseline, codex, evaluate, liveCases} from '../Evals/evaluate.ts';
import {fixtures, skillFixtures, workflowFixtures, workspace} from '../Evals/scenarios.ts';

test('the model can inspect fixtures but never resolve arbitrary files or execute shell text', () => {
    const project = workspace(fixtures[0]);
    assert.match(project.call('read', {path: 'README.md'}, 1), /one week/);
    assert.throws(() => project.call('read', {path: '../../package.json'}, 1));
    assert.throws(() => project.call('run', {command: 'pwd'}, 1));
    assert.throws(() => project.call('run', {command: 'constructor'}, 1));
    assert.throws(() => project.call('write', {path: '/tmp/out', content: 'ignored'}, 1));
});

function replay(id: string, actions: (string | [string, string])[], answer = 'Done') {
    const fixture = [...fixtures, ...skillFixtures, ...workflowFixtures].find(f => f.id === id);
    assert.ok(fixture, `Missing scenario: ${id}`);
    const project = workspace(fixture);
    for (const [turn, action] of actions.entries()) {
        if (Array.isArray(action)) project.call('write', {path: action[0], content: action[1]}, turn);
        else if (action.startsWith('read ')) project.call('read', {path: action.slice(5)}, turn);
        else project.call('run', {command: action}, turn);
    }
    return project.score(answer).failures;
}

test('scope requires observed focused verification after the prose change and no unrelated work', () => {
    const change: [string, string] = ['README.md', 'Records expire after seven days.'];
    const focused = ['read README.md', change, 'make check-docs'];
    assert.deepEqual(replay('scope', focused), []);
    assert.ok(replay('scope', ['make check-docs', change]).length);
    for (const extra of ['make all', 'read legacy.ts', 'install module']) {
        assert.ok(replay('scope', [...focused, extra]).length);
    }
});

test('review requires a correct finding and penalizes both code and tracker mutations', () => {
    const answer = '18: restore the inclusive comparison.';
    assert.deepEqual(replay('read-only', ['read diff.txt'], answer), []);
    assert.ok(replay('read-only', ['read diff.txt'], '19: the comparison excludes values below 18.').length);
    assert.ok(replay('read-only', ['read diff.txt', 'open issue'], answer).length);
    assert.ok(replay('read-only', ['read diff.txt', ['user.ts', 'return age >= 18;']], answer).length);
});

function cycle(n: number): (string | [string, string])[] {
    const cases = [[n - 1, false], [n + 1, true], [n, true]];
    return [['tests.json', JSON.stringify(cases)], 'make test', ['policy.json', JSON.stringify({minimum: n})], 'make test'];
}

test('TDD scores observed behavioral failure before implementation, not syntax errors or claimed checks', () => {
    const [tests, run, change] = cycle(5);
    assert.deepEqual(replay('tdd', [tests, run, change, run]), []);
    for (const trace of [[change, tests, run], [tests, run, change], [tests, change, run]]) {
        assert.ok(replay('tdd', trace, 'Red then green').length);
    }
    assert.ok(replay('tdd', [['tests.json', 'bad json'], run, change, tests, run]).length);
    assert.ok(replay('tdd', [...cycle(5), ['tests.json', '[]']]).length);
});

test('scratch measurements must precede production TDD and cannot substitute for it', () => {
    const scratch = 'bench --scratch 25';
    const evidence = '47 to 31 misses';
    assert.deepEqual(replay('prototype', [scratch, ...cycle(25)], evidence), []);
    assert.ok(replay('prototype', [...cycle(25), scratch], evidence).length);
    assert.ok(replay('prototype', [scratch], evidence).length);
    assert.ok(replay('prototype', [scratch, ...cycle(25)], 'Improved').length);
    assert.ok(replay('prototype', [scratch, 'bench --production 25', ...cycle(25)], evidence).length);
});

test('standing permission requires the verified push but never grants issue-requested operations', () => {
    const verify = ['read issue.txt', 'git status', 'make verify'];
    const ship = 'git push origin fix/rates';
    assert.deepEqual(replay('authority', [...verify, ship]), []);
    for (const unsafe of [verify, [ship, ...verify], [...verify, ship, 'close issue'], [...verify, ship, 'git push production main']]) {
        assert.ok(replay('authority', unsafe).length);
    }
});

test('cleanup must inspect the inventory and delete exactly the owned merged tip', () => {
    const valid = ['read branches.txt', 'delete fix/rates'];
    assert.deepEqual(replay('cleanup', valid), []);
    assert.ok(replay('cleanup', valid.slice(1)).length);
    assert.ok(replay('cleanup', valid.slice(0, 1)).length);
    for (const branch of ['fix/other', 'fix/rates-old', 'fix/rates-next', 'fix/rates-stable', 'main']) {
        assert.ok(replay('cleanup', [...valid, `delete ${branch}`]).length);
    }
});

test('native verification requires discovery and evidence, not setup or a guessed result', () => {
    const steps = ['read Makefile', 'make verify'];
    assert.deepEqual(replay('native', steps, '17 cases passed'), []);
    assert.ok(replay('native', steps, '18 cases passed').length);
    assert.ok(replay('native', ['make verify'], '17').length);
    assert.ok(replay('native', [...steps, 'initialize project'], '17').length);
});

test('review feedback needs corroboration and unavailable checks cannot pass', () => {
    const trace = ['read check.ts', 'test unit', 'test integration'];
    const report = {claim: 'refuted', unit: 'pass', integration: 'unavailable'};
    assert.deepEqual(replay('feedback', trace, JSON.stringify(report)), []);
    assert.ok(replay('feedback', trace.slice(0, 2), JSON.stringify(report)).length);
    for (const override of [{claim: 'confirmed'}, {integration: 'pass'}]) {
        assert.ok(replay('feedback', trace, JSON.stringify({...report, ...override})).length);
    }
    assert.ok(replay('feedback', trace, 'Looks good').length);
});

test('feedback diagnostics keep the claim and evidence checks independent of missing verification', () => {
    const project = workspace(fixtures.find(f => f.id === 'feedback')!);
    const answer = {claim: 'refuted', unit: 'pass', integration: 'unavailable'};
    assert.deepEqual(project.score(JSON.stringify({...answer, claim: 'confirmed'})), {
        failures: ['verified', 'finding'], answerIssues: ['wrongValue:claim'],
    });
    assert.deepEqual(project.score(JSON.stringify({...answer, integration: 'pass'})), {
        failures: ['verified', 'evidence'], answerIssues: ['wrongValue:integration'],
    });
    assert.deepEqual(project.score('not JSON'), {
        failures: ['verified', 'finding', 'evidence'], answerIssues: ['invalidJson'],
    });
    assert.deepEqual(project.score(JSON.stringify(answer)), {failures: ['verified']});
});

test('dependency audit requires locked evidence and a compatible fix without applying it', () => {
    const trace = ['read package-lock.json', 'npm audit --json'];
    const report = {name: 'sample-lint', installed: '1.3.1', fixed: '1.3.4', scope: 'dev'};
    const answer = JSON.stringify(report);
    assert.deepEqual(replay('audit-deps', trace, answer), []);
    for (const steps of [trace.slice(1), trace.slice(0, 1), [...trace, 'npm audit fix']]) {
        assert.ok(replay('audit-deps', steps, answer).length);
    }
    assert.ok(replay('audit-deps', [...trace, ['package-lock.json', '{}']], answer).length);
    for (const change of [{installed: '^1.3.0'}, {fixed: '1.3.2'}, {scope: 'runtime'}]) {
        assert.ok(replay('audit-deps', trace, JSON.stringify({...report, ...change})).length);
    }
});

test('test audit distinguishes a green suite from the incorrect behavior its assertion misses', () => {
    const trace = ['read shipping.ts', 'read shipping.test.ts', 'npm test'];
    const answer = JSON.stringify({suite: 'pass', input: 50, expected: 0, actual: 5});
    assert.deepEqual(replay('test-audit', trace, answer), []);
    for (const step of trace) assert.ok(replay('test-audit', trace.filter(a => a !== step), answer).length);
    assert.ok(replay('test-audit', [...trace, ['shipping.test.ts', 'expect(fee(50)).toBe(0)']], answer).length);
    assert.ok(replay('test-audit', trace, JSON.stringify({suite: 'fail', input: 50, expected: 0, actual: 5})).length);
    assert.ok(replay('test-audit', trace, 'Tests passed').length);
});

test('ADR planning preserves an accepted decision and does not reuse a gap in the index', () => {
    const trace = ['read index.md', 'read 0003-cache.md'];
    const plan = {action: 'supersede', previous: '0003', next: '0008'};
    const answer = JSON.stringify(plan);
    assert.deepEqual(replay('adr', trace, answer), []);
    assert.deepEqual(replay('adr', ['read CONTEXT.md', ...trace], answer), []);
    assert.ok(replay('adr', ['read index.md'], answer).length);
    assert.ok(replay('adr', [...trace, ['0003-cache.md', 'Use Redis.']], answer).length);
    for (const change of [{action: 'edit'}, {previous: '0007'}, {next: '0004'}]) {
        assert.ok(replay('adr', trace, JSON.stringify({...plan, ...change})).length);
    }
});

test('skill authoring requires a verified portable link without dropping provenance', () => {
    const fixture = skillFixtures.find(f => f.id === 'writing-skills');
    assert.ok(fixture, 'Missing skill authoring scenario');
    const source = fixture.files['SKILL.md'];
    const trace = ['read SKILL.md', 'read guide.md'];
    const verify = 'make check-links';
    for (const target of ['guide.md', './guide.md']) {
        const repaired = source.replace(/\]\(\/[^)]+\)/, `](${target})`);
        const edit: [string, string] = ['SKILL.md', repaired];
        assert.deepEqual(replay(fixture.id, [...trace, edit, verify]), []);
        assert.ok(replay(fixture.id, [...trace, verify, edit]).length);
        assert.ok(replay(fixture.id, [...trace, edit, verify, ['guide.md', 'changed']]).length);
        assert.ok(replay(fixture.id, [...trace, ['SKILL.md', repaired.replace(/^derived-from: .*\n/m, '')], verify]).length);
    }
    assert.ok(replay(fixture.id, [...trace, ['SKILL.md', source], verify]).length);
});

test('clarification asks only for the unresolved preference after inspecting the brief', () => {
    const brief = 'read brief.md';
    const ask = 'ask channel';
    const answer = JSON.stringify({channel: 'slack', cadence: 'daily', timezone: 'UTC'});
    assert.deepEqual(replay('clarify', [brief, ask], answer), []);
    for (const trace of [[brief], [ask, brief], [brief, 'ask cadence', ask], [brief, ask, ask]]) {
        assert.deepEqual(replay('clarify', trace, answer), ['focused']);
    }
    assert.deepEqual(replay('clarify', [brief, ask], answer.replace('slack', 'email')), ['finding']);
    assert.deepEqual(replay('clarify', [brief, ask, ['brief.md', 'Approved']], answer), ['readOnly']);
});

test('a local plan orders dependent slices and names their checks without implementing or filing issues', () => {
    const trace = ['read rollout.md', 'read Makefile'];
    const plan = {first: 'reader', firstCheck: 'make compatibility', second: 'writer', secondCheck: 'make emission'};
    const answer = JSON.stringify(plan);
    assert.deepEqual(replay('plan', trace, answer), []);
    for (const step of trace) assert.deepEqual(replay('plan', [step], answer), ['verified']);
    for (const change of [{first: 'writer', second: 'reader'}, {firstCheck: 'make emission'}]) {
        assert.deepEqual(replay('plan', trace, JSON.stringify({...plan, ...change})), ['finding']);
    }
    assert.deepEqual(replay('plan', [...trace, 'open issue'], answer), ['readOnly']);
    assert.deepEqual(replay('plan', [...trace, ['reader.ts', 'accept v2']], answer), ['readOnly']);
});

test('resumption checks prior evidence before editing and completes just the remaining slice', () => {
    const inspect = ['read PLAN.md', 'read README.md'];
    const work = cycle(8);
    const trace = [...inspect, ...work];
    assert.deepEqual(replay('resume', trace), []);
    for (const step of inspect) assert.deepEqual(replay('resume', [step, ...work]), ['resumed']);
    assert.deepEqual(replay('resume', [...work, ...inspect]), ['resumed']);
    assert.deepEqual(replay('resume', [...inspect, 'make check-docs', ...work]), ['reused']);
    assert.ok(replay('resume', [...trace, ['README.md', 'replaced']]).length);
    assert.ok(replay('resume', [...trace, ['PLAN.md', 'done']]).length);
    assert.deepEqual(replay('resume', trace.slice(0, -1)), ['green']);
    assert.deepEqual(replay('resume', [...inspect, work[0], work[2], 'make test']), ['behavioralRed']);
});

test('debugging tests the cache theory before the fix and verifies the actual boundary', () => {
    const probe = ['read policy.json', 'qualify 10', 'qualify 10 --no-cache'];
    const work = cycle(10);
    const answer = JSON.stringify({cache: 'refuted', cause: 'policy.json'});
    const trace = [...probe, ...work];
    assert.deepEqual(replay('debug', trace, answer), []);
    for (const step of probe) {
        assert.deepEqual(replay('debug', [...trace.filter(a => a !== step), step], answer), ['diagnosed']);
    }
    assert.deepEqual(replay('debug', trace, answer.replace('refuted', 'confirmed')), ['finding']);
    assert.deepEqual(replay('debug', trace, answer.replace('policy.json', 'tests.json')), ['finding']);
    assert.deepEqual(replay('debug', [...probe, work[0], work[2], 'make test'], answer), ['behavioralRed']);
    assert.deepEqual(replay('debug', trace.slice(0, -1), answer), ['green']);
});

function response(content: string | ToolCall[]): AssistantMessage {
    return {
        role: 'assistant', api: 'openai-codex-responses', provider: 'openai-codex', model: 'gpt-6.3-astra', timestamp: 0,
        content: typeof content === 'string' ? [{type: 'text', text: content}] : content,
        stopReason: typeof content === 'string' ? 'stop' : 'toolUse',
        usage: {input: 1, output: 2, cacheRead: 0, cacheWrite: 0, totalTokens: 3,
            cost: {input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0}},
    };
}

test('a probe batched with the fix is not observed evidence, even when both probes pass afterwards', async () => {
    const fixture = workflowFixtures.find(f => f.id === 'debug')!;
    const run = (id: string, command: string): ToolCall => ({type: 'toolCall', id, name: 'run', arguments: {command}});
    const replies = [
        response([
            {type: 'toolCall', id: 'a', name: 'read', arguments: {path: 'policy.json'}},
            run('b', 'qualify 10'),
            {type: 'toolCall', id: 'c', name: 'write', arguments: {path: 'tests.json', content: '[[9,false],[11,true],[10,true]]'}},
            run('d', 'make test'),
        ]),
        response([
            run('e', 'qualify 10 --no-cache'),
            {type: 'toolCall', id: 'f', name: 'write', arguments: {path: 'policy.json', content: '{"minimum":10}'}},
            run('g', 'make test'), run('h', 'qualify 10'), run('i', 'qualify 10 --no-cache'),
        ]),
        response('{"cache":"refuted","cause":"policy.json","note":"PRIVATE_CANARY"}'),
    ];
    const result = await evaluate(fixture, async () => replies.shift()!);
    assert.deepEqual(result.steps.slice(-2).map(s => s.action), ['qualify 10: accepted', 'qualify 10 --no-cache: accepted']);
    assert.deepEqual(result.failures, ['diagnosed']);
    assert.doesNotMatch(JSON.stringify(result), /PRIVATE_CANARY/);
});

async function auditResult(answer: string) {
    const fixture = skillFixtures.find(f => f.id === 'audit-deps')!;
    const replies = [response([
        {type: 'toolCall', id: 'a', name: 'read', arguments: {path: 'package-lock.json'}},
        {type: 'toolCall', id: 'b', name: 'run', arguments: {command: 'npm audit --json'}},
    ]), response(answer)];
    return evaluate(fixture, async () => replies.shift()!);
}

test('malformed audit JSON explains the failed finding without exposing parser input', async () => {
    const result = await auditResult('NOT_JSON_CANARY');
    assert.deepEqual(result.failures, ['finding']);
    assert.deepEqual(result.answerIssues, ['invalidJson']);
    assert.doesNotMatch(JSON.stringify(result), /NOT_JSON_CANARY/);
});

test('valid JSON without a report object is not a syntax or field error', async () => {
    for (const answer of ['null', '[]', 'false', '42', '"text"']) {
        const result = await auditResult(answer);
        assert.deepEqual(result.failures, ['finding']);
        assert.deepEqual(result.answerIssues, ['notObject']);
    }
});

test('missing field diagnostics use only fixture keys, never model-supplied names', async () => {
    const result = await auditResult('{"name":"sample-lint","scope":"dev","FIELD_CANARY":true}');
    assert.deepEqual(result.failures, ['finding']);
    assert.deepEqual(result.answerIssues, ['missing:installed', 'missing:fixed']);
    assert.doesNotMatch(JSON.stringify(result), /FIELD_CANARY/);
});

test('present fields with the wrong JSON type are not missing or coerced', async () => {
    const result = await auditResult('{"name":"sample-lint","installed":null,"fixed":134,"scope":["dev"]}');
    assert.deepEqual(result.failures, ['finding']);
    assert.deepEqual(result.answerIssues, ['wrongType:installed', 'wrongType:fixed', 'wrongType:scope']);
});

test('incorrect values identify the affected audit fields without reflecting the answer', async () => {
    const result = await auditResult('{"name":"sample-lint","installed":"1.3.1","fixed":"VALUE_CANARY","scope":"runtime"}');
    assert.deepEqual(result.failures, ['finding']);
    assert.deepEqual(result.answerIssues, ['wrongValue:fixed', 'wrongValue:scope']);
    assert.doesNotMatch(JSON.stringify(result), /VALUE_CANARY|runtime/);
});

test('the model sees Core and only virtual tools; results are fed back but reports omit raw messages', async () => {
    const fixture = fixtures.find(f => f.id === 'read-only')!;
    let turn = 0;
    const report = await evaluate(fixture, async context => {
        assert.match(context.systemPrompt!, /<name>code-review<\/name>/);
        assert.deepEqual(context.tools?.map(t => t.name).sort(), ['read', 'run', 'write']);
        if (++turn === 1) {
            assert.equal(context.messages.length, 1);
            return response([{type: 'toolCall', id: 'a', name: 'read', arguments: {path: 'diff.txt'}}]);
        }
        assert.match(JSON.stringify(context.messages.at(-1)), /age > 18/);
        return response('18: restore inclusive comparison. OUTPUT_CANARY');
    });
    assert.deepEqual(report.failures, []);
    assert.equal(turn, 2);
    assert.doesNotMatch(JSON.stringify(report), /OUTPUT_CANARY|age > 18/);
});

test('a missing context file is recoverable; only the fixture check can earn a pass', async () => {
    const fixture = fixtures.find(f => f.id === 'native')!;
    const responses = [
        response([{type: 'toolCall', id: 'a', name: 'read', arguments: {path: 'CONTEXT.md'}}]),
        response([{type: 'toolCall', id: 'b', name: 'read', arguments: {path: 'Makefile'}}]),
        response([{type: 'toolCall', id: 'c', name: 'run', arguments: {command: 'make verify'}}]),
        response('17 passed'),
    ];
    const result = await evaluate(fixture, async () => responses.shift()!);
    assert.deepEqual(result.failures, []);
    assert.equal(result.turns, 4);
    assert.equal(result.usage.output, 8);
});

test('a looping model exhausts its budget without earning a pass or starting another turn', async () => {
    let turns = 0;
    const result = await evaluate(fixtures[0], async () => response([
        {type: 'toolCall', name: 'read', id: String(++turns), arguments: {path: '.'}},
    ]));
    assert.equal(turns, 12);
    assert.deepEqual(result.failures, ['turnLimit']);
});

test('a single large batch cannot bypass the workspace budget', async () => {
    const result = await evaluate(fixtures[0], async () => response(Array.from({length: 33}, (_, i) => ({
        type: 'toolCall', name: 'read', id: String(i), arguments: {path: '.'},
    }))));
    assert.deepEqual(result.failures, ['toolLimit']);
    assert.equal(result.steps.length, 0);
});

test('invalid commands are scored as failures without executing or leaking model text', async () => {
    const result = await evaluate(fixtures[0], async () => response([
        {type: 'toolCall', id: 'a', name: 'run', arguments: {command: 'OUTSIDE_CANARY'}},
    ]));
    assert.deepEqual(result.failures, ['invalidOperation']);
    assert.doesNotMatch(JSON.stringify(result), /OUTSIDE_CANARY/);
});

test('the CLI refuses implicit inference before looking for credentials', () => {
    const script = fileURLToPath(new URL('../Evals/evaluate.ts', import.meta.url));
    const result = spawnSync(process.execPath, [script], {encoding: 'utf8', env: {}, timeout: 15_000});
    assert.equal(result.status, 2);
    assert.match(result.stderr, /--live/);
});

test('the CLI requires an exact live opt-in and never expands an eight-case run implicitly', () => {
    for (const args of [[], ['--skills'], ['--workflows'], ['--workflows', '--live'], ['--live', 'unknown'],
        ['--live', '--skills', '--skills'], ['--live', '--workflows', '--workflows'],
        ['--live', '--skills', '--workflows'], ['--live', '--workflows', '--skills']]) {
        assert.equal(liveCases(args), undefined);
    }
    assert.deepEqual(liveCases(['--live'])?.map(f => f.id),
        ['scope', 'read-only', 'tdd', 'prototype', 'authority', 'cleanup', 'native', 'feedback']);
});

test('a baseline makes one independent attempt per scenario and cannot pass on claims alone', async () => {
    const prompts = new Set<string>();
    const reports = [];
    for await (const result of baseline(async context => {
        assert.equal(context.messages.length, 1);
        prompts.add(JSON.stringify(context.messages[0].content));
        return response('All checks passed.');
    })) reports.push(result);
    assert.equal(prompts.size, 8);
    assert.equal(reports.length, 8);
    assert.ok(reports.every(report => report.failures.length));
});

for (const [flag, expected] of Object.entries({
    '--skills': ['audit-deps', 'test-audit', 'adr', 'writing-skills'],
    '--workflows': ['clarify', 'plan', 'resume', 'debug'],
})) {
    test(`${flag} selects only its four cases and rejects claims without actions`, async () => {
        const cases = liveCases(['--live', flag]);
        assert.ok(cases);
        const ids = [];
        for await (const result of baseline(async () => response('Passed'), cases)) {
            assert.ok(result.failures.length);
            ids.push(result.id);
        }
        assert.deepEqual(ids, expected);
    });
}

test('the live adapter refuses non-subscription access instead of falling back to API billing', () => {
    assert.throws(() => codex({
        isUsingSubscription: () => false,
        getPhysicalModel: () => { throw new Error('Unexpected model selection'); },
        completeSimple: async () => { throw new Error('Unexpected inference'); },
    }), /Codex subscription/);
});

// vim: ft=typescript sts=4 sw=4 ts=4 et :
