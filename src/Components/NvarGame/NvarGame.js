import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { request } from '../../config/api';
import { setUser } from '../../features/user/userSlice';
import styles from './NvarGame.module.css';

export default function NvarGame() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    setError('');
    try {
      await request('/auth/logout', { method: 'POST' });
      dispatch(setUser(null));
      navigate('/', { replace: true });
    } catch (error) {
      setError(error.message);
      setBusy(false);
    }
  }

  return (
    <nav className={styles.container} aria-label="Game navigation">
      <Link to="/Formations">Play</Link>
      <Link to="/HomeGame">Home</Link>
      <Link to="/NewsGame">News</Link>
      <Link to="/Profile">Profile</Link>
      <Link to="/collection">Collection</Link>
      <button type="button" disabled={busy} onClick={logout}>Log out</button>
      {error && <span role="alert">{error}</span>}
    </nav>
  );
}
