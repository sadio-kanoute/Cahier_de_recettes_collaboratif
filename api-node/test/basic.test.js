const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const path = require('node:path');
const { test, beforeEach, afterEach } = require('node:test');

const authMiddlewarePath = path.resolve(__dirname, '../middleware/auth.js');
const authControllerPath = path.resolve(__dirname, '../controllers/authController.js');
const recettesControllerPath = path.resolve(__dirname, '../controllers/recettesController.js');
const utilisateurModelPath = path.resolve(__dirname, '../models/Utilisateur.js');
const recetteModelPath = path.resolve(__dirname, '../models/Recette.js');

function mockModule(modulePath, exports) {
  require.cache[modulePath] = {
    id: modulePath,
    filename: modulePath,
    loaded: true,
    exports,
  };
}

function clearModule(modulePath) {
  delete require.cache[modulePath];
}

function createRes() {
  return {
    statusCode: 200,
    payload: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.payload = data;
      return this;
    },
  };
}

beforeEach(() => {
  process.env.JWT_SECRET = 'test_secret';
  clearModule(authMiddlewarePath);
  clearModule(authControllerPath);
  clearModule(recettesControllerPath);
  clearModule(utilisateurModelPath);
  clearModule(recetteModelPath);
});

afterEach(() => {
  clearModule(authMiddlewarePath);
  clearModule(authControllerPath);
  clearModule(recettesControllerPath);
  clearModule(utilisateurModelPath);
  clearModule(recetteModelPath);
});

test('auth middleware rejects missing token', async () => {
  const auth = require(authMiddlewarePath);
  const req = { headers: {} };
  const res = createRes();
  let nextCalled = false;

  auth(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
  assert.deepEqual(res.payload, { error: 'Token manquant' });
});

test('auth middleware accepts a valid bearer token', async () => {
  const auth = require(authMiddlewarePath);
  const token = jwt.sign({ id: 'user-1', email: 'test@example.com' }, 'test_secret');
  const req = { headers: { authorization: `Bearer ${token}` } };
  const res = createRes();
  let nextCalled = false;

  auth(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(res.statusCode, 200);
  assert.equal(req.user.id, 'user-1');
  assert.equal(req.user.email, 'test@example.com');
});

test('auth middleware rejects invalid token', async () => {
  const auth = require(authMiddlewarePath);
  const req = { headers: { authorization: 'Bearer token_invalide' } };
  const res = createRes();
  let nextCalled = false;

  auth(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
  assert.deepEqual(res.payload, { error: 'Token invalide' });
});

test('register rejects missing fields', async () => {
  mockModule(utilisateurModelPath, {
    findOne: async () => null,
    create: async () => {
      throw new Error('should not be called');
    },
  });

  const authController = require(authControllerPath);
  const req = { body: { nom: 'Mina' } };
  const res = createRes();

  await authController.register(req, res);

  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.payload, { error: 'nom, email et motDePasse sont obligatoires' });
});

test('register hashes password and returns a token', async () => {
  let createdPayload = null;

  mockModule(utilisateurModelPath, {
    findOne: async () => null,
    create: async (payload) => {
      createdPayload = payload;
      return {
        _id: 'user-2',
        nom: payload.nom,
        email: payload.email,
        motDePasse: payload.motDePasse,
      };
    },
  });

  const authController = require(authControllerPath);
  const req = {
    body: {
      nom: 'Mina',
      email: 'mina@example.com',
      motDePasse: 'secret123',
    },
  };
  const res = createRes();

  await authController.register(req, res);

  assert.equal(res.statusCode, 201);
  assert.equal(res.payload.message, 'Compte créé avec succès');
  assert.ok(res.payload.token);
  assert.equal(res.payload.utilisateur.email, 'mina@example.com');
  assert.notEqual(createdPayload.motDePasse, 'secret123');
  assert.equal(await bcrypt.compare('secret123', createdPayload.motDePasse), true);
});

test('register rejects duplicate email', async () => {
  mockModule(utilisateurModelPath, {
    findOne: async () => ({ _id: 'existing-user' }),
    create: async () => {
      throw new Error('should not be called');
    },
  });

  const authController = require(authControllerPath);
  const req = {
    body: {
      nom: 'Mina',
      email: 'mina@example.com',
      motDePasse: 'secret123',
    },
  };
  const res = createRes();

  await authController.register(req, res);

  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.payload, { error: 'Cet email est déjà utilisé' });
});

test('login rejects invalid credentials', async () => {
  mockModule(utilisateurModelPath, {
    findOne: () => ({
      select: async () => null,
    }),
  });

  const authController = require(authControllerPath);
  const req = { body: { email: 'test@example.com', motDePasse: 'bad' } };
  const res = createRes();

  await authController.login(req, res);

  assert.equal(res.statusCode, 401);
  assert.deepEqual(res.payload, { error: 'Identifiants invalides' });
});

test('createRecette uses authenticated user as author', async () => {
  function Recette(doc) {
    Object.assign(this, doc);
    this.save = async () => this;
  }

  Recette.findById = async () => null;
  Recette.find = () => ({ populate: () => ({ sort: () => ({ exec: async () => [] }) }) });
  Recette.findByIdAndUpdate = async () => null;
  Recette.findByIdAndDelete = async () => null;

  mockModule(recetteModelPath, Recette);

  const recettesController = require(recettesControllerPath);
  const req = {
    user: { id: 'user-3' },
    body: {
      titre: 'Cookies',
      ingredients: ['farine', 'sucre'],
      etapes: ['mélanger', 'cuire'],
    },
  };
  const res = createRes();

  await recettesController.createRecette(req, res);

  assert.equal(res.statusCode, 201);
  assert.equal(res.payload.auteur, 'user-3');
  assert.equal(res.payload.titre, 'Cookies');
});

test('getRecettes returns recipes sorted by date', async () => {
  const fakeRecettes = [{ titre: 'A' }, { titre: 'B' }];
  let sortPayload = null;

  mockModule(recetteModelPath, {
    find: () => ({
      populate: () => ({
        sort: (payload) => {
          sortPayload = payload;
          return {
            exec: async () => fakeRecettes,
          };
        },
      }),
      lean: () => ({ exec: async () => fakeRecettes }),
    }),
    findById: async () => null,
    findByIdAndUpdate: async () => null,
    findByIdAndDelete: async () => null,
  });

  const recettesController = require(recettesControllerPath);
  const req = { query: { sort: 'date', order: 'asc' } };
  const res = createRes();

  await recettesController.getRecettes(req, res);

  assert.deepEqual(sortPayload, { createdAt: 1 });
  assert.deepEqual(res.payload, fakeRecettes);
});

test('getRecetteById returns 404 when recipe is missing', async () => {
  mockModule(recetteModelPath, {
    find: () => ({ populate: () => ({ sort: () => ({ exec: async () => [] }) }) }),
    findById: () => ({
      populate: async () => null,
    }),
    findByIdAndUpdate: async () => null,
    findByIdAndDelete: async () => null,
  });

  const recettesController = require(recettesControllerPath);
  const req = { params: { id: 'recipe-1' } };
  const res = createRes();

  await recettesController.getRecetteById(req, res);

  assert.equal(res.statusCode, 404);
  assert.deepEqual(res.payload, { error: 'Recette non trouvée' });
});

test('addCommentaire rejects empty content', async () => {
  mockModule(recetteModelPath, {
    find: () => ({ populate: () => ({ sort: () => ({ exec: async () => [] }) }) }),
    findById: async () => ({
      commentaires: [],
      save: async () => undefined,
    }),
    findByIdAndUpdate: async () => null,
    findByIdAndDelete: async () => null,
  });

  const recettesController = require(recettesControllerPath);
  const req = { params: { id: 'recipe-1' }, body: { contenu: '   ' } };
  const res = createRes();

  await recettesController.addCommentaire(req, res);

  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.payload, { error: 'Le contenu du commentaire est obligatoire' });
});

