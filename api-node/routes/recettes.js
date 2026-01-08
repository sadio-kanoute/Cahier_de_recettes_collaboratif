const express = require('express');
const router = express.Router();
const recettesController = require('../controllers/recettesController');

router.get('/', recettesController.getRecettes);
router.get('/:id', recettesController.getRecetteById);
router.post('/', recettesController.createRecette);
router.put('/:id', recettesController.updateRecette);
router.delete('/:id', recettesController.deleteRecette);

// Commentaires
router.get('/:id/commentaires', recettesController.getCommentaires);
router.post('/:id/commentaires', recettesController.addCommentaire);

module.exports = router;
