# Conventions

Engineering rules for code in `apps/` and `libs/`. Style rules are in [Styles](styles.md).

Rules marked **(ESLint)** are enforced by `eslint.config.mjs`. Rules marked **(format)** are also applied by `npm run format`.

## Functions

- Write an explicit return type for each function and method.
- Add a short JSDoc comment to every module-level function declaration. This includes helpers that are not exported.
- Put a blank line before a function declaration. When the function has a JSDoc comment, put the blank line before the comment. **(format)**
- Put a blank line before `if` and `return` statements when another statement precedes them in the same block. **(format)**
- Put a blank line after a complete `if` statement when another statement follows it in the same block. **(format)**
- Do not put a blank line at the start of a block.
- Do not put a blank line between an `if` without braces and its body.

## Constants and declarations

- Keep large static lookup tables, configuration objects and arrays at module scope when they do not use function arguments or local state.
- Separate top-level `const`, `enum`, `type` and `interface` declarations with blank lines.
- Document interfaces.
- Use a module-level lookup map to select a value by a fixed key.
- Use explicit `if` statements for ordered conditions and for predicates that do not fit a lookup map.
- Do not use nested ternary operators. **(ESLint, format)**

## Types and models

- Prefer interfaces for named object shapes. Declare interfaces in model files.
- Use primitive types (`string`, `number`) for individual IDs, timestamps, versions and cursors. Do not use branded types or aliases for them.
- Prefer string enums to derived `as const` value sets. Use `Object.values(EnumName)`. Keep the serialized values.
- Put shared model declarations in a `models/` directory. Shared models are enums, model constants, interfaces and types that more than one module uses.
- Put a model that only one component uses in the folder of that component. Prefix the file name with `model-`, for example `model-library-browser.ts`.
- Keep models that the documented public contract requires.

## React components

- Put each React component in its own folder. Name the folder and the source file for the component, for example `library-browser/library-browser.tsx`.
- Do not declare a React component in an `index.ts` or `index.tsx` file. Use index files only to re-export modules.

## Imports

- Import other projects through the path aliases in `tsconfig.base.json`, for example `@bsab/shared/*`. Do not use relative paths into `libs/` or `apps/`. **(ESLint)**
- Remove unused imports, declarations and components that no application or test uses. **(ESLint: warning)**

## Tests

Write only tests that are helpful and necessary.

- Add a test only for logic that can break: branches, edge cases, data transformations or security checks.
- Add a test for a bug fix when the bug can come back.
- Do not test configuration loading, environment variables, framework wiring, constants, simple getters or code without logic.
- Do not add a test only to increase coverage or to show that the code runs.
- Do not write tests that copy the implementation or test third-party internals.
- Keep each test small. Do not add a test that checks the same behavior as another test.
- When you are not sure that a test is necessary, do not add it. Ask the owner.
