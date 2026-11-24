import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { request } from '../../config/api';
import { setUser } from '../../features/user/userSlice';
import styles from './AuthForm.module.css';

export default function AuthForm({ registration = false, close }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const title = registration ? 'Create an account' : 'Log in';

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    const fields = new FormData(event.currentTarget);
    const email = fields.get('email');
    const password = fields.get('password');
    if (registration && password !== fields.get('confirmPassword')) {
      setError('The passwords do not match.');
      return;
    }
    const body = registration ? { email, password, name: fields.get('name') } : { email, password };
    setBusy(true);
    try {
      const { user } = await request(registration ? '/auth/register' : '/auth/login', { method: 'POST', body });
      dispatch(setUser(user));
      dispatch(close(false));
      navigate('/HomeGame', { replace: true });
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.backdrop}>
      <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <img className={styles.image} src={registration ? '/registerN.jpeg' : '/LoginAuten.jpeg'} alt="" />
        <form className={styles.form} onSubmit={submit}>
          <button type="button" className={styles.close} aria-label="Close" disabled={busy}
            onClick={() => dispatch(close(false))}>×</button>
          <h1 id="auth-title">{title}</h1>
          {registration && (
            <label>Full name<input name="name" autoComplete="name" maxLength={80} required /></label>
          )}
          <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
          <label>
            Password
            <input name="password" type="password" autoComplete={registration ? 'new-password' : 'current-password'}
              minLength={registration ? 8 : undefined} maxLength={128} required />
          </label>
          {registration && (
            <label>
              Confirm password
              <input name="confirmPassword" type="password" autoComplete="new-password" maxLength={128} required />
            </label>
          )}
          {error && <p role="alert">{error}</p>}
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Please wait…' : title}</button>
        </form>
      </section>
    </div>
  );
}
