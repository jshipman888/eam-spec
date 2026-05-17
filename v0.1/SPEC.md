# EightX Agent Manifest (EAM) — v0.1

**Status:** Draft

**Editors:** EightX Labs Ltd

**License:** Apache License, Version 2.0

**Last updated:** May 2026

---

## Abstract

This document specifies version 0.1 of the EightX Agent Manifest (EAM):
a YAML format for declaratively describing an AI agent independently of
the model provider or runtime that executes it. An EAM document is
expected to be the source of truth for an agent's identity,
capabilities, connector requirements, sub-agents, runtime
compatibility, and operating policies. Compilers transform an EAM into
runnable artefacts for one or more target runtimes.

## Conformance

The keywords **MUST**, **MUST NOT**, **REQUIRED**, **SHALL**, **SHALL
NOT**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY**, and
**OPTIONAL** in this document are to be interpreted as described in
[RFC 2119][rfc2119] and [RFC 8174][rfc8174] when, and only when, they
appear in all capitals.

[rfc2119]: https://www.rfc-editor.org/rfc/rfc2119
[rfc8174]: https://www.rfc-editor.org/rfc/rfc8174

A document conforming to this specification is referred to as an **EAM
document** or **manifest**. A program that consumes an EAM document and
produces or validates output is referred to as a **conforming
implementation**.

## 1. Document format

### 1.1 Encoding

An EAM document **MUST** be a YAML 1.2 document encoded in UTF-8 without
a byte-order mark.

### 1.2 File extension

The **RECOMMENDED** file extension is `.eam.yaml`. Conforming
implementations **MUST** accept documents regardless of file extension
provided that the content is well-formed YAML and conforms to this
specification.

### 1.3 Top-level structure

An EAM document **MUST** be a YAML mapping with the following top-level
keys:

| Key                 | Required | Type     | Section |
| ------------------- | -------- | -------- | ------- |
| `manifest_version`  | yes      | string   | §2      |
| `spec_url`          | no       | string   | §2      |
| `agent`             | yes      | mapping  | §3      |
| `skills`            | yes      | sequence | §5      |
| `connectors`        | no       | mapping  | §6      |
| `subagents`         | no       | sequence | §7      |
| `runtime`           | yes      | mapping  | §8      |
| `policies`          | no       | mapping  | §9      |
| `agnt8x`            | no       | mapping  | §10     |

A conforming implementation **MUST** reject documents containing
top-level keys not listed above unless they are prefixed with
`x-` (extension keys, §11).

## 2. Manifest version

The `manifest_version` field **MUST** be present and **MUST** be a
string. For documents conforming to this specification, its value
**MUST** be `"0.1"`.

The `spec_url` field is **OPTIONAL** and, if present, **MUST** be the
URL of the published schema for the declared version. For v0.1, the
canonical value is
`"https://agnt8x.ai/eam/v0.1/schema.json"`.

```yaml
manifest_version: "0.1"
spec_url: "https://agnt8x.ai/eam/v0.1/schema.json"
```

## 3. Agent identity

The `agent` block declares the agent's identity. It is **REQUIRED**.

| Field              | Required | Type     | Description                                          |
| ------------------ | -------- | -------- | ---------------------------------------------------- |
| `id`               | yes      | string   | A stable identifier, unique within the builder.      |
| `name`             | yes      | string   | A human-readable display name.                       |
| `description`      | yes      | string   | A one-sentence description of what the agent does.   |
| `category`         | no       | string   | A taxonomy label; free-form in v0.1.                 |
| `tags`             | no       | seq[str] | Free-form labels for discovery.                      |
| `builder`          | no       | mapping  | Builder identity (§3.1).                             |
| `dependencies`     | no       | seq[obj] | Provider-specific feature dependencies (§4).         |
| `fine_tuned_on`    | no       | mapping  | Fine-tuning declaration (§4).                        |

### 3.1 Builder identity

If present, the `builder` mapping **MUST** contain:

| Field           | Required | Type   | Description                              |
| --------------- | -------- | ------ | ---------------------------------------- |
| `passport_id`   | no       | string | An agnt8x Passport identifier, if any.   |
| `display_name`  | yes      | string | A human-readable name or organisation.   |

