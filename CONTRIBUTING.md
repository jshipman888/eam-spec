# Contributing to EAM

Thank you for your interest in EAM. This document describes how to
propose changes to the specification.

## Scope of contributions

This repository hosts the **specification** for the EightX Agent
Manifest format. Contributions in scope:

- Corrections or clarifications to the published specification.
- Additions to the JSON Schema, where they reflect a genuine
  industry-wide need that v0.1 has not addressed.
- New reference examples illustrating real-world usage patterns.
- Improvements to documentation under `docs/`.

Contributions **out of scope** for this repository:

- Reference validator or compiler source code. These live in separate
  repositories under MIT license. PRs containing implementation code
  will be redirected.
- Provider-specific extensions that only one runtime supports. These
  belong in the consuming compiler, not in the spec.
- Any change that would make existing v0.1 manifests invalid without
  a clear rationale and a migration path.

## Process

For substantive changes (anything that alters the JSON Schema or the
normative behaviour described in `v0.1/SPEC.md`):

1. Open an **issue** first, describing the problem and the proposed
   change. A short paragraph is sufficient.
2. Wait for maintainer feedback. The intent is to catch ill-fitting
   proposals before you invest time in a PR.
3. Once the issue is acknowledged, open a **pull request**. Reference
   the issue number in the PR description.

For typo fixes, broken links, and other small editorial changes:

1. Open a PR directly. No issue required.

## Pull request expectations

A specification PR should include:

- The textual change to `v0.1/SPEC.md`, if any.
- A corresponding update to `v0.1/schema.json`, if applicable.
- Updates to any examples that would otherwise become invalid.
- A CHANGELOG entry under "Unreleased".
- A short paragraph in the PR description explaining the motivation,
  the alternatives considered, and any backwards-compatibility
  implications.

CI runs `node tools/validate.js` against every manifest in `examples/`
and verifies each one parses and conforms to the schema. PRs that break
CI will not be merged.

To run the same check locally before opening a PR:

```bash
cd tools
npm install
npm run validate:all
```

## What we are looking for

The maintainers will favour changes that are:

- **Concrete.** Backed by a real-world manifest that v0.1 cannot
  cleanly express.
- **Minimal.** The smallest change that solves the problem.
- **Honest.** Particularly with respect to portability. EAM exists to
  describe what an agent is, not to obscure the boundaries of what it
  can do. A change that would let a manifest hide a lock-in dependency
  is unlikely to be accepted.
- **Consumer-friendly.** A change that adds a new required field will
  invalidate every existing manifest. Such changes will be deferred to
  v0.2 or later unless there is a strong safety justification.

## Backwards compatibility

During the v0.x series, breaking changes are permitted between minor
versions. The maintainers will nonetheless avoid them where possible.
Once v1.0 is published, breaking changes will be deferred to v2.0.

A PR that introduces a breaking change should say so explicitly in the
description and in the CHANGELOG entry.

## Conduct

By participating, you agree to abide by the
[Code of Conduct](CODE_OF_CONDUCT.md).

## Developer Certificate of Origin

By contributing, you certify that you have the right to submit your
contribution under the Apache License, Version 2.0, and that you grant
to the maintainers a perpetual, worldwide, non-exclusive, royalty-free
license to use it. You retain copyright in your contribution.

The recommended way to certify this is to add a `Signed-off-by:` trailer
to each commit message:

```
Signed-off-by: Your Name <your.email@example.com>
```

`git commit -s` adds this trailer automatically.

## Questions

For general questions about the spec, open a discussion issue. For
governance or commercial questions about the maintainers, contact
`opensource@eightx.app`.
