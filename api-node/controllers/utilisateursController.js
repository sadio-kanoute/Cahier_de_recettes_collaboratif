const Utilisateur = require('../models/Utilisateur');
const bcrypt = require('bcryptjs');

// Récupérer tous les utilisateurs
exports.getUtilisateurs = async (req, res) => {
  try {
    const utilisateurs = await Utilisateur.find().select('-motDePasse');
    res.json(utilisateurs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Récupérer un utilisateur par ID
exports.getUtilisateurById = async (req, res) => {
  try {
    const utilisateur = await Utilisateur.findById(req.params.id).select('-motDePasse');
    if (!utilisateur) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    res.json(utilisateur);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Créer un utilisateur
exports.createUtilisateur = async (req, res) => {
  try {
    const { nom, email, motDePasse, bio, photo } = req.body;

    if (!nom || !email || !motDePasse) {
      return res.status(400).json({ error: 'nom, email et motDePasse sont obligatoires' });
    }

    const existingUser = await Utilisateur.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(400).json({ error: 'Cet email est déjà utilisé' });
    }

    const newUtilisateur = new Utilisateur({
      nom,
      email,
      motDePasse: await bcrypt.hash(motDePasse, 10),
      bio,
      photo,
    });

    await newUtilisateur.save();
    res.status(201).json({ message: 'Utilisateur créé avec succès', utilisateur: newUtilisateur });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// Modifier un utilisateur
exports.updateUtilisateur = async (req, res) => {
  try {
    const updateData = { ...req.body };

    if (updateData.email) {
      updateData.email = updateData.email.toLowerCase().trim();
    }

    if (updateData.motDePasse) {
      updateData.motDePasse = await bcrypt.hash(updateData.motDePasse, 10);
    }

    const utilisateur = await Utilisateur.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true }).select('-motDePasse');
    if (!utilisateur) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    res.json(utilisateur);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// Supprimer un utilisateur
exports.deleteUtilisateur = async (req, res) => {
  try {
    const utilisateur = await Utilisateur.findByIdAndDelete(req.params.id);
    if (!utilisateur) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    res.json({ message: 'Utilisateur supprimé' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
