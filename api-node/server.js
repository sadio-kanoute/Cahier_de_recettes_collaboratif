require('dotenv').config();
const express = require('express');
const connectDB = require('./config/db');
const fs = require('fs');
const path = require('path');
const YAML = require('yaml');
const swaggerUi = require('swagger-ui-express');

const app = express();

// Connexion à MongoDB
connectDB();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Swagger
const swaggerFile = fs.readFileSync(path.join(__dirname, 'swagger.yaml'), 'utf8');
const swaggerSpec = YAML.parse(swaggerFile);

// Routes de base
app.get('/', (req, res) => {
  res.json({ message: 'Bienvenue sur l\'API Cahier de Recettes 🍝' });
});

// Routes API
app.use('/api/recettes', require('./routes/recettes'));
app.use('/api/utilisateurs', require('./routes/utilisateurs'));
app.use('/api/auth', require('./routes/auth'));

// Documentation API
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Gestion des erreurs génériques
app.use((err, req, res, next) => {
  console.error('Erreur:', err);
  res.status(err?.status || 500).json({ error: err?.message || 'Erreur serveur' });
});

// Démarrage du serveur
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Serveur démarré sur le port ${PORT}`);
});
