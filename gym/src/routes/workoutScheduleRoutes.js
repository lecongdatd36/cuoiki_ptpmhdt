const express = require('express');
const router = express.Router();
const WorkoutScheduleController = require('../controllers/workoutScheduleController');
const authMiddleware = require('../middleware/auth');
const { createWorkoutSchedulesTable } = require('../utils/createWorkoutSchedulesTable');

const workoutScheduleController = new WorkoutScheduleController();

// Create new workout schedule
router.post('/', authMiddleware.auth(), workoutScheduleController.createSchedule);

// Get schedules (for member, trainer, or admin)
router.get('/', authMiddleware.auth(), workoutScheduleController.getSchedules);

// Get schedule by ID
router.get('/:id', authMiddleware.auth(), workoutScheduleController.getScheduleById);

// Update schedule
router.put('/:id', authMiddleware.auth(), workoutScheduleController.updateSchedule);

// Cancel schedule
router.patch('/:id/cancel', authMiddleware.auth(), workoutScheduleController.cancelSchedule);

// Get available time slots
router.get('/available-slots', authMiddleware.auth(), workoutScheduleController.getAvailableSlots);

// Update schedule status
router.patch('/:id/status', authMiddleware.auth(['ADMIN', 'STAFF']), workoutScheduleController.updateScheduleStatus);

module.exports = router;