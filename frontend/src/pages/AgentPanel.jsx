import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

const NEXT_STATUS_LABEL = {
  booked: 'Mark In Transit',
  'in-transit': 'Mark Out for Delivery',
  'out-for-delivery': 'Mark Delivered',
};

export default function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadAgentData() {
      setLoading(true);
      setError('');
      try {
        const [hubsRes, parcelsRes] = await Promise.all([
          fetch(`${API_URL}/api/v1/hubs`),
          fetch(`${API_URL}/api/v1/parcels`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (parcelsRes.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        const hubsData = await hubsRes.json();
        const parcelsData = await parcelsRes.json();

        if (!hubsRes.ok || !parcelsRes.ok) {
          throw new Error('Failed to load agent data');
        }

        if (active) {
          setHubs(hubsData.hubs || []);
          setParcels(parcelsData.parcels || []);
        }
      } catch {
        if (active) {
          setError('Unable to load agent dashboard data.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadAgentData();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  async function handleToggleHub(hubId) {
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/hubs/${hubId}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Unable to update hub status.');
        return;
      }

      setHubs((prev) => prev.map((h) => (h._id === hubId ? data.hub : h)));
    } catch {
      setError('Unable to update hub status.');
    }
  }

  async function handleAdvanceStatus(parcelId) {
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/parcels/${parcelId}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Unable to advance parcel status.');
        return;
      }

      setParcels((prev) =>
        prev.map((p) => (p._id === parcelId ? { ...p, status: data.parcel.status } : p))
      );
    } catch {
      setError('Unable to advance parcel status.');
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Agent Operations Panel</h1>
          <p className="page-subtitle">Manage hub availability and advance parcel delivery statuses.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card state-box">Loading agent operations...</div>
      ) : (
        <>
          <section className="card">
            <h2 style={{ fontSize: '1.1rem', marginBottom: 12 }}>Courier Hubs</h2>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Hub Name</th>
                    <th>City</th>
                    <th>Pincode</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {hubs.map((hub) => (
                    <tr key={hub._id}>
                      <td>{hub.name}</td>
                      <td>{hub.city}</td>
                      <td>{hub.pincode}</td>
                      <td>
                        <span
                          className={`badge ${
                            hub.isOperational ? 'badge-delivered' : 'badge-cancelled'
                          }`}
                        >
                          {hub.isOperational ? 'Operational' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline"
                          onClick={() => handleToggleHub(hub._id)}
                        >
                          {hub.isOperational ? 'Disable' : 'Enable'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card section-gap">
            <h2 style={{ fontSize: '1.1rem', marginBottom: 12 }}>All Shipments</h2>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Tracking ID</th>
                    <th>Customer</th>
                    <th>Destination</th>
                    <th>Service</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {parcels.map((parcel) => (
                    <tr key={parcel._id}>
                      <td className="tracking-id">{parcel.trackingId}</td>
                      <td>{parcel.customerId?.name || 'Customer'}</td>
                      <td>{parcel.destinationCity}</td>
                      <td style={{ textTransform: 'capitalize' }}>{parcel.serviceType}</td>
                      <td>
                        <span className={`badge badge-${parcel.status}`}>{parcel.status}</span>
                      </td>
                      <td>
                        {NEXT_STATUS_LABEL[parcel.status] ? (
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => handleAdvanceStatus(parcel._id)}
                          >
                            {NEXT_STATUS_LABEL[parcel.status]}
                          </button>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>No actions</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {parcels.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                        No parcels booked yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
