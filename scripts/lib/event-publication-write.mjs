import crypto from 'node:crypto';
import { ADMISSION_FILES, CLEARANCE_PATH, loadPublicationAdmission, applyPublicationAdmission, assertPublicationAdmission } from './event-publication-admission.mjs';
import fs from 'node:fs';
import { isMinimal, recordDigest } from './things-to-do-upcoming.mjs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  dryRunValidationCommands,
  isMediaGateOpen,
  mediaGateStateFrom,
  mediaGateSummary,
  MEDIA_GATE_OPEN,
  removeTempTree,
  validationOutcome,
  expectedChangedFiles,
  expectedDryRunChangedFiles,
  assertPublicInputBoundary,
  validatePacket
} from './event-publication-contract.mjs';
import { defaultPullRequestClient } from './github-pr-client.mjs';

const TEXT_EXTENSIONS = new Set([
  '.css', '.html', '.js', '.json', '.md', '.mjs', '.svg', '.txt', '.xml',
  '.yaml', '.yml'
]);
const promotionStates = new WeakMap();

function command(cwd, executable, args, { allowFailure = false } = {}) {
  const result = spawnSync(executable, args, { cwd, encoding: 'utf8', env: process.env });
  if (!allowFailure && result.status !== 0) {
    const detail = [result.stdout, result.stderr].filter(Boolean).join('\n').trim();
    throw new Error(`${executable} ${args.join(' ')} failed (${result.status})${detail ? `:\n${detail}` : ''}`);
  }
  return result;
}

function git(root, args, options) {
  return command(root, 'git', args, options);
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

function sha256File(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function normalizeTextEol(root) {
  function visit(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === '.git') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) visit(full);
      else if (entry.isFile() && TEXT_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
        const text = fs.readFileSync(full, 'utf8');
        const normalized = text.replace(/\r\n/g, '\n');
        if (text !== normalized) fs.writeFileSync(full, normalized);
      }
    }
  }
  visit(root);
}

function inventory(root) {
  const result = new Map();
  function visit(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === '.git') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) visit(full);
      else if (entry.isFile()) {
        const rel = path.relative(root, full).split(path.sep).join('/');
        const bytes = fs.readFileSync(full);
        const content = TEXT_EXTENSIONS.has(path.extname(entry.name).toLowerCase())
          ? bytes.toString('utf8').replace(/\r\n/g, '\n')
          : bytes;
        result.set(rel, crypto.createHash('sha256').update(content).digest('hex'));
      }
    }
  }
  visit(root);
  return result;
}

function changedFiles(before, after) {
  const names = new Set([...before.keys(), ...after.keys()]);
  return [...names].filter((name) => before.get(name) !== after.get(name)).sort();
}

function insertHomeMarkers(root, relativeFile, id) {
  const file = path.join(root, relativeFile);
  let html = fs.readFileSync(file, 'utf8');
  const begin = `<!-- BEGIN GENERATED EVENT: ${id} -->`;
  const end = `<!-- END GENERATED EVENT: ${id} -->`;
  if (html.includes(begin) || html.includes(end)) throw new Error(`${relativeFile} already contains ${id}`);
  const matches = [...html.matchAll(/<!-- END GENERATED EVENT: [a-z0-9]+(?:-[a-z0-9]+)* -->/g)];
  if (!matches.length) throw new Error(`${relativeFile} has no incumbent event markers`);
  const last = matches.at(-1);
  const at = last.index + last[0].length;
  html = `${html.slice(0, at)}\n        ${begin}\n        ${end}${html.slice(at)}`;
  fs.writeFileSync(file, html);
}

function runNodeStep(root, script, args = []) {
  // Same documented exception as the dry-run path: a media gate reported OPEN
  // (exit 2) is state to carry forward, not a crashed subprocess. Any other
  // non-zero status from any script still throws.
  const result = command(root, process.execPath, [script, ...args], { allowFailure: true });
  if (result.status !== 0 && !isMediaGateOpen(script, result.status)) {
    const detail = [result.stdout, result.stderr].filter(Boolean).join('\n').trim();
    throw new Error(`${process.execPath} ${[script, ...args].join(' ')} failed (${result.status})${detail ? `:\n${detail}` : ''}`);
  }
  return { stdout: result.stdout.trim(), status: result.status };
}