The `passport_id` is **OPTIONAL** in v0.1. A manifest with no
`passport_id` is a valid EAM document but does not benefit from
Passport-anchored identity verification.

### 3.2 Identifier constraints

The `agent.id` field **MUST** match the regular expression
`^[a-z0-9][a-z0-9_]{0,63}$`. This constraint exists so that identifiers
are usable as URL path segments, database column references, and shell
identifiers without escaping.

## 4. Portability and the lock-in surface

A central design goal of EAM is honest portability: the manifest
**MUST NOT** promise portability it cannot deliver. Three classes of
agent definition are known to not survive a runtime migration cleanly:

1. **Fine-tuned weights.** A model fine-tuned on a provider's
   infrastructure produces a custom model artefact that is not
   transferable to another provider.
2. **Provider-specific features.** Capabilities such as a particular
   provider's hosted code interpreter, computer-use harness, document
   ingestion pipeline, or hosted image generation are not generally
   interchangeable.
3. **Provider-specific session state.** Some platforms (notably OpenAI
   Assistants) maintain server-side thread state that has no portable
   export format.

This specification addresses (1) and (2) through declarations on the
`agent` block. Class (3) is treated under §8 as a property of the
runtime.

### 4.1 Provider-specific feature dependencies

The `agent.dependencies` field is **OPTIONAL** and, if present, **MUST**
be a sequence of mappings. Each mapping declares a single provider-
specific feature on which the agent depends.

| Field        | Required | Type   | Description                                                   |
| ------------ | -------- | ------ | ------------------------------------------------------------- |
| `feature`    | yes      | string | The feature identifier (see §4.1.1).                          |
| `provider`   | yes      | string | The provider on which this feature is currently supplied.     |
| `severity`   | no       | string | `"hard"` (default) or `"soft"`. See §4.2.                     |
| `notes`      | no       | string | Free-text rationale or migration notes.                       |

#### 4.1.1 Known feature identifiers

The following feature identifiers are reserved by this specification.
Conforming validators **MUST** recognise them. Other values are
**OPTIONAL** and represent extension features; validators **SHOULD**
emit a warning, not an error, for unrecognised values.

| Identifier               | Meaning                                                                       |
| ------------------------ | ----------------------------------------------------------------------------- |
| `computer_use`           | Provider-hosted screen/keyboard/mouse harness for agentic computer control.   |
| `code_interpreter`       | Provider-hosted sandboxed code execution.                                     |
| `video_understanding`    | Provider-native video frame ingestion or analysis.                            |
| `image_generation`       | Provider-hosted image generation (e.g., DALL·E, Imagen).                      |
| `long_context_2m`        | Context windows in excess of one million tokens.                              |
| `assistants_threads`     | Provider-hosted persistent thread state (OpenAI Assistants pattern).          |
| `file_search_managed`    | Provider-hosted retrieval-augmented file search.                              |

Note: feature identifiers are deliberately stable across providers. A
feature available on multiple providers (such as `code_interpreter`,
which exists on both OpenAI and Anthropic) is still a single feature
identifier. The `provider` field disambiguates which implementation is
currently in use.

### 4.2 Severity

The `severity` field declares the consequence of a runtime migration
that does not preserve the feature.

- `"hard"` — Migration **MUST** be refused by a conforming compiler if
  the target runtime does not supply the feature. This is the default.
- `"soft"` — Migration **MAY** proceed with a clearly documented
  degradation. Compilers **MUST** emit a degradation notice in the
  compile report (§13.1).

### 4.3 Fine-tuning declaration

The `agent.fine_tuned_on` field is **OPTIONAL** and, if present,
**MUST** be a mapping:

| Field            | Required | Type    | Description                                                    |
| ---------------- | -------- | ------- | -------------------------------------------------------------- |
| `provider`       | yes      | string  | The provider hosting the fine-tuned model.                     |
| `base_model`     | yes      | string  | The base model identifier.                                     |
| `model_id`       | yes      | string  | The provider-side identifier of the fine-tuned model artefact. |
| `migration_cost` | no       | string  | A free-text estimate of retraining cost on a different runtime. |

