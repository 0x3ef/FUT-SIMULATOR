import { useEffect, useState } from 'react';
import { request } from '../../config/api';
import NvarGame from '../../Components/NvarGame/NvarGame';
import Card from './Card';
import styles from './Cards.module.css';

export default function Cards() {
  const [cards, setCards] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    request('/cards', { signal: controller.signal })
      .then(({ cards }) => setCards(cards))
      .catch(error => { if (error.name !== 'AbortError') setError(error.message); });
    return () => controller.abort();
  }, []);

  return (
    <>
      <NvarGame />
      <main className={styles.page}>
        <h1>Player collection</h1>
        {error && <p role="alert">{error}</p>}
        {!cards && !error && <p role="status">Loading player cards…</p>}
        {cards && (
          <div className={styles.grid}>
            {cards.map(card => <Card key={card.id} {...card} />)}
          </div>
        )}
      </main>
    </>
  );
}
