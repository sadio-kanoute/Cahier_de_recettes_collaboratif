const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const uri = `mongodb+srv://sadiokanoute_db_user:${process.env.MONGO_PASSWORD}@cluster0.yhizveg.mongodb.net/cahier-recettes?appName=Cluster0`;
    
    await mongoose.connect(uri);
    console.log('✅ MongoDB connecté avec succès');
  } catch (error) {
    console.error('❌ Erreur de connexion MongoDB:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
