import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadSchema, validateAgainstSchema } from '../qa/lib/qa-schema.mjs';
import {
  assessDuplicateState,
  assertBoundedWriteSet,
  assertIdempotentChanges,
  assertSchemaValidation,
  assertValidatorResults,
  assertWorkflowArtifactProvenance,
  assertDriftShapeUnchanged,
  assertHomeRegionChangeBounded,
  authorizeReport,
  expectedWriteSetForTransition,
  homeRegionAuthorizedIds,
  parseOpenPrProbe,
  parseRemoteBranchProbe,
  parseValidatorDriftIds,
  resolvePreviewTransition,
  upcomingExpiryProof,
} from './lib/things-to-do-currentness-remediation.mjs';
import { loadUpcomingInputs } from '../lib/things-to-do-upcoming.mjs';
import { t } from '../lib/locale.mjs';
import { FAILURE_SIGNAL } from './lib/phase2b-failure-signal.mjs';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..', '..');
const TEXT_EXTENSIONS = new Set(['.css', '.html', '.js', '.json', '.md', '.mjs', '.svg', '.txt', '.xml', '.yaml', '.yml']);

function arg(name, fallback = null) {
  const prefix = `--${name}=`;
  const value = process.argv.find((item) => item.startsWith(prefix));
  return value ? value.slice(prefix.length) : fallback;
}

function command(cwd, executable, args, { allowFailure = false } = {}) {
  const result = spawnSync(executable, args, { cwd, encoding: 'utf8', env: process.env });
  if (!allowFailure && result.status !== 0) {
    const detail = [result.stdout, result.stderr].filter(Boolean).join('\n').trim();
    throw new Error(`${executable} ${args.join(' ')} failed (${result.status})${detail ? `:\n${detail}` : ''}`);
  }
  return result;
}

function git(cwd, args, options) { return command(cwd, 'git', args, options); }
function node(cwd, script, args = [], options) { return command(cwd, process.execPath, [script, ...args], options); }

function remoteMainSha() {
  const output = git(root, ['ls-remote', '--exit-code', 'origin', 'refs/heads/main']).stdout.trim();
  const [sha, ref, ...extra] = output.split(/\s+/);
  if (!/^[a-f0-9]{40}$/.test(sha ?? '') || ref !== 'refs/heads/main' || extra.length) {
    throw new Error('PHASE2B_REMOTE_MAIN_UNAVAILABLE');
  }
  return sha;
}

function inventory(dir) {
  const map = new Map();
  function visit(current) {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.name === '.git') continue;
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) visit(full);
      else if (entry.isFile()) {
        const rel = path.relative(dir, full).split(path.sep).join('/');
        const bytes = fs.readFileSync(full);
        const normalized = TEXT_EXTENSIONS.has(path.extname(entry.name).toLowerCase())
          ? Buffer.from(bytes.toString('utf8').replace(/\r\n/g, '\n'))
          : bytes;
        map.set(rel, crypto.createHash('sha256').update(normalized).digest('hex'));
      }
    }
  }
  visit(dir);
  return map;
}

function changedFiles(before, after) {
  const names = new Set([...before.keys(), ...after.keys()]);
  return [...names].filter((name) => before.get(name) !== after.get(name)).sort();
}

function currentnessAsOf(dir) {
  const file = path.join(dir, 'data', 'things-to-do-currentness.json');
  const asOf = JSON.parse(fs.readFileSync(file, 'utf8')).as_of;
  if (typeof asOf !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(asOf)) {
    throw new Error('PHASE2B_TRACKED_AS_OF_UNREADABLE');
  }
  return asOf;
}

function canonicalRecords(dir) {
  const records = JSON.parse(fs.readFileSync(path.join(dir, 'data', 'things-to-do-events.json'), 'utf8')).records;
  if (!Array.isArray(records) || !records.length) throw new Error('PHASE2B_CANONICAL_RECORDS_UNREADABLE');
  return records;
}

function writeCurrentnessAsOf(dir, asOf) {
  const file = path.join(dir, 'data', 'things-to-do-currentness.json');
  const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
  doc.as_of = asOf;
  fs.writeFileSync(file, `${JSON.stringify(doc, null, 2)}\n`);
}

