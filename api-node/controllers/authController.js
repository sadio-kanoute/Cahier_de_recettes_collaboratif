const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Utilisateur = require('../models/Utilisateur');

const createToken = (user) =>
  jwt.sign(
    { id: user._id, email: user.email, nom: user.nom },
    process.env.JWT_SECRET || 'secret_dev_basic',
    { expiresIn: '7d' }
  );

exports.register = async (req, res) => {
  try {
    const { nom, email, motDePasse } = req.body;

    if (!nom || !email || !motDePasse) {
      return res.status(400).json({ error: 'nom, email et motDePasse sont obligatoires' });
    }

    const existingUser = await Utilisateur.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(400).json({ error: 'Cet email est déjà utilisé' });
    }

    const utilisateur = await Utilisateur.create({
      nom,
      email,
      motDePasse: await bcrypt.hash(motDePasse, 10),
    });

    return res.status(201).json({
      message: 'Compte créé avec succès',
      token: createToken(utilisateur),
      utilisateur,
    });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, motDePasse } = req.body;

    if (!email || !motDePasse) {
      return res.status(400).json({ error: 'email et motDePasse sont obligatoires' });
    }

    const utilisateur = await Utilisateur.findOne({ email: email.toLowerCase().trim() }).select('+motDePasse');
    if (!utilisateur) {
      return res.status(401).json({ error: 'Identifiants invalides' });
    }

    const ok = await bcrypt.compare(motDePasse, utilisateur.motDePasse);
    if (!ok) {
      return res.status(401).json({ error: 'Identifiants invalides' });
    }

    return res.json({
      message: 'Connexion réussie',
      token: createToken(utilisateur),
      utilisateur,
    });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};