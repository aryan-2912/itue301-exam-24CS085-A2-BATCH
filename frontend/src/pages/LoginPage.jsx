import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (token) {
    return <Navigate to={role === 'agent' ? '/agent' : '/my-parcels'} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const endpoint = isRegister ? '/api/v1/auth/register' : '/api/v1/auth/login';
      const payload = isRegister ? { name, email, password, phone } : { email, password };

      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Authentication failed');
        return;
      }

      if (isRegister) {
        setSuccessMsg('Account created. You can now sign in.');
        setIsRegister(false);
        setPassword('');
        return;
      }

      login(data.token, data.customer);
      navigate(data.customer.role === 'agent' ? '/agent' : '/my-parcels', { replace: true });
    } catch {
      setError('Network error. Please ensure the server is running.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="container">
      <div className="auth-wrapper card">
        <h1 className="page-title">{isRegister ? 'Create Account' : 'Sign in to SwiftParcel'}</h1>
        <p className="page-subtitle">
          {isRegister
            ? 'Register as a customer to book and track parcels.'
            : 'Enter your credentials to manage your courier bookings.'}
        </p>

        {error && <div className="alert alert-error section-gap">{error}</div>}
        {successMsg && <div className="alert alert-success section-gap">{successMsg}</div>}

        <form onSubmit={handleSubmit} className="section-gap">
          {isRegister && (
            <>
              <div className="form-group">
                <label className="form-label" htmlFor="name">
                  Full Name
                </label>
                <input
                  id="name"
                  className="form-control"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="phone">
                  Phone Number
                </label>
                <input
                  id="phone"
                  className="form-control"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="email">
              Email Address
            </label>
            <input
              id="email"
              className="form-control"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              className="form-control"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? 'Please wait...' : isRegister ? 'Register' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: 16, textAlign: 'center', fontSize: '0.875rem' }}>
          <button
            type="button"
            className="btn btn-outline btn-full"
            onClick={() => {
              setIsRegister((prev) => !prev);
              setError('');
              setSuccessMsg('');
            }}
          >
            {isRegister ? 'Already have an account? Sign In' : 'New customer? Create an account'}
          </button>
        </div>
      </div>
    </main>
  );
}
