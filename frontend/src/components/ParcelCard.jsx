const STATUS_CLASSES = {
  booked: 'badge-booked',
  'in-transit': 'badge-in-transit',
  'out-for-delivery': 'badge-out-for-delivery',
  delivered: 'badge-delivered',
  cancelled: 'badge-cancelled',
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const statusClass = STATUS_CLASSES[status] || 'badge-cancelled';

  return (
    <article className="card parcel-card">
      <div className="parcel-card-top">
        <span className="tracking-id">{trackingId}</span>
        <div className="badges">
          {serviceType === 'express' && <span className="badge badge-express">EXPRESS</span>}
          <span className={`badge ${statusClass}`}>{status}</span>
        </div>
      </div>

      <div className="parcel-meta">
        <div>
          <span className="meta-label">Destination</span>
          <span>{destinationCity}</span>
        </div>
        <div>
          <span className="meta-label">Weight</span>
          <span>{weightKg} kg</span>
        </div>
        <div>
          <span className="meta-label">Service</span>
          <span style={{ textTransform: 'capitalize' }}>{serviceType}</span>
        </div>
        <div>
          <span className="meta-label">Charge</span>
          <span>Rs. {charge}</span>
        </div>
      </div>

      {status === 'booked' && (
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => onCancel(trackingId)}
        >
          Cancel
        </button>
      )}
    </article>
  );
}
