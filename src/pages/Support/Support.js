import { useSelector } from 'react-redux';
import Nvar from '../../Components/Nvar/Nvar';
import Login from '../../Components/Login/Login';
import styles from './Support.module.css';

export default function Support() {
  const showLogin = useSelector(state => state.login.valueL);
  return (
    <>
      <Nvar />
      <main className={styles.page}>
        <h1>Support</h1>
        <section>
          <h2>I cannot log in</h2>
          <p>Check your email and password. If you previously used the Firebase version, create a local account first.</p>
          <h2>I cannot simulate a match</h2>
          <p>Fill all 11 positions with different players, select a captain and save your squad.</p>
          <h2>Report a problem</h2>
          <p>Describe what happened and include the steps to reproduce it on the project’s issue tracker.</p>
          <a href="https://github.com/0x3ef/FUT-SIMULATOR/issues">GitHub issues</a>
        </section>
      </main>
      {showLogin && <Login />}
    </>
  );
}
