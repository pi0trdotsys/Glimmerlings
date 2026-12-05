const test = require('node:test');
const assert = require('node:assert/strict');

const nn = require('../src/neuralNet');

const EXPECTED_SIZE = nn.INPUT_SIZE * nn.HIDDEN_SIZE + nn.HIDDEN_SIZE + nn.HIDDEN_SIZE * nn.OUTPUT_SIZE + nn.OUTPUT_SIZE;
// Offset of the output-layer biases inside the genome (w1, b1, w2, then b2).
const B2_OFFSET = nn.INPUT_SIZE * nn.HIDDEN_SIZE + nn.HIDDEN_SIZE + nn.HIDDEN_SIZE * nn.OUTPUT_SIZE;

function near(actual, expected, eps = 1e-6) {
  assert.ok(Math.abs(actual - expected) <= eps, `${actual} is not within ${eps} of ${expected}`);
}

test('genomeSize matches the network layout (8-6-2 with biases = 68)', () => {
  assert.equal(nn.genomeSize(), EXPECTED_SIZE);
  assert.equal(nn.genomeSize(), 68);
});

test('randomGenome has the right size and weights within [-1, 1]', () => {
  const genome = nn.randomGenome();
  assert.ok(genome instanceof Float32Array);
  assert.equal(genome.length, nn.genomeSize());
  for (const w of genome) assert.ok(w >= -1 && w <= 1);
});

test('forward returns one value per output, squashed into [-1, 1]', () => {
  const genome = nn.randomGenome();
  const inputs = Float32Array.from({ length: nn.INPUT_SIZE }, () => Math.random() * 20 - 10);
  const out = nn.forward(genome, inputs);
  assert.equal(out.length, nn.OUTPUT_SIZE);
  for (const v of out) assert.ok(v >= -1 && v <= 1);
});

test('forward is deterministic for the same genome and inputs', () => {
  const genome = nn.randomGenome();
  const inputs = Float32Array.from({ length: nn.INPUT_SIZE }, (_, i) => i / 10);
  assert.deepEqual(nn.forward(genome, inputs), nn.forward(genome, inputs));
});

test('an all-zero genome produces zero output', () => {
  const out = nn.forward(new Float32Array(nn.genomeSize()), new Float32Array(nn.INPUT_SIZE).fill(1));
  assert.deepEqual(Array.from(out), [0, 0]);
});

test('forward applies the output bias through tanh', () => {
  const genome = new Float32Array(nn.genomeSize());
  genome[B2_OFFSET] = 0.5; // first output bias only
  const out = nn.forward(genome, new Float32Array(nn.INPUT_SIZE));
  near(out[0], Math.tanh(0.5));
  assert.equal(out[1], 0);
});

test('mutate returns a copy and leaves the parent genome untouched', () => {
  const parent = nn.randomGenome();
  const snapshot = Float32Array.from(parent);
  const child = nn.mutate(parent, 1, 0.4);
  assert.notEqual(child, parent);
  assert.equal(child.length, parent.length);
  assert.deepEqual(parent, snapshot);
});

test('mutate with rate 0 copies the genome exactly', () => {
  const parent = nn.randomGenome();
  assert.deepEqual(nn.mutate(parent, 0, 0.4), parent);
});

test('mutate with rate 1 nudges every weight by at most `strength`', (t) => {
  t.mock.method(Math, 'random', () => 0.75); // nudge = (0.75 * 2 - 1) * strength = +0.5 * strength
  const parent = new Float32Array(nn.genomeSize());
  const child = nn.mutate(parent, 1, 0.4);
  for (const w of child) near(w, 0.2);
});

test('mutate with strength 0 never changes any weight', () => {
  const parent = nn.randomGenome();
  assert.deepEqual(nn.mutate(parent, 1, 0), parent);
});

test('default mutation constants are sane probabilities and magnitudes', () => {
  assert.ok(nn.MUTATION_RATE > 0 && nn.MUTATION_RATE < 1);
  assert.ok(nn.MUTATION_STRENGTH > 0);
});
