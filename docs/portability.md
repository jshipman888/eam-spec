# Portability — what survives a runtime change

This document is the long-form companion to §4 of the v0.1 specification.
It exists to answer one question:

> If I author an agent against EAM and later need to move it from one
> model provider to another, what do I keep and what do I lose?

The honest answer has three parts: most of an agent's value is in the
infrastructure surrounding the manifest and is **fully portable**; some
provider-specific features are **not portable** and the manifest is
required to say so out loud; and one narrow class of state (server-side
thread storage) is **lost on migration** and there is no reasonable
workaround in v0.1.

This page enumerates each class. It is intended to be referenced from
procurement conversations, due-diligence checklists, and PR reviews
where someone has proposed a manifest change that would smudge the
boundaries.

## What is fully portable

The following survive a runtime change with no manifest-level
declaration required:

| Asset                                | Portable because                                                                                                      |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| **The manifest itself**              | YAML on disk. Unambiguous to read; unambiguous to diff; unambiguous to re-compile against a different runtime.        |
| **Skills (`spec` markdown)**         | Runtime-neutral by spec construction. Compilers adapt the prompt conventions; the description does not change.        |
| **MCP connectors**                   | Connector references are protocol-level. The connector itself is a separate process owned by the operator.           |
| **Policy declarations (§9)**         | Data residency, PII handling, alignment floor, authority limits — all expressed in terms the substrate enforces.      |
| **The Passport**                     | Agent identity, employment history, audit trail, and alignment scoring are anchored to the agnt8x Passport, not the model.   |
| **Memory (ECHO / Mem0 OSS)**         | Stored in the operator's database with vector indices. Independent of which model wrote the entries.                  |
| **Onboarding / BCG context**         | Stored in CORTEX. Built once; consumed by any compiler.                                                               |
| **Connector credentials**            | Stored in the operator's secrets vault. The runtime never sees the credential directly; it sees a scoped session.    |
| **Sub-agent decomposition**          | Manifest-declared. Compilers choose whether to realise each sub-agent as a separate model call or a prompt section.    |
| **Observability (SIGNAL)**           | OpenTelemetry traces emitted by the substrate, not the model. Survives any runtime change.                            |
| **Audit log**                        | Per-call records (provider, cost, latency, tools used, policy outcomes) written by the substrate, not the model.      |

In a typical agnt8x deployment, the above accounts for the
overwhelming majority of what makes the agent useful. The model is one
component of many — and is the only component subject to lock-in
concerns.

## What is not portable, and is declared

EAM requires the manifest to **declare** any dependency on a feature
that does not have a portable equivalent. This is what
`agent.dependencies[]` and `agent.fine_tuned_on` exist for (§4.1, §4.3
of the spec).

A compiler that sees these declarations and targets a runtime that
cannot supply them **must** refuse compilation (or, for `severity:
"soft"`, must emit a degradation notice). The point of the declaration
is not to prevent migration; it is to make the cost of migration
visible *before* the agent is in production.

The reserved feature identifiers in v0.1 cover the cases the
maintainers have actually observed in production:

| Feature identifier         | Why it is not portable                                                                                                  |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `computer_use`             | Screen/keyboard/mouse harness. Each provider's implementation has different action grammar, screenshot resolution, latency profile, and refusal behaviour. Not interchangeable. |
| `code_interpreter`         | A sandboxed code-execution environment. Providers differ on language support, package availability, network access, persistent storage, file-handle semantics. |
| `video_understanding`      | Native multimodal video ingestion. Some providers do not support it at all; those that do differ on frame-sampling and timestamp semantics. |
| `image_generation`         | Provider-hosted text-to-image. Quality, safety filters, allowed aspect ratios, and watermarking differ.                |
| `long_context_2m`          | Context windows in excess of one million tokens. Available on a small number of providers; not a property of the spec.  |
| `assistants_threads`       | Provider-hosted persistent thread state (OpenAI Assistants). No export format exists at the time of v0.1 publication.   |
| `file_search_managed`      | Provider-hosted retrieval-augmented file search. Embedding model, chunking strategy, and ranking are opaque and non-portable. |

