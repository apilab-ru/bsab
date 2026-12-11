import { type FC, useState } from 'react';
import styles from './tags-filter.module.scss';
import SearchIcon from '@mui/icons-material/Search';
import { FilterKey, type Tag } from '@bsab/api/request/request';
import { type SearchValue } from '@bsab/ui-kit/filter';
import {
  findTags,
  getTagState,
  toggleTag,
} from '../../../helpers/filter-values';
import { TAG_SECTIONS, TagFilterState } from '../../../models/filter';

interface TagsFilterProps {
  values: SearchValue[];
  onChange: (values: SearchValue[]) => void;
}

/**
 * Includes tags in the filter and excludes tags from it.
 */
const TagsFilter: FC<TagsFilterProps> = ({ values, onChange }) => {
  const [text, setText] = useState('');
  const otherValues = values.filter((item) => item.key !== FilterKey.tags);

  const sections = TAG_SECTIONS.map((section) => ({
    ...section,
    tags: text.trim() ? findTags(text, section.tags) : section.tags,
  })).filter((section) => section.tags.length);

  const renderTag = (tag: Tag) => {
    const state = getTagState(values, tag.id);

    return (
      <button
        key={tag.id}
        className={styles.tag}
        type="button"
        aria-pressed={state !== TagFilterState.none}
        data-state={state}
        onClick={() => onChange(toggleTag(values, tag.id))}
      >
        {state === TagFilterState.excluded && 'not '}
        {tag.name}
      </button>
    );
  };

  return (
    <div className={styles.tagsFilter}>
      <label className={styles.search}>
        <SearchIcon className={styles.searchIcon} />
        <input
          className={styles.searchInput}
          type="text"
          aria-label="Find a tag"
          placeholder="Find a tag"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>

      <p className={styles.hint}>
        Click to include · click again to exclude · third click clears
      </p>

      <div className={styles.sections}>
        {sections.map((section) => (
          <div key={section.name} role="group" aria-label={section.name}>
            <div className={styles.title}>{section.name}</div>
            <div className={styles.tags}>{section.tags.map(renderTag)}</div>
          </div>
        ))}

        {!sections.length && <p className={styles.hint}>No tags found.</p>}
      </div>

      <div className={styles.footer}>
        <button
          className={styles.clear}
          type="button"
          disabled={otherValues.length === values.length}
          onClick={() => onChange(otherValues)}
        >
          Clear tags
        </button>
      </div>
    </div>
  );
};

export default TagsFilter;
