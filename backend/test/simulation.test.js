const test = require('node:test');
const assert = require('node:assert/strict');

const { randomGenome, genomeSize } = require('../src/neuralNet');
const sim = require('../src/simulation');

const config = sim.getConfig();

function creature(overrides = {}) {
  return {
    id: 1,
    x: 600,
    y: 400,
    energy: 60,
    age: 0,
    generation: 0,
    genome: new Float32Array(genomeSize()), // zero genome: the creature stands still
    color: 0,
    ...overrides,
  };
}

function worldWith(creatures, food = []) {
  return {
    tick: 0,
    creatures,
    food,
    stats: { totalBorn: creatures.length, totalDied: 0, bestGeneration: 0 },
  };
}

test('createWorld seeds the configured population and food inside the world', () => {
  const world = sim.createWorld();
  assert.equal(world.tick, 0);
  assert.equal(world.creatures.length, config.population.start);
  assert.equal(world.food.length, config.food.initial);
  assert.equal(world.stats.totalBorn, config.population.start);
  assert.equal(world.stats.totalDied, 0);
  for (const item of [...world.creatures, ...world.food]) {
    assert.ok(item.x >= 0 && item.x <= sim.WORLD_W);
    assert.ok(item.y >= 0 && item.y <= sim.WORLD_H);
  }
});

test('every creature and food item gets a unique id', () => {
  const world = sim.createWorld();
  const ids = [...world.creatures, ...world.food].map((o) => o.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('restoreIdCounter makes new ids start above the restored ones', () => {
  sim.restoreIdCounter([creature({ id: 500 }), creature({ id: 42 })]);
  const world = sim.createWorld();
  const ids = [...world.creatures, ...world.food].map((o) => o.id);
  assert.ok(Math.min(...ids) > 500);
});

test('getConfig exposes consistent simulation parameters', () => {
  assert.equal(config.world.width, sim.WORLD_W);
  assert.equal(config.world.height, sim.WORLD_H);
  assert.ok(config.population.min < config.population.start);
  assert.ok(config.population.start < config.population.max);
  assert.ok(config.energy.reproduceCost < config.energy.reproduceThreshold);
  assert.ok(config.food.initial <= config.food.cap);
});

test('tick advances the counter and keeps every creature inside the world', () => {
  const world = sim.createWorld();
  for (let i = 0; i < 200; i++) sim.tick(world);
  assert.equal(world.tick, 200);
  for (const c of world.creatures) {
    assert.ok(c.x >= 0 && c.x <= sim.WORLD_W);
    assert.ok(c.y >= 0 && c.y <= sim.WORLD_H);
  }
});

test('a creature that runs out of energy dies and is counted', (t) => {
  t.mock.method(Math, 'random', () => 0.99); // no food spawn, no reproduction
  const world = worldWith([creature({ id: 1, energy: 0.05 })]);
  sim.tick(world);
  assert.ok(!world.creatures.some((c) => c.id === 1));
  assert.equal(world.stats.totalDied, 1);
});

test('population never drops below the minimum: fresh generation-0 creatures arrive', (t) => {
  t.mock.method(Math, 'random', () => 0.99);
  const world = worldWith([creature({ id: 1, energy: 0.05 })]);
  sim.tick(world);
  assert.equal(world.creatures.length, config.population.min);
  assert.ok(world.creatures.every((c) => c.generation === 0));
});

test('eating food within reach restores energy and removes the food', (t) => {
  t.mock.method(Math, 'random', () => 0.99);
  const world = worldWith([creature({ id: 1, x: 100, y: 100, energy: 50 })], [{ id: 900, x: 105, y: 100 }]);
  sim.tick(world);
  const c = world.creatures.find((x) => x.id === 1);
  near(c.energy, 50 - config.energy.decayPerTick + config.energy.gainOnEat);
  assert.ok(!world.food.some((f) => f.id === 900));
});

test('food outside the eat radius is left alone', (t) => {
  t.mock.method(Math, 'random', () => 0.99);
  const world = worldWith([creature({ id: 1, x: 100, y: 100 })], [{ id: 900, x: 400, y: 400 }]);
  sim.tick(world);
  assert.ok(world.food.some((f) => f.id === 900));
});

test('a creature above the energy threshold reproduces and pays the cost', (t) => {
  t.mock.method(Math, 'random', () => 0); // always passes the reproduction roll
  const world = worldWith([creature({ id: 1, energy: 100, generation: 0 })]);
  sim.tick(world);
  const parent = world.creatures.find((c) => c.id === 1);
  const child = world.creatures.find((c) => c.generation === 1);
  assert.ok(child, 'expected a generation-1 child');
  near(parent.energy, 100 - config.energy.decayPerTick - config.energy.reproduceCost);
  assert.equal(world.stats.bestGeneration, 1);
  assert.equal(world.stats.totalBorn, 2);
});

test('reproduction stops at the population cap', (t) => {
  t.mock.method(Math, 'random', () => 0);
  const crowd = Array.from({ length: config.population.max }, (_, i) => creature({ id: i + 1, energy: 100 }));
  const world = worldWith(crowd);
  sim.tick(world);
  assert.equal(world.creatures.length, config.population.max);
  assert.ok(!world.creatures.some((c) => c.generation === 1));
});

test('serializeWorld rounds values and never leaks genomes', () => {
  const world = worldWith([creature({ id: 7, x: 10.6, y: 20.4, energy: 33.5, genome: randomGenome() })], [
    { id: 8, x: 1.4, y: 2.6 },
  ]);
  const out = sim.serializeWorld(world);
  assert.deepEqual(out.food, [{ id: 8, x: 1, y: 3 }]);
  assert.equal(out.creatures[0].x, 11);
  assert.equal(out.creatures[0].y, 20);
  assert.equal(out.creatures[0].energy, 34);
  assert.ok(!('genome' in out.creatures[0]));
  assert.equal(out.tick, world.tick);
});

function near(actual, expected, eps = 1e-6) {
  assert.ok(Math.abs(actual - expected) <= eps, `${actual} is not within ${eps} of ${expected}`);
}
