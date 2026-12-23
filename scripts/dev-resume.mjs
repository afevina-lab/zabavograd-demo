import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const repo = 'afevina-lab/zabavograd-demo';
const endpoint = '/repos/' + repo;
const activeStates = ['queued', 'in_progress', 'waiting', 'pending', 'requested'];
const api = (path, raw = false) => JSON.parse(execFileSync('gh', [
  'api', ...(raw ? ['-H', 'Accept: application/vnd.github.raw+json'] : []), endpoint + path,
], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }));

export function decide(main, published, activeCount, latest) {
  if (!main || !published || !Number.isInteger(activeCount) || activeCount < 0) throw Error('Incomplete state');
  if (activeCount > 0) return 'WAIT';
  if (main === published) return 'READY';
  if (latest?.status === 'completed' && ['failure', 'timed_out', 'action_required'].includes(latest.conclusion)) return 'REPAIR';
  return 'REVIEW';
}

export function queueNumbers(body) {
  return [...body.matchAll(/^\s*- \[ \] #(\d+)\b/gm)].map(m => Number(m[1]));
}

const briefRun = r => r && ({ id: r.id, name: r.name, branch: r.head_branch, sha: r.head_sha, status: r.status, conclusion: r.conclusion, url: r.html_url });
function main() {
  const arg = process.argv[2];
  if (arg && !/^\d+$/.test(arg)) throw Error('Expected issue number, e.g. 76');
  const head = api('/git/ref/heads/main').object.sha;
  const published = api('/contents/release.json?ref=gh-pages', true).source_commit;
  const registry = api('/issues/72');
  const active = activeStates.map(s => api('/actions/runs?status=' + s + '&per_page=10'));
  const count = active.reduce((n, r) => n + r.total_count, 0);
  const recent = api('/actions/workflows/visual-publish.yml/runs?branch=main&per_page=1').workflow_runs[0];
  const result = { gate: decide(head, published, count, recent), main: head, published,
    activeCount: count, active: active.flatMap(r => r.workflow_runs.map(briefRun)),
    latestRelease: briefRun(recent), queue: queueNumbers(registry.body ?? '') };
  if (arg) {
    const issue = api('/issues/' + arg);
    const comments = issue.comments ? api('/issues/' + arg + '/comments?per_page=1&page=' + issue.comments) : [];
    result.issue = { number: issue.number, title: issue.title, state: issue.state, latestComment: comments[0]?.body?.slice(0, 2500), commentUrl: comments[0]?.html_url };
  }
  console.log(JSON.stringify(result, null, 2));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main(); } catch (e) { console.error('STOP: cannot verify repository state:', e.message); process.exitCode = 1; }
}