Additional features may be declared by manifest authors using any
string value; conforming validators are required to accept unrecognised
feature identifiers and emit a warning rather than an error. Where a
new feature reaches sufficient adoption, the maintainers will consider
adding it to the reserved list in a subsequent revision.

### How to declare a dependency

```yaml
agent:
  dependencies:
    - feature: "computer_use"
      provider: "anthropic"
      severity: "hard"
      notes: "Agent navigates a legacy desktop ERP. Migration would require rebuilding the ERP-side flow against a different harness; estimated 3-4 engineer-weeks."
```

A `hard` severity makes compilation refuse silently-degrading
migrations. A `soft` severity permits migration with a degradation
notice in `compile_report.json`. Use `soft` when the agent's
functionality is preserved but quality is meaningfully reduced — for
example, if a fallback path exists but is slower or less accurate.

### Fine-tuning

Fine-tuned weights are the most aggressive form of lock-in. The model
artefact is bound to the provider's infrastructure and is not
portable.

```yaml
agent:
  fine_tuned_on:
    provider: "openai"
    base_model: "gpt-4o-2024-08-06"
    model_id: "ft:gpt-4o-2024-08-06:eightx-labs:reviewer-v3:9abc1xyz"
    migration_cost: "~$8,000 in retraining compute + 2 engineer-weeks of dataset curation, based on the v2 retrain cost."
```

A manifest with `fine_tuned_on` set **must** list only the
fine-tuning provider in `runtime.supported`. A compiler **must** refuse
to compile a fine-tuned agent for a non-fine-tuning provider.

The `migration_cost` field exists to give a procurement reader a
realistic estimate of what changing providers would cost. It is
free-text in v0.1; future versions may add structured cost fields.

## What is lost on migration

One narrow class of state is not portable and is not currently
recoverable: **server-side thread state on hosted Assistants-style
platforms**. OpenAI's Assistants API maintains conversation history in
provider-managed threads that have no export format. A migration away
from such a platform forfeits that thread state.

EAM does not pretend otherwise. The `assistants_threads` feature
identifier exists so that manifests that depend on this pattern are
required to declare it. A compiler targeting a non-Assistants runtime
will refuse compilation unless the manifest declares the dependency as
`severity: "soft"` and the author explicitly accepts that thread
history will be lost.

Operators relying on Assistants threads in production are encouraged
to keep an external transcript (via the audit log or a parallel store)
so that migration is at worst a data-residency issue, not a data-loss
event.

## What the manifest does not do

EAM is descriptive, not coercive. The manifest cannot prevent an
operator from running the agent on an unsupported runtime; it can only
require that a *conforming* compiler refuse to do so without an
explicit override.

In practice this means:

- A compiler that ignores `runtime.unsupported` is non-conforming. It
  is free to exist, but it is not allowed to claim conformance with
  this specification.
- A substrate that ignores `policies` is similarly non-conforming.
- The manifest does not specify how operator overrides are surfaced or
  audited. A reasonable substrate logs every override.

## The pitch line

The shortest honest framing of EAM's portability story:

> The model provider is one ingredient. Identity, memory, audit,
> connectors, policies, and skills live in your infrastructure — not
> in the model. EAM names the few cases where the model itself locks
> you in, so you can see them before you sign.

This document is not a guarantee of portability. It is an enumeration
of what portability means under the current spec, and an honest
acknowledgement of where it stops.

## Updating this document

If you have a portability case that v0.1 does not adequately address,
[open an issue][issues] with the `[discuss]` prefix. The maintainers
will use the discussion to decide whether the case warrants a
specification revision, a new reserved feature identifier, or
additional non-normative guidance here.

[issues]: ../../../issues
