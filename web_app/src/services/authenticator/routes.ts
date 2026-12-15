export const protectedRoutes = [
  '/app',
  '/app/user-info',
  '/app/user-registration',
  '/app/simulation',
  '/app/phone/details',
  '/app/profile'
];

export function isProtectedRoute(pathname: string): boolean {
  return protectedRoutes.some(route => 
    pathname === route || pathname.startsWith(route + '/')
  );
}