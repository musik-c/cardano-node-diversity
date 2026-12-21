#!/usr/bin/env node

import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const producerFile = resolve(root, 'data/producer-signals.json');
const conformanceFile = resolve(root, 'data.js');
const releasesFile = resolve(root, 'data/release-freshness.json');
const KLEIO = 'https://kleioscan.com/api';
const REGISTRY = 'https://raw.githubusercontent.com/cardano-foundation/CIPs/master/CIP-0203/registry.json';
const CATALOG = 'https://pragma-org.github.io/node-diversity-conformance/catalog.json';

async function json(url, headers = {}) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'cardano-node-diversity-refresh', ...headers },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.json();
}

async function readJson(file) {
  return JSON.parse(await readFile(file, 'utf8'));
}

async function writeJson(file, value) {
  await writeFile(file, `${JSON.stringify(value, null, 2)}\n`);
}

function normalizeRegistry(entries) {
  const valid = entries.filter(entry =>
    entry?.scheme === 0 && Number.isInteger(entry.id) && entry.id >= 16 && entry.id <= 254 && entry.name,
  );
  if (!valid.length) throw new Error('CIP-0203 registry has no usable entries');
  return valid.map(({ id, name, repository }) => ({ id, name, ...(repository ? { repository } : {}) }));
}

function validateNodeResponse(data, epoch) {
  if (data?.epoch !== epoch || !Number.isSafeInteger(data.total) || !Array.isArray(data.impls)) {
    throw new Error(`KleioScan returned incomplete node data for epoch ${epoch}`);
  }
  const ids = new Set();
  let total = 0;
  for (const item of data.impls) {
    if (!Number.isInteger(item.impl_id) || ids.has(item.impl_id) || !Number.isSafeInteger(item.blocks) || item.blocks < 0) {
      throw new Error(`KleioScan returned invalid implementation data for epoch ${epoch}`);
    }
    ids.add(item.impl_id);
    total += item.blocks;
  }
  if (total !== data.total) throw new Error(`Implementation counts do not total ${data.total} for epoch ${epoch}`);
}

function buildGroups(impls, registry) {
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
      id: registered?.name?.toLowerCase().replace(/[^a-z0-9]+/g, '-') || `impl-${item.impl_id}`,
      name: registered?.name || `Unknown · ID ${item.impl_id}`,
      count: item.blocks,
      implId: item.impl_id,
      ...(registered ? {} : { unknownImpl: true }),
      exampleImpl: item.impl_id,
    });
  }
  return groups;
}

async function refreshProducerData() {
  const previous = await readJson(producerFile);
  const [overview, registryResponse] = await Promise.all([json(`${KLEIO}/nodes`), json(REGISTRY)]);
  const registry = normalizeRegistry(registryResponse);
  const previousById = new Map(previous.networks.map(network => [network.id, network]));
  const labels = {
    mainnet: 'Mainnet',
    preview: 'Preview testnet',
    preprod: 'Preprod testnet',
    musashi: 'Musashi · Leios testnet',
  };

  const networks = await Promise.all(Object.keys(labels).map(async id => {
    const summary = overview?.items?.find(item => item.id === id && item.hidden !== true);
    if (!Number.isInteger(summary?.tip_epoch) || summary.tip_epoch < 2) throw new Error(`${id} is missing from KleioScan`);
    const epoch = summary.tip_epoch - 1;
    const [nodes, epochInfo] = await Promise.all([
      json(`${KLEIO}/${id}/nodes?epoch=${epoch}`),
      json(`${KLEIO}/${id}/epochs/${epoch}`),
    ]);
    validateNodeResponse(nodes, epoch);
    if (epochInfo?.epoch !== epoch || epochInfo.block_count !== nodes.total) throw new Error(`${id} epoch total mismatch`);
    if (!Number.isFinite(Date.parse(epochInfo.start_time)) || !Number.isFinite(Date.parse(epochInfo.end_time))) {
      throw new Error(`${id} returned invalid epoch dates`);
    }

    const groups = buildGroups(nodes.impls, registry);
    const examples = await Promise.all(groups.map(async group => {
      try {
        const response = await json(`${KLEIO}/${id}/nodes/blocks?impl=${group.exampleImpl}&epoch=${epoch}&limit=1`);
        return response?.items?.[0] || null;
      } catch {
        return null;
      }
    }));
    const publicGroups = groups.map((group, index) => {
      const { exampleImpl, ...publicGroup } = group;
      const block = Number(examples[index]?.block_no);
      return Number.isSafeInteger(block) && block >= 0
        ? { ...publicGroup, exampleBlock: block, href: `https://kleioscan.com/#/${id}/block/${block}` }
        : publicGroup;
    });
    const old = previousById.get(id) || {};
    return {
      id,
      label: labels[id],
      epoch,
      total: nodes.total,
      startTime: epochInfo.start_time,
      endTime: epochInfo.end_time,
      ...(Number.isSafeInteger(epochInfo.start_block) ? { startHeight: epochInfo.start_block } : {}),
      ...(Number.isSafeInteger(epochInfo.end_block) ? { endHeight: epochInfo.end_block } : {}),
      ...(id === 'musashi' ? { leiosScope: true } : {}),
      ...(old.crossChecked ? { crossChecked: true } : {}),
      groups: publicGroups,
    };
  }));

  const nextContent = { source: KLEIO, registry, networks };
  const previousContent = { source: previous.source, registry: previous.registry, networks: previous.networks };
  const changed = JSON.stringify(nextContent) !== JSON.stringify(previousContent);
  await writeJson(producerFile, {
    generatedAt: changed ? new Date().toISOString() : previous.generatedAt,
    ...nextContent,
  });
}