function runNode(root, script, args = []) {
  return runNodeStep(root, script, args).stdout;
}

/**
 * The candidate build sequence, as ordered [script, ...args] steps.
 *
 * It follows the canonical order in scripts/build-all.mjs, which must not be
 * reordered: build-static-pages derives pt/index.html FROM the English sources,
 * so every generator that owns a region of pt/index.html has to run AFTER it.
 * That includes the training-opportunity generators. Without them a candidate
 * leaves the PT Home training and Learning Spotlight cards in English -- the
 * temporary state build-static-pages produces -- and the changed-file scope
 * check cannot see it, because pt/index.html is in scope for every publication.
 *
 * Currentness stays distinct, as in build-all: Things-to-Do and the training
 * generators are both bound to the packet's explicit control.as_of here, never to
 * the wall clock, so a candidate is reproducible and the real write's idempotence
 * rebuild produces identical bytes.
 */
export function candidateBuildSteps(packet) {
  const asOf = `--as-of=${packet.control.as_of}`;
  return [
    ['scripts/build-locale-data.mjs'],
    ['scripts/generate-things-to-do.mjs', asOf, '--locale=en', '--write'],
    ['scripts/build-static-pages.mjs', '--write'],
    ['scripts/generate-things-to-do.mjs', asOf, '--locale=pt', '--home=pt/index.html', '--write'],
    ['scripts/generate-training-opportunities.mjs', asOf, '--locale=en', '--write'],
    ['scripts/generate-training-opportunities.mjs', asOf, '--locale=pt', '--home=pt/index.html', '--write'],
    ['scripts/build-sitemap.mjs', '--write']
  ];
}

function buildCandidate(root, packet) {
  for (const [script, ...args] of candidateBuildSteps(packet)) runNode(root, script, args);
}

function validateCandidate(root, packet) {
  const steps = [
    ['scripts/validate-things-to-do-events.mjs'],
    ['scripts/validate-things-to-do-currentness.mjs', `--as-of=${packet.control.as_of}`],
    ['scripts/validate-things-to-do-surface-equivalence.mjs', `--as-of=${packet.control.as_of}`],
    ['scripts/validate-things-to-do-sitemap.mjs'],
    ['scripts/validate-card-media.mjs'],
    ['scripts/validate-locale-contract.mjs', '--html', 'pt'],
    ['scripts/validate-pt-home-events.mjs'],
    ['scripts/validate-training-opportunities-currentness.mjs', `--as-of=${packet.control.as_of}`, '--home=index.html', '--home=pt/index.html']
  ];
  return steps.map(([script, ...args]) => {
    const { stdout, status } = runNodeStep(root, script, args);
    // The outcome is recorded with its STATUS, not just its name, so an open
    // media gate cannot be counted as a pass further downstream.
    return { ...validationOutcome(script, args, status), output: stdout };
  });
}

function initializeStagingGit(root) {
  git(root, ['init', '-q', '-b', 'staging']);
  git(root, ['config', 'user.name', 'A PRASA Publication Automation']);
  git(root, ['config', 'user.email', 'automation@aprasa.org']);
  git(root, ['add', '.']);
  git(root, ['commit', '-q', '-m', 'staging baseline']);
}

