import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Nvar from '../../Components/Nvar/Nvar';
import Login from '../../Components/Login/Login';
import Register from '../../Components/Register/Register';
import { ShowLogin, ShowRegister } from '../../features/login/loginSlice';
import styles from './Home.module.css';

export default function Home() {
  const dispatch = useDispatch();
  const { valueL, valueR } = useSelector(state => state.login);
  const isSignedIn = useSelector(state => state.user.status === 'authenticated');
  return (
    <>
      <Nvar />
      <main className={styles.hero}>
        <img className={styles.image} src="/Home.jpeg" alt="" />
        <section className={styles.content}>
          <h1>FUT Simulator</h1>
          <p>Pick your starting XI and see how it performs on the pitch.</p>
          <div className={styles.actions}>
            {isSignedIn ? <Link className="btn btn-primary" to="/HomeGame">Continue playing</Link> : (
              <>
                <button className="btn btn-primary" onClick={() => dispatch(ShowLogin(true))}>Play now</button>
                <button className="btn btn-outline-light" onClick={() => dispatch(ShowRegister(true))}>Register</button>
              </>
            )}
          </div>
        </section>
      </main>
      {valueL && <Login />}
      {valueR && <Register />}
    </>
  );
}
