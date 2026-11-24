import { useSelector } from 'react-redux';
import Nvar from '../../Components/Nvar/Nvar';
import NvarGame from '../../Components/NvarGame/NvarGame';
import Login from '../../Components/Login/Login';
import styles from './News.module.css';

const updates = [
  {
    title: 'Build and save your starting XI',
    text: 'Choose a formation, fill the 11 positions and appoint a captain. Your saved lineup will be ready when you sign in again.',
    image: '/p1.jpeg',
  },
  {
    title: 'Play a single-player fixture',
    text: 'Simulate a match, review the final score and earn points toward the Silver and Gold divisions.',
    image: '/p4.jpg',
  },
];

export default function News({ game = false }) {
  const showLogin = useSelector(state => state.login.valueL);
  return (
    <>
      {game ? <NvarGame /> : <Nvar />}
      <main className={styles.page}>
        <h1>News</h1>
        <div className={styles.grid}>
          {updates.map(update => (
            <article key={update.title}>
              <img src={update.image} alt="" />
              <h2>{update.title}</h2>
              <p>{update.text}</p>
            </article>
          ))}
        </div>
      </main>
      {!game && showLogin && <Login />}
    </>
  );
}
