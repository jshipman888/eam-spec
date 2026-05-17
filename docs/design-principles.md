# Design principles

This document records the design principles that shaped EAM v0.1. They
are not normative; they exist to explain the reasoning behind the
specification and to inform future revisions.

When in doubt, the principles below take precedence over any one
field's design. A field that violates them is more likely to be the
mistake than the principles are.

## 1. Declarative, not procedural

An EAM document describes what an agent **is**, not how to **run** it.
The manifest enumerates capabilities, dependencies, and constraints;
compilers translate that into a runnable artefact for a particular
runtime.

This principle has a few practical consequences:

- The manifest contains no executable code. Skills reference prompt
  files; sub-agents reference prompt files; connectors reference
  external servers. The manifest is data.
- Two compilers may produce different runnable artefacts from the same
  manifest. That is not a bug.
- A field that requires a particular runtime to be present in order to
  be meaningful does not belong in the manifest. It belongs in the
  compiler.

## 2. Honest about portability

The manifest must not promise portability it cannot deliver. Section 4
of the spec enumerates exactly which capabilities do not survive a
runtime change and requires that the manifest declare any dependency
on them.

The maintainers consider hidden lock-in to be the central failure mode
EAM exists to prevent. Authors should reach for `agent.dependencies[]`
the moment an agent depends on a provider-specific capability, not
after the procurement conversation goes wrong.

For the long-form treatment of which capabilities are portable and
which are not, see [`portability.md`](portability.md).

## 3. Passport-anchored, not standalone

EAM is published as a standalone specification — anyone may use it —
but the authoring environment from which it emerged (agnt8x) anchors
every manifest to a cryptographic identity called a Passport. The
Passport binds the manifest to a builder, a hire history, and an audit
trail.

The spec does not require a Passport. A manifest with no
`agent.builder.passport_id` is fully valid. But it does carry less
weight in environments that use Passports for trust, and the design of
EAM reflects an assumption that some form of external identity anchor
will usually be present.

## 4. Open from day one

The specification is Apache 2.0, including the patent grant. Reference
implementations are MIT. There are no proprietary extensions in the
normative schema; vendor-specific metadata must go under the `x-`
prefix.

This is a hard rule rather than a soft preference. The maintainers
will not accept a PR that adds a vendor-specific field to the normative
schema, even if the vendor is the maintainer.

## 5. Compatible with what exists

EAM does not invent a parallel ecosystem. It consumes existing open
standards by reference:

- **Connectors** are declared by reference to [MCP][mcp] servers.
- **Inter-agent communication** uses [A2A][a2a] peer references.
- **API surfaces** are expected to use OpenAPI 3.0.
- **Observability** is expected to be emitted via OpenTelemetry.

Where a future open standard emerges for memory portability,
fine-tuning manifests, or multi-agent orchestration, EAM is expected
to consume it by reference rather than reinvent it.

This principle has the consequence that the spec is deliberately
narrow. It does not specify a memory format; it does not specify an
orchestration grammar; it does not specify a billing protocol. Those
are out of scope for EAM and belong to the wider standards ecosystem.

[mcp]: https://modelcontextprotocol.io
[a2a]: https://github.com/agent2agent-protocol

## 6. Minimal grammar

The v0.1 spec defines eight top-level fields and roughly fifteen
nested concepts. This is deliberately small. Each new field carries an
ongoing cost: validator complexity, document length, implementer
training, the need for explanatory prose.

The maintainers will favour proposals that solve a real problem with
the smallest possible change. A new optional field with five sub-fields
is a larger change than it appears.

For comparison, the v0.1 spec is shorter than the OpenAPI 2.0 spec by
roughly an order of magnitude. This is not an accident.

## 7. Implementers, not authors, decide format extensions

A common temptation in spec design is to anticipate every possible
extension and provide a structured slot for it. EAM does the opposite:
it provides exactly one extension mechanism, the `x-` prefix, and
otherwise refuses to anticipate.

The expected pattern is:

1. An implementer encounters a real need that v0.1 cannot express.
2. They define an `x-` field, document it, and ship.
3. If the field accretes wider adoption, the maintainers consider
   promoting it to the normative spec in a later revision.

This is the same pattern that worked for OpenAPI extensions and for
HTTP headers. It is the opposite of upfront standardisation, and it
has consistently produced better outcomes.

## 8. Compatible with manual authorship

Every example in this repository is hand-written. The format is
intended to be authorable in a text editor by a person who has read
the spec once.

This rules out a few classes of design that an automated tool would
otherwise prefer:

- Required fields whose values are derived from other fields. (A human
  cannot easily keep them in sync.)
- JSON in YAML strings. (Hard to read; hard to validate; hard to diff.)
- Foreign-key references between sections without explicit identifiers.
  (Hard to follow; hard to maintain.)

Where a future revision needs to add machine-derived fields, they
should be expressed in a sidecar (e.g., a `compile_report.json`),
not in the manifest itself.

## 9. Schema is the contract; prose is the explanation

The JSON Schema at `v0.1/schema.json` is the authoritative test of
whether a manifest conforms to v0.1. The SPEC.md prose explains the
schema in human terms, but where the two disagree, the schema wins.

This rule simplifies the maintainers' job. A PR that changes the prose
without changing the schema is a clarification; a PR that changes the
schema is a behavioural change.

## 10. Versioning is honest

The version number on the spec reflects what the maintainers are
willing to commit to.

- **v0.x**: breaking changes are permitted between minor revisions.
  Implementers are warned that the format is not yet stable.
- **v1.x**: breaking changes are not permitted within a major.
  Implementers may build production systems against v1.x with
  confidence.

The version number is not used for marketing. v0.1 means "we have
shipped a working draft and are publishing it in good faith." It does
not mean "we are done." A later version of EAM will retain backwards
compatibility with v0.1 wherever it is technically possible to do so.
