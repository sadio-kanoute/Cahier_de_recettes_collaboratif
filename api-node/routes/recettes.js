const express = require('express');
const router = express.Router();
const recettesController = require('../controllers/recettesController');
const auth = require('../middleware/auth');

router.get('/', recettesController.getRecettes);
router.get('/:id', recettesController.getRecetteById);
router.post('/', auth, recettesController.createRecette);
router.put('/:id', auth, recettesController.updateRecette);
router.delete('/:id', auth, recettesController.deleteRecette);

// Commentaires
router.get('/:id/commentaires', recettesController.getCommentaires);
router.post('/:id/commentaires', auth, recettesController.addCommentaire);

module.exports = router;
