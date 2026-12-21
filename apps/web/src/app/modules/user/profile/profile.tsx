import styles from './profile.module.scss';
import Header from '../../layout/header/header';
import { type FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { mapsApiService } from '../../../services/maps-api-service';
import { usersApiService } from '../../../services/users-api.service';
import Button from '@mui/material/Button';
import { useDispatch, useSelector } from 'react-redux';
import { setConfig, type UserState } from '../../../store/user/store';
import { type RootState } from '../../../store/store';
import { ReactComponent as UserIcon } from '../../../../assets/icons/user.svg';
import { ReactComponent as MapsIcon } from '../../../../assets/icons/maps.svg';
import { ReactComponent as LayersIcon } from '../../../../assets/icons/layers.svg';
import { ReactComponent as HeartIcon } from '../../../../assets/icons/heart.svg';
import { ReactComponent as SettingsIcon } from '../../../../assets/icons/settings.svg';
import { ReactComponent as LinkIcon } from '../../../../assets/icons/link.svg';
import { ReactComponent as CheckIcon } from '../../../../assets/icons/check.svg';
import { ReactComponent as TrashIcon } from '../../../../assets/icons/trash.svg';
import { ReactComponent as InfoIcon } from '../../../../assets/icons/info.svg';
import { ReactComponent as CloseIcon } from '../../../../assets/icons/close.svg';
import ProfileImportForm from './profile-import-form/profile-import-form';

const VIEWED_EXAMPLE = '["abc12", "def34"]';

const SONGS_EXAMPLE = '["Believer", "Blinding Lights"]';

const Profile = () => {
  const dispatch = useDispatch();
  const { user, config } = useSelector<RootState, UserState>(
    (state) => state.user
  );
  const savedUrl = config?.localApi ?? '';
  const [draftUrl, setDraftUrl] = useState<string>();
  const localApi = draftUrl ?? savedUrl;
  const [configError, setConfigError] = useState('');
  const [notice, setNotice] = useState<{ message: string }>();

  useEffect(() => {
    if (!notice) return;

    const timeout = window.setTimeout(() => setNotice(undefined), 15000);

    return () => window.clearTimeout(timeout);
  }, [notice]);

  const saveConfig = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    let url = localApi.trim();

    if (url) {
      try {
        const parsed = new URL(url);

        if (
          !['http:', 'https:'].includes(parsed.protocol) ||
          parsed.search ||
          parsed.hash
        ) {
          throw new Error('Invalid base URL');
        }

        url = parsed.href.replace(/\/+$/, '');
      } catch {
        setConfigError(
          'Enter an HTTP or HTTPS URL without a query or fragment.'
        );

        return;
      }
    }

    dispatch(setConfig({ ...config, localApi: url || undefined }));
    setDraftUrl(undefined);
    setConfigError('');
    setNotice({ message: 'Settings saved' });
  };

  const clearConfig = () => {
    dispatch(setConfig({ ...config, localApi: undefined }));
    setDraftUrl(undefined);
    setConfigError('');
    setNotice({ message: 'Local API URL cleared' });
  };

  return (
    <>
      <Header>
        <Link className={styles.mapsLink} to="/">
          <MapsIcon aria-hidden="true" /> Maps
        </Link>
      </Header>
      <main className={styles.content}>
        <div className={styles.pageHeading}>
          <span className={styles.pageIcon}>
            <UserIcon aria-hidden="true" />
          </span>
          <div className={styles.pageIntro}>
            <h1 className={styles.pageTitle}>Profile &amp; Settings</h1>
            <p className={styles.description}>
              Import your viewing history, configure song recommendations, and
              set up a local API connection.
            </p>
          </div>
          {notice && (
            <div className={styles.notice} role="status">
              <span className={styles.noticeIcon}>
                <CheckIcon aria-hidden="true" />
              </span>
              <strong>{notice.message}</strong>
              <button
                className={styles.dismiss}
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setNotice(undefined)}
              >
                <CloseIcon aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {user === null && (
          <p className={styles.loginMessage}>
            <InfoIcon aria-hidden="true" /> Log in to import viewed maps and
            liked songs.
          </p>
        )}

        <ProfileImportForm
          id="viewed-maps"
          icon={<LayersIcon aria-hidden="true" />}
          title="Import viewed maps"
          description="Add maps to your viewing history. Existing history will be kept and duplicate IDs will be ignored."
          label="Map IDs (JSON array)"
          example={VIEWED_EXAMPLE}
          help={[
            'JSON array of BeatSaver map IDs',
            `Example: ${VIEWED_EXAMPLE}`,
            'Marks these maps as viewed',
            'Duplicates are ignored',
          ]}
          token={user?.token}
          onImport={(ids, token) => mapsApiService.markAsShowedList(ids, token)}
          onSuccess={() => setNotice({ message: 'Viewed maps imported' })}
        />

        <ProfileImportForm
          id="liked-songs"
          icon={<HeartIcon aria-hidden="true" />}
          title="Import liked songs"
          description="Import a list of song titles to use in the Recommended filter."
          warning="This will replace your existing list of liked songs."
          label="Song titles (JSON array)"
          example={SONGS_EXAMPLE}
          help={[
            'JSON array of song titles',
            `Example: ${SONGS_EXAMPLE}`,
            'Replaces your current liked songs',
            'Used for the Recommended filter',
          ]}
          allowEmpty
          token={user?.token}
          onImport={(songs, token) => usersApiService.importSongs(songs, token)}
          onSuccess={() => setNotice({ message: 'Liked songs imported' })}
        />

        <section className={styles.card} aria-labelledby="local-api-title">
          <span className={styles.cardIcon}>
            <SettingsIcon aria-hidden="true" />
          </span>
          <div className={styles.cardBody}>
            <h2 className={styles.cardTitle} id="local-api-title">
              Local API settings
            </h2>
            <p className={styles.description}>
              Optional connection to a local API server for map covers, audio
              previews and downloads.
            </p>
            <div className={styles.cardColumns}>
              <form className={styles.form} onSubmit={saveConfig} noValidate>
                <label className={styles.label} htmlFor="local-api">
                  Local API URL
                </label>
                <div className={styles.configActions}>
                  <div className={styles.urlField}>
                    <LinkIcon aria-hidden="true" />
                    <input
                      id="local-api"
                      type="url"
                      placeholder="http://localhost:8080"
                      value={localApi}
                      aria-invalid={!!configError}
                      aria-describedby={
                        configError ? 'local-api-error' : 'local-api-help'
                      }
                      onChange={(event) => {
                        setDraftUrl(event.target.value);
                        setConfigError('');
                      }}
                    />
                  </div>
                  <Button
                    className={styles.button}
                    variant="contained"
                    type="submit"
                    startIcon={<CheckIcon aria-hidden="true" />}
                  >
                    Save settings
                  </Button>
                  <Button
                    className={`${styles.button} ${styles.clearButton}`}
                    variant="outlined"
                    type="button"
                    startIcon={<TrashIcon aria-hidden="true" />}
                    onClick={clearConfig}
                  >
                    Clear
                  </Button>
                </div>
                {configError && (
                  <p className={styles.error} id="local-api-error" role="alert">
                    {configError}
                  </p>
                )}
              </form>
              <aside className={styles.help} id="local-api-help">
                <h3 className={styles.helpTitle}>
                  <InfoIcon aria-hidden="true" /> What it’s used for
                </h3>
                <ul className={styles.helpList}>
                  <li>Load map covers (thumbnails)</li>
                  <li>Play audio previews</li>
                  <li>Download map files</li>
                </ul>
              </aside>
            </div>
          </div>
        </section>
      </main>
    </>
  );
};

export default Profile;
