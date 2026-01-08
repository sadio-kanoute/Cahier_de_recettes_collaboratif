const mongoose = require('mongoose');

const utilisateurSchema = new mongoose.Schema(
  {
    nom: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    motDePasse: {
      type: String,
      required: true,
    },
    bio: String,
    photo: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Utilisateur', utilisateurSchema);
