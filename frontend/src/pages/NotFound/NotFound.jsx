import { Link } from 'react-router-dom';
import EmptyState from '../../components/EmptyState';
import { ROUTES } from '../../constants/routes';
import styles from './NotFound.module.css';

const NotFound = ({ title = 'Page not found', description = 'The page you are looking for does not exist or you do not have access to it.' }) => (
  <main className={styles.page}>
    <EmptyState icon="file" title={title} description={description} action={<Link to={ROUTES.HOME} className={styles.link}>Back to documents</Link>} />
  </main>
);

export default NotFound;
