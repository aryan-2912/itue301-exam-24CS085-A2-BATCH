const Hub = require('../models/Hub');
const { hubCache, HUBS_CACHE_KEY } = require('../config/cache');

async function getHubs(req, res, next) {
  try {
    const cachedHubs = hubCache.get(HUBS_CACHE_KEY);
    if (cachedHubs) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        hubs: cachedHubs,
      });
    }

    const hubs = await Hub.find().sort({ name: 1 }).lean();
    hubCache.set(HUBS_CACHE_KEY, hubs);
    res.set('X-Cache', 'MISS');

    res.status(200).json({
      success: true,
      hubs,
    });
  } catch (err) {
    next(err);
  }
}

async function toggleHubOperational(req, res, next) {
  try {
    const hub = await Hub.findById(req.params.id);
    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found',
      });
    }

    hub.isOperational = !hub.isOperational;
    await hub.save();
    hubCache.del(HUBS_CACHE_KEY);

    res.status(200).json({
      success: true,
      hub,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getHubs, toggleHubOperational };
