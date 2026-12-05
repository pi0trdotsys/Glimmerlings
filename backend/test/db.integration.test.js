// Integration tests: run the real SQL from db.js against Postgres.
// Skipped unless TEST_DATABASE_URL is set (CI provides a postgres:16 service).
// WARNING: they TRUNCATE the creatures and world_meta tables - use a throwaway database.
// A separate variable is used on purpose, so a real DATABASE_URL in your shell is never touched.

const test = require('node:test');
const assert = require('node:assert/strict');

const hasDb = Boolean(process.env.TEST_DATABASE_URL);
const opts = { skip: hasDb ? false : 'TEST_DATABASE_URL is not set' };

// db.js reads DATABASE_URL when it is loaded, so point it at the test database first.
// Only load db.js when a test database is configured; otherwise this file is a no-op.
if (hasDb) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
const db = hasDb ? require('../src/db') : null;

// REAL columns are 4-byte floats, so use values that are exact in float32.
function world({ tick = 120, creatures = 2 } = {}) {
  return {
    tick,
    stats: { totalBorn: 9, totalDied: 4, bestGeneration: 3 },
    creatures: Array.from({ length: creatures }, (_, i) => ({
      id: i + 1,
      x: 10.5 + i,
      y: 20.25 + i,
      energy: 55.5,
      age: 7,
      generation: 2,
      color: 200,
      genome: Float32Array.from([0.5, -0.25, 1, -1]),
    })),
  };
}

async function reset() {
  await db.pool.query('TRUNCATE creatures');
  await db.pool.query('DELETE FROM world_meta');
}

test.before(async () => {
  if (!hasDb) return;
  await db.init();
});

test.beforeEach(async () => {
  if (!hasDb) return;
  await reset();
});

test.after(async () => {
  if (!hasDb) return;
  await db.pool.end();
});

test('init is idempotent', opts, async () => {
  await db.init();
  await db.init();
  const { rows } = await db.pool.query(
    "SELECT table_name FROM information_schema.tables WHERE table_name IN ('world_meta','creatures') ORDER BY 1"
  );
  assert.deepEqual(rows.map((r) => r.table_name), ['creatures', 'world_meta']);
});

test('loadSnapshot returns null for an empty database', opts, async () => {
  assert.equal(await db.loadSnapshot(), null);
});

test('a saved world loads back with the same state', opts, async () => {
  const original = world();
  await db.saveSnapshot(original);
  const snap = await db.loadSnapshot();
  assert.equal(snap.tick, original.tick);
  assert.deepEqual(snap.stats, original.stats);
  assert.deepEqual(snap.food, []);
  assert.equal(snap.creatures.length, 2);
  const byId = new Map(snap.creatures.map((c) => [c.id, c]));
  for (const c of original.creatures) {
    const loaded = byId.get(c.id);
    assert.ok(loaded, `creature ${c.id} missing`);
    assert.equal(loaded.x, c.x);
    assert.equal(loaded.y, c.y);
    assert.equal(loaded.energy, c.energy);
    assert.equal(loaded.age, c.age);
    assert.equal(loaded.generation, c.generation);
    assert.equal(loaded.color, c.color);
    assert.ok(loaded.genome instanceof Float32Array);
    assert.deepEqual(loaded.genome, c.genome);
  }
});

test('ids come back as numbers, even for BIGINT columns', opts, async () => {
  await db.saveSnapshot(world({ tick: 3000000000 }));
  const snap = await db.loadSnapshot();
  assert.equal(snap.tick, 3000000000);
  assert.ok(snap.creatures.every((c) => typeof c.id === 'number'));
});

test('a new snapshot replaces the previous one', opts, async () => {
  await db.saveSnapshot(world({ creatures: 3 }));
  await db.saveSnapshot(world({ tick: 500, creatures: 1 }));
  const snap = await db.loadSnapshot();
  assert.equal(snap.tick, 500);
  assert.equal(snap.creatures.length, 1);
  const { rows } = await db.pool.query('SELECT count(*)::int AS n FROM world_meta');
  assert.equal(rows[0].n, 1); // the metadata row is updated, not duplicated
});

test('loadSnapshot returns null when the saved world has no creatures', opts, async () => {
  await db.saveSnapshot(world({ creatures: 0 }));
  assert.equal(await db.loadSnapshot(), null);
});

test('a failed save rolls back and keeps the previous snapshot', opts, async () => {
  await db.saveSnapshot(world({ tick: 100, creatures: 2 }));
  const broken = world({ tick: 999, creatures: 2 });
  broken.creatures[1].id = broken.creatures[0].id; // duplicate primary key
  await assert.rejects(db.saveSnapshot(broken));
  const snap = await db.loadSnapshot();
  assert.equal(snap.tick, 100);
  assert.equal(snap.creatures.length, 2);
});
