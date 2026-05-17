# tools/

Validation tooling for the EAM specification. These scripts are
maintenance aids — they are not part of the normative specification
and are not published as packages.

## validate.js

A command-line validator that checks one or more YAML manifest files
against `v0.1/schema.json`.

### Quick start

```bash
cd tools
npm install
npm run validate
```

The `validate` script checks the three reference examples shipped in
this repository. To validate an arbitrary file:

```bash
node tools/validate.js path/to/manifest.eam.yaml
```

The exit code is `0` on success, `1` on any validation failure, and
`2` on a usage error.

### What it does

1. Loads `v0.1/schema.json` from the repository root (resolved
   relative to the script, not the working directory).
2. Compiles the schema with [Ajv][ajv] (JSON Schema Draft 2020-12).
3. Parses each input file as YAML using [js-yaml][jsy].
4. Reports each file as `PASS` or `FAIL`, with structured error
   output for any failures.

The validator does not enforce the soft-warning behaviours described
in §4.1.1 of the spec (unrecognised feature identifiers in
`agent.dependencies[]`). Those are the responsibility of a richer
linter; the schema alone treats unrecognised feature strings as
syntactically valid.

[ajv]: https://ajv.js.org
[jsy]: https://github.com/nodeca/js-yaml

## CI

The GitHub Actions workflow at `.github/workflows/validate.yml`
invokes this validator on every push and pull request. A PR that
breaks any example will fail the workflow.

## License

These tools are released under the same Apache 2.0 license as the
rest of the repository.
