const express = require('express');
const router = express.Router();
const FacilityController = require('../controllers/facilityController');
const authMiddleware = require('../middleware/auth');

const facilityController = new FacilityController();

// Get all facilities (public)
router.get('/', facilityController.getAllFacilities);

// Get facility by ID (public)
router.get('/:id', facilityController.getFacilityById);

// Get available facilities for a time slot (public)
router.get('/available/slots', facilityController.getAvailableFacilities);

// Create new facility (admin only)
router.post('/', authMiddleware.auth(['ADMIN']), facilityController.createFacility);

// Update facility (admin only)
router.put('/:id', authMiddleware.auth(['ADMIN']), facilityController.updateFacility);

// Delete facility (admin only)
router.delete('/:id', authMiddleware.auth(['ADMIN']), facilityController.deleteFacility);

module.exports = router;