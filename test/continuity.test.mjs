import test from 'node:test';
import assert from 'node:assert/strict';
import { auditGuardrails } from '../src/guardrails.mjs';

for (const [folder,kind] of [['package_body_only','character'], ['package/AttackBow','characterArmed']]) {
  const scan = version => auditGuardrails({
    dir: 'characters/orc-archer/v1/representative-v'+version+'/'+folder, kind,
  }).motionChecks.filter(c => ['material-luma','costume-continuity'].includes(c.check));

  test(kind+' detects in-palette drift and displaced metal in rejected shot', () => {
    const checks = scan(1);
    assert.equal(checks.length, 6);
    for (const c of checks) {
      assert.equal(c.status,'REQUIRES_ARTISTIC_REVIEW');
      assert.deepEqual(c.frames.filter(f=>f.drift).map(f=>f.frameIdx),
        c.check==='material-luma' ? [3,4] : [2,3,4], c.detail);
    }
  });
  test(kind+' preserves dress and accounts for real overlaps in retouched shot', () => {
    const checks = scan(2);
    assert.equal(checks.length,6);
    for (const c of checks) assert.equal(c.status,'PASS',c.detail);
  });
}
