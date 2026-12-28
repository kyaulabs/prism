// $KYAULabs: router.ts kyau@aura.kyaulabs 2026/12/26 -0800 Exp $

import {
    BrowserCapabilityCache,
    searchWithBrowser,
} from './browser.ts';
import {
    loadWebAccessConfig,
    resolveBrowserCapability,
    type WebAccessConfig,
} from './config.ts';
import {searchDuckDuckGoDirect} from './duckduckgo.ts';
import {WebAccessError} from './errors.ts';
import {validateSearchParams} from './search-filters.ts';
import {searchSearxng} from './searxng.ts';
import type {SearchParams, SearchResult} from './search-types.ts';

export type SearchBackend = 'browser' | 'searxng' | 'direct';

export interface SearchBackendResult {
    backend: SearchBackend;
    results: SearchResult[];
}

export interface RouterDependencies {
    loadConfig?: () => WebAccessConfig;
    searchBrowser?: (params: SearchParams, signal?: AbortSignal) => Promise<SearchResult[]>;
    searchSearxng?: (
        baseUrl: string,
        params: SearchParams,
        signal?: AbortSignal,
    ) => Promise<SearchResult[]>;
    searchDirect?: (params: SearchParams, signal?: AbortSignal) => Promise<SearchResult[]>;
    signal?: AbortSignal;
}

const browserCache = new BrowserCapabilityCache(resolveBrowserCapability);

function defaultBrowser(params: SearchParams, signal?: AbortSignal): Promise<SearchResult[]> {
    return searchWithBrowser(params, {cache: browserCache, signal});
}

function defaultSearxng(
    baseUrl: string,
    params: SearchParams,
    signal?: AbortSignal,
): Promise<SearchResult[]> {
    return searchSearxng(baseUrl, params, {signal});
}

function defaultDirect(params: SearchParams, signal?: AbortSignal): Promise<SearchResult[]> {
    return searchDuckDuckGoDirect(params, {signal});
}

function terminalError(error: unknown): error is WebAccessError {
    return error instanceof WebAccessError && !error.fallbackEligible;
}

export async function searchWeb(
    input: SearchParams,
    deps: RouterDependencies = {},
): Promise<SearchBackendResult> {
    const params = validateSearchParams(input);
    const checkCancelled = () => {
        if (deps.signal?.aborted) throw new WebAccessError('WEB_ACCESS_CANCELLED', 'web request cancelled');
    };
    checkCancelled();
    const config = (deps.loadConfig ?? loadWebAccessConfig)();
    const failed: SearchBackend[] = [];

    if (config.browser === 'auto') {
        try {
            const results = await (deps.searchBrowser ?? defaultBrowser)(params, deps.signal);
            checkCancelled();
            return {backend: 'browser', results};
        } catch (error) {
            checkCancelled();
            if (terminalError(error)) throw error;
            failed.push('browser');
        }
    }

    if (config.searxngUrl !== null) {
        try {
            const results = await (deps.searchSearxng ?? defaultSearxng)(
                config.searxngUrl,
                params,
                deps.signal,
            );
            checkCancelled();
            return {backend: 'searxng', results};
        } catch (error) {
            checkCancelled();
            if (terminalError(error)) throw error;
            failed.push('searxng');
        }
    }

    try {
        const results = await (deps.searchDirect ?? defaultDirect)(params, deps.signal);
        checkCancelled();
        return {backend: 'direct', results};
    } catch (error) {
        checkCancelled();
        if (terminalError(error)) throw error;
        failed.push('direct');
        const hint = error instanceof WebAccessError && error.code === 'WEB_ACCESS_BACKEND_BLOCKED'
            ? '. DuckDuckGo blocked the request. Try again later.'
            : '';
        throw new WebAccessError('WEB_ACCESS_SEARCH_FAILED', `web search failed: ${failed.join(', ')}${hint}`);
    }
}

// vim: ft=typescript sts=4 sw=4 ts=4 et :
