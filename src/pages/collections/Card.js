import styles from './Card.module.css';

export default function Card({ name, image, position, rating, nation }) {
  return (
    <article className={styles.card}>
      {image && <img src={`/${image}`} alt="" loading="lazy" />}
      <h2>{name}</h2>
      <p>{position} · {rating} · {nation}</p>
    </article>
  );
}
