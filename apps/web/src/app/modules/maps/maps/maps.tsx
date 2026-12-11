import styles from './maps.module.scss';
import Header from '../../layout/header/header';
import MapsPage from '../maps-page/maps-page';
import { useDispatch, useSelector } from 'react-redux';
import { type FilterState, filterSet } from '../../../store/filter/store';

import OrderControl from '../order-control/order-control';
import FilterButtons from '../filter-buttons/filter-buttons';
import FilterChips from '../filter-chips/filter-chips';
import SearchBox from '../search-box/search-box';
import { useFilterDraft } from './use-filter-draft';
import { type RootState } from '../../../store/store';
import { type UserState } from '../../../store/user/store';
import { resetShowed } from '../../../store/maps/store';
import {
  getFilterValue,
  includeTag,
  setFilterValue,
} from '../../../helpers/filter-values';
import { useIsMobile } from '../../../helpers/use-is-mobile';
import { FilterKey } from '@bsab/api/request/request';

export function Maps() {
  const dispatch = useDispatch();
  const isMobile = useIsMobile();
  const {
    values: appliedValues,
    orderField,
    orderDirection,
  } = useSelector<RootState, FilterState>((state) => state.filter);
  const { user } = useSelector<RootState, UserState>((state) => state.user);

  const { values, apply, applyLater } = useFilterDraft(
    appliedValues,
    (values) => {
      dispatch(resetShowed());
      dispatch(filterSet({ values }));
    }
  );
  const searchValues = values.filter((item) => item.key === FilterKey.search);
  const chipValues = values.filter((item) => item.key !== FilterKey.search);

  const orderControl = (
    <OrderControl
      className={styles.orderControl}
      orderField={orderField}
      orderDirection={orderDirection}
      orderFieldChange={(orderField) => dispatch(filterSet({ orderField }))}
      orderDirectionChange={(orderDirection) =>
        dispatch(filterSet({ orderDirection }))
      }
    />
  );

  return (
    <>
      <Header>
        <SearchBox
          search={getFilterValue(values, FilterKey.search) ?? ''}
          onSearch={(text) =>
            apply(setFilterValue(values, FilterKey.search, text))
          }
          onAddTag={(tagId) => apply(includeTag(values, tagId))}
        />
        {!isMobile && orderControl}
      </Header>
      <div className={styles.appContent}>
        <MapsPage
          orderControl={isMobile && orderControl}
          filterButtons={
            <FilterButtons
              values={values}
              hasUser={!!user}
              onChange={applyLater}
            />
          }
          filterChips={
            !!chipValues.length && (
              <FilterChips
                values={chipValues}
                onRemove={(value) =>
                  apply(values.filter((item) => item !== value))
                }
                onClear={() => apply(searchValues)}
              />
            )
          }
        />
      </div>
    </>
  );
}

export default Maps;
