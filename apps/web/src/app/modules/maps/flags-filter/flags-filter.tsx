import { type FC } from 'react';
import styles from './flags-filter.module.scss';
import { type SearchValue } from '@bsab/ui-kit/filter';
import { getFilterValue, setFilterValue } from '../../../helpers/filter-values';
import { type FlagFilter } from '../../../models/filter';

interface FlagsFilterProps {
  flags: FlagFilter[];
  values: SearchValue[];
  onChange: (values: SearchValue[]) => void;
}

const ANY_OPTION = { name: 'Any', value: '' };

const YES_OPTION = { name: 'Yes', value: 'true' };

const NO_OPTION = { name: 'No', value: 'false' };

/**
 * Changes the filters that have only the values "yes" and "no".
 */
const FlagsFilter: FC<FlagsFilterProps> = ({ flags, values, onChange }) => (
  <div className={styles.flagsFilter}>
    {flags.map((flag) => {
      const current = getFilterValue(values, flag.key) ?? '';
      const options = flag.hasNo
        ? [ANY_OPTION, YES_OPTION, NO_OPTION]
        : [ANY_OPTION, YES_OPTION];

      return (
        <div
          key={flag.key}
          className={styles.flag}
          role="group"
          aria-label={flag.name}
        >
          <span className={styles.name}>{flag.name}</span>
          <div className={styles.options}>
            {options.map((option) => (
              <button
                key={option.name}
                className={styles.option}
                type="button"
                aria-pressed={current === option.value}
                onClick={() =>
                  onChange(setFilterValue(values, flag.key, option.value))
                }
              >
                {option.name}
              </button>
            ))}
          </div>
        </div>
      );
    })}
  </div>
);

export default FlagsFilter;
