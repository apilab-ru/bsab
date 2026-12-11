import { useEffect, useRef, useState } from 'react';
import isEqual from 'lodash/isEqual';
import { type SearchValue } from '@bsab/ui-kit/filter';

const APPLY_DELAY_MS = 500;

/** The filter values that the controls show, and the functions that change them. */
interface FilterDraft {
   values: SearchValue[];
   /** Applies the values immediately. */
   apply: (values: SearchValue[]) => void;
   /** Shows the values immediately and applies them after a pause. */
   applyLater: (values: SearchValue[]) => void;
}

/**
 * Keeps the filter changes that are not applied yet. Each applied change sends an expensive count request,
 * so quick changes are applied together.
 */
export function useFilterDraft(
   appliedValues: SearchValue[],
   onApply: (values: SearchValue[]) => void
): FilterDraft {
   const [draft, setDraft] = useState<SearchValue[] | null>(null);
   const timer = useRef<number>();

   // The page is closed, so do not apply the draft. It would change the URL of the next page.
   useEffect(() => () => window.clearTimeout(timer.current), []);

   const apply = (values: SearchValue[]) => {
      window.clearTimeout(timer.current);
      setDraft(null);

      if (!isEqual(values, appliedValues)) onApply(values);
   };

   const applyLater = (values: SearchValue[]) => {
      window.clearTimeout(timer.current);
      setDraft(values);
      timer.current = window.setTimeout(() => apply(values), APPLY_DELAY_MS);
   };

   return { values: draft ?? appliedValues, apply, applyLater };
}
