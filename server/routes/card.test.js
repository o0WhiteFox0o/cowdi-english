// server/routes/card.test.js — Unit test cho GET /w/:key (OG + 404 an toàn chống XSS)
import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import { createCardLandingRouter, injectCardOg } from './card.js';

test('GET /w/:key: trả OG cho từ hợp lệ, 404 an toàn không phản chiếu XSS hoặc khoá 200 ký tự', async () => {
  const sampleKeys = {
    mango: { word: 'mango', topic: 'fruits', hasArt: true },
    _aliases: { mangos: 'mango' },
  };
  const sampleMeanings = new Map([['mango', 'quả xoài']]);

  const ogHtml = injectCardOg('<html><head><title>Old</title></head><body></body></html>', {
    key: 'mango',
    word: 'mango',
    meaning: 'quả xoài',
    hasArt: true,
    siteOrigin: 'https://cowdi.net',
  });
  assert.match(ogHtml, /mango · quả xoài — Cowdi English/);
  assert.match(ogHtml, /https:\/\/cowdi\.net\/cards\/mango\.webp/);

  const app = express();
  app.use(
    '/w',
    createCardLandingRouter({
      cardKeys: sampleKeys,
      wordMeanings: sampleMeanings,
      siteOrigin: 'https://cowdi.net',
    })
  );

  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const port = server.address().port;

  const get = (urlPath) =>
    new Promise((resolve, reject) => {
      http.get(`http://127.0.0.1:${port}${urlPath}`, (res) => {
        let body = '';
        res.on('data', (c) => (body += c));
        res.on('end', () => resolve({ status: res.statusCode, body }));
      }).on('error', reject);
    });

  try {
    const ok = await get('/w/mango');
    assert.equal(ok.status, 200);
    assert.match(ok.body, /mango · quả xoài — Cowdi English/);

    const xss = await get('/w/%3Cscript%3Ealert(1)%3C%2Fscript%3E');
    assert.equal(xss.status, 404);
    assert.equal(xss.body.includes('<script>'), false);

    const tooLong = await get(`/w/${'a'.repeat(200)}`);
    assert.equal(tooLong.status, 404);
    assert.equal(tooLong.body.includes('a'.repeat(50)), false);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
