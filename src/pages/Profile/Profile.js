import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import NvarGame from '../../Components/NvarGame/NvarGame';
import { request } from '../../config/api';
import styles from './Profile.module.css';

const leagueImages = {
  'Gold Division': 'GoldLeague.png',
  'Silver Division': 'SilverLeague.webp',
  'Bronze Division': 'Lbronce.webp',
};

export default function Profile() {
  const initialProfile = useSelector(state => state.user.profile);
  const [profile, setProfile] = useState(initialProfile);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    request('/me', { signal: controller.signal })
      .then(({ user }) => setProfile(user))
      .catch(error => { if (error.name !== 'AbortError') setError(error.message); });
    return () => controller.abort();
  }, []);

  return (
    <>
      <NvarGame />
      <main className={styles.page}>
        {error && <p role="alert">{error}</p>}
        <section className={styles.panel}>
          <img className={styles.avatar} src="/avatarFinal.png" alt="" />
          <h1>{profile.name}</h1>
          <img className={styles.badge} src={`/${leagueImages[profile.league]}`} alt="" />
          <h2>{profile.league}</h2>
          <dl className={styles.stats}>
            {[
              ['Points', profile.score], ['Matches', profile.played], ['Wins', profile.wins],
              ['Draws', profile.draws], ['Losses', profile.losses],
            ].map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        </section>
      </main>
    </>
  );
}