test('createUtilisateur hashes password and returns user', async () => {
  let createdPayload = null;

  mockModule(utilisateurModelPath, function Utilisateur(doc) {
    Object.assign(this, doc);
    this.save = async () => this;
    createdPayload = doc;
  });
  require.cache[utilisateurModelPath].exports.findOne = async () => null;

  const utilisateursControllerPath = path.resolve(__dirname, '../controllers/utilisateursController.js');
  clearModule(utilisateursControllerPath);
  const utilisateursController = require(utilisateursControllerPath);
  const req = {
    body: {
      nom: 'Sara',
      email: 'sara@example.com',
      motDePasse: 'secret123',
      bio: 'test',
    },
  };
  const res = createRes();

  await utilisateursController.createUtilisateur(req, res);

  assert.equal(res.statusCode, 201);
  assert.equal(res.payload.utilisateur.email, 'sara@example.com');
  assert.notEqual(createdPayload.motDePasse, 'secret123');
  assert.equal(await bcrypt.compare('secret123', createdPayload.motDePasse), true);
});

test('getUtilisateurs returns users without passwords', async () => {
  mockModule(utilisateurModelPath, {
    find: () => ({
      select: async () => ([{ nom: 'A' }, { nom: 'B' }]),
    }),
  });

  const utilisateursControllerPath = path.resolve(__dirname, '../controllers/utilisateursController.js');
  clearModule(utilisateursControllerPath);
  const utilisateursController = require(utilisateursControllerPath);
  const req = {};
  const res = createRes();

  await utilisateursController.getUtilisateurs(req, res);

  assert.deepEqual(res.payload, [{ nom: 'A' }, { nom: 'B' }]);
});