async function refreshConformance() {
  const catalog = await json(CATALOG);
  const date = catalog?.built_at;
  if (!Number.isFinite(Date.parse(date)) || !Array.isArray(catalog.scenarios) || !Array.isArray(catalog.nodes)) {
    throw new Error('Conformance catalog is incomplete');
  }
  const scenarios = catalog.scenarios
    .filter(s => s?.kind === 'functional' && typeof s.id === 'string'
      && typeof s.title === 'string' && /^scenarios\/[a-z0-9-]+\/$/.test(s.path))
    .map(({ id, title, kind, path }) => ({ id, title, kind, path }));
  if (!scenarios.length || !catalog.nodes.length || catalog.nodes.some(node =>
    typeof node?.name !== 'string' || !Array.isArray(node.scenario_scores),
  )) throw new Error('Conformance catalog is missing display data');

  const existing = await readFile(conformanceFile, 'utf8');
  const match = existing.match(/^window\.SNAPSHOT\s*=\s*([\s\S]+);\s*$/);
  if (!match) throw new Error('Existing conformance snapshot is unreadable');
  const previous = JSON.parse(match[1]);
  if (Date.parse(date) < Date.parse(previous.date)) throw new Error('Conformance source returned an older build');

  const ids = new Set(scenarios.map(s => s.id));
  const nodes = catalog.nodes.map(node => ({
    name: node.name,
    language: typeof node.language === 'string' ? node.language : '',
    repository: typeof node.repository === 'string' ? node.repository : '',
    website: typeof node.website === 'string' ? node.website : '',
    scores: Object.fromEntries(node.scenario_scores
      .filter(score => ids.has(score?.id) && Number.isSafeInteger(score.passed)
        && Number.isSafeInteger(score.total) && score.total > 0
        && score.passed >= 0 && score.passed <= score.total)
      .map(({ id, passed, total, outdated }) => [id, { passed, total, outdated: outdated !== false }])),
  }));
  await writeFile(conformanceFile, `window.SNAPSHOT = ${JSON.stringify({ date, scenarios, nodes }, null, 2)};\n`);
}

async function refreshReleases() {
  const previous = await readJson(releasesFile);
  const token = process.env.GITHUB_TOKEN;
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const items = await Promise.all(previous.items.map(async item => {
    const url = item.kind === 'commit'
      ? `https://api.github.com/repos/${item.repo}/commits/${item.branch || 'HEAD'}`
      : `https://api.github.com/repos/${item.repo}/releases/latest`;
    const response = await json(url, headers);
    const latest = item.kind === 'commit' ? response?.sha : response?.tag_name;
    if (!latest) throw new Error(`${item.repo} returned no revision`);
    return { ...item, latest };
  }));
  const changed = items.some((item, index) => item.latest !== previous.items[index].latest);
  await writeJson(releasesFile, {
    checkedAt: changed ? new Date().toISOString() : previous.checkedAt,
    items,
  });
}

const tasks = await Promise.allSettled([
  refreshProducerData(),
  refreshConformance(),
  refreshReleases(),
]);
const failures = tasks.filter(result => result.status === 'rejected');
for (const failure of failures) console.error(failure.reason);
if (failures.length === tasks.length) process.exitCode = 1;
