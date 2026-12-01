import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SearchIcon } from './Icons.jsx';

export default function SearchForm({ initial = '', compact = false }) {
  const [value, setValue] = useState(initial);
  const navigate = useNavigate();
  return (
    <form
      role="search"
      className={`search ${compact ? 'search--compact' : ''}`}
      onSubmit={(event) => {
        event.preventDefault();
        const q = value.trim();
        navigate(q ? `/?q=${encodeURIComponent(q)}` : '/');
      }}
    >
      <SearchIcon />
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search question titles"
        aria-label="Search question titles"
        maxLength={100}
      />
      {!compact && <button className="btn btn--primary">Search</button>}
    </form>
  );
}
