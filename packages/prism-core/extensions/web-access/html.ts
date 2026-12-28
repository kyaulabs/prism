// $KYAULabs: html.ts kyau@aura.kyaulabs 2026/12/27 -0800 Exp $

import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
let parser: DOMParser | undefined;

export function parseHTML(html: string): Document {
    if (!parser) {
        // Load only on first HTML use. Never attach untrusted markup to the window.
        const {JSDOM, VirtualConsole} = require('jsdom') as typeof import('jsdom');
        const {window} = new JSDOM('', {virtualConsole: new VirtualConsole()});
        parser = new window.DOMParser();
    }
    return parser.parseFromString(html, 'text/html');
}

// vim: ft=typescript sts=4 sw=4 ts=4 et :
