const Recette = require('../models/Recette');

// Récupérer toutes les recettes (filtrage et tri)
exports.getRecettes = async (req, res) => {
  try {
    const { ingredient, auteur, sort = 'date', order = 'desc' } = req.query;

    const filter = {};
    if (ingredient) {
      filter.ingredients = { $regex: new RegExp(ingredient, 'i') };
    }
    if (auteur) {
      filter.auteur = auteur; // auteur id
    }

    let query = Recette.find(filter).populate('auteur', 'nom email');

    if (sort === 'date') {
      const direction = order === 'asc' ? 1 : -1;
      query = query.sort({ createdAt: direction });
      const recettes = await query.exec();
      return res.json(recettes);
    }

    // Tri par popularité (nombre de commentaires)
    const recettes = await query.lean().exec();
    if (sort === 'popularite') {
      const direction = order === 'asc' ? 1 : -1;
      recettes.sort((a, b) => (a.commentaires?.length || 0) - (b.commentaires?.length || 0));
      if (direction === -1) recettes.reverse();
    }
    res.json(recettes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Récupérer une recette par ID
exports.getRecetteById = async (req, res) => {
  try {
    const recette = await Recette.findById(req.params.id).populate('auteur', 'nom email');
    if (!recette) return res.status(404).json({ error: 'Recette non trouvée' });
    res.json(recette);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Créer une recette
exports.createRecette = async (req, res) => {
  try {
    const { titre, ingredients, etapes } = req.body;
    if (!titre) return res.status(400).json({ error: 'Le champ "titre" est obligatoire' });
    if (!ingredients || !Array.isArray(ingredients) || ingredients.length === 0) {
      return res.status(400).json({ error: 'Le champ "ingredients" doit contenir au moins un élément' });
    }
    if (!etapes || !Array.isArray(etapes) || etapes.length === 0) {
      return res.status(400).json({ error: 'Le champ "etapes" doit contenir au moins une étape' });
    }
    const newRecette = new Recette({
      ...req.body,
      auteur: req.user?.id || req.body.auteur,
    });
    await newRecette.save();
    res.status(201).json(newRecette);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// Modifier une recette
exports.updateRecette = async (req, res) => {
  try {
    const recette = await Recette.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!recette) return res.status(404).json({ error: 'Recette non trouvée' });
    res.json(recette);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// Supprimer une recette
exports.deleteRecette = async (req, res) => {
  try {
    const recette = await Recette.findByIdAndDelete(req.params.id);
    if (!recette) return res.status(404).json({ error: 'Recette non trouvée' });
    res.json({ message: 'Recette supprimée' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Ajouter un commentaire à une recette
exports.addCommentaire = async (req, res) => {
  try {
    const { contenu, note, auteur } = req.body;
    if (!contenu || !contenu.trim()) {
      return res.status(400).json({ error: 'Le contenu du commentaire est obligatoire' });
    }
    if (note && (note < 1 || note > 5)) {
      return res.status(400).json({ error: 'La note doit être comprise entre 1 et 5' });
    }
    const recette = await Recette.findById(req.params.id);
    if (!recette) return res.status(404).json({ error: 'Recette non trouvée' });

    recette.commentaires.push({
      contenu: contenu.trim(),
      note,
      auteur: req.user?.id || auteur,
    });
    await recette.save();
    res.status(201).json({ message: 'Commentaire ajouté', commentaires: recette.commentaires });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// Récupérer les commentaires d'une recette
exports.getCommentaires = async (req, res) => {
  try {
    const recette = await Recette.findById(req.params.id).populate('commentaires.auteur', 'nom email');
    if (!recette) return res.status(404).json({ error: 'Recette non trouvée' });
    res.json(recette.commentaires || []);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