export function assertDryRunProof(root, packet, packetPath, proof, head, authoritativeMain) {
  if (proof?.artifact_version !== 1 || proof.artifact_type !== 'things-to-do-publication-dry-run-proof' || proof.status !== 'REVIEW_READY') {
    throw new Error('DRY_RUN_PROOF_REQUIRED: proof is missing or unsuccessful');
  }
  if (proof.event_id !== packet.event.id || proof.packet_sha256 !== sha256File(packetPath)) {
    throw new Error('DRY_RUN_PROOF_MISMATCH: proof does not match this packet');
  }
  if (proof.base_head_sha !== head
    || proof.expected_main_sha !== packet.control.expected_main_sha
    || proof.expected_main_sha !== authoritativeMain
    || proof.as_of !== packet.control.as_of) {
    throw new Error('DRY_RUN_PROOF_STALE: proof was created from a different baseline');
  }
  const requiredSteps = dryRunValidationCommands(packet).map((items) => items.join(' '));
  if (JSON.stringify(proof.validation_steps) !== JSON.stringify(requiredSteps)) {
    throw new Error('DRY_RUN_PROOF_INCOMPLETE: deterministic validation evidence is incomplete');
  }
  const expectedFiles = expectedDryRunChangedFiles(packet, { root });
  if (JSON.stringify(proof.changed_files) !== JSON.stringify(expectedFiles)) {
    throw new Error('DRY_RUN_PROOF_SCOPE_MISMATCH: dry-run changed-file evidence is not exact');
  }
  // A proof that cannot state its media-gate disposition is not usable
  // evidence: the real write would have to assume one, and assuming PASSED is
  // exactly the failure this contract exists to prevent.
  if (typeof proof.media_gate_open !== 'boolean' || !Array.isArray(proof.validation_outcomes)) {
    throw new Error('DRY_RUN_PROOF_INCOMPLETE: dry-run proof carries no media-gate disposition');
  }
}

function remoteMainSha(root) {
  const output = git(root, ['ls-remote', '--exit-code', 'origin', 'refs/heads/main']).stdout.trim();
  const [sha, ref, ...extra] = output.split(/\s+/);
  if (!/^[a-f0-9]{40}$/.test(sha ?? '') || ref !== 'refs/heads/main' || extra.length) {
    throw new Error('REMOTE_MAIN_UNAVAILABLE: could not resolve exactly one authoritative refs/heads/main');
  }
  return sha;
}

export function assertRealWriteSafety(root, packet) {
  const branch = git(root, ['branch', '--show-current']).stdout.trim();
  const head = git(root, ['rev-parse', 'HEAD']).stdout.trim();
  const status = git(root, ['status', '--porcelain']).stdout.trim();
  if (!branch || ['main', 'master'].includes(branch) || !branch.startsWith('feature/')) {
    throw new Error(`DIRECT_MAIN_WRITE_REFUSED: ${branch || 'detached HEAD'}`);
  }
  if (status) throw new Error('DIRTY_WORKTREE_REFUSED: real-write mode requires a clean feature branch');
  if (head !== packet.control.expected_main_sha) throw new Error('STALE_BRANCH_REFUSED: feature branch is not at expected main');
  const authoritativeMain = remoteMainSha(root);
  if (authoritativeMain !== packet.control.expected_main_sha) {
    throw new Error('STALE_MAIN_REFUSED: authoritative remote main differs from packet authorization');
  }
  return { branch, head, authoritativeMain };
}

export function runTrustedDryRun(root, packet, packetPath, safety) {
  const proofRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aprasa-trusted-proof-'));
  const proofPath = path.join(proofRoot, 'proof.json');
  try {
    runNode(root, 'scripts/prepare-event-publication.mjs', [`--packet=${packetPath}`, `--proof=${proofPath}`]);
    const proof = JSON.parse(fs.readFileSync(proofPath, 'utf8'));
    assertDryRunProof(root, packet, packetPath, proof, safety.head, safety.authoritativeMain);
    return Object.freeze(proof);
  } finally {
    removeTempTree(proofRoot);
  }
}

