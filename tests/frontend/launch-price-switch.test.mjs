// 開始価格の期限の前後で、紹介・料金ページの表示が切り替わること。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { LAUNCH_END_MS } from '../../functions/api/_lib/billing-config.js';

const read = (p) => readFileSync(new URL('../../public/' + p, import.meta.url), 'utf8');
const SCRIPT = read('assets/launch-price.js');

function endedAt(nowMs) {
  const classes = new Set();
  vm.runInNewContext(SCRIPT, {
    Date: { now: () => nowMs, parse: Date.parse },
    document: { documentElement: { classList: { add: (c) => classes.add(c) } } },
  });
  return classes.has('launch-ended');
}

test('表示の切り替え時刻は server の LAUNCH_END_AT と 1 ミリ秒もずれない', () => {
  assert.equal(endedAt(LAUNCH_END_MS - 1), false);
  assert.equal(endedAt(LAUNCH_END_MS), true);
});

for (const page of ['pricing.html', 'about/index.html']) {
  const html = read(page);

  test(page + ': head で切り替えスクリプトと CSS を読み込む', () => {
    const head = html.slice(0, html.indexOf('</head>'));
    assert.match(head, /<script src="\/assets\/launch-price\.js"><\/script>/);
    assert.match(head, /html:not\(\.launch-ended\) \.after-launch,\s*html\.launch-ended \.until-launch \{ display: none; \}/);
  });

  test(page + ': 期限後に「いま 300 円」と読める表示が残らない', () => {
    const after = html.slice(html.indexOf('<body'))
      .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/g, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .split('\n')
      .map((l) => l.replace(/<(p|li)\b[^>]*\buntil-launch\b[^>]*>[\s\S]*?<\/\1>/g, '')
        .replace(/<span class="[^"]*\buntil-launch\b[^"]*">[^<]*<\/span>/g, ''))
      .filter((l) => /300/.test(l));
    // 残ってよいのは、期限の日付が付いた説明と FAQ の質問文だけ。
    for (const l of after) assert.match(l, /2027年3月31日まで|月300円はずっと続きますか/);
    assert.match(html, /class="[^"]*after-launch[^"]*">[^\n]*500/);
  });
}
