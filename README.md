# EAM — EightX Agent Manifest

**A declarative, runtime-neutral specification for defining AI agents.**

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![Spec Version](https://img.shields.io/badge/spec-v0.1-green.svg)](v0.1/)
[![Status: Draft](https://img.shields.io/badge/status-draft-orange.svg)](#status)

---

## What this is

An **EightX Agent Manifest** (EAM) is a YAML document that describes what
an AI agent *is* — its identity, capabilities, skills, connectors,
sub-agents, runtime compatibility, and operating policies — independently
of which model provider executes it.

The same manifest can compile to a Claude system prompt + MCP server
config, an OpenAI Assistants definition, or a Google Vertex Agent —
provided the agent declares each as a supported runtime. Where capabilities
do not survive a runtime change, the manifest declares this explicitly
rather than promising portability it cannot deliver.

EAM is to *agent definition* what [MCP][mcp] is to *tool-calling* and
[A2A][a2a] is to *agent-to-agent messaging*: a small, declarative
contract that lets independently built systems interoperate without
prior coordination.

[mcp]: https://modelcontextprotocol.io
[a2a]: https://github.com/agent2agent-protocol

## Why it exists

Every major AI lab now offers a way to define an agent — Anthropic's
Managed Agents, OpenAI Assistants, Google Vertex Agents, Microsoft
Copilot Studio, Salesforce Agentforce. Each is a closed format. An agent
authored against one platform is not portable to another; even reading
its definition often requires that platform's tooling.

This creates two costs that the industry has not yet priced:

1. **Builders lose leverage.** A skilled agent author rebuilds the same
   definition repeatedly to be present on multiple platforms.
2. **Employers lose optionality.** A working agent on one platform
   cannot be re-pointed at another without manual re-implementation,
   even when the underlying logic is identical.

EAM addresses both costs by separating *what an agent is* from *which
runtime executes it*. The manifest is the source of truth. Compilers
produce the runnable artefacts.

The spec is deliberately conservative about portability. Section 4 of
the v0.1 specification enumerates exactly which provider-specific
features do not survive a runtime migration — and requires manifests
that depend on them to say so out loud.

## A minimal example

```yaml
manifest_version: "0.1"

agent:
  id: "research_assistant_v1"
  name: "Research Assistant"
  description: "Drafts literature reviews from a topic brief."
  category: "knowledge_work"

skills:
  - id: "summarise_papers"
    spec: "skills/summarise_papers.md"
    inputs: ["paper_urls"]
    outputs: ["summary_md"]

runtime:
  preferred: "anthropic.claude_sonnet_4_6"
  supported:
    - "anthropic.claude_sonnet_4_6"
    - "openai.gpt_4o"
  degraded:
    - "anthropic.claude_haiku_4_5"
```

Three more complete examples are in [`examples/`](examples/):

- [`minimal.eam.yaml`](examples/minimal.eam.yaml) — the smallest valid manifest.
- [`pitch_book.eam.yaml`](examples/pitch_book.eam.yaml) — a financial-services
  agent with multiple skills, sub-agents, MCP connectors, and a non-trivial
  policy block.
- [`cassie.eam.yaml`](examples/cassie.eam.yaml) — a manifest for an agent
  running today in production, illustrating the `agent.dependencies[]`
  block for provider-specific feature lock-in.

## What's in this repository

```
.
├── LICENSE                       Apache License 2.0
├── NOTICE                        Attribution notices (Apache 2.0 convention)
├── README.md                     This file
├── CONTRIBUTING.md               How to propose changes
├── CODE_OF_CONDUCT.md            Contributor Covenant 2.1
├── CHANGELOG.md                  Version history
├── v0.1/
│   ├── SPEC.md                   The normative specification
│   └── schema.json               JSON Schema for v0.1 manifests
├── examples/
│   ├── minimal.eam.yaml
│   ├── pitch_book.eam.yaml
│   └── cassie.eam.yaml
├── docs/
│   ├── design-principles.md      Why the spec is shaped this way
│   ├── portability.md            What survives a runtime change
│   └── compile-targets.md        What a compliant compiler must emit
├── tools/
│   ├── validate.js               Local + CI manifest validator
│   ├── package.json              Validator dependencies
│   └── README.md                 How to run validation locally
└── .github/workflows/
    └── validate.yml              CI: validates examples against the schema
```

## Status

**v0.1 — Draft.** The specification is published in good faith as a
starting point for discussion. The schema and reference examples are
expected to evolve. Backwards-incompatible changes will only be made
during the v0.x series; v1.0 will commit to stability semantics.

The maintainers welcome feedback, particularly on:

- The `runtime` compatibility model (preferred / supported / degraded /
  unsupported) and whether the four-band model captures the cases
  practitioners actually encounter.
- The `agent.dependencies[]` enumeration of provider-specific features
  (see [`docs/portability.md`](docs/portability.md)). The intent is to
  list the genuinely non-portable features — not to pad the list.
- The `policies` block. It currently encodes a small set of common
  needs (data residency, PII handling, an alignment floor, human review
  requirements). What's missing from real-world deployments?

Open an [issue](../../issues) or a [pull request](../../pulls). See
[CONTRIBUTING.md](CONTRIBUTING.md) for the process.

## Relationship to other standards

EAM is intended to **consume** existing open protocols rather than
duplicate them. Specifically:

- **Connectors** are declared by reference to MCP servers
  (`{type: "mcp", name: "excel", version: ">=1.0"}`). EAM does not
  define a new tool-calling protocol.
- **Inter-agent communication** uses A2A Agent Cards. An EAM-defined
  agent that publishes itself for discovery does so through A2A.
- **Observability** is expected to be emitted via OpenTelemetry. The
  spec does not require any particular collector.
- **API surfaces** referenced by skills should use OpenAPI 3.0.

Where future open standards emerge for memory portability, fine-tuning
manifests, or multi-agent orchestration, EAM is expected to consume
those by reference as well, rather than reinventing them.

## Reference implementations

The EAM specification itself is Apache 2.0. Reference validators and
compilers maintained by EightX Labs Ltd are MIT-licensed and live in
separate repositories. This separation is intentional: any party may
build a competing validator or compiler under any license, and the
specification belongs to no one implementation.

A public validator endpoint is hosted at
`https://api.eightx.app/api/v1/eam/validate`. It performs JSON Schema
validation against the v0.1 schema and returns structured errors. The
endpoint requires no authentication. A reference compile-to-Claude
endpoint at `https://api.eightx.app/api/v1/eam/compile?target=claude`
is in beta. OpenAI and Google compile targets are on the roadmap; they
return `501 Not Implemented` with a roadmap link in v0.1.

## Governance

EAM v0.1 is published and maintained by EightX Labs Ltd. The
specification is released under Apache 2.0, which grants users a
perpetual, worldwide, irrevocable patent license to use the spec — see
[LICENSE](LICENSE) for full terms.

The maintainers' stated intention is to seek formal standards-body
governance once the specification has stabilised and acquired sufficient
implementer interest. The most likely venue is the Linux Foundation's
[Agentic AI Foundation (AAIF)][aaif], which already hosts MCP and A2A.
No commitment from any standards body is implied at this time.

[aaif]: https://www.linuxfoundation.org/projects

## Trademarks

"EightX" and "agnt8x" are trademarks of EightX Labs Ltd. The names may
be used to refer to this specification and to compliant implementations,
in accordance with the trademark policy in
[NOTICE](NOTICE).

The specification name "EAM" and the term "EightX Agent Manifest" may
be used freely to describe documents conforming to this specification.

## License

Copyright 2026 EightX Labs Ltd.

Licensed under the Apache License, Version 2.0. You may obtain a copy
of the License at <http://www.apache.org/licenses/LICENSE-2.0>.

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an **"AS IS"** basis,
without warranties or conditions of any kind, either express or implied.
See [LICENSE](LICENSE) for the full text.
