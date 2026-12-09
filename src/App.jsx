import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import DefaultLayout from './layouts/DefaultLayout.jsx';
import MirinoPage from './pages/MirinoPage.jsx';
import ShotsPage from './pages/ShotsPage.jsx';
import NewShotPage from './pages/NewShotPage.jsx';
import EditShotPage from './pages/EditShotPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import LoginPage from './pages/LoginPage.jsx';

// Home and detail are the same full-screen viewfinder: turning its ring only changes the URL.
// The other pages keep header and footer. One ToastContainer for all, so toasts survive a page change.
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MirinoPage />} />
        <Route path="/shots/:id" element={<MirinoPage />} />
        <Route element={<DefaultLayout />}>
          <Route path="/shots" element={<ShotsPage />} />
          <Route path="/shots/new" element={<NewShotPage />} />
          <Route path="/shots/:id/edit" element={<EditShotPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      <ToastContainer position="bottom-right" theme="dark" />
    </BrowserRouter>
  );
}
