import { createBrowserRouter } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import ProtectedRoute from '../components/ProtectedRoute';
import Login from '../pages/Login';
import Register from '../pages/Register';
import Documents from '../pages/Documents';
// Editor (TipTap) is code-split: loaded only when a document is opened.
const lazyEditor = () => import('../pages/Editor').then((m) => ({ Component: m.default }));
import NotFound from '../pages/NotFound';
import { ROUTES } from '../constants/routes';

const router = createBrowserRouter([
  {
    element: <AuthLayout />,
    children: [
      { path: ROUTES.LOGIN, element: <Login /> },
      { path: ROUTES.REGISTER, element: <Register /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      { path: ROUTES.HOME, element: <Documents /> },
      { path: ROUTES.DOCUMENT, lazy: lazyEditor },
    ],
  },
  { path: '*', element: <NotFound /> },
]);

export default router;
