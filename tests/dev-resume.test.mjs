import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decide, queueNumbers } from '../scripts/dev-resume.mjs';
test('active runs block even an otherwise current release', () => assert.equal(decide('a','a',1), 'WAIT'));
test('current published source can resume', () => assert.equal(decide('a','a',0), 'READY'));
test('failure points to repair, not another audit', () => assert.equal(decide('b','a',0,{status:'completed', conclusion:'failure'}), 'REPAIR'));
test('different unpublished source must be reviewed', () => assert.equal(decide('b','a',0), 'REVIEW'));
test('missing state is not ready', () => assert.throws(() => decide('a',null,0)));
test('registry parser keeps only unfinished issue numbers', () => assert.deepEqual(queueNumbers('- [ ] #73 — first\n- [x] #74 — done\n- [ ] #75 — next'), [73,75]));
