import { useEffect, useRef, useState } from 'react';
import NvarGame from '../../Components/NvarGame/NvarGame';
import { request } from '../../config/api';
import styles from './Formations.module.css';

export default function Formations() {
  const [catalog, setCatalog] = useState(null);
  const [squad, setSquad] = useState(null);
  const [savedSquad, setSavedSquad] = useState(null);
  const [matches, setMatches] = useState([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const pendingMatch = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    const get = path => request(path, { signal: controller.signal });
    Promise.all([get('/formations'), get('/cards'), get('/squad'), get('/matches')])
      .then(([{ formations }, { cards }, { squad }, { matches }]) => {
        setCatalog({ formations, cards });
        setSavedSquad(squad);
        setSquad(squad ?? { formationId: formations[0].id, playerIds: Array(11).fill(null), captainId: null });
        setMatches(matches);
      })
      .catch(error => { if (error.name !== 'AbortError') setError(error.message); });
    return () => controller.abort();
  }, []);

  function changeFormation(formationId) {
    const slots = catalog.formations.find(formation => formation.id === formationId).slots;
    const selected = new Set();
    const playerIds = slots.map(position => {
      const card = catalog.cards.find(item => item.position === position &&
        squad.playerIds.includes(item.id) && !selected.has(item.id));
      if (card) selected.add(card.id);
      return card?.id ?? null;
    });
    setSquad({ formationId, playerIds, captainId: selected.has(squad.captainId) ? squad.captainId : null });
    setNotice('');
  }

  function changePlayer(index, value) {
    const playerIds = squad.playerIds.map((id, slot) => slot === index ? Number(value) || null : id);
    const captainId = playerIds.includes(squad.captainId) ? squad.captainId : null;
    setSquad({ ...squad, playerIds, captainId });
    setNotice('');
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const { squad: updated } = await request('/squad', { method: 'PUT', body: squad });
      setSavedSquad(updated);
      setSquad(updated);
      setNotice('Squad saved.');
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function play() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      pendingMatch.current ??= window.crypto.randomUUID();
      const { match } = await request('/matches', { method: 'POST', body: { id: pendingMatch.current } });
      pendingMatch.current = null;
      setMatches(history => [match, ...history.filter(item => item.id !== match.id)].slice(0, 20));
      setNotice(`Full time. Your squad ${match.homeGoals}–${match.awayGoals} ${match.opponent}.`);
    } catch (error) {
      if (error.status && error.status < 500) pendingMatch.current = null;
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  const slots = catalog?.formations.find(formation => formation.id === squad?.formationId)?.slots;
  const isSaved = savedSquad === squad && Boolean(savedSquad);

  return (
    <>
      <NvarGame />
      <main className={styles.page}>
        <h1>Build your squad</h1>
        {error && <p role="alert">{error}</p>}
        {!slots && !error && <p role="status">Loading the squad builder…</p>}
        {slots && (
          <>
            <form className={styles.panel} onSubmit={save}>
              <fieldset disabled={busy}>
                <label className={styles.field}>
                  Formation
                  <select value={squad.formationId} onChange={event => changeFormation(event.target.value)}>
                    {catalog.formations.map(formation => <option key={formation.id}>{formation.id}</option>)}
                  </select>
                </label>
                <div className={styles.lineup}>
                  {slots.map((position, index) => (
                    <label className={styles.field} key={index}>
                      {position} · Slot {index + 1}
                      <select required value={squad.playerIds[index] ?? ''}
                        onChange={event => changePlayer(index, event.target.value)}>
                        <option value="">Choose a player</option>
                        {catalog.cards.filter(card => card.position === position).map(card => (
                          <option key={card.id} value={card.id}
                            disabled={squad.playerIds.includes(card.id) && squad.playerIds[index] !== card.id}>
                            {card.name} ({card.rating})
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
                <label className={styles.field}>
                  Captain
                  <select required value={squad.captainId ?? ''}
                    onChange={event => { setSquad({ ...squad, captainId: Number(event.target.value) || null }); setNotice(''); }}>
                    <option value="">Choose a captain</option>
                    {catalog.cards.filter(card => squad.playerIds.includes(card.id)).map(card => (
                      <option key={card.id} value={card.id}>{card.name}</option>
                    ))}
                  </select>
                </label>
                <div className={styles.actions}>
                  <button className="btn btn-light">Save squad</button>
                  <button className="btn btn-primary" type="button" disabled={!isSaved} onClick={play}>
                    Simulate match
                  </button>
                </div>
              </fieldset>
              {isSaved && <p>Squad rating {savedSquad.rating} · Chemistry {savedSquad.chemistry}/100</p>}
              {notice && <p role="status">{notice}</p>}
            </form>
            <section className={styles.panel}>
              <h2>Recent matches</h2>
              {matches.length === 0 ? <p>Your match history will appear here.</p> : (
                <ul className={styles.history}>
                  {matches.map(match => (
                    <li key={match.id}>
                      <span>Your squad <strong>{match.homeGoals}–{match.awayGoals}</strong> {match.opponent}</span>
                      <span>{match.formationId} · {match.points} {match.points === 1 ? 'point' : 'points'}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </>
  );
}
