import { Link } from 'react-router-dom';
import { Empty } from '../components/Shared.jsx';

export default function NotFound() {
  return (
    <Empty title="Page not found">
      <title>Page not found | DevQnA</title>
      <p>There is nothing at this address.</p>
      <Link className="btn btn--primary" to="/">Go to questions</Link>
    </Empty>
  );
}
