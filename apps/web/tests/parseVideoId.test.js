import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseVideoId } from '../src/lib/parseVideoId.js';

const ID = 'dQw4w9WgXcQ';

const valid = [
  ID,
  `  ${ID}  `,
  `https://www.youtube.com/watch?v=${ID}`,
  `https://www.youtube.com/watch?v=${ID}&t=42s&list=PL123`,
  `https://www.youtube.com/watch?feature=share&v=${ID}`,
  `https://m.youtube.com/watch?v=${ID}`,
  `https://music.youtube.com/watch?v=${ID}&si=xyz`,
  `http://youtube.com/watch?v=${ID}`,
  `youtube.com/watch?v=${ID}`,
  `www.youtube.com/watch?v=${ID}`,
  `https://youtu.be/${ID}`,
  `https://youtu.be/${ID}?si=AbCdEf123`,
  `youtu.be/${ID}`,
  `https://www.youtube.com/shorts/${ID}`,
  `https://youtube.com/shorts/${ID}?feature=share`,
  `https://www.youtube.com/embed/${ID}?autoplay=1`,
  `https://www.youtube-nocookie.com/embed/${ID}`,
  `https://www.youtube.com/live/${ID}?si=1`,
  `https://www.youtube.com/v/${ID}`,
  `https://www.youtube.com/attribution_link?a=x&u=%2Fwatch%3Fv%3D${ID}%26feature%3Dshare`,
  `Check this out! https://youtu.be/${ID}?si=abc`,
  `<https://youtu.be/${ID}>`,
];

const invalid = [
  '',
  '   ',
  'hello world',
  'dQw4w9WgXc',
  'dQw4w9WgXcQQ',
  'https://vimeo.com/123456789',
  `https://evil.com/watch?v=${ID}`,
  `https://youtube.com.evil.com/watch?v=${ID}`,
  'https://www.youtube.com/',
  'https://www.youtube.com/@channel',
  'https://youtu.be/short',
  `javascript:alert(1)//youtube.com/watch?v=${ID}`,
  null,
  undefined,
];

for (const input of valid) {
  test(`valid: ${input}`, () => assert.equal(parseVideoId(input), ID));
}
for (const input of invalid) {
  test(`invalid: ${String(input)}`, () => assert.equal(parseVideoId(input), null));
}

test('IDs with - and _ are kept', () => {
  assert.equal(parseVideoId('https://youtu.be/a-b_c-d_e-f'), 'a-b_c-d_e-f');
});
