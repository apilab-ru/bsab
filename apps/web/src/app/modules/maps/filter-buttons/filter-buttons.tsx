import { type FC } from 'react';
import styles from './filter-buttons.module.scss';
import FilterListIcon from '@mui/icons-material/FilterList';
import LocalOfferIcon from '@mui/icons-material/LocalOfferOutlined';
import { FilterKey } from '@bsab/api/request/request';
import { type SearchValue } from '@bsab/ui-kit/filter';
import { FLAG_FILTERS, RANGE_FILTERS } from '../../../models/filter';
import FilterButton from '../filter-button/filter-button';
import FlagsFilter from '../flags-filter/flags-filter';
import RangeFilter from '../range-filter/range-filter';
import TagsFilter from '../tags-filter/tags-filter';

interface FilterButtonsProps {
  values: SearchValue[];
  hasUser: boolean;
  onChange: (values: SearchValue[]) => void;
}

/**
 * Shows a button for each group of filters.
 */
const FilterButtons: FC<FilterButtonsProps> = ({
  values,
  hasUser,
  onChange,
}) => {
  const flags = FLAG_FILTERS.filter((flag) => hasUser || !flag.userRequired);
  const countValues = (keys: (FilterKey | undefined)[]) =>
    values.filter((item) => keys.includes(item.key as FilterKey)).length;

  return (
    <div className={styles.buttons} role="group" aria-label="Filters">
      <FilterButton
        name="Tags"
        icon={LocalOfferIcon}
        count={countValues([FilterKey.tags])}
      >
        {() => <TagsFilter values={values} onChange={onChange} />}
      </FilterButton>

      {RANGE_FILTERS.map((group) => (
        <FilterButton
          key={group.name}
          name={group.name}
          icon={group.icon}
          count={countValues([group.from, group.to])}
        >
          {(close) => (
            <RangeFilter
              group={group}
              values={values}
              onChange={onChange}
              onSubmit={close}
            />
          )}
        </FilterButton>
      ))}

      <FilterButton
        name="More"
        icon={FilterListIcon}
        count={countValues(flags.map((flag) => flag.key))}
      >
        {() => (
          <FlagsFilter flags={flags} values={values} onChange={onChange} />
        )}
      </FilterButton>
    </div>
  );
};

export default FilterButtons;