// Canonical generation, not drift-id-only generation.
//
// The previous behaviour ran the generator once per reported drift ID with
// --id. That is a single-record operation: it rewrites that record's detail
// pages and clears that record's own Home slot, and touches no other slot. It
// therefore cannot express the one thing a preview-boundary expiry requires.
// When an expired record leaves the three-card Home preview, the next eligible
// canonical record is promoted into it, and the promoted record's Home slot has
// to be FILLED — by a pass that knows about that record. A --id run for the
// expired record alone leaves that slot empty, Home ships two cards instead of
// three, surface equivalence fails, and the whole repair aborts with
// PHASE2B_INCUMBENT_VALIDATOR_FAILED having produced nothing. That is the
// defect this replaces.
//
// scripts/build-all.mjs is the repository's single canonical orchestrator and
// already encodes the EN -> PT ordering invariant that makes Home coherent in
// both locales (read its header comment before changing anything here). Driving
// it is reuse, not duplication: re-deriving that ordering inside the remediation
// adapter would create exactly the second copy that ordering comment exists to
// prevent. It is deterministic under an explicit --as-of and idempotent, both
// of which the audit proved and the gates below re-prove on every run.
//
// Authority and lifecycle semantics are unchanged. This alters HOW MUCH of the
// canonical pathway runs, never what currentness means: eligibility is still
// isPubliclyCurrent(), preview membership is still the first three eligible
// records in canonical order, and the tracked as_of is still the only input
// this repair advances. Breadth is contained by the derived bounded write set,
// not by the narrowness of the generator invocation — so if canonical
// generation reaches anything the lifecycle transition cannot explain, the
// repair fails closed instead of carrying it.
function runCanonicalGeneration(dir, asOf) {
  writeCurrentnessAsOf(dir, asOf);
  try {
    node(dir, 'scripts/build-all.mjs', [`--as-of=${asOf}`]);
  } catch (error) {
    // build-all's own last step is a currentness gate, so it can refuse as well
    // as generate. Either way the repair is over — but it must end with a
    // Phase 2B failure class rather than a raw command failure, so the durable
    // failure signal keys on something meaningful instead of falling back to
    // PHASE2B_UNCLASSIFIED_FAILURE.
    throw new Error(`PHASE2B_CANONICAL_GENERATION_FAILED: ${error.message}`);
  }
}

function runIncumbentValidators(dir, asOf) {
  const steps = [
    ['scripts/validate-things-to-do-events.mjs'],
    ['scripts/validate-things-to-do-currentness.mjs', `--as-of=${asOf}`],
    ['scripts/validate-things-to-do-surface-equivalence.mjs', `--as-of=${asOf}`],
    ['scripts/validate-things-to-do-sitemap.mjs'],
    ['scripts/validate-card-media.mjs'],
    ['scripts/validate-locale-contract.mjs', '--html', 'pt'],
    ['scripts/validate-pt-home-events.mjs'],
    ['scripts/validate-training-opportunities-currentness.mjs', `--as-of=${asOf}`, '--home=index.html', '--home=pt/index.html'],
  ];
  const results = steps.map(([script, ...args]) => {
    const step = [script, ...args].join(' ');
    const result = node(dir, script, args, { allowFailure: true });
    return { step, status: result.status };
  });
  assertValidatorResults(results);
  return results.map((item) => item.step);
}

function assertGeneratorOwnsIds(ids) {
  const records = JSON.parse(fs.readFileSync(path.join(root, 'data', 'things-to-do-events.json'), 'utf8')).records;
  const byId = new Map(records.map((record) => [record.id, record]));
  for (const id of ids) {
    const record = byId.get(id);
    if (!record || record.kind !== 'dated-event') throw new Error(`PHASE2B_GENERATOR_OWNERSHIP_UNPROVEN: ${id}`);
    if (record.detail_page !== `things-to-do/${id}/`) throw new Error(`PHASE2B_GENERATOR_ROUTE_AMBIGUOUS: ${id}`);
  }
}

function inspectDuplicate(repository, branch) {
  // Both probes are captured with allowFailure so the parsers can raise a
  // fail-closed Phase 2B error instead of a generic command failure; neither
  // may degrade into an unproven "no branch"/"no pull request" reading.
  const branchProbe = git(root, ['ls-remote', 'origin', `refs/heads/${branch}`], { allowFailure: true });
  const remoteBranchSha = parseRemoteBranchProbe(branchProbe, branch);
  const prProbe = command(root, 'gh', [
    'pr', 'list', '--repo', repository, '--head', branch, '--state', 'open',
    '--json', 'url,isDraft,headRefOid',
  ], { allowFailure: true });
  const draftPr = parseOpenPrProbe(prProbe, { repository, branch });
  return { remoteBranchSha, draftPr, state: assessDuplicateState({ remoteBranchSha, draftPr }) };
}

function rollbackFiles(backups) {
  for (const item of [...backups].reverse()) {
    if (item.existed) fs.copyFileSync(item.backup, item.target);
    else if (fs.existsSync(item.target)) fs.rmSync(item.target, { force: true });
  }
}

