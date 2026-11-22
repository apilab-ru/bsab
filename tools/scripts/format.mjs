#!/usr/bin/env node
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const USAGE = `Usage: node tools/scripts/format.mjs [--all | --affected | --staged] [--check] [--base=<ref>]

  --all       Format all files in the repository (default).
  --affected  Format files changed against the base branch, plus uncommitted and untracked files.
  --staged    Format staged files only.
  --check     Report problems. Do not write changes.
  --base      Base ref for --affected. Default: origin/master, or master when origin/master is missing.`;

const ESLINT_EXTENSIONS = /\.(ts|tsx|js|jsx|mjs|cjs)$/;

const ESLINT_FORMAT_ARGS = [
  '--config',
  'eslint.format.config.mjs',
  '--no-warn-ignored',
];

/**
 * Reads command line flags into an options object.
 */
function parseArgs(argv) {
  const options = { mode: 'all', check: false, base: undefined };

  for (const arg of argv) {
    if (arg === '--all') options.mode = 'all';
    else if (arg === '--affected') options.mode = 'affected';
    else if (arg === '--staged') options.mode = 'staged';
    else if (arg === '--check') options.check = true;
    else if (arg.startsWith('--base='))
      options.base = arg.slice('--base='.length);
    else {
      console.error(USAGE);
      process.exit(arg === '--help' ? 0 : 1);
    }
  }

  return options;
}

/**
 * Runs git and returns the non-empty output lines.
 */
function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' })
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * Returns true when git can resolve the given ref.
 */
function refExists(ref) {
  return (
    spawnSync('git', ['rev-parse', '--verify', '--quiet', ref], {
      stdio: 'ignore',
    }).status === 0
  );
}

/**
 * Lists existing files changed against the base ref, including uncommitted and untracked files.
 */
function affectedFiles(base) {
  const baseRef =
    base ?? (refExists('origin/master') ? 'origin/master' : 'master');
  const changed = new Set([
    ...git(['diff', '--name-only', '--diff-filter=ACMR', `${baseRef}...HEAD`]),
    ...git(['diff', '--name-only', '--diff-filter=ACMR', 'HEAD']),
    ...git(['ls-files', '--others', '--exclude-standard']),
  ]);

  return [...changed].filter((file) => existsSync(file));
}

/**
 * Lists staged files that still exist in the working tree.
 */
function stagedFiles() {
  return git(['diff', '--name-only', '--cached', '--diff-filter=ACMR']).filter(
    (file) => existsSync(file)
  );
}

/**
 * Runs a binary from node_modules and returns true when it exits with code 0.
 */
function run(bin, args) {
  const result = spawnSync('npx', ['--no-install', bin, ...args], {
    stdio: 'inherit',
  });

  return result.status === 0;
}

const options = parseArgs(process.argv.slice(2));
let files = ['.'];

if (options.mode === 'affected') files = affectedFiles(options.base);

if (options.mode === 'staged') files = stagedFiles();

if (files.length === 0) {
  console.log('No files to format.');
  process.exit(0);
}

const eslintFiles =
  options.mode === 'all'
    ? ['.']
    : files.filter((file) => ESLINT_EXTENSIONS.test(file));

const prettierArgs = [
  options.check ? '--check' : '--write',
  '--ignore-unknown',
  ...files,
];
const eslintArgs = [
  ...ESLINT_FORMAT_ARGS,
  ...(options.check ? [] : ['--fix']),
  ...eslintFiles,
];

// ESLint runs after Prettier so that statement spacing wins on the same lines.
let ok = run('prettier', prettierArgs);

if (eslintFiles.length > 0) ok = run('eslint', eslintArgs) && ok;

process.exit(ok ? 0 : 1);
