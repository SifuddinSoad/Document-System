import { forwardRef, useId, useState } from 'react';
import Icon from '../Icon';
import styles from './Input.module.css';

const Input = forwardRef(({ label, error, hint, className = '', id, type, ...props }, ref) => {
  const autoId = useId();
  const [shown, setShown] = useState(false);
  const isPassword = type === 'password';
  const inputId = id || autoId;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;
  return (
    <div className={`${styles.field} ${className}`}>
      {label && <label htmlFor={inputId} className={styles.label}>{label}</label>}
      <div className={styles.control}>
        <input
          ref={ref}
          id={inputId}
          type={isPassword && shown ? 'text' : type}
          className={`${styles.input} ${isPassword ? styles.withToggle : ''} ${error ? styles.invalid : ''}`}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            className={styles.toggle}
            onClick={() => setShown((v) => !v)}
            aria-label={shown ? 'Hide password' : 'Show password'}
            aria-pressed={shown}
            title={shown ? 'Hide password' : 'Show password'}
          >
            <Icon name={shown ? 'eyeOff' : 'eye'} size={18} />
          </button>
        )}
      </div>
      {error ? (
        <span id={`${inputId}-error`} className={styles.error}>{error}</span>
      ) : hint ? (
        <span id={`${inputId}-hint`} className={styles.hint}>{hint}</span>
      ) : null}
    </div>
  );
});

Input.displayName = 'Input';
export default Input;
