import {
  type FC,
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import styles from './search-box.module.scss';
import CloseIcon from '@mui/icons-material/Close';
import LocalOfferIcon from '@mui/icons-material/LocalOfferOutlined';
import SearchIcon from '@mui/icons-material/Search';
import { findTags } from '../../../helpers/filter-values';

interface SearchBoxProps {
  /** The text of the active search. */
  search: string;
  onSearch: (text: string) => void;
  onAddTag: (tagId: number) => void;
}

const LIST_ID = 'search-options';
const MAX_TAGS = 6;
const TYPING_SELECTOR =
  'input, textarea, select, [contenteditable="true"], .MuiModal-root';

/**
 * Returns the element ID of a search option.
 */
function getOptionId(index: number): string {
  return `${LIST_ID}-${index}`;
}

/**
 * Searches maps by text. The list below the field also offers the tags that match the text.
 */
const SearchBox: FC<SearchBoxProps> = ({ search, onSearch, onAddTag }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(search);
  const [syncedSearch, setSyncedSearch] = useState(search);
  const [isOpen, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  // The search also changes outside of the field, for example when the page reads the URL.
  if (search !== syncedSearch) {
    setSyncedSearch(search);
    setText(search);
  }

  const query = text.trim();
  const tags = findTags(query).slice(0, MAX_TAGS);
  const optionsCount = tags.length + 1;
  const isListVisible = isOpen && !!query;

  useEffect(() => {
    const focusInput = (event: globalThis.KeyboardEvent) => {
      const isTyping =
        event.target instanceof Element &&
        !!event.target.closest(TYPING_SELECTOR);

      if (event.key !== '/' || event.ctrlKey || event.metaKey || isTyping)
        return;

      event.preventDefault();
      inputRef.current?.focus();
    };

    window.addEventListener('keydown', focusInput);

    return () => window.removeEventListener('keydown', focusInput);
  }, []);

  const changeText = (value: string) => {
    setText(value);
    setActiveIndex(0);
    setOpen(true);
  };

  const selectOption = (index: number) => {
    const tag = tags[index - 1];

    setOpen(false);
    setActiveIndex(0);

    if (tag) {
      setText(search);
      onAddTag(tag.id);

      return;
    }

    setText(query);
    onSearch(query);
  };

  const clear = () => {
    setText('');
    onSearch('');
    inputRef.current?.focus();
  };

  const handleBlur = () => {
    setOpen(false);

    // An empty field must not hide an active search.
    if (!query && search) onSearch('');
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    // Enter also confirms the text of an input method editor.
    if (event.nativeEvent.isComposing) return;

    if (event.key === 'Enter') {
      selectOption(isListVisible ? activeIndex : 0);
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const step = event.key === 'ArrowDown' ? 1 : -1;

      event.preventDefault();
      setOpen(true);

      if (isListVisible)
        setActiveIndex((activeIndex + step + optionsCount) % optionsCount);
    }
  };

  // The input keeps the focus, so a click on an option does not close the list too early.
  const keepFocus = (event: MouseEvent) => event.preventDefault();

  const getOptionProps = (index: number) => ({
    id: getOptionId(index),
    className: styles.option,
    role: 'option',
    tabIndex: -1,
    'aria-selected': activeIndex === index,
    onMouseEnter: () => setActiveIndex(index),
    onClick: () => selectOption(index),
  });

  return (
    <div className={styles.searchBox}>
      <div className={styles.field}>
        <SearchIcon className={styles.icon} />
        <input
          ref={inputRef}
          className={styles.input}
          type="text"
          role="combobox"
          aria-label="Search maps"
          aria-autocomplete="list"
          aria-expanded={isListVisible}
          aria-controls={LIST_ID}
          aria-activedescendant={
            isListVisible ? getOptionId(activeIndex) : undefined
          }
          autoComplete="off"
          enterKeyHint="search"
          placeholder="Search titles and descriptions..."
          value={text}
          onChange={(event) => changeText(event.target.value)}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
        />
        {text ? (
          <button
            className={styles.clear}
            type="button"
            aria-label="Clear search"
            onMouseDown={keepFocus}
            onClick={clear}
          >
            <CloseIcon fontSize="inherit" />
          </button>
        ) : (
          <kbd className={styles.shortcut}>/</kbd>
        )}
      </div>

      {isListVisible && (
        <div
          className={styles.popup}
          role="presentation"
          onMouseDown={keepFocus}
        >
          <div id={LIST_ID} role="listbox" aria-label="Search options">
            <button type="button" {...getOptionProps(0)}>
              <SearchIcon className={styles.optionIcon} />
              <span className={styles.optionText}>
                Search “<b>{query}</b>” in titles and descriptions
              </span>
              <kbd className={styles.key}>↵</kbd>
            </button>

            {!!tags.length && (
              <div className={styles.title} role="presentation">
                Add a tag filter
              </div>
            )}

            {tags.map((tag, index) => (
              <button type="button" key={tag.id} {...getOptionProps(index + 1)}>
                <LocalOfferIcon className={styles.optionIcon} />
                <b className={styles.optionText}>{tag.name}</b>
                <span className={styles.optionType}>Tag</span>
              </button>
            ))}
          </div>

          <div className={styles.hints} aria-hidden="true">
            <span>
              <kbd className={styles.key}>↵</kbd> apply
            </span>
            {!!tags.length && (
              <span>
                <kbd className={styles.key}>↑↓</kbd> pick a tag
              </span>
            )}
            <span>
              <kbd className={styles.key}>Esc</kbd> close
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchBox;
