import { type FC, type FormEvent } from 'react';
import styles from './range-filter.module.scss';
import { type FilterKey } from '@bsab/api/request/request';
import { type SearchValue } from '@bsab/ui-kit/filter';
import { getFilterValue, setFilterValue } from '../../../helpers/filter-values';
import { type RangeFilterGroup } from '../../../models/filter';

interface RangeFilterProps {
  group: RangeFilterGroup;
  values: SearchValue[];
  onChange: (values: SearchValue[]) => void;
  /** Runs when the user presses Enter. */
  onSubmit: () => void;
}

/**
 * Changes the lower limit and the upper limit of a filter.
 */
const RangeFilter: FC<RangeFilterProps> = ({
  group,
  values,
  onChange,
  onSubmit,
}) => {
  const { from, to, inputType, unit } = group;
  const otherValues = values.filter(
    (item) => item.key !== from && item.key !== to
  );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };

  const renderField = (label: string, key?: FilterKey) =>
    key && (
      <label className={styles.label}>
        {label}
        {unit && `, ${unit}`}
        <input
          className={styles.input}
          type={inputType}
          min={inputType === 'number' ? 0 : undefined}
          step="any"
          value={getFilterValue(values, key) ?? ''}
          onChange={(event) =>
            onChange(setFilterValue(values, key, event.target.value))
          }
        />
      </label>
    );

  return (
    <form className={styles.rangeFilter} noValidate onSubmit={submit}>
      <div className={styles.fields}>
        {renderField('From', from)}
        {renderField('To', to)}
      </div>

      <div className={styles.footer}>
        <button
          className={styles.clear}
          type="button"
          disabled={otherValues.length === values.length}
          onClick={() => onChange(otherValues)}
        >
          Clear
        </button>
        <button className={styles.submit} type="submit">
          Done
        </button>
      </div>
    </form>
  );
};

export default RangeFilter;
