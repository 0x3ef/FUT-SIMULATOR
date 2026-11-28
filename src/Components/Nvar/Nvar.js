import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { ShowLogin } from '../../features/login/loginSlice';
import styles from './Nvar.module.css';

export default function Nvar() {
  const dispatch = useDispatch();
  const isSignedIn = useSelector(state => state.user.status === 'authenticated');
  return (
    <nav className={styles.container} aria-label="Main navigation">
      <Link to="/" aria-label="FUT Simulator home"><img src="/Logo.png" className={styles.logo} alt="" /></Link>
      <Link to="/">Home</Link>
      <Link to="/news">News</Link>
      <Link to="/support">Support</Link>
      {isSignedIn ? <Link to="/HomeGame">Game</Link> : (
        <button type="button" onClick={() => dispatch(ShowLogin(true))}>Log in</button>
      )}
    </nav>
  );
}
