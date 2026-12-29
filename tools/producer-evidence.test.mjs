import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildGroups, verifiedExampleBlock } from './producer-evidence.mjs';

const epoch = { start_time: '2026-12-27T00:00:00Z', end_time: '2026-12-28T00:00:00Z' };
const preview = { block_no: 5003210, proto_minor: 786704, time: '2026-12-27T23:59:14Z' };
const legacy = { legacy: true };
const id16 = { implId: 16 };

test('same explorer example cannot be attributed to two exclusive groups', () => {
  assert.equal(verifiedExampleBlock(preview, legacy, epoch), null);
  assert.equal(verifiedExampleBlock(preview, id16, epoch), 5003210);
  const preprod = { block_no: 5577359, proto_minor: 2, time: '2026-12-27T00:01:00Z' };
  assert.equal(verifiedExampleBlock(preprod, legacy, epoch), 5577359);
  assert.equal(verifiedExampleBlock(preprod, id16, epoch), null);
});

test('unknown schemes, invalid values and blocks outside the epoch are omitted', () => {
  for (const proto_minor of [undefined, -1, 0x40000010, 0x100000000, 16.5]) {
    assert.equal(verifiedExampleBlock({ ...preview, proto_minor }, id16, epoch), null);
  }
  // KleioScan end_time is the time of the final block, inclusive.
  assert.equal(verifiedExampleBlock({ ...preview, time: epoch.end_time }, id16, epoch), 5003210);
  assert.equal(verifiedExampleBlock({ ...preview, time: '2026-12-28T00:00:01Z' }, id16, epoch), null);
  assert.equal(verifiedExampleBlock({ ...preview, block_no: null }, id16, epoch), null);
  assert.equal(verifiedExampleBlock(preview, id16, { ...epoch, start_block: 5003211 }), null);
  assert.equal(verifiedExampleBlock({ ...preview, proto_minor: 69 }, { implId: 69 }, epoch), 5003210);
});

test('registry naming never collides with a legacy bucket or changes identity', () => {
  const counts = [{ impl_id: 2, blocks: 3 }, { impl_id: 16, blocks: 5 }, { impl_id: 69, blocks: 1 }];
  const before = buildGroups(counts, [{ id: 69, name: 'Dingo' }]);
  const after = buildGroups(counts, [{ id: 16, name: 'cardano-node' }, { id: 69, name: 'Dingo' }]);
  assert.deepEqual(before.map(g => g.id), ['cardano-node', 'impl-16', 'impl-69']);
  assert.deepEqual(after.map(g => g.id), before.map(g => g.id));
  assert.equal(after[1].name, 'cardano-node');
  assert.equal(after.reduce((sum, group) => sum + group.count, 0), 9);
});
