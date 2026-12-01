import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header.jsx';
import RequireAuth from './components/RequireAuth.jsx';
import Home from './pages/Home.jsx';
import QuestionPage from './pages/QuestionPage.jsx';
import Ask from './pages/Ask.jsx';
import Unanswered from './pages/Unanswered.jsx';
import Stats from './pages/Stats.jsx';
import Profile from './pages/Profile.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Moderation from './pages/Moderation.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <main id="main" className="page">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/questions/:id" element={<QuestionPage />} />
          <Route path="/ask" element={<RequireAuth><Ask /></RequireAuth>} />
          <Route path="/unanswered" element={<Unanswered />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/users/:id" element={<Profile />} />
          <Route path="/login" element={<AuthPage key="login" mode="login" />} />
          <Route path="/register" element={<AuthPage key="register" mode="register" />} />
          <Route
            path="/moderation"
            element={<RequireAuth roles={['moderator', 'admin']}><Moderation /></RequireAuth>}
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="site-footer">
        <p>DevQnA is a place to ask beginner questions without feeling silly.</p>
      </footer>
    </>
  );
}
