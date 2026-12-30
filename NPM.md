# Package Distribution

`packages/prism-core`, `packages/prism-php-web`, `packages/prism-cpp`,
`packages/prism-go` and `packages/prism-rust` are ordinary Pi packages with
coordinated release versions. Their `pi` manifests identify resources; no Prism catalogue, signed
adapter declarations, bootstrap protocol or managed release engine is required.

Core runtime dependencies are limited to web extraction. Pi host APIs are peer
dependencies; development test tooling lives in the root manifest. PHP/web
project tools use native Composer/npm commands within task scope. C++, Go and Rust
ship only skills, prompts and documentation. The project supplies native compilers,
build tools and any executable compressor.

Prism 1.4.0 adds Go and Rust for a total of **43 skills and 19 prompts**:
Core 18/13, PHP/web 13/3 and C++, Go and Rust 4/1 each. Pi advertises 14 Core skills.
Start requests for the other four with `/skill:adr`, `/skill:audit-deps`,
`/skill:test-audit` or `/skill:writing-skills`. The tested Pi host remains
1.5.0; preserve its peer dependency boundaries.

To upgrade from 1.3.x, update the packages you use and reload or restart Pi.
No managed context changes are required. From earlier versions, also run Core's
`scripts/install-global.sh` before reloading to refresh the managed `AGENTS.md`
block. See [resource migration](docs/migration-1.2.1.md) for older skill names.

After npm publication, install either new module from the project directory:

```sh
pi install --local npm:@kyaulabs/prism-go@1.4.0
pi install --local npm:@kyaulabs/prism-rust@1.4.0
```

Before an authorized publication, run the project tests and inspect `npm pack
--dry-run` for each selected package. Update versions for the actual compatibility
change and provide migration notes. Use normal `npm publish` with existing
authentication; never display registry credentials. npm publication is manual.
Merging a `release/X.Y.Z` PR into `main` automatically creates a repository tag,
five package tags and the GitHub release from `CHANGELOG.md`. The release fixture
verifies six tags plus one release and rejects a mismatched, misnamed or private
manifest for any package before mutation.

Workflow dispatch can recover an interrupted publication at an exact merge SHA.
For an older release, dispatch from a trusted release ref whose workflow expects
that release's package set. Automatic back-merge PRs keep `develop` synchronized.
These are repository-owned workflows, not Prism engines.

The 1.0.0 refactor is a clean breaking change. See `docs/migration-1.0.md`.
