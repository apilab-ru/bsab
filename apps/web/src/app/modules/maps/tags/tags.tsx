import styles from './tags.module.scss';
import { useLayoutEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { type RootState } from '../../../store/store';
import { type FilterState } from '../../../store/filter/store';
import { FilterKey, type Tag } from '@bsab/api/request/request';
import { filterService } from '../../../services/filter.service';
import cloneDeep from 'lodash/cloneDeep';
import { TAGS } from '@bsab/ui-kit/filter/models/tags';
import HiddenTags from '../hidden-tags/hidden-tags';

export interface TagsProps {
  tags: number[];
  isSingleLine?: boolean;
  isShortLabel?: boolean;
}

const TAG_GAP = 6;
const MORE_WIDTH = 72;
const SHORT_MORE_WIDTH = 40;

/**
 * Counts the tags that fit on one line. Reserves space for the "more" label when some tags do not fit.
 */
function countFittingTags(
  widths: number[],
  available: number,
  labelWidth: number
): number {
  let used = 0;
  let fitWithLabel = 0;

  for (const [index, width] of widths.entries()) {
    used += width + (index ? TAG_GAP : 0);

    if (used > available) return fitWithLabel;

    if (used + TAG_GAP + labelWidth <= available) fitWithLabel = index + 1;
  }

  return widths.length;
}

export function Tags({
  tags,
  isSingleLine = false,
  isShortLabel = false,
}: TagsProps) {
  const filter = useSelector<RootState, FilterState>((state) => state.filter);
  const containerRef = useRef<HTMLDivElement>(null);
  const [fitCount, setFitCount] = useState(Infinity);

  const tagsMeta = tags
    .map((id) => TAGS.find((it) => it.id === id))
    .filter((it): it is Tag => !!it?.name);
  const visibleCount = isSingleLine ? fitCount : Infinity;
  const hiddenTags = tagsMeta.slice(visibleCount);

  useLayoutEffect(() => {
    const container = containerRef.current;

    if (!isSingleLine || !container) return;

    const labelWidth = isShortLabel ? SHORT_MORE_WIDTH : MORE_WIDTH;
    const update = () => {
      const links = Array.from(container.querySelectorAll('a'));
      const widths = links.map((link) => link.getBoundingClientRect().width);

      setFitCount(countFittingTags(widths, container.clientWidth, labelWidth));
    };
    const observer = new ResizeObserver(update);

    update();
    observer.observe(container);

    return () => observer.disconnect();
  }, [isSingleLine, isShortLabel, tags]);

  const getLink = (id: number) => {
    const state = cloneDeep(filter);
    state.values.push({ key: FilterKey.tags, value: id.toString() });

    return filterService.buildQuery(state);
  };

  const renderTag = (tag: Tag, isHidden = false) => (
    <a
      key={tag.id}
      className={styles.tag}
      data-hidden={isHidden}
      href={getLink(tag.id)}
      target="_blank"
      rel="noreferrer"
    >
      {tag.name}
    </a>
  );

  return (
    <div
      className={styles.tags}
      data-single-line={isSingleLine}
      ref={containerRef}
    >
      {tagsMeta.map((tag, index) => renderTag(tag, index >= visibleCount))}

      {!!hiddenTags.length && (
        <HiddenTags count={hiddenTags.length} isShortLabel={isShortLabel}>
          {hiddenTags.map((tag) => renderTag(tag))}
        </HiddenTags>
      )}
    </div>
  );
}

export default Tags;
