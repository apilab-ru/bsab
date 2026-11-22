# Contributing

## Workflow

1. Update the affected spec before you change the implementation.
2. Follow [Conventions](conventions.md) and [Styles](styles.md).

### Change size

- A bug fix, a refactor or a new test that keeps the documented behavior does not need a spec update or a checklist entry.
- Update the spec first when a change adds or changes behavior, a public API, a shared model or a database schema.
- Update the spec first when a change touches three or more files and changes behavior.

### Plan step workflow

Use these steps for any agent or person who delivers a step of the [implementation plan](../specs/implementation-plan.md).

1. Read the step in the plan. Read the specs, code and tests that its context lists. Search other code only when the list is not sufficient.
2. Find conflicts between the specs and the open decisions. Ask the owner about each one. Do not resolve them silently.
3. Update the specs. Then implement the open items of the step.
4. Run the checks in [Local checks](#local-checks) that apply to the changed code.
5. Mark the done items in the plan. Record the status and the actual results in the checklist.
6. Update the context of the step when the specs, code or tests that it needs change.

## Code rules

[Conventions](conventions.md) owns the code rules. [Styles](styles.md) owns the style rules.

## Local checks

Run these checks before you finish a change:

| Command                          | Purpose                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------- |
| `npm run format:affected`        | Format the files that changed against `origin/master`, and uncommitted and untracked files. |
| `npm run lint`                   | Run all ESLint rules on the repository.                                                     |
| `npx nx affected --target=lint`  | Run ESLint only on the projects that the change affects.                                    |
| `npx nx affected --target=test`  | Run the tests of the projects that the change affects.                                      |
| `npx nx affected --target=build` | Build the projects that the change affects.                                                 |

## Formatting

| Command                         | Files                                                      | Writes changes |
| ------------------------------- | ---------------------------------------------------------- | -------------- |
| `npm run format`                | All files                                                  | Yes            |
| `npm run format:check`          | All files                                                  | No             |
| `npm run format:affected`       | Changed against the base branch, uncommitted and untracked | Yes            |
| `npm run format:affected:check` | Changed against the base branch, uncommitted and untracked | No             |
| `npm run format:staged`         | Staged                                                     | Yes            |

- The format commands run Prettier and then ESLint with `eslint.format.config.mjs`. That config applies only the formatting rules from [Conventions](conventions.md): statement spacing and the nested-ternary ban.
- Use `--base=<ref>` to change the base branch, for example `node tools/scripts/format.mjs --affected --base=master`.
- `.prettierignore` excludes build output, generated files, lockfiles and local environment files.
- Open: a Husky hook that runs `npm run format:staged` and a CI job that runs `npm run format:check` are not set up yet.

## Specification format

- Write specs in ASD-STE100: short sentences, one instruction in each sentence, active voice. Do not use slash lists such as "edit/delete".
- Give each file one responsibility. Link to shared rules. Do not repeat them.
- Start each feature spec with Purpose, then Requirements, then Verification. Use short headings.
- Write short, testable rules. Requirements are mandatory unless marked optional.
- Keep requirement IDs. Update links when headings move.
- Use tables for mappings, limits and comparisons.
- Engineering rules go in [Conventions](conventions.md). Style rules go in [Styles](styles.md). Put technologies in `stack.md`, product behavior in `functionality.md` and provider differences in integration specs. Create these files when the first rule for them is written.
- `specs/` holds all normative rules, including protocol and design decisions.
- Do not keep dated investigation logs in specs. Keep only the resulting rule. Record evidence in the checklist.
- Label assumptions and open decisions. Do not resolve conflicts silently. Fixtures do not prove live provider availability.
