const express = require('express');
const {
  listMedicines,
  getMedicineById,
  createMedicine,
  updateMedicine,
  toggleMedicineStatus,
  deleteMedicine,
} = require('../controllers/medicineController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);

router.get('/', listMedicines);
router.post('/', createMedicine);
router.get('/:id', getMedicineById);
router.put('/:id', updateMedicine);
router.patch('/:id/status', toggleMedicineStatus);
router.delete('/:id', deleteMedicine);

module.exports = router;
