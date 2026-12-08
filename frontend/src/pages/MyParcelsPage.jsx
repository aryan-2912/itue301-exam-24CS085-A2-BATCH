import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function fetchMyParcels() {
      setLoading(true);
      setError('');

      try {
        const res = await fetch(`${API_URL}/api/v1/parcels/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        if (!res.ok) {
          throw new Error('Failed to fetch');
        }

        const data = await res.json();
        if (active) {
          setParcels(data.parcels || []);
        }
      } catch {
        if (active) {
          setError('Unable to load your parcels. Please try again.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchMyParcels();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  async function handleCancel(trackingId) {
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/parcels/${trackingId}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Unable to cancel parcel.');
        return;
      }

      setParcels((prev) =>
        prev.map((p) => (p.trackingId === trackingId ? { ...p, status: 'cancelled' } : p))
      );
    } catch {
      setError('Unable to cancel parcel. Please try again.');
    }
  }

  const filteredParcels =
    statusFilter === 'all' ? parcels : parcels.filter((p) => p.status === statusFilter);

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Parcels</h1>
          <p className="page-subtitle">Track active shipments and manage booked parcels.</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <label htmlFor="statusFilter" className="meta-label" style={{ margin: 0 }}>
            Filter:
          </label>
          <select
            id="statusFilter"
            className="form-control"
            style={{ width: 'auto', minWidth: 160 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="booked">Booked</option>
            <option value="in-transit">In Transit</option>
            <option value="out-for-delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card state-box">Loading your parcels...</div>
      ) : filteredParcels.length === 0 ? (
        <div className="card state-box">
          <p style={{ marginBottom: 12 }}>
            {parcels.length === 0
              ? 'You have not booked any parcels yet.'
              : 'No parcels match the selected status filter.'}
          </p>
          {parcels.length === 0 && (
            <Link to="/book" className="btn btn-primary">
              Book Your First Parcel
            </Link>
          )}
        </div>
      ) : (
        <div className="parcel-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel.trackingId}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </main>
  );
}
