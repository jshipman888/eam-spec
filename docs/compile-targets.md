# Compile targets

This document is the long-form companion to §13 of the v0.1
specification. It describes what a conforming **compiler** must do
when transforming an EAM document into a runnable artefact for a
particular target runtime.

A compiler is the piece of software that reads a manifest and produces
something a model provider can actually execute. The maintainers
expect multiple compilers to exist — both inside agnt8x and outside —
and want any of them to be able to claim conformance.

## What a compile target is

A **compile target** is a (provider, model, mode) tuple identifying how
the agent will be executed. Examples:

- `anthropic.claude_opus_4_7` via the standard Messages API.
- `anthropic.claude_opus_4_7` via Anthropic Managed Agents (`/v1/agents`).
- `openai.gpt_4o` via the Chat Completions API.
- `openai.gpt_4o` via the OpenAI Assistants API.
- `google.gemini_2_5_pro` via Vertex AI Agent Builder.

The runtime identifier in the manifest is the (provider, model) part.
The mode is a property of the compiler, not the manifest. A single
manifest may be compiled in two different modes for the same runtime
identifier and produce two distinct artefacts.

## Required output

A conforming compiler **MUST** emit, at minimum, two files:

1. The **runnable artefact** in whatever format the target runtime
   expects. For Anthropic this is typically a JSON document with a
   system prompt, a tool list, and an MCP server registration. For
   OpenAI Assistants this is an Assistant object. For Vertex Agent
   Builder this is an Agent resource manifest.

2. A **compile report** named `compile_report.json` with the following
   fields:

   | Field                    | Type     | Description                                              |
   | ------------------------ | -------- | -------------------------------------------------------- |
   | `target`                 | string   | The runtime identifier compiled for.                     |
   | `mode`                   | string   | Provider-specific mode (e.g., `"messages"`, `"assistants"`). |
   | `model_selected`         | string   | The provider-side model string actually used.            |
   | `skills_mapped`          | array    | An entry per skill describing how it was realised.       |
   | `connectors_registered`  | array    | Required and optional connectors registered.            |
   | `degradations`           | array    | Non-fatal issues. Empty if none.                         |
   | `manifest_hash`          | string   | SHA-256 hex digest of the input manifest.                |
   | `spec_version`           | string   | The manifest version the compiler validated against.     |
   | `compiler`               | object   | `{name, version}` of the compiler itself.                |

A `skills_mapped[]` entry looks like:

```json
{
  "skill_id": "extract_comparables",
  "realisation": "subagent",
  "target_identifier": "comparables_finder_prompt",
  "notes": "Realised as a discrete subagent invocation."
}
```

The permitted values for `realisation` in v0.1 are `"prompt_section"`,
`"tool_definition"`, `"subagent"`, `"native_skill"`. A compiler that
needs another value should document it under `notes` and submit a PR
adding it to the reserved list.

A `degradations[]` entry looks like:

```json
{
  "kind": "soft_dependency",
  "reference": "agent.dependencies[0]",
  "feature": "code_interpreter",
  "detail": "Target runtime supplies a code_interpreter feature with reduced package availability. Agent has been compiled but may behave differently in tasks requiring numpy."
}
```

The reserved `kind` values in v0.1 are `"soft_dependency"`,
`"degraded_runtime"`, `"optional_connector_skipped"`, and
`"policy_unenforceable"`. Each should be self-descriptive given the
spec sections it references.

## Required behaviour

In addition to emitting the artefacts above, a conforming compiler
**MUST**:

1. **Validate first.** Parse the manifest, run it through the JSON
   Schema at the declared `spec_url`, and fail loudly on validation
   error. Compilation never proceeds against an invalid manifest.
2. **Refuse on hard mismatches.** Refuse to compile if the target
   runtime is in `runtime.unsupported`, if it is matched by `"*"` and
   not present elsewhere, if it does not supply a `hard`-severity
   dependency, or if the manifest declares `fine_tuned_on` for a
   different provider. See §8.3 and §4 of the spec for the exhaustive
   list.
3. **Honour required connectors.** Every entry in
   `connectors.required` must be registered in the compiled artefact.
   If the target runtime cannot register the connector type
   (e.g., a runtime that does not yet support MCP), compilation must
   fail with a clear error rather than silently dropping the
   connector.
4. **Emit a manifest hash.** The hash exists so that an audit trail
   can prove which manifest produced which artefact. The canonical
   form for hashing is the literal bytes of the manifest file as it
   was read — no canonicalisation, no whitespace stripping. SHA-256.
5. **Report degradations, don't hide them.** If a `soft`-severity
   dependency cannot be satisfied, emit a degradation notice in the
   compile report. The compilation may still succeed.

## Permitted but optional behaviour

A compiler **MAY**:

- **Optimise the artefact.** Merge two prompt sections that share a
  context, inline a sub-agent that is only called once, hoist a
  reused fragment. These are quality-of-implementation choices.
- **Substitute optional connectors.** If `connectors.optional`
  references an MCP server the target runtime does not support, the
  compiler may either skip it (with a degradation notice of kind
  `"optional_connector_skipped"`) or attempt a substitution.
- **Emit warnings for unrecognised fields.** A manifest with an
  unrecognised `x-` extension is valid; the compiler may note it in
  the compile report but must not refuse compilation on its account.
- **Cache compiled artefacts.** The manifest hash is suitable for use
  as a cache key. A compiler that returns a cached artefact for the
  same (manifest, target, compiler version) tuple is conforming.

## Not permitted

A compiler **MUST NOT**:

- **Compile in the face of a hard refusal.** §8.3 enumerates the four
  hard refusal conditions. A compiler that bypasses them is not
  conforming.
- **Silently change a skill's semantics.** If a target runtime cannot
  represent a skill faithfully — for example, a runtime that does not
  support tool calls is being asked to compile an agent whose skills
  depend on tool calls — compilation fails. The compiler does not
  substitute a degraded skill silently.
- **Emit a runnable artefact without a compile report.** The compile
  report is part of the conforming output.
- **Claim conformance with overrides.** A compiler may offer a
  `--force` flag that bypasses hard refusals. When run with such a
  flag, the compiler is **not** producing a conforming output and the
  compile report must say so explicitly (e.g.,
  `"conformance": "non_conforming_forced"`).

## Mode selection

A compiler that supports multiple modes for the same target (for
example, `anthropic.claude_opus_4_7` via both Messages and Managed
Agents) must let the caller choose which mode to compile against. The
spec does not normatively define the syntax for mode selection; the
recommended convention is a `mode` parameter alongside `target`:

```
POST /api/v1/eam/compile?target=anthropic.claude_opus_4_7&mode=messages
```

If no mode is specified, the compiler may select a default but must
record it in the compile report.

## Conformance testing

The maintainers do not currently publish a conformance test suite. A
compiler that:

- validates a known-good manifest without error,
- refuses a known-bad manifest with a structured error,
- produces a compile report containing all required fields, and
- correctly refuses each of the four §8.3 conditions

is presumed conforming. A more rigorous test suite will be published
once the reference compilers have stabilised.

## The reference compiler

The agnt8x reference compiler for Claude is in beta at the time of
v0.1 publication. It is MIT-licensed and developed in a separate
repository so that the spec does not become entangled with the
implementation. It is **a** reference, not **the** reference; other
compilers are explicitly welcome.

If you build a compiler, the maintainers would like to hear about it
in the [discussions tab](../../../discussions). Conformance reports
and bug findings against the spec are particularly welcome.
