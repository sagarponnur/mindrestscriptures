import test from 'node:test';
import assert from 'node:assert/strict';
import {videoTitle} from '../src/data/video-title.js';

test('Format YouTube labels for both cached and live cards',()=>{
  const name = 'Dreading Monday? Give God 20 Seconds Tonight 🙏';
  assert.equal(videoTitle(name+' #shorts #sundaynightprayer #nightprayer #sundayprayer'),name);
  assert.equal(videoTitle('#prayer Rest #today in God | #ఆశ'), 'Rest in God');
  assert.equal(videoTitle('Psalm 23:1 · Prayer #1'), 'Psalm 23:1 · Prayer #1');
  assert.equal(videoTitle('Peace 🙏#shorts#prayer'), 'Peace 🙏');
  assert.equal(videoTitle('#shorts'), 'Watch prayer on YouTube');
});
