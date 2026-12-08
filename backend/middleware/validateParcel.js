function validateParcel(req, res, next) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;

  if (!originHubId || typeof originHubId !== 'string' || !originHubId.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Origin hub is required',
    });
  }

  if (!destinationCity || typeof destinationCity !== 'string' || !destinationCity.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Destination city is required',
    });
  }

  const numericWeight = Number(weightKg);
  if (weightKg === undefined || weightKg === null || weightKg === '' || Number.isNaN(numericWeight)) {
    return res.status(400).json({
      success: false,
      message: 'Weight must be a valid number',
    });
  }

  if (numericWeight < 0.1 || numericWeight > 30) {
    return res.status(400).json({
      success: false,
      message: 'Weight must be between 0.1 kg and 30 kg',
    });
  }

  if (serviceType !== undefined && !['standard', 'express'].includes(serviceType)) {
    return res.status(400).json({
      success: false,
      message: 'Service type must be either standard or express',
    });
  }

  req.body.weightKg = numericWeight;
  req.body.destinationCity = destinationCity.trim();
  next();
}

module.exports = validateParcel;
