export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  DOCUMENT: '/documents/:id',
};

export const documentPath = (id) => `/documents/${id}`;
