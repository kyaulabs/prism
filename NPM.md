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

Prism 1.3.1 retains the [1.2.1 resource set](docs/migration-1.2.1.md): Core 18
skills/13 prompts, PHP/web 13/3 and C++ 4/1. The checkout adds Go and Rust (4/1
each) for the next coordinated release, not retroactively to 1.3.1.
Pi advertises 14 Core skills.
Start requests for the other four with `/skill:adr`, `/skill:audit-deps`,
`/skill:test-audit` or `/skill:writing-skills`. The tested Pi host remains
1.5.0; preserve its peer dependency boundaries.

To upgrade from 1.3.0, update Core and reload or restart Pi. The new HTML
parser requires no configuration or managed context changes. If upgrading
from an earlier version, also run Core's `scripts/install-global.sh` before
reloading to refresh the managed `AGENTS.md` block. Package updates alone
do not refresh copied context.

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
