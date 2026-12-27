# Contributing

Read `AGENTS.md` and the relevant package skills. Preserve unrelated work and
consumer customization. Use behavior-focused TDD for development and native
project tools. Review once per PR or completed milestone before delivery unless
waived. Follow Core's narrow disposable-experiment exception and evidence policy.

## Checks

```bash
npm ci --ignore-scripts
composer install --no-interaction --no-scripts
npm run typecheck
npm run test:host
npm run test:node
bash packages/prism-core/scripts/validate-harness.sh
bash tests/Shell/run-all.sh
php -d pcov.enabled=1 vendor/bin/pest --coverage
```

Browser tests require Chromium and a loopback fixture server serving
`tests/Browser/fixtures`; set `PEST_BROWSER_BASE_URL` accordingly. Semgrep rule
tests require native Semgrep. Run task-relevant checks while developing and
broaden verification before handoff. Report unavailable checks explicitly.

The [Core behavior evaluation](tests/Evals/README.md) has offline tests in the
Node suite. Its live commands consume model quota and require explicit authorization.

The repository hooks inspect staged paths, scan secrets without displaying
findings, lint applicable staged content and validate commit messages. They do
not rewrite source, impose branch policy or require unrelated tools.

Use Conventional Commits with `Implemented-by` and `Signed-off-by` attribution.
GPG signing is required; never weaken signing configuration. Git-flow is a default, not an immutable
runtime gate. Push, PR, merge and release operations follow user/project scope.
Never include credentials, scanner matches or private local state in commits.
