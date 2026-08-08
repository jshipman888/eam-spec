# Changelog

All notable changes to the EightX Agent Manifest (EAM) specification are
documented in this file.

The format is based on [Keep a Changelog][kac], and this project adheres
to a versioning policy described in §14 of the specification.

[kac]: https://keepachangelog.com/en/1.1.0/

## [Unreleased]

Nothing yet. Add entries below as PRs land.

## [0.1.0] — 2026-05

### Added

- Initial public draft of the EightX Agent Manifest specification.
- Normative YAML grammar for declaring an agent's identity, skills,
  connectors, sub-agents, runtime compatibility, and policies.
- JSON Schema (Draft 2020-12) for validating v0.1 manifests, published
  at `v0.1/schema.json`.
- The `agent.dependencies[]` block for declaring provider-specific
  feature dependencies that do not survive a runtime migration.
  Reserved feature identifiers: `computer_use`, `code_interpreter`,
  `video_understanding`, `image_generation`, `long_context_2m`,
  `assistants_threads`, `file_search_managed`.
- The `agent.fine_tuned_on` block for declaring fine-tuned model
  artefacts and their migration cost.
- A four-band runtime compatibility model: `preferred`, `supported`,
  `degraded`, `unsupported`.
- Required compiler behaviour, including the `compile_report.json`
  artefact contract.
- The `x-` extension prefix mechanism for non-normative extensions.
- Three reference manifests under `examples/`:
  - `minimal.eam.yaml` — the smallest valid manifest.
  - `pitch_book.eam.yaml` — a multi-skill financial-services agent
    exercising most of the spec surface.
  - `cassie.eam.yaml` — a manifest for a live production agent,
    illustrating the dependency declaration mechanism.
- Supporting prose documentation under `docs/`:
  - `portability.md` — what survives a runtime change.
  - `design-principles.md` — the principles behind the spec's shape.
  - `compile-targets.md` — what a conforming compiler must emit.
- Apache 2.0 LICENSE and a NOTICE file acknowledging upstream open
  standards (MCP, A2A).
- CI workflow validating every example in `examples/` against
  `v0.1/schema.json` on push and pull request.

### Known limitations

- No normative signing mechanism for manifests. Deferred to a future
  version. See §12 of the specification.
- No structured type system for skill `inputs` and `outputs`. The
  current declaration is advisory only. Deferred to a future version.
- No multi-agent orchestration grammar. This is deliberate; see
  `docs/design-principles.md`.
- The compile-to-Claude reference compiler is in beta. The
  compile-to-OpenAI and compile-to-Gemini compilers return
  `501 Not Implemented` and are on the published roadmap.

[Unreleased]: https://github.com/eightx-labs/eam-spec/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/eightx-labs/eam-spec/releases/tag/v0.1.0