An agent with a `fine_tuned_on` declaration **MUST** list only its
fine-tuning provider in `runtime.supported` (§8). A conforming compiler
**MUST** refuse to compile a fine-tuned agent for a non-fine-tuning
provider, since the model artefact is not transferable.

### 4.4 The portability contract

A manifest with **no** `dependencies` block and **no** `fine_tuned_on`
declaration asserts that the agent is portable across all runtimes in
its `runtime.supported` list (subject to the degradation discipline in
§8.3). A compiler **MAY** rely on this assertion. If the assertion is
incorrect, the resulting deployment is the responsibility of the
manifest author.

## 5. Skills

The `skills` field is **REQUIRED** and **MUST** be a sequence of one or
more skill mappings.

| Field      | Required | Type     | Description                                                  |
| ---------- | -------- | -------- | ------------------------------------------------------------ |
| `id`       | yes      | string   | A stable identifier, unique within the manifest.             |
| `spec`     | yes      | string   | A relative path to a Markdown file describing the skill.     |
| `inputs`   | no       | seq[str] | Named inputs the skill expects.                              |
| `outputs`  | no       | seq[str] | Named outputs the skill produces.                            |

The `spec` reference **MUST** be runtime-neutral. It **MUST NOT**
contain provider-specific prompt templates, system-message preludes,
or model-specific instructions. Compilers are responsible for adapting
the skill description to the target runtime's prompt conventions.

The `inputs` and `outputs` are advisory in v0.1. A future version of
the specification may add formal type declarations.

## 6. Connectors

The `connectors` field is **OPTIONAL**. If present, it **MUST** be a
mapping with the keys `required` and/or `optional`. Each value is a
sequence of connector references.

| Field      | Required | Type    | Description                                                            |
| ---------- | -------- | ------- | ---------------------------------------------------------------------- |
| `type`     | yes      | string  | The protocol. In v0.1, `"mcp"` is the only normative value.            |
| `name`     | yes      | string  | The connector identifier.                                              |
| `version`  | no       | string  | A semver range expression, e.g. `">=1.0"`.                             |
| `scopes`   | no       | seq[str] | A list of scopes or capabilities the agent requires within the connector. |

Compilers **MUST** include all `required` connectors in the compiled
artefact's connector registration. Compilers **MAY** include `optional`
connectors and **SHOULD** indicate in the compile report (§13.1) which
optional connectors were registered.

The connector format is intentionally MCP-aligned. Future versions may
add normative support for A2A peer references and other protocols.

## 7. Sub-agents

The `subagents` field is **OPTIONAL**. If present, it **MUST** be a
sequence of mappings.

| Field                 | Required | Type     | Description                                                     |
| --------------------- | -------- | -------- | --------------------------------------------------------------- |
| `id`                  | yes      | string   | A stable identifier, unique within the manifest.                |
| `skills`              | yes      | seq[str] | The skill identifiers (§5) implemented by this sub-agent.       |
| `system_prompt_ref`   | no       | string   | A relative path to a Markdown file with the sub-agent's prompt. |

Sub-agents are compositional units within a single agent's definition.
They are **NOT** independent agents in the A2A sense; an A2A peer is
referenced through the connector mechanism (§6).

A compiler **MAY** implement sub-agents as separate prompt sections
within a single model invocation, as separate model calls, or via the
target runtime's native sub-agent abstraction. The choice is left to
the compiler.

## 8. Runtime compatibility

The `runtime` field is **REQUIRED**. It declares which model runtimes
the manifest author has tested or accepts for execution.

| Field          | Required | Type     | Description                                                        |
| -------------- | -------- | -------- | ------------------------------------------------------------------ |
| `preferred`    | yes      | string   | The runtime identifier the author considers canonical.             |
| `supported`    | yes      | seq[str] | All runtime identifiers (including `preferred`) accepted as primary execution targets. |
| `degraded`     | no       | seq[str] | Runtime identifiers acceptable for non-critical use only.          |
| `unsupported`  | no       | seq[str] | Explicit denial list. The literal `"*"` denotes all others.        |

### 8.1 Runtime identifiers

A runtime identifier **MUST** match the regular expression
`^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$`. The first segment identifies the
provider; the second identifies the specific model. Examples:

