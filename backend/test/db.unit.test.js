// Unit tests for db.js with a fake pg pool: they check the logic around the SQL
// (statement order, parameters, row mapping, rollback), not the SQL itself -
// db.integration.test.js runs the real statements against Postgres.

const test = require('node:test');
const assert = require('node:assert/strict');

const db = require('../src/db');

// `new Pool()` does not connect until the first query, so the real pool is
// harmless here; each test swaps the two methods db.js calls on it.
function fakePool({ queryResults = [], failOn = null } = {}) {
  const calls = [];
  const client = {
    released: 0,
    async query(sql, params) {
      calls.push({ sql: sql.trim(), params });
      if (failOn && failOn(sql, params)) throw new Error('boom');
      return { rows: [] };
    },
    release() {
      client.released += 1;
    },
  };
  const results = [...queryResults];
  db.pool.connect = async () => client;
  db.pool.query = async (sql, params) => {
    calls.push({ sql: sql.trim(), params });
    return results.shift() ?? { rows: [] };
  };
  return { calls, client };
}

const statement = (call) => call.sql.split(/\s+/)[0].toUpperCase();

function world(creatureCount = 2) {
  return {
    tick: 120,
    stats: { totalBorn: 9, totalDied: 4, bestGeneration: 3 },
    creatures: Array.from({ length: creatureCount }, (_, i) => ({
      id: i + 1,
      x: 10 + i,
      y: 20 + i,
      energy: 55,
      age: 7,
      generation: 2,
      color: 200,
      genome: Float32Array.from([0.5, -0.25, 1]),
    })),
  };
}

test.after(() => db.pool.end());

test('init creates both tables if they do not exist', async () => {
  const { calls } = fakePool();
  await db.init();
  assert.equal(calls.length, 2);
  assert.match(calls[0].sql, /CREATE TABLE IF NOT EXISTS world_meta/);
  assert.match(calls[1].sql, /CREATE TABLE IF NOT EXISTS creatures/);
});

test('saveSnapshot writes inside one transaction in the right order', async () => {
  const { calls, client } = fakePool();
  await db.saveSnapshot(world(2));
  assert.deepEqual(calls.map(statement), ['BEGIN', 'TRUNCATE', 'INSERT', 'INSERT', 'INSERT', 'COMMIT']);
  assert.match(calls[1].sql, /TRUNCATE creatures/);
  assert.match(calls[4].sql, /INSERT INTO world_meta/);
  assert.equal(client.released, 1);
});

test('saveSnapshot stores each genome as a JSON array and passes the stats', async () => {
  const { calls } = fakePool();
  await db.saveSnapshot(world(1));
  const insertCreature = calls[2];
  assert.deepEqual(insertCreature.params, [1, 10, 20, 55, 7, 2, 200, '[0.5,-0.25,1]']);
  assert.deepEqual(calls[3].params, [120, 9, 4, 3]);
});

test('saveSnapshot with no creatures still truncates and writes the metadata', async () => {
  const { calls } = fakePool();
  await db.saveSnapshot(world(0));
  assert.deepEqual(calls.map(statement), ['BEGIN', 'TRUNCATE', 'INSERT', 'COMMIT']);
});

test('saveSnapshot rolls back, releases the client and rethrows when an insert fails', async () => {
  const { calls, client } = fakePool({ failOn: (sql) => /INSERT INTO creatures/.test(sql) });
  await assert.rejects(db.saveSnapshot(world(2)), /boom/);
  const stmts = calls.map(statement);
  assert.ok(stmts.includes('ROLLBACK'));
  assert.ok(!stmts.includes('COMMIT'));
  assert.equal(client.released, 1);
});

test('loadSnapshot returns null when there is no saved world', async () => {
  const { calls } = fakePool({ queryResults: [{ rows: [] }] });
  assert.equal(await db.loadSnapshot(), null);
  assert.equal(calls.length, 1); // never asks for creatures
});

test('loadSnapshot returns null when the world has no creatures', async () => {
  fakePool({ queryResults: [{ rows: [{ tick: '5', total_born: '1', total_died: '0', best_generation: 0 }] }, { rows: [] }] });
  assert.equal(await db.loadSnapshot(), null);
});

test('loadSnapshot converts BIGINT strings to numbers and genomes to Float32Array', async () => {
  fakePool({
    queryResults: [
      { rows: [{ tick: '3000000000', total_born: '12', total_died: '5', best_generation: 4 }] },
      {
        rows: [
          { id: '77', x: 1.5, y: 2.5, energy: 60, age: 3, generation: 1, color: 120, genome: [0.5, -1, 0.25] },
        ],
      },
    ],
  });
  const snap = await db.loadSnapshot();
  assert.equal(snap.tick, 3000000000);
  assert.deepEqual(snap.stats, { totalBorn: 12, totalDied: 5, bestGeneration: 4 });
  assert.deepEqual(snap.food, []);
  const [c] = snap.creatures;
  assert.equal(c.id, 77);
  assert.equal(typeof c.id, 'number');
  assert.ok(c.genome instanceof Float32Array);
  assert.deepEqual(Array.from(c.genome), [0.5, -1, 0.25]);
});
