import styles from './map-card-skeleton.module.scss';

/**
 * Takes the place of a map card while the maps load.
 */
export function MapCardSkeleton() {
  return (
    <div className={styles.skeleton} aria-hidden="true">
      <div className={styles.cover} />
      <div className={styles.info}>
        <div className={styles.title} />
        <div className={styles.artist} />
        <div className={styles.meta}>
          <div className={styles.metaItem} />
          <div className={styles.metaItem} />
          <div className={styles.metaItem} />
        </div>
      </div>
    </div>
  );
}

export default MapCardSkeleton;
