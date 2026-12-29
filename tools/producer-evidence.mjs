export function buildGroups(impls, registry) {
  const registryById = new Map(registry.map(entry => [entry.id, entry]));
  const legacy = impls.filter(entry => entry.impl_id >= 0 && entry.impl_id <= 15);
  const groups = [];
  const legacyCount = legacy.reduce((sum, entry) => sum + entry.blocks, 0);
  if (legacyCount) {
    groups.push({
      id: 'cardano-node',
      name: 'Cardano node (Haskell)',
      count: legacyCount,
      legacy: true,
      exampleImpl: [...legacy].sort((a, b) => b.blocks - a.blocks)[0]?.impl_id ?? 0,
    });
  }
  for (const item of impls.filter(entry => entry.impl_id > 15).sort((a, b) => b.blocks - a.blocks)) {
    const registered = registryById.get(item.impl_id);
    groups.push({
      // Identity remains stable when a registry entry is named or renamed.
      id: `impl-${item.impl_id}`,
      name: registered?.name || `Unknown · ID ${item.impl_id}`,
      count: item.blocks,
      implId: item.impl_id,
      ...(registered ? {} : { unknownImpl: true }),
      exampleImpl: item.impl_id,
    });
  }
  return groups;
}

// CIP-0203 uses the low 8 bits for the implementation ID and the high
// 2 bits for the scheme. Legacy values are literal minor versions 0–15.
// The explorer's example endpoint may return a block from a different group.
export function verifiedExampleBlock(example, group, epochInfo) {
  const minor = example?.proto_minor;
  const block = example?.block_no;
  if (!Number.isSafeInteger(minor) || minor < 0 || minor > 0xffffffff ||
      (minor >>> 30) !== 0 || !Number.isSafeInteger(block) || block < 0) return null;
  if (group.legacy ? minor > 15 : (minor & 0xff) !== group.implId) return null;
  const time = Date.parse(example.time);
  if (!Number.isFinite(time) || time < Date.parse(epochInfo.start_time) ||
      time > Date.parse(epochInfo.end_time)) return null;
  if (Number.isSafeInteger(epochInfo.start_block) && block < epochInfo.start_block) return null;
  if (Number.isSafeInteger(epochInfo.end_block) && block > epochInfo.end_block) return null;
  return block;
}
