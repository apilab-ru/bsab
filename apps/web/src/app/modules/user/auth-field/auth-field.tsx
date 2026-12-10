import { type FC, type InputHTMLAttributes, type ReactNode } from 'react';
import styles from './auth-field.module.scss';

interface AuthFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  name: string;
  icon: ReactNode;
  isInvalid?: boolean;
  children?: ReactNode;
}

/**
 * Shows a labeled input of the login dialog. The children are controls at the end of the input.
 */
const AuthField: FC<AuthFieldProps> = ({
  label,
  name,
  icon,
  isInvalid = false,
  children,
  ...inputProps
}) => {
  const id = 'auth-' + name;

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <div className={styles.control} data-invalid={isInvalid}>
        {icon}
        <input
          {...inputProps}
          className={styles.input}
          id={id}
          name={name}
          aria-invalid={isInvalid}
        />
        {children}
      </div>
    </div>
  );
};

export default AuthField;
