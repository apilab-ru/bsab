import styles from './maps.module.scss';
import Header from '../../layout/header/header';
import MapsPage from '../maps-page/maps-page';
import { useDispatch, useSelector } from 'react-redux';
import {
  add,
  type FilterState,
  remove,
  filterSet,
} from '../../../store/filter/store';

import OrderControl from '../order-control/order-control';
import { type RootState } from '../../../store/store';
import { type UserState } from '../../../store/user/store';
import { resetShowed } from '../../../store/maps/store';
import { type AnyAction } from '@reduxjs/toolkit';
import { Filter } from '@bsab/ui-kit/filter';
import { FILTER_ITEMS } from '../../../models/search';
import { useIsMobile } from '../../../helpers/use-is-mobile';

export function Maps() {
  const dispatch = useDispatch();
  const filterItems = FILTER_ITEMS;
  const isMobile = useIsMobile();
  const { values, orderField, orderDirection } = useSelector<
    RootState,
    FilterState
  >((state) => state.filter);
  const { user } = useSelector<RootState, UserState>((state) => state.user);

  function updateFilter(action: AnyAction) {
    dispatch(resetShowed());
    dispatch(action);
  }

  const orderControl = (
    <OrderControl
      orderField={orderField}
      orderDirection={orderDirection}
      orderFieldChange={(orderField) =>
        dispatch(filterSet({ orderField, offset: 0 }))
      }
      orderDirectionChange={(orderDirection) =>
        dispatch(filterSet({ orderDirection, offset: 0 }))
      }
    />
  );

  return (
    <>
      <Header>
        <Filter
          className={styles.filter}
          filterItems={filterItems}
          values={values}
          userExist={!!user}
          onDeleteValue={(index) => updateFilter(remove(index))}
          onAddValue={(value) => updateFilter(add(value))}
        />
        {!isMobile && orderControl}
      </Header>
      <div className={styles.appContent}>
        <MapsPage orderControl={isMobile && orderControl} />
      </div>
    </>
  );
}

export default Maps;
