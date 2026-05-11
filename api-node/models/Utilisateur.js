const mongoose = require('mongoose');

const utilisateurSchema = new mongoose.Schema(
  {
    nom: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    motDePasse: {
      type: String,
      required: true,
      select: false,
    },
    bio: String,
    photo: String,
  },
  { timestamps: true }
);

utilisateurSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.motDePasse;
    return ret;
  },
});

utilisateurSchema.set('toObject', {
  transform: (doc, ret) => {
    delete ret.motDePasse;
    return ret;
  },
});

module.exports = mongoose.model('Utilisateur', utilisateurSchema);
