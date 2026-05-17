const express = require('express');
const router = express.Router();
const { symptomCheck, aiStatus } = require('../controllers/aiController');

router.get('/status', aiStatus);
router.post('/symptom-check', symptomCheck);

module.exports = router;
