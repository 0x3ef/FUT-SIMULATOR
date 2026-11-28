import { Link } from 'react-router-dom';
import NvarGame from '../../Components/NvarGame/NvarGame';
import styles from './HomeGame.module.css';

export default function HomeGame() {
  return (
    <>
      <NvarGame />
      <main className={styles.page}>
        <section className={styles.hero}>
          <img className={styles.heroImage} src="/homeLog.png" alt="" />
          <div className={styles.heroContent}>
            <h1>FUT Simulator</h1>
            <p>Build a starting XI, pick your captain and put your squad to the test in a simulated match.</p>
            <Link className="btn btn-primary" to="/Formations">Build your squad</Link>
            <Link className="btn btn-outline-light" to="/collection">Browse players</Link>
          </div>
        </section>
        <section className={styles.guide}>
          <h2>How to play</h2>
          <ol>
            <li>Choose one of six formations and fill every position with a different player.</li>
            <li>Pick a captain. Each teammate who shares your captain’s nationality adds chemistry.</li>
            <li>Save your squad and simulate a match against a computer-controlled club.</li>
            <li>Earn three points for a win or one for a draw. Check your division and record in your profile.</li>
          </ol>
        </section>
      </main>
    </>
  );
}
