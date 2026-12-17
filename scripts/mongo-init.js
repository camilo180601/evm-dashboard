// Database initialization script (D-011). The official mongo image runs it once, when the
// container starts with an empty volume. It is idempotent, so running it again changes nothing:
//   docker compose exec mongo mongosh evm /docker-entrypoint-initdb.d/mongo-init.js
//
// The documents follow the Mongoose schema of projects-service
// (services/projects-service/src/projects/schemas): activities are embedded in their project
// (D-003), statusDate is a YYYY-MM-DD string (D-004) and the timestamps are dates.
//
// The reference case below is a copy of packages/reference-case, the one the tests use (D-035).
// mongosh runs this file on its own, without node_modules or a TypeScript build, so it cannot
// import that package. If the reference case changes, change both.

const DATABASE_NAME = process.env.MONGO_INITDB_DATABASE || 'evm';
const PROJECTS = 'projects';
const database = db.getSiblingDB(DATABASE_NAME);

if (!database.getCollectionNames().includes(PROJECTS)) {
  database.createCollection(PROJECTS);
}

// GET /projects lists the newest first, sorting by { createdAt: -1, _id: -1 }. Every other query
// goes by _id, which MongoDB already indexes.
database[PROJECTS].createIndex({ createdAt: -1, _id: -1 }, { name: 'newest_first' });

// The reference case of docs/evm/reference-case.md, with fixed ids so the docs can link to it.
const now = new Date();
const referenceProject = {
  _id: ObjectId('6760f0c2a1b2c3d4e5f60718'),
  name: 'Portal de clientes',
  description: 'Caso de referencia de docs/evm/reference-case.md',
  statusDate: '2026-12-15',
  activities: [
    {
      _id: ObjectId('6760f0c2a1b2c3d4e5f60719'),
      name: 'Diseño',
      budgetAtCompletion: 10000,
      plannedPercent: 50,
      actualPercent: 60,
      actualCost: 4800,
    },
    {
      _id: ObjectId('6760f0c2a1b2c3d4e5f6071a'),
      name: 'Desarrollo',
      budgetAtCompletion: 20000,
      plannedPercent: 50,
      actualPercent: 40,
      actualCost: 8000,
    },
    {
      _id: ObjectId('6760f0c2a1b2c3d4e5f6071b'),
      name: 'Pruebas',
      budgetAtCompletion: 30000,
      plannedPercent: 50,
      actualPercent: 50,
      actualCost: 20000,
    },
  ],
  createdAt: now,
  updatedAt: now,
  __v: 0,
};

if (database[PROJECTS].countDocuments({ _id: referenceProject._id }) === 0) {
  database[PROJECTS].insertOne(referenceProject);
}
