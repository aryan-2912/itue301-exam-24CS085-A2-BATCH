const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const parcelEvents = require('../events/parcelEvents');

const NEXT_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

function generateTrackingId() {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `SP${Date.now()}${randomDigits}`;
}

async function findParcelByIdOrTracking(id) {
  if (id.startsWith('SP')) {
    return Parcel.findOne({ trackingId: id });
  }
  return Parcel.findById(id);
}

async function bookParcel(req, res, next) {
  try {
    const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body;

    const hub = await Hub.findById(originHubId);
    if (!hub || !hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'Origin hub is missing or non-operational',
      });
    }

    const multiplier = serviceType === 'express' ? 1.5 : 1;
    const charge = Math.round((50 + 20 * weightKg) * multiplier);

    const parcel = await Parcel.create({
      trackingId: generateTrackingId(),
      customerId: req.user.id,
      originHubId: hub._id,
      destinationCity,
      weightKg,
      serviceType,
      charge,
    });

    const customer = await Customer.findById(req.user.id).select('email').lean();
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      customerEmail: customer ? customer.email : 'unknown',
    });

    res.status(201).json({
      success: true,
      parcel,
    });
  } catch (err) {
    next(err);
  }
}

async function getMyParcels(req, res, next) {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city')
      .lean();

    res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    next(err);
  }
}

async function getAllParcels(req, res, next) {
  try {
    const parcels = await Parcel.find()
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city')
      .populate('customerId', 'name email')
      .lean();

    res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    next(err);
  }
}

async function cancelParcel(req, res, next) {
  try {
    const parcel = await findParcelByIdOrTracking(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: only the parcel owner can cancel this booking',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a parcel with status "${parcel.status}"`,
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();

    res.status(200).json({
      success: true,
      parcel,
    });
  } catch (err) {
    next(err);
  }
}

async function updateParcelStatus(req, res, next) {
  try {
    const parcel = await findParcelByIdOrTracking(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    const expectedNext = NEXT_STATUS[parcel.status];
    if (!expectedNext) {
      return res.status(400).json({
        success: false,
        message: `Parcel in "${parcel.status}" status cannot be advanced further`,
      });
    }

    if (req.body && req.body.status && req.body.status !== expectedNext) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition: "${parcel.status}" can only move to "${expectedNext}"`,
      });
    }

    parcel.status = expectedNext;
    await parcel.save();

    res.status(200).json({
      success: true,
      parcel,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  bookParcel,
  getMyParcels,
  getAllParcels,
  cancelParcel,
  updateParcelStatus,
};
