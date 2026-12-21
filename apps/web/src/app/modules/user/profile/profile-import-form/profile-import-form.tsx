import { type FormEvent, type ReactNode, useState } from 'react';
import Button from '@mui/material/Button';
import { ReactComponent as UploadIcon } from '../../../../../assets/icons/upload.svg';
import { ReactComponent as InfoIcon } from '../../../../../assets/icons/info.svg';
import styles from '../profile.module.scss';

/** The text and request for one import form. */
interface ProfileImportFormProps {
  id: string;
  icon: ReactNode;
  title: string;
  description: string;
  warning?: string;
  label: string;
  example: string;
  help: string[];
  allowEmpty?: boolean;
  token?: string;
  onImport: (items: string[], token: string) => Promise<void>;
  onSuccess: () => void;
}

/** Shows an import form and sends a valid list for the current user. */
export function ProfileImportForm({
  id,
  icon,
  title,
  description,
  warning,
  label,
  example,
  help,
  allowEmpty = false,
  token,
  onImport,
  onSuccess,
}: ProfileImportFormProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!token || pending) return;

    let items: unknown;

    try {
      items = JSON.parse(value);
    } catch {
      setError('Enter a valid JSON array.');

      return;
    }

    if (
      !Array.isArray(items) ||
      !items.every((item) => typeof item === 'string' && item.trim())
    ) {
      setError('Enter an array of non-empty strings.');

      return;
    }

    if (!allowEmpty && !items.length) {
      setError('Enter at least one map ID.');

      return;
    }

    setError('');
    setPending(true);

    try {
      await onImport(items, token);
      onSuccess();
    } catch {
      setError('Import failed. Please try again.');
    } finally {
      setPending(false);
    }
  };

  return (
    <section className={styles.card} aria-labelledby={`${id}-title`}>
      <span className={styles.cardIcon}>{icon}</span>
      <div className={styles.cardBody}>
        <div className={styles.cardHeading}>
          <h2 className={styles.cardTitle} id={`${id}-title`}>
            {title}
          </h2>
          {warning && (
            <span className={styles.warning}>
              <InfoIcon aria-hidden="true" /> {warning}
            </span>
          )}
        </div>
        <p className={styles.description}>{description}</p>
        <div className={styles.cardColumns}>
          <form className={styles.form} onSubmit={submit} noValidate>
            <label className={styles.label} htmlFor={id}>
              {label} <span className={styles.required}>*</span>
            </label>
            <textarea
              id={id}
              className={styles.textarea}
              value={value}
              placeholder={example}
              required
              disabled={pending}
              aria-invalid={!!error}
              aria-describedby={error ? `${id}-error ${id}-help` : `${id}-help`}
              onChange={(event) => {
                setValue(event.target.value);
                setError('');
              }}
            />
            {error && (
              <p className={styles.error} id={`${id}-error`} role="alert">
                {error}
              </p>
            )}
            <Button
              className={styles.button}
              variant="contained"
              type="submit"
              startIcon={<UploadIcon aria-hidden="true" />}
              disabled={!token || pending}
            >
              {pending ? 'Importing…' : title}
            </Button>
          </form>
          <aside className={styles.help} id={`${id}-help`}>
            <h3 className={styles.helpTitle}>
              <InfoIcon aria-hidden="true" /> Format
            </h3>
            <ul className={styles.helpList}>
              {help.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}

export default ProfileImportForm;
