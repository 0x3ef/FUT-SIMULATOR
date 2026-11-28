import { Link } from 'react-router-dom';
import styles from './Page404.module.css';

export default function Page404() {
  return (
    <main className={styles.page}>
      <h1>Page not found</h1>
      <Link to="/">Return home</Link>
    </main>
  );
}