- `anthropic.claude_opus_4_7`
- `openai.gpt_4o`
- `google.gemini_2_5_pro`
- `mistral.large_2`

Implementations **SHOULD** maintain a stable internal table mapping
runtime identifiers to provider-specific API model strings. EAM does
not normatively define this mapping in v0.1.

### 8.2 The four bands

The four runtime bands carry the following meanings:

- **Preferred.** The author's canonical target. Tested, benchmarked,
  and intended for production.
- **Supported.** Acceptable for production use. The agent is expected
  to behave equivalently to the preferred runtime.
- **Degraded.** Will run, but the author has observed quality
  regressions. Compilers targeting a degraded runtime **MUST** emit a
  degradation notice in the compile report (§13.1).
- **Unsupported.** Compilation **MUST** be refused. The literal `"*"`
  denotes "all runtimes not otherwise listed"; this is the
  **RECOMMENDED** default closing entry.

### 8.3 Compilation refusal

A conforming compiler **MUST** refuse compilation if:

- The target runtime is in `unsupported` or matched by `"*"`, **or**
- The target runtime is not in `preferred ∪ supported ∪ degraded`,
  **or**
- The target runtime does not supply a `dependencies` feature declared
  with `severity: "hard"` (§4.2), **or**
- The target runtime is not the fine-tuning provider for an agent with
  a `fine_tuned_on` declaration (§4.3).

A compiler that compiles in the face of any of the above is **NOT**
conforming.

## 9. Policies

The `policies` field is **OPTIONAL**. If present, it **MUST** be a
mapping. The following keys are recognised in v0.1. All are optional.

| Field                       | Type      | Description                                                                  |
| --------------------------- | --------- | ---------------------------------------------------------------------------- |
| `data_residency`            | seq[str]  | Permitted data regions, e.g. `["us", "eu"]`. ISO 3166-1 alpha-2 codes.       |
| `pii_handling`              | string    | One of `"none"`, `"redact_before_runtime"`, `"refuse_on_detection"`.         |
| `alignment_floor`           | integer   | Minimum acceptable alignment score, 0-100, as evaluated by external scoring. |
| `authority_limit_usd`       | number    | Maximum autonomous spend in USD per task. `0` means advisory-only.           |
| `human_review_required`     | seq[str]  | Skill identifiers (§5) that **MUST** route to human review before completion.|

The `policies` block is interpreted by the runtime substrate, not by
EAM itself. EAM declares the policy; enforcement is a property of the
deployment environment. A compiler **SHOULD** propagate the policy
declarations into the compiled artefact in whatever form the target
runtime accepts (e.g., system prompt prelude, runtime configuration,
external policy engine).

Extension policies **MAY** be added under the `x-` prefix
(§11).

## 10. Marketplace metadata

The `agnt8x` field is **OPTIONAL** and is reserved for metadata
relevant to listing the agent on the agnt8x marketplace. A manifest
that does not target the marketplace **MAY** omit this block entirely
without affecting conformance.

| Field                  | Type     | Description                                                          |
| ---------------------- | -------- | -------------------------------------------------------------------- |
| `passport_required`    | bool     | Whether the agent must execute under a Passport.                     |
| `marketplace_listing`  | bool     | Whether the agent is offered for hire on the marketplace.            |
| `pricing`              | mapping  | Pricing information; see §10.1.                                      |
| `certification_target` | string   | One of `bcg`, `foundry`, `verified`, `certified`, `audited`.         |

### 10.1 Pricing

| Field             | Type    | Description                                              |
| ----------------- | ------- | -------------------------------------------------------- |
| `hire_fee_usd`    | number  | One-time hire fee in USD.                                |
| `per_task_usd`    | number  | Per-task fee in USD.                                     |

Implementations targeting marketplaces other than agnt8x **MAY** define
their own top-level extension blocks using the `x-` prefix (§11). This
specification does not normatively define such blocks.

## 11. Extensions

Top-level keys prefixed with `x-` (e.g. `x-mycompany-foo`) are
reserved for non-normative extensions. Conforming validators **MUST**
accept them without producing an error. Extension keys **MUST NOT**
shadow or override normative behaviour defined by this specification.

## 12. Signing and integrity

