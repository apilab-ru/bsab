import { type ElementType, type FC } from 'react';
import styles from './filter-chips.module.scss';
import CloseIcon from '@mui/icons-material/Close';
import FilterListIcon from '@mui/icons-material/FilterList';
import LocalOfferIcon from '@mui/icons-material/LocalOfferOutlined';
import { FilterKey } from '@bsab/api/request/request';
import { type SearchValue } from '@bsab/ui-kit/filter';
import {
  FLAG_FILTERS,
  RANGE_FILTERS,
  SORTED_TAGS,
} from '../../../models/filter';

interface FilterChipsProps {
  /** The active filters without the text search. */
  values: SearchValue[];
  onRemove: (value: SearchValue) => void;
  onClear: () => void;
}

/** The content of an active filter. */
interface ChipView {
  icon: ElementType;
  name?: string;
  value: string;
  isNegative: boolean;
}

/**
 * Describes an active filter for the user.
 */
function getChipView({ key, value, not }: SearchValue): ChipView {
  if (key === FilterKey.tags) {
    const name = SORTED_TAGS.find((tag) => tag.id === +value)?.name ?? value;

    return {
      icon: LocalOfferIcon,
      value: not ? `not ${name}` : name,
      isNegative: !!not,
    };
  }

  const range = RANGE_FILTERS.find(
    ({ from, to }) => key === from || key === to
  );

  if (range) {
    const sign = key === range.from ? '≥' : '≤';

    return {
      icon: range.icon,
      name: range.name,
      value: `${sign} ${value}${range.suffix ?? ''}`,
      isNegative: false,
    };
  }

  const flag = FLAG_FILTERS.find((it) => it.key === key);
  const name = flag?.name ?? key;
  const isNegative = value === 'false' && !!flag?.hasNo;

  return {
    icon: FilterListIcon,
    value: isNegative ? `not ${name}` : name,
    isNegative,
  };
}

/**
 * Shows the active filters. Each filter has a button that removes it.
 */
const FilterChips: FC<FilterChipsProps> = ({ values, onRemove, onClear }) => (
  <div className={styles.chips}>
    {values.map((item) => {
      const { icon: Icon, name, value, isNegative } = getChipView(item);
      const label = [name, value].filter(Boolean).join(' ');

      return (
        <span
          key={`${item.key}-${item.value}`}
          className={styles.chip}
          data-negative={isNegative}
        >
          <Icon className={styles.icon} />
          <span>
            {name && `${name} `}
            <b>{value}</b>
          </span>
          <button
            className={styles.remove}
            type="button"
            aria-label={`Remove filter: ${label}`}
            onClick={() => onRemove(item)}
          >
            <CloseIcon fontSize="inherit" />
          </button>
        </span>
      );
    })}

    <button className={styles.clear} type="button" onClick={onClear}>
      Clear all
    </button>
  </div>
);

export default FilterChips;
