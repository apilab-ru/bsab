import { type FC, useLayoutEffect, useMemo, useRef, useState } from 'react';
import styles from './map-description.module.scss';
import { prepareDescription } from './description-html';

interface MapDescriptionProps {
  description: string;
  isCollapsible?: boolean;
}

/**
 * Shows a map description. A collapsible description shows the first lines until the user opens it.
 */
const MapDescription: FC<MapDescriptionProps> = ({
  description,
  isCollapsible = false,
}) => {
  const textRef = useRef<HTMLDivElement>(null);
  const [isExpanded, setExpanded] = useState(false);
  const [isOverflowing, setOverflowing] = useState(false);
  const isCollapsed = isCollapsible && !isExpanded;
  const html = useMemo(() => prepareDescription(description), [description]);

  useLayoutEffect(() => {
    const text = textRef.current;

    if (!isCollapsed || !text) return;

    const update = () => setOverflowing(text.scrollHeight > text.clientHeight);
    const observer = new ResizeObserver(update);

    update();
    observer.observe(text);

    return () => observer.disconnect();
  }, [isCollapsed, html]);

  return (
    <>
      <div
        className={styles.text}
        data-collapsed={isCollapsed}
        dangerouslySetInnerHTML={{ __html: html }}
        ref={textRef}
      />
      {isCollapsible && (isExpanded || isOverflowing) && (
        <button
          className={styles.toggle}
          type="button"
          aria-expanded={isExpanded}
          onClick={() => setExpanded(!isExpanded)}
        >
          {isExpanded ? 'Show less' : 'Show more'}
        </button>
      )}
    </>
  );
};

export default MapDescription;