function promoteFiles(stagingRoot, files) {
  const backupRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aprasa-phase2b-backup-'));
  const backups = [];
  try {
    for (const relative of files) {
      const source = path.join(stagingRoot, relative);
      const target = path.join(root, relative);
      const backup = path.join(backupRoot, relative);
      const existed = fs.existsSync(target);
      if (existed) {
        fs.mkdirSync(path.dirname(backup), { recursive: true });
        fs.copyFileSync(target, backup);
      }
      backups.push({ target, backup, existed });
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(source, target);
    }
    return { backupRoot, backups };
  } catch (error) {
    rollbackFiles(backups);
    fs.rmSync(backupRoot, { recursive: true, force: true });
    throw error;
  }
}

function restorePromotion(promotion) {
  rollbackFiles(promotion.backups);
  fs.rmSync(promotion.backupRoot, { recursive: true, force: true });
}

function acceptPromotion(promotion) {
  fs.rmSync(promotion.backupRoot, { recursive: true, force: true });
}

function reportBody(auth, changed, validations, candidateSha, transition) {
  return [
    '## Phase 2B bounded currentness repair',
    '',
    `- Authorization: \`SOURCE_CURRENTNESS_DRIFT + ${auth.finding.validator_id}\``,
    `- QA run: \`${auth.reportRunId ?? 'unknown'}\` attempt \`${auth.reportRunAttempt ?? 'unknown'}\``,
    `- Report completed: \`${auth.completedAt}\``,
    `- Currentness as-of: \`${auth.asOf}\``,
    `- Base main: \`${auth.expectedMain}\``,
    `- Repair identity: \`${auth.repairIdentity}\``,
    `- Candidate: \`${candidateSha}\``,
    `- Revalidated drift IDs: ${auth.reportedIds.map((id) => `\`${id}\``).join(', ')}`,
    `- Canonical generation: \`scripts/build-all.mjs --as-of=${auth.asOf}\``,
    `- Home preview before: ${transition.previewBefore.map((id) => `\`${id}\``).join(', ') || '_none_'}`,
    `- Home preview after: ${transition.previewAfter.map((id) => `\`${id}\``).join(', ') || '_none_'}`,
    `- Currentness state changed: ${transition.stateChangedIds.map((id) => `\`${id}\``).join(', ') || '_none_'}`,
    `- Detail rendering changed: ${transition.detailRenderingChangedIds.map((id) => `\`${id}\``).join(', ') || '_none_'}`,
    '- Home bounded to generated-event regions: passed',
    '- Idempotence: passed',
    '- Merge authority: **none**',
    '- Deployment authority: **none**',
    '',
    '### Changed files',
    '',
    ...changed.map((file) => `- \`${file}\``),
    '',
    '### Incumbent validators',
    '',
    ...validations.map((step) => `- \`${step}\``),
    '',
    'Exact-SHA independent review is required before any merge.',
    '',
  ].join('\n');
}

// Positive terminal evidence for the failure signal.
//
// The signal must never infer "nothing was written" from the ABSENCE of a
// post-commit recovery marker: a process killed by OOM or the job timeout after
// `git push` succeeded and before `gh pr create` returned emits no marker at
// all, and reading that silence as a clean no-op is what sends someone to rerun
// on top of a live candidate. So the clean case states itself, here, instead.
//
// Registered BEFORE the first statement that can throw — authorization and the
// drift gates refuse far earlier than the staging phase, and those refusals are
// the common case, so a handler installed further down would leave them
// indistinguishable from a killed process. It reads only this flag, declared
// alongside it, so it cannot hit a temporal-dead-zone error when the module body
// throws early. Only a surviving process reaches it; a killed one stays UNKNOWN.
let repairCommitted = false;
process.on('exit', (code) => {
  if (code === 0) return;
  if (repairCommitted) return;
  console.error(`${FAILURE_SIGNAL.noWriteMarker}: the adapter reached its exit path with nothing committed.`);
});

const reportPathArg = arg('report');
const repository = arg('repository', 'jasonlamardjones/aprasa-site');
const workflowRunId = arg('workflow-run-id');
const workflowRunAttempt = arg('workflow-run-attempt');
const workflowHeadSha = arg('workflow-head-sha');
if (!reportPathArg) throw new Error('PHASE2B_REPORT_PATH_REQUIRED');
const reportPath = path.resolve(root, reportPathArg);
const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
const schema = loadSchema(path.join(root, 'scripts', 'qa', 'qa-report.schema.json'));
const schemaErrors = validateAgainstSchema(report, schema);
assertSchemaValidation(schemaErrors);

