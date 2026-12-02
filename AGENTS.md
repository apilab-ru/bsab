# Agent instructions

## Before a task

1. Analyze all requirements and identify ambiguities.
2. If clarification is needed, ask all questions in one batch.
3. Review the answers and clarify any remaining critical uncertainties.
4. When the requirements are clear, do the task.
5. Skip questions when the requirements are already clear. Use existing project conventions for minor details.

## Rules

Read the rules that apply to your change. Do not repeat them here.

| Rules                                                                | File                                           |
| -------------------------------------------------------------------- | ---------------------------------------------- |
| Spec index                                                           | [specs/index.md](specs/index.md)               |
| Workflow, change size, plan steps and spec format                    | [specs/contributing.md](specs/contributing.md) |
| Code: functions, declarations, models, components, imports and tests | [specs/conventions.md](specs/conventions.md)   |
| SCSS and CSS                                                         | [specs/styles.md](specs/styles.md)             |

Write specs in ASD-STE100.

## Checks

Before you finish a change, run:

```bash
npm run format:affected
npx nx affected --target=lint
npx nx affected --target=test
npx nx affected --target=build
```

See [Local checks](specs/contributing.md#local-checks) for all commands.
