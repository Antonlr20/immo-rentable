const express = require('express');
const router = express.Router();
const simulationController = require('../controllers/simulationController');

// Sauvegarder une simulation
router.post('/save', simulationController.save);

// Charger une simulation
router.get('/load/:id', simulationController.load);

// Liste des simulations de la session
router.get('/mes-simulations', simulationController.list);

// Supprimer une simulation
router.delete('/delete/:id', simulationController.delete);

module.exports = router;
