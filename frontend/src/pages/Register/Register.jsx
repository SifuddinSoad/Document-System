import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { ROUTES } from '../../constants/routes';
import { EMAIL_RE, fieldErrors } from '../../utils/formErrors';
import styles from './Register.module.css';

const validate = ({ name, email, password }) => {
  const e = {};
  if (name.trim().length < 2) e.name = 'Name must be at least 2 characters';
  if (!EMAIL_RE.test(email)) e.email = 'Enter a valid email';
  if (password.length < 8) e.password = 'Use at least 8 characters';
  return e;
};

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    const next = validate(form);
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      await register(form);
      navigate(ROUTES.HOME, { replace: true });
    } catch (err) {
      setErrors(fieldErrors(err));
      setFormError(err.message);
      setLoading(false);
    }
  };

  return (
    <>
      <div className={styles.heading}>
        <h1 className={styles.title}>Create your account</h1>
        <p className={styles.subtitle}>Start writing in seconds</p>
      </div>
      <form className={styles.form} noValidate onSubmit={onSubmit}>
        {formError && <p className={styles.formError} role="alert">{formError}</p>}
        <Input label="Name" name="name" autoComplete="name" value={form.name} onChange={onChange} error={errors.name} />
        <Input label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={onChange} error={errors.email} />
        <Input label="Password" name="password" type="password" autoComplete="new-password" value={form.password} onChange={onChange} error={errors.password} hint="At least 8 characters" />
        <Button type="submit" size="lg" loading={loading} className={styles.submit}>Create account</Button>
      </form>
      <p className={styles.footer}>
        Already have an account? <Link to={ROUTES.LOGIN}>Sign in</Link>
      </p>
    </>
  );
};

export default Register;
