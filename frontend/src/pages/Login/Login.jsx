import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { ROUTES } from '../../constants/routes';
import { EMAIL_RE, fieldErrors } from '../../utils/formErrors';
import styles from './Login.module.css';

const DEMO_USERS = [
  { name: 'Rahim Uddin', email: 'rahim@example.com' },
  { name: 'Karim Hasan', email: 'karim@example.com' },
];
const DEMO_PASSWORD = 'password123';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (creds) => {
    const next = {};
    if (!EMAIL_RE.test(creds.email)) next.email = 'Enter a valid email';
    if (!creds.password) next.password = 'Enter your password';
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      await login(creds);
      navigate(location.state?.from || ROUTES.HOME, { replace: true });
    } catch (err) {
      setErrors(fieldErrors(err));
      setFormError(err.message);
      setLoading(false);
    }
  };

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  return (
    <>
      <div className={styles.heading}>
        <h1 className={styles.title}>Sign in to Docs</h1>
        <p className={styles.subtitle}>Write, format and share documents</p>
      </div>

      <form
        className={styles.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit(form);
        }}
      >
        {formError && <p className={styles.formError} role="alert">{formError}</p>}
        <Input label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={onChange} error={errors.email} />
        <Input label="Password" name="password" type="password" autoComplete="current-password" value={form.password} onChange={onChange} error={errors.password} />
        <Button type="submit" size="lg" loading={loading} className={styles.submit}>Sign in</Button>
      </form>

      <div className={styles.divider}><span>Demo accounts</span></div>
      <div className={styles.demoList}>
        {DEMO_USERS.map((u) => (
          <button key={u.email} type="button" className={styles.demo} disabled={loading} onClick={() => submit({ email: u.email, password: DEMO_PASSWORD })}>
            <span className={styles.demoAvatar}>{u.name[0]}</span>
            <span className={styles.demoText}>
              <span className={styles.demoName}>{u.name}</span>
              <span className={styles.demoEmail}>{u.email}</span>
            </span>
          </button>
        ))}
      </div>

      <p className={styles.footer}>
        No account? <Link to={ROUTES.REGISTER}>Create one</Link>
      </p>
    </>
  );
};

export default Login;
