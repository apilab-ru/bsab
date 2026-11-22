import styles from './progress-loader.module.scss';

export interface ProgressLoaderProps {
  className?: string;
}

export function ProgressLoader({ className }: ProgressLoaderProps) {
  return <div className={styles.loader + ' ' + className} />;
}

export default ProgressLoader;
