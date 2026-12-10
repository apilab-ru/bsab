import styles from './auth.module.scss';
import CloseIcon from '@mui/icons-material/Close';
import ErrorIcon from '@mui/icons-material/ErrorOutline';
import LockIcon from '@mui/icons-material/LockOutlined';
import MailIcon from '@mui/icons-material/MailOutline';
import PersonIcon from '@mui/icons-material/PersonOutline';
import VisibilityIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOffOutlined';
import Dialog from '@mui/material/Dialog';
import { type FormEvent, useEffect, useState } from 'react';
import { buildForm } from '@shared/forms/build-form';
import { type UserRegParams } from '@bsab/api/user/user';
import { AuthError } from '../../../models/auth-error';
import { setError, type UserState } from '../../../store/user/store';
import { useAppDispatch } from '../../../store';
import { userLogin, userRegistration } from '../../../store/user/middlewares';
import { useSelector } from 'react-redux';
import { type RootState } from '../../../store/store';
import AuthField from '../auth-field/auth-field';

export interface AuthProps {
  isOpened: boolean;
  handleClose: () => void;
}

enum Mode {
  auth = 'auth',
  registration = 'registration',
}

const MODE_LABELS = {
  [Mode.auth]: 'Log in',
  [Mode.registration]: 'Create account',
};

/**
 * Shows the dialog to log in or to create an account.
 */
export function Auth({ isOpened, handleClose }: AuthProps) {
  const dispatch = useAppDispatch();
  const [mode, setMode] = useState(Mode.auth);
  const [isPasswordVisible, setPasswordVisible] = useState(false);
  const { error, loading, user } = useSelector<RootState, UserState>(
    (state) => state.user
  );
  const isRegistration = mode === Mode.registration;
  const isWrongCredentials = error === AuthError.wrongCredentials;

  useEffect(() => {
    if (user && isOpened) handleClose();
  }, [user, isOpened, handleClose]);

  const changeMode = (nextMode: Mode) => {
    setMode(nextMode);
    dispatch(setError(null));
  };

  const close = () => {
    setPasswordVisible(false);
    dispatch(setError(null));
    handleClose();
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const form = buildForm<UserRegParams>(event.currentTarget);

    if (isRegistration) {
      dispatch(userRegistration(form));
    } else {
      dispatch(userLogin(form));
    }
  };

  return (
    <Dialog
      classes={{ paper: styles.paper }}
      open={isOpened}
      maxWidth={false}
      aria-labelledby="auth-title"
      onClose={close}
    >
      <button
        className={styles.close}
        type="button"
        aria-label="Close"
        onClick={close}
      >
        <CloseIcon fontSize="small" />
      </button>

      <img className={styles.logo} src="/icon.svg" alt="" />
      <h2 className={styles.title} id="auth-title">
        Welcome to Bsab Maps
      </h2>
      <p className={styles.subtitle}>
        Log in to save viewed maps and get recommendations
      </p>

      <div className={styles.modes}>
        {Object.values(Mode).map((item) => (
          <button
            className={styles.mode}
            type="button"
            aria-pressed={mode === item}
            key={item}
            onClick={() => changeMode(item)}
          >
            {MODE_LABELS[item]}
          </button>
        ))}
      </div>

      <form className={styles.form} onSubmit={onSubmit}>
        {error && (
          <div className={styles.error} role="alert">
            <ErrorIcon fontSize="inherit" />
            {error}
          </div>
        )}

        {isRegistration && (
          <AuthField
            label="Name"
            name="name"
            autoComplete="nickname"
            icon={<PersonIcon fontSize="inherit" />}
          />
        )}

        {/* Old accounts can have a login that is not an email, so only the registration checks it. */}
        <AuthField
          label="Email"
          name="email"
          type={isRegistration ? 'email' : 'text'}
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          required
          isInvalid={isWrongCredentials || error === AuthError.emailExists}
          icon={<MailIcon fontSize="inherit" />}
        />

        <AuthField
          label="Password"
          name="password"
          type={isPasswordVisible ? 'text' : 'password'}
          autoComplete={isRegistration ? 'new-password' : 'current-password'}
          autoCapitalize="none"
          required
          isInvalid={isWrongCredentials}
          icon={<LockIcon fontSize="inherit" />}
        >
          <button
            className={styles.visibility}
            type="button"
            aria-label={isPasswordVisible ? 'Hide password' : 'Show password'}
            onClick={() => setPasswordVisible(!isPasswordVisible)}
          >
            {isPasswordVisible ? (
              <VisibilityOffIcon fontSize="inherit" />
            ) : (
              <VisibilityIcon fontSize="inherit" />
            )}
          </button>
        </AuthField>

        <button className={styles.submit} type="submit" disabled={loading}>
          {MODE_LABELS[mode]}
        </button>
      </form>
    </Dialog>
  );
}

export default Auth;
