import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { About } from './pages/About';
import { Admin } from './pages/Admin';
import { Analytics } from './pages/Analytics';
import { Detect } from './pages/Detect';
import { DiseaseDetail } from './pages/DiseaseDetail';
import { Diseases } from './pages/Diseases';
import { History } from './pages/History';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { Profile } from './pages/Profile';
import { Result } from './pages/Result';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="detect" element={<Detect />} />
        <Route path="result/:scanId" element={<Result />} />
        <Route path="diseases" element={<Diseases />} />
        <Route path="diseases/:diseaseId" element={<DiseaseDetail />} />
        <Route path="history" element={<History />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="about" element={<About />} />
        <Route path="profile" element={<Profile />} />
        <Route path="admin" element={<Admin />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
