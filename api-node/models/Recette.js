const mongoose = require('mongoose');

const recetteSchema = new mongoose.Schema(
  {
    titre: {
      type: String,
      required: true,
    },
    description: String,
    ingredients: [String],
    etapes: [String],
    tempsPreparation: Number,
    tempsCuisson: Number,
    nombrePersonnes: Number,
    difficulte: {
      type: String,
      enum: ['Facile', 'Moyen', 'Difficile'],
    },
    auteur: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Utilisateur',
    },
    image: String,
    commentaires: [
      {
        auteur: { type: mongoose.Schema.Types.ObjectId, ref: 'Utilisateur' },
        contenu: { type: String, required: true, trim: true },
        note: { type: Number, min: 1, max: 5 },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

recetteSchema.virtual('commentCount').get(function () {
  return Array.isArray(this.commentaires) ? this.commentaires.length : 0;
});

recetteSchema.set('toJSON', { virtuals: true });
recetteSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Recette', recetteSchema);