const firstMain = remoteMainSha();
const auth = authorizeReport(report, { remoteMainSha: firstMain });
if (auth.status === 'NO_AUTHORIZED_FINDING') {
  console.log('PHASE2B_SKIP: no authorized finding in this report.');
  process.exit(0);
}
assertWorkflowArtifactProvenance(auth, { runId: workflowRunId, runAttempt: workflowRunAttempt, headSha: workflowHeadSha });

const head = git(root, ['rev-parse', 'HEAD']).stdout.trim();
const status = git(root, ['status', '--porcelain']).stdout.trim();
if (head !== auth.expectedMain) throw new Error('PHASE2B_CHECKOUT_NOT_AUTHORIZED_MAIN');
if (status) throw new Error('PHASE2B_DIRTY_WORKTREE_REFUSED');

const duplicate = inspectDuplicate(repository, auth.branch);
if (duplicate.state === 'EQUIVALENT_DRAFT_PR_EXISTS') {
  console.log(`PHASE2B_SUPPRESSED_DUPLICATE: ${duplicate.draftPr.url}`);
  process.exit(0);
}
if (duplicate.state !== 'CLEAR') throw new Error(`PHASE2B_DUPLICATE_STATE_REFUSED: ${duplicate.state}`);

const currentness = node(root, 'scripts/validate-things-to-do-currentness.mjs', [`--as-of=${auth.asOf}`], { allowFailure: true });
if (currentness.status === 0) throw new Error('PHASE2B_DRIFT_DISAPPEARED');
if (currentness.status !== 1) throw new Error(`PHASE2B_CURRENTNESS_REVALIDATION_ERROR: exit ${currentness.status}`);
const currentIds = parseValidatorDriftIds(currentness.stderr);
assertDriftShapeUnchanged(auth.reportedIds, currentIds);
assertGeneratorOwnsIds(currentIds);

// The allowed write set is derived from this transition, never remembered.
// "Before" is the tracked as_of that produced the committed surfaces; "after"
// is the repair's as_of. The difference is what promotes a record into the Home
// preview, and the promoted record is exactly what the old drift-id-only
// generation could not backfill.
const trackedAsOf = currentnessAsOf(root);
const previewTransition = resolvePreviewTransition({
  records: canonicalRecords(root),
  fromAsOf: trackedAsOf,
  toAsOf: auth.asOf,
});
const allowedWriteSet = expectedWriteSetForTransition({
  driftIds: currentIds,
  previewBefore: previewTransition.previewBefore,
  previewAfter: previewTransition.previewAfter,
  detailRenderingChangedIds: previewTransition.detailRenderingChangedIds,
});
// Home's generated-event regions are the only part of a Home surface this
// repair has authority over, and canonical generation rewrites both Home files
// in full. File-level permission alone would therefore let a Home surface that
// had drifted outside those regions have the correction committed here, so Home
// is bounded at region level as well.
const HOME_SURFACES = ['index.html', 'pt/index.html'];
const homeRegionIds = homeRegionAuthorizedIds({
  driftIds: currentIds,
  previewBefore: previewTransition.previewBefore,
  previewAfter: previewTransition.previewAfter,
});
const upcomingProof = upcomingExpiryProof({
  records: canonicalRecords(root), ...loadUpcomingInputs(root),
  fromAsOf: trackedAsOf, toAsOf: auth.asOf, t,
});
const stagingRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aprasa-phase2b-stage-'));
let promotion = null;
let committed = false;
let candidateSha = null;