function applyApprovedInputs(root, packet) {
  // The event, the approved manifest record and the approved locale package are
  // copied verbatim into public JSON below, so they are re-checked at the copy
  // site: an unknown or restricted field aborts the write instead of riding along.
  assertPublicInputBoundary(packet);
  const eventsPath = path.join(root, 'data', 'things-to-do-events.json');
  const events = JSON.parse(fs.readFileSync(eventsPath, 'utf8'));
  events.records.push(packet.event);
  writeJson(eventsPath, events);

  const manifestPath = path.join(root, 'internal', 'provider-media-manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.records.push(packet.media.approved_manifest);
  writeJson(manifestPath, manifest);

  const currentnessPath = path.join(root, 'data', 'things-to-do-currentness.json');
  const currentness = JSON.parse(fs.readFileSync(currentnessPath, 'utf8'));
  currentness.as_of = packet.control.as_of;
  writeJson(currentnessPath, currentness);

  if (!isMinimal(packet.event)) {
    const localePackage = {
      ...packet.localization.approved_package,
      event_id: packet.event.id,
      supplied_rows_approved: packet.localization.approved_package.rows.length,
      review_required: 0,
      blocking_issue: null
  };
  writeJson(path.join(root, 'data', 'locales', `pt-overlay-event-${packet.event.id}.source.json`), localePackage);
  }

  if (packet.media.supplied_asset) {
    const target = path.join(root, packet.media.local_asset);
    if (fs.existsSync(target)) throw new Error(`MEDIA_TARGET_EXISTS: ${packet.media.local_asset}`);
    const source = fs.realpathSync(packet.media.supplied_asset);
    if (sha256File(source) !== packet.media.asset_sha256) throw new Error('MEDIA_HASH_MISMATCH');
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(source, target);
    if (sha256File(target) !== packet.media.asset_sha256) throw new Error('MEDIA_WRITTEN_HASH_MISMATCH');
  }

  insertHomeMarkers(root, 'index.html', packet.event.id);
  insertHomeMarkers(root, path.join('pt', 'index.html'), packet.event.id);
}

export function reportFor(packet, result) {
  return [
    `# ${packet.event.title}`,
    '',
    '**STATUS: READY FOR FOUNDER APPROVAL**',
    '',
    `- Source: approved packet (SHA-256 \`${result.packet_sha256}\`)`,
    '- Publication authority: approved',
    isMinimal(packet.event)
      ? '- Localization: Project 09-approved shared fixed EN/PT template; no per-event additive package or generated translation'
      : '- Localization: Project 09-approved additive package; no generated translation',
    result.media_gate_open
      ? '- Media: manifest structurally valid; unresolved media records remain — NOT media-complete'
      : isMinimal(packet.event) && !packet.media?.local_asset
        ? '- Media: approved governed generic fallback; no local event asset'
        : '- Media: approved manifest and verified local asset',
    ...(result.admission_sha256 ? [`- Bounded admission: separately pinned operator input \`${result.admission_sha256}\``] : []),
    `- Currentness as of: ${packet.control.as_of}`,
    `- Validation: ${(result.validation_outcomes ?? []).filter((outcome) => outcome.passed).length} of ${(result.validation_outcomes ?? []).length} incumbent validators passed`,
    `- MEDIA GATE: ${mediaGateSummary(result.media_gate)}`,
    '- Generation: idempotent',
    '- Diff: exact expected file scope only',
    '- Merge allowed: false',
    '',
    '## Changed files',
    '',
    ...result.changed_files.map((file) => `- \`${file}\``),
    '',
    '## Action',
    '',
    'Approve or reject this exact candidate. Do not merge automatically.',
    ''
  ].join('\n');
}

function restorePromotion(root, state) {
  if (state.closed) return;
  git(root, ['reset', '--quiet', 'HEAD', '--', ...state.files], { allowFailure: true });
  for (const entry of [...state.entries].reverse()) {
    if (entry.existed) {
      fs.mkdirSync(path.dirname(entry.target), { recursive: true });
      fs.copyFileSync(entry.backup, entry.target);
    } else if (fs.existsSync(entry.target)) {
      fs.rmSync(entry.target, { force: true });
    }
  }
  for (const dir of [...state.createdDirs].sort((a, b) => b.length - a.length)) {
    if (fs.existsSync(dir) && fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
  }
  state.closed = true;
  removeTempTree(state.backupRoot);
  const remaining = git(root, ['status', '--porcelain']).stdout.trim();
  if (remaining) throw new Error(`PROMOTION_ROLLBACK_INCOMPLETE: ${remaining}`);
}

function promoteWithRecovery(root, stagingRoot, files, testHooks) {
  const backupRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aprasa-promotion-backup-'));
  const state = { backupRoot, entries: [], createdDirs: new Set(), files, closed: false };
  try {
    for (const [index, relative] of files.entries()) {
      const source = path.join(stagingRoot, relative);
      const target = path.join(root, relative);
      const existed = fs.existsSync(target);
      const backup = path.join(backupRoot, relative);
      if (existed) {
        fs.mkdirSync(path.dirname(backup), { recursive: true });
        fs.copyFileSync(target, backup);
      }
      state.entries.push({ relative, target, backup, existed });
      for (let dir = path.dirname(target); dir.startsWith(`${root}${path.sep}`) && !fs.existsSync(dir); dir = path.dirname(dir)) {
        state.createdDirs.add(dir);
      }
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(source, target);
      if (testHooks.interruptPromotionAfter === index + 1) {
        throw new Error(`INDUCED_PROMOTION_INTERRUPTION: after ${index + 1} file(s)`);
      }
    }
    return state;
  } catch (error) {
    restorePromotion(root, state);
    throw error;
  }
}

export function rollbackRealWriteCandidate(root, result) {
  const state = promotionStates.get(result);
  if (state) restorePromotion(root, state);
}

export function acceptRealWriteCommit(result) {
  const state = promotionStates.get(result);
  if (!state || state.closed) return;
  state.closed = true;
  removeTempTree(state.backupRoot);
}

export function prepareRealWriteCandidate({ root, packet, packetPath, testHooks = {}, admissionPath, admissionSha256 }) {
  if (admissionPath !== undefined || admissionSha256 !== undefined) return prepareAdmittedCandidate({root,packet,packetPath,admissionPath,admissionSha256});
  const preflight = validatePacket(packet, { root, checkRepository: true });
  if (!preflight.ok) throw new Error(`${preflight.state}: ${preflight.issues.map((item) => item.reason).join('; ')}`);
  if (packet.control.real_write !== true || packet.control.merge_allowed !== false) throw new Error('REAL_WRITE_AUTHORIZATION_REQUIRED');
  const safety = assertRealWriteSafety(root, packet);
  if (testHooks.failDryRun) throw new Error('DRY_RUN_FAILED: induced before authoritative write');
  const proof = runTrustedDryRun(root, packet, packetPath, safety);

  const stagingRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aprasa-real-write-'));
  try {
    fs.cpSync(root, stagingRoot, { recursive: true, filter: (src) => path.basename(src) !== '.git' });
    normalizeTextEol(stagingRoot);
    initializeStagingGit(stagingRoot);
    const before = inventory(stagingRoot);
    applyApprovedInputs(stagingRoot, packet);
    buildCandidate(stagingRoot, packet);

    if (testHooks.induceValidatorFailure) {
      const eventsPath = path.join(stagingRoot, 'data', 'things-to-do-events.json');
      const events = JSON.parse(fs.readFileSync(eventsPath, 'utf8'));
      events.records.at(-1).publication_state = 'induced-invalid-state';
      writeJson(eventsPath, events);
    }
    const validations = validateCandidate(stagingRoot, packet);

    const idempotenceBefore = inventory(stagingRoot);
    buildCandidate(stagingRoot, packet);
    const idempotenceChanges = changedFiles(idempotenceBefore, inventory(stagingRoot));
    if (idempotenceChanges.length) throw new Error(`NON_IDEMPOTENT_GENERATION: ${idempotenceChanges.join(', ')}`);

    if (testHooks.addUnexpectedFile) fs.writeFileSync(path.join(stagingRoot, 'unexpected-phase1b.txt'), 'unexpected\n');

    const artifactPath = `automation/things-to-do/runs/${packet.event.id}.json`;
    const reportPath = `automation/things-to-do/runs/${packet.event.id}.md`;
    const expected = new Set(expectedChangedFiles(packet));
    const allowed = new Set([...expected, 'data/things-to-do-currentness.json']);
    const changedBeforeArtifacts = changedFiles(before, inventory(stagingRoot));
    const unexpected = changedBeforeArtifacts.filter((file) => !allowed.has(file));
    const requiredBeforeArtifacts = [...expected].filter((file) => ![artifactPath, reportPath].includes(file));
    const missing = requiredBeforeArtifacts.filter((file) => !changedBeforeArtifacts.includes(file));
    if (unexpected.length || missing.length) {
      throw new Error(`UNEXPECTED_CHANGED_FILE_SCOPE: unexpected=[${unexpected.join(', ')}] missing=[${missing.join(', ')}]`);
    }

    const finalChanged = [...new Set([...changedBeforeArtifacts, artifactPath, reportPath])].sort();
    const result = {
      artifact_version: 1,
      artifact_type: 'things-to-do-publication-real-write-result',
      status: 'FOUNDER_APPROVAL_REQUIRED',
      event_id: packet.event.id,
      packet_sha256: sha256File(packetPath),
      dry_run_proof_sha256: crypto.createHash('sha256').update(JSON.stringify(proof)).digest('hex'),
      base_main_sha: safety.head,
      branch: safety.branch,
      as_of: packet.control.as_of,
      changed_files: finalChanged,
      validations: validations.map((item) => item.step),
      validation_outcomes: validations.map(({ step, status, passed, media_gate_open }) => ({ step, status, passed, media_gate_open })),
      media_gate: mediaGateStateFrom(validations),
      media_gate_open: mediaGateStateFrom(validations) === MEDIA_GATE_OPEN,
      idempotent: true,
      // An open media gate is never merge-ready. This stays false regardless.
      merge_allowed: false,
      created_at: new Date().toISOString()
    };
    writeJson(path.join(stagingRoot, artifactPath), result);
    fs.mkdirSync(path.dirname(path.join(stagingRoot, reportPath)), { recursive: true });
    fs.writeFileSync(path.join(stagingRoot, reportPath), reportFor(packet, result));

    const actualFinal = changedFiles(before, inventory(stagingRoot));
    if (JSON.stringify(actualFinal) !== JSON.stringify(finalChanged)) {
      throw new Error(`FINAL_CHANGED_FILE_SCOPE_MISMATCH: ${actualFinal.join(', ')}`);
    }
    git(stagingRoot, ['add', '-N', '.']);
    git(stagingRoot, ['diff', '--check']);

    // Re-check the authoritative worktree immediately before the only write.
    const finalSafety = assertRealWriteSafety(root, packet);
    assertDryRunProof(root, packet, packetPath, proof, finalSafety.head, finalSafety.authoritativeMain);
    const promotion = promoteWithRecovery(root, stagingRoot, finalChanged, testHooks);
    promotionStates.set(result, promotion);
    return result;
  } finally {
    removeTempTree(stagingRoot);
  }
}

function inspectRemoteBranch(root, branch) {
  const probe = git(root, ['ls-remote', 'origin', `refs/heads/${branch}`], { allowFailure: true });
  if (probe.status !== 0 || !probe.stdout.trim()) return null;
  return probe.stdout.trim().split(/\s+/)[0] ?? null;
}

// Post-commit inspection only. This runs while a failure is already being
// reported, so it must never introduce a second one: an unanswerable lookup
// degrades to `null`, which the recovery record reports as "PR state unknown"
// rather than as "no PR exists". The fail-closed duplicate check that gates the
// write is a different call, and it still throws.
function inspectDraftPr(root, repository, branch, pullRequests) {
  if (!repository) return null;
  try {
    return pullRequests.list({ repository, branch, cwd: root })[0] ?? null;
  } catch {
    return null;
  }
}

export function finalizeRealWriteCandidate({
  root,
  packet,
  result,
  repository = 'jasonlamardjones/aprasa-site',
  pullRequests = defaultPullRequestClient,
  testHooks = {}
}) {
  let committed = false;
  let candidateSha = null;
  try {
    git(root, ['add', '--', ...result.changed_files]);
    if (testHooks.induceStagingFailure) throw new Error('INDUCED_STAGING_FAILURE');
    git(root, ['diff', '--cached', '--check']);
    const staged = git(root, ['diff', '--cached', '--name-only']).stdout.trim().split(/\r?\n/).filter(Boolean).sort();
    if (JSON.stringify(staged) !== JSON.stringify([...result.changed_files].sort())) {
      throw new Error(`STAGED_SCOPE_MISMATCH: ${staged.join(', ')}`);
    }
    if (testHooks.induceCommitFailure) throw new Error('INDUCED_COMMIT_FAILURE');
    git(root, ['commit', '-m', `Prepare approved event publication: ${packet.event.title}`]);
    committed = true;
    candidateSha = git(root, ['rev-parse', 'HEAD']).stdout.trim();
    acceptRealWriteCommit(result);

    if (testHooks.inducePushFailure) throw new Error('INDUCED_PUSH_FAILURE');
    git(root, ['push', '--set-upstream', 'origin', result.branch]);
    if (testHooks.inducePrFailure) throw new Error('INDUCED_PR_CREATION_FAILURE');
    const prUrl = pullRequests.createDraft({
      repository,
      base: 'main',
      head: result.branch,
      title: `Publish approved event: ${packet.event.title}`,
      body: fs.readFileSync(path.join(root, 'automation', 'things-to-do', 'runs', `${packet.event.id}.md`), 'utf8'),
      cwd: root
    });
    return { candidateSha, prUrl, pushed: true, prExists: true };
  } catch (error) {
    if (!committed) {
      rollbackRealWriteCandidate(root, result);
      const failure = new Error(error.message);
      failure.recovery = {
        phase: 'PRE_COMMIT',
        worktree_restored: true,
        branch: result.branch,
        head_sha: git(root, ['rev-parse', 'HEAD']).stdout.trim(),
        pushed: false,
        pr_exists: false,
        resume_action: 'Correct the reported failure and rerun the full guarded real-write command from the clean authorized baseline.'
      };
      throw failure;
    }

    acceptRealWriteCommit(result);
    const remoteSha = inspectRemoteBranch(root, result.branch);
    const pr = inspectDraftPr(root, repository, result.branch, pullRequests);
    const pushed = remoteSha === candidateSha;
    const prExists = Boolean(pr?.isDraft && pr?.headRefOid === candidateSha);
    const resumeAction = pushed
      ? (prExists
          ? `Inspect the existing draft PR at ${pr.url}; no new commit or PR is required.`
          : `Create the draft PR for ${result.branch} at commit ${candidateSha}; do not rerun candidate construction.`)
      : `Push ${result.branch} at commit ${candidateSha}, then create its draft PR; do not rebuild or amend the commit.`;
    const failure = new Error(error.message);
    failure.recovery = {
      phase: 'POST_COMMIT',
      worktree_restored: false,
      branch: result.branch,
      head_sha: candidateSha,
      pushed,
      remote_sha: remoteSha,
      pr_exists: prExists,
      pr_url: pr?.url ?? null,
      resume_action: resumeAction
    };
    throw failure;
  }
}

// The ordinary path above is unchanged. This bounded operator entrypoint keeps
// the actual feature branch clean at live main until every admitted input and
// generated output has passed the same incumbent publication gates.
function prepareAdmittedCandidate({root,packet,packetPath,admissionPath,admissionSha256}) {
  if(packet.control?.real_write!==true||packet.control?.merge_allowed!==false)throw Error('REAL_WRITE_AUTHORIZATION_REQUIRED');
  if(recordDigest(packet)!==recordDigest(JSON.parse(fs.readFileSync(packetPath,'utf8'))))throw Error('ADMISSION_PACKET_MISMATCH');
  const safety=assertRealWriteSafety(root,packet);
  const admission=loadPublicationAdmission({root,packet,admissionPath,admissionSha256});
  const stage=fs.mkdtempSync(path.join(os.tmpdir(),'aprasa-admitted-stage-'));
  try {
    // A disposable clone preserves the genuine base HEAD used by the proof;
    // the remote checked by safety is always the ACTUAL feature checkout.
    git(root,['clone','--quiet','--no-hardlinks','--no-checkout',root,stage]);
    git(stage,['checkout','--quiet','--detach',safety.head]);
    const before=inventory(stage);
    applyPublicationAdmission(stage,admission);
    const preflight=validatePacket(packet,{root:stage,checkRepository:true});
    if(!preflight.ok)throw Error(`${preflight.state}: ${preflight.issues.map(i=>i.reason).join('; ')}`);
    const proof=runTrustedDryRun(stage,packet,packetPath,safety);
    assertPublicationAdmission(stage,admission);
    applyApprovedInputs(stage,packet);buildCandidate(stage,packet);
    const validations=validateCandidate(stage,packet);
    const idempotenceBefore=inventory(stage);buildCandidate(stage,packet);
    if(changedFiles(idempotenceBefore,inventory(stage)).length)throw Error('NON_IDEMPOTENT_GENERATION');
    assertPublicationAdmission(stage,admission);
    const artifactPath=`automation/things-to-do/runs/${packet.event.id}.json`,reportPath=`automation/things-to-do/runs/${packet.event.id}.md`;
    const expected=new Set([...expectedChangedFiles(packet),...ADMISSION_FILES,CLEARANCE_PATH]);
    const actual=changedFiles(before,inventory(stage));
    const required=[...expected].filter(p=>![artifactPath,reportPath].includes(p));
    if(actual.some(p=>!expected.has(p)&&p!=='data/things-to-do-currentness.json')||required.some(p=>!actual.includes(p)))throw Error('ADMISSION_EXACT_WRITE_SET');
    const finalChanged=[...new Set([...actual,artifactPath,reportPath])].sort();
    const result={artifact_version:1,artifact_type:'things-to-do-publication-real-write-result',status:'FOUNDER_APPROVAL_REQUIRED',event_id:packet.event.id,packet_sha256:sha256File(packetPath),admission_sha256:admission.sha256,dry_run_proof_sha256:crypto.createHash('sha256').update(JSON.stringify(proof)).digest('hex'),base_main_sha:safety.head,branch:safety.branch,as_of:packet.control.as_of,changed_files:finalChanged,validations:validations.map(i=>i.step),validation_outcomes:validations.map(({step,status,passed,media_gate_open})=>({step,status,passed,media_gate_open})),media_gate:mediaGateStateFrom(validations),media_gate_open:mediaGateStateFrom(validations)===MEDIA_GATE_OPEN,idempotent:true,merge_allowed:false,created_at:new Date().toISOString()};
    writeJson(path.join(stage,artifactPath),result);fs.writeFileSync(path.join(stage,reportPath),reportFor(packet,result));
    if(JSON.stringify(changedFiles(before,inventory(stage)))!==JSON.stringify(finalChanged))throw Error('FINAL_CHANGED_FILE_SCOPE_MISMATCH');
    git(stage,['add','-N','.']);git(stage,['diff','--check']);
    const finalSafety=assertRealWriteSafety(root,packet);
    const currentAdmission=loadPublicationAdmission({root,packet,admissionPath,admissionSha256});
    if(currentAdmission.clearance_base_sha256!==admission.clearance_base_sha256)throw Error('ADMISSION_CLEARANCE_BASE_CHANGED');
    assertDryRunProof(root,packet,packetPath,proof,finalSafety.head,finalSafety.authoritativeMain);
    const promotion=promoteWithRecovery(root,stage,finalChanged,{});promotionStates.set(result,promotion);return result;
  } finally {removeTempTree(stage);}
}
