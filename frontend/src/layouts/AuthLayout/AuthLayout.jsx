import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/Icon';
import { ROUTES } from '../../constants/routes';
import styles from './AuthLayout.module.css';

const AuthLayout = () => {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <Navigate to={ROUTES.HOME} replace />;

  return (
    <div className={styles.page}>
      <main className={styles.card}>
        <div className={styles.brand}>
          <span className={styles.logo}><Icon name="doc" size={40} strokeWidth={1.6} /></span>
        </div>
        <Outlet />
      </main>
    </div>
  );
};

export default AuthLayout;
