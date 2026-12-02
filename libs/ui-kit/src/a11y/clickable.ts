import type { KeyboardEvent, SyntheticEvent } from 'react';

const ACTIVATION_KEYS = ['Enter', ' '];

/**
 * Makes a non-interactive element act as a button: it can get focus and Enter or Space runs the click handler.
 */
export function clickable<T extends Element = HTMLElement>(
   handler: (event: SyntheticEvent<T>) => void
) {
   return {
      role: 'button',
      tabIndex: 0,
      onClick: handler,
      onKeyDown: (event: KeyboardEvent<T>) => {
         if (
            event.target !== event.currentTarget ||
            !ACTIVATION_KEYS.includes(event.key)
         )
            return;

         event.preventDefault();
         handler(event);
      },
   };
}
