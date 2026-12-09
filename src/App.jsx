import { BrowserRouter, Routes, Route } from 'react-router-dom';
import DefaultLayout from './layouts/DefaultLayout.jsx';
import HomePage from './pages/HomePage.jsx';
import ShotsPage from './pages/ShotsPage.jsx';
import NewShotPage from './pages/NewShotPage.jsx';
import ShotDetailPage from './pages/ShotDetailPage.jsx';
import EditShotPage from './pages/EditShotPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import LoginPage from './pages/LoginPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DefaultLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/shots" element={<ShotsPage />} />
          <Route path="/shots/new" element={<NewShotPage />} />
          <Route path="/shots/:id" element={<ShotDetailPage />} />
          <Route path="/shots/:id/edit" element={<EditShotPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
