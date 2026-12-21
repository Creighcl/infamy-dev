import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { BoardGuidePage } from './pages/BoardGuidePage';
import { HomePage } from './pages/HomePage';
import { LeaderboardViewPage } from './pages/LeaderboardViewPage';

export function AppRoutes() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/highscore/web" element={<LeaderboardViewPage />} />
        <Route path="/highscore/:id" element={<BoardGuidePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
