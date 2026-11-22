# Styles

Rules for SCSS and CSS in all projects.

## Placement

- Keep component styles in a stylesheet next to the component. Name the stylesheet for the component, for example `library-browser/library-browser.scss` or `library-browser/library-browser.module.scss`.
- Import the stylesheet from its component.
- Do not put component styles in global stylesheets.
- Global stylesheets contain only resets, typography, design tokens, CSS variables and styles for the full application.
- Put styles that more than one component uses in a dedicated shared stylesheet. Do not duplicate rules.
- Remove styles and style imports that nothing uses.
- Prefer locally scoped class names, for example CSS modules. Importing a regular CSS or SCSS file does not scope its styles.

## Selectors

- Prefer class selectors to element selectors. Add descriptive classes to elements. Do not style tags such as `h1`, `p` or `button`.
- Use element selectors only when classes are not practical, for example in global resets or for markup that the application does not control.
- Use attribute selectors for component state, for example `[aria-pressed='true']`, `[aria-current='page']`, `[aria-expanded='true']`, `[data-popup-open]` or `[data-state]`. Do not add state classes that duplicate these attributes.

## Layout of a stylesheet

- Keep mobile and other responsive overrides inside the selector block that they change, next to its base declarations. Do not collect them in a media-query section at the end of the file.
- Separate style groups with a blank line: between selector blocks, before nested selectors and media queries, and after a nested block when another group follows.

```scss
.brand {
  display: flex;
  align-items: center;
  gap: 26px;
  margin-bottom: 40px;

  @media (max-width: 600px) {
    gap: 18px;
    margin-bottom: 30px;
  }

  &-title {
    margin: 0 0 3px;
    font-size: 36px;
    line-height: 1.2;
    letter-spacing: -1px;

    @media (max-width: 600px) {
      font-size: 30px;
    }
  }

  &-description {
    margin: 0;
    color: #818896;
    font-size: 20px;

    @media (max-width: 600px) {
      font-size: 17px;
    }
  }
}
```

## Refactoring

- Move component rules from global stylesheets into the stylesheet of the component.
- Keep the appearance, the responsive behavior and the functionality.
- Keep CSS specificity, cascade order and style precedence when you move rules.
