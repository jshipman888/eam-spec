#!/usr/bin/env node
// validate.js — validate one or more EAM manifest files against the v0.1
// JSON Schema. Exits 0 on success, non-zero on any validation failure.
//
// Usage:
//   node tools/validate.js examples/*.yaml
//   node tools/validate.js path/to/manifest.eam.yaml
//
// The schema is resolved relative to the repository root, not the CWD,
// so the script can be run from anywhere within the repo.

'use strict';

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const Ajv2020 = require('ajv/dist/2020');
const addFormats = require('ajv-formats');

const REPO_ROOT = path.resolve(__dirname, '..');
const SCHEMA_PATH = path.join(REPO_ROOT, 'v0.1', 'schema.json');

function loadSchema() {
  if (!fs.existsSync(SCHEMA_PATH)) {
    console.error(`error: schema not found at ${SCHEMA_PATH}`);
    process.exit(2);
  }
  return JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf8'));
}

function loadYaml(filepath) {
  const text = fs.readFileSync(filepath, 'utf8');
  return yaml.load(text, { filename: filepath });
}

function formatError(err) {
  const where = err.instancePath || '(root)';
  return `  ${where}  ${err.message}` +
    (err.params && Object.keys(err.params).length
      ? `  ${JSON.stringify(err.params)}`
      : '');
}

function main() {
  const files = process.argv.slice(2);
  if (files.length === 0) {
    console.error('usage: node tools/validate.js <file> [file ...]');
    process.exit(2);
  }

  const schema = loadSchema();
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  const validate = ajv.compile(schema);

  let failures = 0;
  for (const f of files) {
    let doc;
    try {
      doc = loadYaml(f);
    } catch (e) {
      failures += 1;
      console.log(`FAIL  ${f}  — YAML parse error`);
      console.log(`  ${e.message}`);
      continue;
    }

    const ok = validate(doc);
    if (ok) {
      console.log(`PASS  ${f}`);
    } else {
      failures += 1;
      console.log(`FAIL  ${f}`);
      for (const err of validate.errors || []) {
        console.log(formatError(err));
      }
    }
  }

  console.log('');
  console.log(`${files.length} file(s) checked, ${failures} failure(s)`);
  process.exit(failures === 0 ? 0 : 1);
}

main();
