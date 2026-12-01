import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Logo, MoonIcon, SunIcon } from './Icons.jsx';
import { Avatar } from './Shared.jsx';
import SearchForm from './SearchForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

function ThemeButton() {
  const [theme, setTheme] = useState(
    () => document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
  );
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      className="icon-btn"
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      onClick={() => {
        document.documentElement.dataset.theme = next;
        try {
          localStorage.setItem('devqna-theme', next);
        } catch {
          // Storage can be unavailable; the theme still changes for this visit.
        }
        setTheme(next);
      }}
    >
      {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}

export default function Header() {
  const { user, ready, isModerator, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  // The home hero has its own search box.
  const showSearch = pathname !== '/' || params.has('q') || params.has('tag');

  async function handleLogout() {
    // Leave first, so a protected page does not redirect to the login screen.
    navigate('/');
    try {
      await logout();
      toast('Logged out');
    } catch (error) {
      toast(error.message, 'error');
    }
  }

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link to="/" className="brand"><Logo />DevQnA</Link>
        <nav className="nav" aria-label="Main">
          <NavLink to="/" end>Questions</NavLink>
          <NavLink to="/unanswered">Unanswered</NavLink>
          <NavLink to="/stats">Tag stats</NavLink>
          {isModerator && <NavLink to="/moderation">Moderation</NavLink>}
        </nav>
        <div className="site-header__search">
          {showSearch && <SearchForm key={params.get('q') || ''} initial={params.get('q') || ''} compact />}
        </div>
        <div className="account">
          <ThemeButton />
          {ready && user && (
            <>
              <Link to={`/users/${user.id}`} className="account__me" title="Your profile">
                <Avatar name={user.name} size={30} />
                <span className="account__name">{user.name.split(' ')[0]}</span>
                <span className="rep">{user.reputation}</span>
              </Link>
              <button className="btn btn--quiet btn--small" onClick={handleLogout}>Log out</button>
            </>
          )}
          {ready && !user && (
            <>
              <Link className="btn btn--quiet btn--small" to="/login">Log in</Link>
              <Link className="btn btn--small account__signup" to="/register">Sign up</Link>
            </>
          )}
          <Link className="btn btn--primary btn--small" to="/ask">Ask question</Link>
        </div>
      </div>
    </header>
  );
}
