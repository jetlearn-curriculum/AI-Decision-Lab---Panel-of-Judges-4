// The server.
//
// Projects 1 to 4 did not need one. The bot ran on a timer and the website
// only showed what was already saved. Now somebody types into a box and
// wants an answer straight away, so something has to be awake and waiting.
// That is this file.
//
// It does two jobs:
//   1. hands the browser the web page
//   2. when the page sends in a submission, asks the panel of judges and
//      sends back their scores and the verdict
//
// The secret key stays here, on the computer running this file. The browser
// only ever sees the page and the scores.
//
// Run it:  node --env-file=.env scripts/server.mjs
// Then open http://localhost:3000
//
// To use a different topic, add its config file on the end:
//          node --env-file=.env scripts/server.mjs config.another-topic.json

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { checkFirst, runPanel } from './panel.mjs';
import { getGeminiApiKey } from './ai.mjs';

const PORT = Number(process.env.PORT || 3000);

// Which topic to run. A file named on the command line wins. Otherwise a
// CONFIG_PATH setting, which is handy on a host where you cannot type the
// command yourself. Otherwise plain config.json.
const CONFIG_PATH = process.argv[2] || process.env.CONFIG_PATH || 'config.json';

const TOPIC_CONFIGS = {
  soccer: 'config.json',
  musicals: 'config.musicals.json',
  inventions: 'config.inventions.json',
};

// The only files the browser is allowed to have. Anything not on this list,
// including the .env file with the key in it, is never sent out.
const PUBLIC_FILES = {
  '/': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/index.html': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/demo.json': { file: 'docs/demo.json', type: 'application/json; charset=utf-8' },
};

// Nobody needs to send more than this. It stops someone from pasting a whole
// book in and keeping the server busy.
const MAX_BODY_BYTES = 20000;

function send(res, status, type, body) {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(body);
}

function sendJSON(res, status, data) {
  send(res, status, 'application/json; charset=utf-8', JSON.stringify(data));
}

async function readBody(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > MAX_BODY_BYTES) throw new Error('That is far too much to send in one go.');
  }
  return body;
}

// The config is read fresh every time, so a learner who changes config.json
// sees the change on the next button press without restarting anything.
async function loadConfig(topic) {
  const file = TOPIC_CONFIGS[topic] || CONFIG_PATH;
  return JSON.parse(await readFile(file, 'utf8'));
}

async function loadDemo() {
  return JSON.parse(await readFile('docs/demo.json', 'utf8'));
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const path = url.pathname;

  if (req.method === 'POST' && path === '/api/judge') {
    try {
      const { submission, topic } = JSON.parse(await readBody(req));
      const text = String(submission || '').trim();
      if (!text) return sendJSON(res, 400, { error: 'Type something in the box first.' });

      const config = await loadConfig(topic);
      if (getGeminiApiKey()) {
        const result = await runPanel(config, text);
        return sendJSON(res, 200, result);
      }

      const demo = await loadDemo();
      const activeTopic = demo.topics.find((t) => t.id === (topic || 'soccer')) || demo.topics[0];
      const hit = activeTopic.samples.find((s) => s.submission === text);
      if (hit) {
        await new Promise((r) => setTimeout(r, 900));
        return sendJSON(res, hit.status || 200, hit.response);
      }

      const problem = checkFirst(text);
      if (problem) {
        return sendJSON(res, 200, {
          status: 'more',
          results: [],
          verdict: { method: config.verdict, score: null, why: problem },
        });
      }

      return sendJSON(res, 400, {
        error: 'This example mode replays answers recorded from the real AI judges without an API key. Pick an example from the yellow box above, or add a GEMINI_API_KEY to judge custom text.',
      });
    } catch (err) {
      // The full detail goes in the terminal for whoever is running the
      // server. The page gets a plain sentence.
      console.error(err);
      return sendJSON(res, 500, { error: err.message });
    }
  }

  if (req.method === 'GET' && path === '/config.json') {
    const topic = url.searchParams.get('topic');
    return sendJSON(res, 200, await loadConfig(topic));
  }

  const page = PUBLIC_FILES[path];
  if (req.method === 'GET' && page) {
    return send(res, 200, page.type, await readFile(page.file));
  }

  // The judges' pictures. Only pictures, and only from the avatars folder:
  // the name may only use letters, numbers and dashes, so nobody can ask
  // for ../.env or any other file by sneaking a path into the name.
  const picture = path.match(/^\/avatars\/([a-z0-9-]+)\.(svg|png)$/);
  if (req.method === 'GET' && picture) {
    const type = picture[2] === 'svg' ? 'image/svg+xml' : 'image/png';
    try {
      return send(res, 200, type, await readFile(`avatars/${picture[1]}.${picture[2]}`));
    } catch {
      // No such picture. Fall through to Not found.
    }
  }

  send(res, 404, 'text/plain; charset=utf-8', 'Not found');
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`The judges are ready at http://0.0.0.0:${PORT} (topic file: ${CONFIG_PATH})`);
  if (!getGeminiApiKey()) {
    console.log('Warning: no GEMINI_API_KEY_2 or GEMINI_API_KEY found. Replaying recorded demo answers.');
  }
});
