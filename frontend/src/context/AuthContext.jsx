import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

function readStoredAuth() {
  try {
    const token = localStorage.getItem('sp_token');
    const rawCustomer = localStorage.getItem('sp_customer');
    if (!token || !rawCustomer) {
      return { token: null, customer: null, role: null };
    }
    const customer = JSON.parse(rawCustomer);
    return { token, customer, role: customer?.role || null };
  } catch {
    return { token: null, customer: null, role: null };
  }
}

export function AuthProvider({ children }) {
  const initial = readStoredAuth();
  const [token, setToken] = useState(initial.token);
  const [customer, setCustomer] = useState(initial.customer);
  const [role, setRole] = useState(initial.role);

  function login(nextToken, nextCustomer) {
    localStorage.setItem('sp_token', nextToken);
    localStorage.setItem('sp_customer', JSON.stringify(nextCustomer));
    setToken(nextToken);
    setCustomer(nextCustomer);
    setRole(nextCustomer?.role || null);
  }

  function logout() {
    localStorage.removeItem('sp_token');
    localStorage.removeItem('sp_customer');
    setToken(null);
    setCustomer(null);
    setRole(null);
  }

  return (
    <AuthContext.Provider value={{ customer, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
