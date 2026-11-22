import { type FC } from 'react';
import './filter-dropdown.scss';
import {
  type FilterItem,
  FilterItemType,
  type FilterItemValue,
} from '../../models/filter';
import { Button } from '@mui/material';
import { type FilterKey } from '@bsab/api/request/request';

interface FilterDropdownProps {
  onChangeGroup: (group: FilterKey | null, isNegative?: boolean) => void;
  items: FilterItem[];
  focusGroup: string | null;
  group: string | null;

  onChangeValue: (value: string | null, isNegative?: boolean) => void;
  values: FilterItemValue[] | null;
  focusValue: string | null;
  value: string | null;
}

interface listItemsProps<T> {
  onChange: (value: T, isNegative?: boolean) => void;
  items: FilterItemValue[] | FilterItem[];
  selected: string | null;
  withNegative?: boolean;
}

const ListItems = <T extends string | null>({
  items,
  selected,
  onChange,
  withNegative,
}: listItemsProps<T>) => {
  const hasNegative = (item: Partial<FilterItem>) =>
    withNegative || (item as FilterItem).type === FilterItemType.boolean;

  return (
    <div className="list">
      {items.map(({ key, name, ...item }) => (
        <div className="line" key={key}>
          <Button
            onClick={() => onChange(key as T)}
            classes={selected === key ? { root: '-active' } : {}}
          >
            {name}
            {hasNegative(item) && <span className="positive">+</span>}
          </Button>
          {hasNegative(item) && (
            <Button
              onClick={() => onChange(key as T, true)}
              classes={{ root: '-negative' }}
            >
              −
            </Button>
          )}
        </div>
      ))}
    </div>
  );
};

const FilterDropdown: FC<FilterDropdownProps> = (props) => {
  return (
    <div className="FilterDropdown">
      {!props.group && (
        <ListItems
          items={props.items}
          selected={props.focusGroup}
          onChange={props.onChangeGroup}
        />
      )}
      {!!props.group && (
        <>
          <Button onClick={() => props.onChangeGroup(null)}>Back</Button>

          {!!props.values?.length && (
            <ListItems
              items={props.values}
              selected={props.focusValue}
              onChange={props.onChangeValue}
              withNegative={true}
            />
          )}
        </>
      )}
    </div>
  );
};

export default FilterDropdown;
