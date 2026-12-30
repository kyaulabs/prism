// $KYAULabs: cpp-host-resources.test.ts kyau@aura.kyaulabs 2026/12/29 -0800 Exp $
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {hostFixture} from './pi-host-fixture.ts';

const root = path.resolve(import.meta.dirname, '../..');
const languages = {cpp: 'C++', go: 'Go', rust: 'Rust'};

test('packed native modules coexist with Core and PHP, expand commands and respect filters on reload', async t => {
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-native-host-'));
    t.after(() => fs.rmSync(temp, {recursive: true, force: true}));
    function pack(name: string) {
        const destination = path.join(temp, name);
        fs.mkdirSync(destination);
        const report = JSON.parse(execFileSync('npm', ['pack', path.join(root, 'packages', name), '--json', '--ignore-scripts', '--pack-destination', destination], {encoding: 'utf8'}));
        const packed = Array.isArray(report) ? report[0] : Object.values(report)[0] as {filename: string};
        execFileSync('tar', ['-xzf', path.join(destination, packed.filename), '-C', destination]);
        const extracted = path.join(destination, 'package');
        if (name === 'prism-core') fs.symlinkSync(path.join(root, 'node_modules'), path.join(extracted, 'node_modules'), 'dir');
        return extracted;
    }
    const core = pack('prism-core');
    const php = pack('prism-php-web');
    const modules = Object.entries(languages).map(([id, label]) => ({id, label, source: pack(`prism-${id}`)}));
    for (const {global, selection} of [
        {global: [core], selection: []},
        {global: [core], selection: modules.slice(0, 1)},
        {global: [core, php], selection: modules},
    ]) {
        const local = selection.map(module => module.source);
        const target = await hostFixture(t, {}, {packages: [...global, ...local]});
        const skills = target.loader.getSkills();
        assert.deepEqual(skills.diagnostics, []);
        assert.deepEqual(target.loader.getPrompts().diagnostics, []);
        assert.equal(new Set(skills.skills.map(skill => skill.name)).size, skills.skills.length);
        assert.equal(target.loader.getExtensions().extensions.filter(extension => extension.path.startsWith(core)).length, 2);
        assert.ok(target.session.getAllTools().some(tool => tool.name === 'web_search'));
        for (const {id, source} of modules) {
            const installed = local.includes(source);
            for (const name of [`${id}-stack`, `${id}-build`, `tdd-${id}`, `${id}-review`]) {
                assert.equal(skills.skills.some(s => s.name === name), installed, name);
            }
            assert.equal(target.loader.getPrompts().prompts.some(p => p.name === `check-${id}`), installed);
        }
        if (!selection.length) continue;
        target.settings.setProjectTrusted(true);
        target.settings.setPackages(global);
        target.settings.setProjectPackages(local);
        await target.session.reload();
        const before = target.settings.getGlobalSettings();
        for (const {id, label, source} of selection) {
            const args = {path: path.join(source, 'README.md')};
            assert.ok(target.loader.getSkills().skills.some(s => s.name === `${id}-stack`));
            assert.equal((await target.run('read', args, `/skill:${id}-stack plain CPU utility`)).isError, false);
            assert.ok(JSON.stringify(target.session.messages).includes(`<skill name=\\"${id}-stack\\"`));
            await target.run('read', args, `/check-${id} "path with spaces"`);
            assert.ok(JSON.stringify(target.session.messages).includes(`Check ${label} scope: path with spaces`));
        }
        target.settings.setProjectPackages(selection.map(({id, source}) => ({source, skills: [], prompts: [`prompts/check-${id}.md`]})));
        await target.session.reload();
        for (const {id} of selection) {
            assert.ok(!target.loader.getSkills().skills.some(s => s.name.startsWith(`${id}-`) || s.name === `tdd-${id}`));
            assert.ok(target.loader.getPrompts().prompts.some(p => p.name === `check-${id}`));
        }
        assert.ok(target.loader.getSkills().skills.some(s => s.name === 'tdd'));
        assert.equal(target.loader.getSkills().skills.some(s => s.name === 'tdd-php'), global.includes(php));
        assert.deepEqual(target.settings.getGlobalSettings(), before);
    }
});

test('native project-local CPP install/remove preserves synthetic project settings and unrelated packages', t => {
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-cpp-install-'));
    t.after(() => fs.rmSync(temp, {recursive: true, force: true}));
    const agent = path.join(temp, 'agent');
    fs.mkdirSync(agent, {mode: 0o700});
    fs.mkdirSync(path.join(temp, '.pi'));
    const file = path.join(temp, '.pi/settings.json');
    const original = {futureSetting: {preserve: true}, packages: [{source: '/synthetic/unrelated', skills: []}]};
    fs.writeFileSync(file, JSON.stringify(original));
    const source = path.join(root, 'packages/prism-cpp');
    const cli = path.join(root, 'node_modules/@earendil-works/pi-coding-agent/dist/bundle/cli.js');
    const invoke = (command: string) => execFileSync(process.execPath, [cli, command, '--local', '--approve', source], {
        cwd: temp, env: {...process.env, HOME: temp, PI_CODING_AGENT_DIR: agent}, encoding: 'utf8',
    });
    invoke('install'); invoke('install');
    const settings = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.deepEqual(settings.futureSetting, original.futureSetting);
    assert.deepEqual(settings.packages[0], original.packages[0]);
    assert.equal(settings.packages.length, 2);
    invoke('remove');
    assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), original);
});

test('native malformed skills and duplicate names produce diagnostics rather than merged guidance', async t => {
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-cpp-collision-'));
    t.after(() => fs.rmSync(temp, {recursive: true, force: true}));
    fs.mkdirSync(path.join(temp, 'skills/bad'), {recursive: true});
    fs.mkdirSync(path.join(temp, 'skills/cpp-stack'), {recursive: true});
    fs.writeFileSync(path.join(temp, 'skills/bad/SKILL.md'), '---\nname: bad\n---\nMissing description\n');
    fs.writeFileSync(path.join(temp, 'skills/cpp-stack/SKILL.md'), '---\nname: cpp-stack\ndescription: Duplicate fixture\n---\nDuplicate\n');
    const target = await hostFixture(t, {}, {packages: [path.join(root, 'packages/prism-cpp'), temp]});
    assert.equal(target.loader.getSkills().skills.filter(s => s.name === 'cpp-stack').length, 1);
    assert.ok(!target.loader.getSkills().skills.some(s => s.name === 'bad'));
    assert.match(JSON.stringify(target.loader.getSkills().diagnostics), /collision|duplicate/i);
    assert.match(JSON.stringify(target.loader.getSkills().diagnostics), /description/i);
});

// vim: ft=typescript sts=4 sw=4 ts=4 et :
