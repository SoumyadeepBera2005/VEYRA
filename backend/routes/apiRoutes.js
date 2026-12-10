const express = require('express');
const { authenticateToken } = require('../middleware/authMiddleware');
const { getSchedule, logDose } = require('../controllers/scheduleController');
const { getHistory } = require('../controllers/historyController');
const { getDashboard } = require('../controllers/dashboardController');
const { getSettings, updateSettings } = require('../controllers/settingsController');
const {
  listAppointments,
  createAppointment,
  updateAppointmentStatus,
  deleteAppointment,
} = require('../controllers/appointmentController');
const {
  upload,
  listDocuments,
  uploadDocument,
  downloadDocument,
  deleteDocument,
} = require('../controllers/lockerController');

const router = express.Router();

router.use(authenticateToken);

router.get('/schedule', getSchedule);
router.post('/logs', logDose);
router.get('/history', getHistory);
router.get('/dashboard', getDashboard);
router.get('/settings', getSettings);
router.put('/settings', updateSettings);

router.get('/appointments', listAppointments);
router.post('/appointments', createAppointment);
router.patch('/appointments/:id/status', updateAppointmentStatus);
router.delete('/appointments/:id', deleteAppointment);

router.get('/locker', listDocuments);
router.post('/locker', upload.single('file'), uploadDocument);
router.get('/locker/:id/file', downloadDocument);
router.delete('/locker/:id', deleteDocument);

module.exports = router;
