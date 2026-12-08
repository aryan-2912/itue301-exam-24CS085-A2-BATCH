import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();

  if (!token) {
    return null;
  }

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to={role === 'agent' ? '/agent' : '/my-parcels'} className="navbar-brand">
          SwiftParcel
        </NavLink>

        <nav className="navbar-links">
          {role !== 'agent' && (
            <>
              <NavLink
                to="/book"
                className={({ isActive }) => `navbar-link ${isActive ? 'active' : ''}`}
              >
                Book Parcel
              </NavLink>
              <NavLink
                to="/my-parcels"
                className={({ isActive }) => `navbar-link ${isActive ? 'active' : ''}`}
              >
                My Parcels
              </NavLink>
            </>
          )}
          {role === 'agent' && (
            <NavLink
              to="/agent"
              className={({ isActive }) => `navbar-link ${isActive ? 'active' : ''}`}
            >
              Agent Panel
            </NavLink>
          )}
        </nav>

        <div className="navbar-user">
          <span>
            {customer?.name} ({role})
          </span>
          <button type="button" className="btn btn-outline" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
