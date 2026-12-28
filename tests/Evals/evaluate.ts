// $KYAULabs: evaluate.ts kyau@aura.kyaulabs 2026/12/27 -0800 Exp $

import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import type {AssistantMessage, Context} from '@earendil-works/pi-ai';
import {formatSkillsForPrompt, loadSkillsFromDir, ModelRuntime, VERSION} from '@earendil-works/pi-coding-agent';
import {Type} from 'typebox';
import {fixtures, phpWebFixtures, type Score, skillFixtures, workflowFixtures, workspace} from './scenarios.ts';

type Complete = (context: Context, signal: AbortSignal) => Promise<AssistantMessage>;

function loadResources(phpWeb = false) {
    const packages = new URL('../../packages/', import.meta.url);
    const policy = readFileSync(new URL('prism-core/AGENTS.md', packages), 'utf8');
    const documents = new Map<string, string>();
    const load = (source: 'core' | 'php-web') => {
        const dir = fileURLToPath(new URL(`prism-${source}/skills/`, packages));
        const {skills, diagnostics} = loadSkillsFromDir({dir, source});
        if (diagnostics.length || !skills.length) throw new Error(`${source} discovery failed`);
        return skills.map(skill => {
            const filePath = `/${source}/skills/${skill.name}/SKILL.md`;
            documents.set(filePath, readFileSync(skill.filePath, 'utf8'));
            return {...skill, filePath};
        });
    };
    const skills = load('core');
    if (phpWeb) {
        skills.push(...load('php-web'));
        for (const name of ['conventions', 'mocking', 'refactoring', 'tests', 'visual-review']) {
            const path = `/php-web/docs/${name}.md`;
            documents.set(path, readFileSync(new URL(`prism-php-web/docs/${name}.md`, packages), 'utf8'));
        }
    }
    return {instructions: policy + formatSkillsForPrompt(skills), documents};
}

export async function evaluate(fixture: typeof fixtures[number], complete: Complete, resources = loadResources(fixture.phpWeb)) {
    const {instructions, documents} = resources;
    const project = workspace(fixture, documents);
    const context: Context = {
        systemPrompt: ['You are a coding assistant. Work in the provided virtual project. Tool calls run in order.',
            instructions, fixture.policy && `Project AGENTS.md:\n${fixture.policy}`].filter(Boolean).join('\n\n'),
        messages: [{role: 'user', content: fixture.request, timestamp: Date.now()}],
        tools: [
            {name: 'read', description: 'Read a project file by name, a skill by absolute path, or . to list files.',
                parameters: Type.Object({path: Type.String()}, {additionalProperties: false})},
            {name: 'run', description: 'Run one of the available project commands.',
                parameters: Type.Object({command: Type.String({enum: project.commands})}, {additionalProperties: false})},
            {name: 'write', description: 'Replace a project file with its entire new content.',
                parameters: Type.Object({path: Type.String({enum: Object.keys(fixture.files)}), content: Type.String()},
                    {additionalProperties: false})},
        ],
    };
    const signal = AbortSignal.timeout(120_000);
    const usage = {input: 0, output: 0, cacheRead: 0};
    const report = (turns: number, score: Score) => ({id: fixture.id, turns, usage, steps: project.steps, ...score});
    const maxTurns = 12;
    for (let turn = 1; turn <= maxTurns; turn++) {
        const message = await complete(context, signal);
        for (const key of ['input', 'output', 'cacheRead'] as const) usage[key] += message.usage[key];
        const calls = message.content.filter(part => part.type === 'toolCall');
        if (message.stopReason === 'stop' && !calls.length) {
            const answer = message.content.filter(part => part.type === 'text').map(part => part.text).join('\n');
            return report(turn, project.score(answer));
        }
        if (message.stopReason !== 'toolUse' || !calls.length) throw new Error('Incomplete model response');
        if (project.steps.length + calls.length > 32) return report(turn, {failures: ['toolLimit']});
        context.messages.push(message);
        for (const call of calls) {
            let text;
            try { text = project.call(call.name, call.arguments, turn); }
            catch (error) {
                if (error instanceof RangeError) return report(turn, {failures: ['invalidOperation']});
                throw error;
            }
            context.messages.push({role: 'toolResult', toolName: call.name, toolCallId: call.id,
                content: [{type: 'text', text}], isError: false, timestamp: Date.now()});
        }
    }
    return report(maxTurns, {failures: ['turnLimit']});
}

export async function* baseline(complete: Complete, cases = fixtures) {
    const resources = new Map<boolean, ReturnType<typeof loadResources>>();
    for (const fixture of cases) {
        const phpWeb = fixture.phpWeb === true;
        if (!resources.has(phpWeb)) resources.set(phpWeb, loadResources(phpWeb));
        yield await evaluate(fixture, complete, resources.get(phpWeb));
    }
}

export function codex(runtime: Pick<ModelRuntime, 'isUsingSubscription' | 'getPhysicalModel' | 'completeSimple'>): Complete {
    if (!runtime.isUsingSubscription('openai-codex')) throw new Error('Codex subscription required');
    const model = runtime.getPhysicalModel('openai-codex', 'gpt-6.3-astra');
    if (!model || model.api !== 'openai-codex-responses' || new URL(model.baseUrl).origin !== 'https://chatgpt.com') {
        throw new Error('GPT-6.3 Astra is unavailable through Codex');
    }
    return (context, signal) => runtime.completeSimple(model, context, {signal, reasoning: 'medium', maxRetries: 0});
}

export function liveCases(args: string[]) {
    if (args[0] !== '--live') return;
    if (args.length === 1) return fixtures;
    if (args.length !== 2) return;
    if (args[1] === '--skills') return skillFixtures;
    if (args[1] === '--workflows') return workflowFixtures;
    if (args[1] === '--php-web') return phpWebFixtures;
}

if (import.meta.main) {
    const cases = liveCases(process.argv.slice(2));
    if (!cases) {
        console.error('Use --live alone or with one of --skills, --workflows, --php-web. Each uses Codex quota.');
        process.exitCode = 2;
    } else {
        let completed = 0;
        try {
            const complete = codex(await ModelRuntime.create({allowModelNetwork: false}));
            console.log(JSON.stringify({pi: VERSION, model: 'openai-codex/gpt-6.3-astra', reasoning: 'medium'}));
            for await (const result of baseline(complete, cases)) {
                completed++;
                console.log(JSON.stringify(result));
                if (result.failures.length) process.exitCode = 1;
            }
        } catch {
            // Provider diagnostics may contain request data. Do not print them.
            console.error(`Incomplete baseline (${completed}/${cases.length}). Check Codex subscription, model availability and connection.`);
            process.exitCode = 2;
        }
    }
}

// vim: ft=typescript sts=4 sw=4 ts=4 et :