try {
  fs.cpSync(root, stagingRoot, { recursive: true, filter: (src) => path.basename(src) !== '.git' });
  git(stagingRoot, ['init', '-q', '-b', 'staging']);
  git(stagingRoot, ['config', 'user.name', 'A PRASA Phase 2B Automation']);
  git(stagingRoot, ['config', 'user.email', 'automation@aprasa.org']);
  git(stagingRoot, ['add', '.']);
  git(stagingRoot, ['commit', '-q', '-m', 'staging baseline']);

  const before = inventory(stagingRoot);
  const homeBefore = new Map(HOME_SURFACES.map((file) => [file, fs.readFileSync(path.join(stagingRoot, file), 'utf8')]));
  runCanonicalGeneration(stagingRoot, auth.asOf);
  const changed = assertBoundedWriteSet(changedFiles(before, inventory(stagingRoot)), allowedWriteSet);
  for (const file of HOME_SURFACES) {
    assertHomeRegionChangeBounded(
      homeBefore.get(file),
      fs.readFileSync(path.join(stagingRoot, file), 'utf8'),
      homeRegionIds,
      file,
      upcomingProof[file === 'index.html' ? 'en' : 'pt'],
    );
  }
  const validations = runIncumbentValidators(stagingRoot, auth.asOf);

  const idempotenceBefore = inventory(stagingRoot);
  runCanonicalGeneration(stagingRoot, auth.asOf);
  const idempotenceChanges = changedFiles(idempotenceBefore, inventory(stagingRoot));
  assertIdempotentChanges(idempotenceChanges);
  git(stagingRoot, ['add', '-N', '.']);
  git(stagingRoot, ['diff', '--check']);

  if (remoteMainSha() !== auth.expectedMain) throw new Error('PHASE2B_MAIN_MOVED_BEFORE_WRITE');
  const duplicateBeforeWrite = inspectDuplicate(repository, auth.branch);
  if (duplicateBeforeWrite.state !== 'CLEAR') throw new Error(`PHASE2B_CONCURRENT_REPAIR_REFUSED: ${duplicateBeforeWrite.state}`);

  git(root, ['switch', '-c', auth.branch]);
  promotion = promoteFiles(stagingRoot, changed);
  git(root, ['add', '--', ...changed]);
  git(root, ['diff', '--cached', '--check']);
  const staged = git(root, ['diff', '--cached', '--name-only']).stdout.trim().split(/\r?\n/).filter(Boolean).sort();
  if (JSON.stringify(staged) !== JSON.stringify(changed)) throw new Error(`PHASE2B_STAGED_SCOPE_MISMATCH: ${staged.join(', ')}`);

  git(root, ['config', 'user.name', 'A PRASA Phase 2B Automation']);
  git(root, ['config', 'user.email', 'automation@aprasa.org']);
  git(root, ['commit', '-m', `Automated repair: Things-to-Do currentness ${auth.asOf}`]);
  committed = true;
  repairCommitted = true;
  candidateSha = git(root, ['rev-parse', 'HEAD']).stdout.trim();
  acceptPromotion(promotion);
  promotion = null;

  if (remoteMainSha() !== auth.expectedMain) throw new Error('PHASE2B_MAIN_MOVED_BEFORE_PUSH');
  const duplicateBeforePush = inspectDuplicate(repository, auth.branch);
  if (duplicateBeforePush.state !== 'CLEAR') throw new Error(`PHASE2B_CONCURRENT_REPAIR_BEFORE_PUSH: ${duplicateBeforePush.state}`);

  git(root, ['push', '--set-upstream', 'origin', auth.branch]);
  const bodyFile = path.join(os.tmpdir(), `phase2b-pr-${candidateSha}.md`);
  fs.writeFileSync(bodyFile, reportBody(auth, changed, validations, candidateSha, previewTransition));
  const prUrl = command(root, 'gh', [
    'pr', 'create', '--repo', repository, '--draft', '--base', 'main', '--head', auth.branch,
    '--title', `Automated repair: Things-to-Do currentness (${auth.asOf})`,
    '--body-file', bodyFile,
  ]).stdout.trim();
  fs.rmSync(bodyFile, { force: true });

  console.log(JSON.stringify({
    status: 'DRAFT_PR_CREATED',
    candidate_sha: candidateSha,
    branch: auth.branch,
    pr_url: prUrl,
    repair_identity: auth.repairIdentity,
    changed_files: changed,
    validations,
    idempotent: true,
    merge_allowed: false,
    deploy_allowed: false,
  }, null, 2));
} catch (error) {
  if (!committed && promotion) {
    git(root, ['reset', '--quiet', 'HEAD', '--'], { allowFailure: true });
    restorePromotion(promotion);
    git(root, ['switch', '--detach', auth.expectedMain], { allowFailure: true });
  }
  if (committed) {
    const remote = git(root, ['ls-remote', 'origin', `refs/heads/${auth.branch}`], { allowFailure: true }).stdout.trim();
    const remoteSha = remote ? remote.split(/\s+/)[0] : null;
    const recovery = remoteSha === candidateSha
      ? `Candidate ${candidateSha} is already pushed on ${auth.branch}; create/inspect one draft PR only. Do not rebuild or amend it.`
      : `Candidate ${candidateSha} was committed locally but not safely published. Do not infer success; inspect the failed workflow and rerun only after reauthorization from a fresh QA report.`;
    throw new Error(`${error.message}\nPHASE2B_POST_COMMIT_RECOVERY: ${recovery}`);
  }
  throw error;
} finally {
  fs.rmSync(stagingRoot, { recursive: true, force: true });
}