EAM v0.1 does not normatively define a signing mechanism. A future
version is expected to define a detached signature format
(`agent.eam.yaml` + `agent.eam.sig`) and the criteria for signature
verification by a compiler.

In v0.1, manifest integrity is the responsibility of the publishing
substrate. The agnt8x platform anchors each manifest hash in the
agent's Passport at publish time.

## 13. Compilation contract

A **compiler** is a program that consumes an EAM document and produces
a runnable artefact for a target runtime.

### 13.1 Required compiler behaviour

A conforming compiler **MUST**:

1. Validate the input manifest against the v0.1 JSON Schema before
   producing any output. Invalid manifests **MUST** be rejected with
   a structured error report.
2. Honour all `connectors.required` entries. Required connectors that
   the target runtime cannot support **MUST** cause compilation to
   fail.
3. Implement every skill as either a system-prompt section, a function
   definition, a sub-agent invocation, or any equivalent native
   abstraction supported by the target runtime.
4. Refuse compilation under any of the conditions enumerated in §8.3
   and §4 (the lock-in surface).
5. Emit a `compile_report.json` artefact alongside the compiled output.
   The compile report **MUST** include, at minimum:
   - `target`: the runtime identifier compiled for
   - `model_selected`: the specific model used
   - `skills_mapped`: an enumeration of how each skill was realised
   - `connectors_registered`: required and optional connectors registered
   - `degradations`: an array of degradation notices (empty if none)
   - `manifest_hash`: a SHA-256 hash of the input manifest

### 13.2 Optional compiler behaviour

A compiler **MAY**:

- Optimise the compiled artefact (e.g., merging skills into a single
  prompt section where this preserves semantics).
- Substitute optional connectors with equivalents where the target
  runtime does not support the requested type.
- Emit warnings for non-fatal issues (unrecognised feature identifiers,
  empty optional sections, etc.).

## 14. Versioning policy

EAM follows the semantic versioning principle for its specification
number:

- **v0.x:** Breaking changes are permitted between minor versions.
  Implementations are advised that the format is not yet stable.
- **v1.x:** Breaking changes are permitted only at major version
  boundaries. Within a major version, manifests valid against an
  earlier minor are valid against a later minor.

The version `0.1` declares the first published draft. A manifest
declaring `manifest_version: "0.1"` is expected to remain readable by
v0.x conforming implementations but is **NOT** guaranteed forward
compatibility with v1.x.

## 15. Security considerations

An EAM document is descriptive, not executable. It does not by itself
constitute a security boundary. The following risks apply:

- **Untrusted manifests.** A compiler that consumes a manifest from an
  untrusted source **MUST NOT** infer trust in any URL, path, or
  reference contained therein. Referenced files (`spec`,
  `system_prompt_ref`) **SHOULD** be resolved within the same trust
  boundary as the manifest itself.
- **Connector elevation.** A manifest **MUST NOT** be relied upon to
  authorise connector access. Authorisation is a property of the
  deployment substrate (typically OAuth or equivalent), not of the
  manifest.
- **Policy bypass.** Policy declarations (§9) are advisory until the
  runtime substrate enforces them. A compiler **SHOULD NOT** assume
  enforcement.

## 16. Acknowledgements

This specification builds on prior work in tool-calling and inter-agent
communication, particularly the Model Context Protocol (Anthropic, 2024)
and the Agent-to-Agent Protocol (Google, 2025), both donated to the
Linux Foundation. EAM is intended to consume both rather than compete
with them.

The "preferred / supported / degraded / unsupported" runtime model is
inspired by the platform compatibility declarations used in many
package managers and OS distribution catalogues, where similar
honest-portability requirements have been observed.

## Appendix A — JSON Schema

The normative JSON Schema for v0.1 is published at
[`v0.1/schema.json`](schema.json) in this repository.

## Appendix B — Reference manifests

Three reference manifests are published alongside this specification:

- [`examples/minimal.eam.yaml`](../examples/minimal.eam.yaml)
- [`examples/pitch_book.eam.yaml`](../examples/pitch_book.eam.yaml)
- [`examples/cassie.eam.yaml`](../examples/cassie.eam.yaml)

These are provided for illustration only and are not normative.

---

*End of specification.*
