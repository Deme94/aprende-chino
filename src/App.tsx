import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProgressProvider } from './context/ProgressContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { LessonPage } from './pages/LessonPage';
import { ReviewPage } from './pages/ReviewPage';
import { PhoneticsPage } from './pages/PhoneticsPage';
import { HanziPage } from './pages/HanziPage';
import { VocabBankPage } from './pages/VocabBankPage';
import { TutorPage } from './pages/TutorPage';
import { ExamHubPage } from './pages/ExamHubPage';
import { ExamPage } from './pages/ExamPage';
import { GamesPage } from './pages/GamesPage';
import { PracticePage } from './pages/PracticePage';
import { ProgressPage } from './pages/ProgressPage';

export function App() {
  return (
    <ProgressProvider>
      <HashRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/lesson/:lessonId" element={<LessonPage />} />
            <Route path="/exams" element={<ExamHubPage />} />
            <Route path="/exam/:level" element={<ExamPage />} />
            <Route path="/games" element={<GamesPage />} />
            <Route path="/practice/:level" element={<PracticePage />} />
            <Route path="/tutor" element={<TutorPage />} />
            <Route path="/tutor/:unitId" element={<TutorPage />} />
            <Route path="/review" element={<ReviewPage />} />
            <Route path="/phonetics" element={<PhoneticsPage />} />
            <Route path="/hanzi" element={<HanziPage />} />
            <Route path="/vocab" element={<VocabBankPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </HashRouter>
    </ProgressProvider>
  );
}

export default App;
