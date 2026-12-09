import { Outlet } from 'react-router-dom';
import Header from './Header.jsx';
import Footer from './Footer.jsx';

// Header and footer stay; the page of the current route goes in <Outlet />.
export default function DefaultLayout() {
  return (
    <div className="d-flex flex-column min-vh-100">
      <Header />
      <main className="flex-grow-1 container py-5">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
