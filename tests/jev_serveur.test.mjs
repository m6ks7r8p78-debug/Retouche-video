import assert from "node:assert/strict";
import W from "../serveur/worker.js";

const ORIGIN = "https://retoucheproai.com";
const KEY = "jev-test-secret-0123456789abcdef";
let calls = 0, last = null;
const answer = {
  answers: {
    diagnostic: { type: "choice", choice: "detail_gain_low", confidence: 0.91, probabilities: { detail_gain_low: 0.91 } },
    priority: { type: "score", score: 2, confidence: 0.82 },
    manual_review: { type: "noul", noul: 0.98 },
  },
  usage: { input_tokens: 120, output_tokens: 30 },
};
const env = { JEV_ENABLED: "true", JEV_API_KEY: KEY,
  AI: { run: async (model, input) => { calls++; last = { model, input }; return answer; } },
};
const call = (path, init = {}, e = env) => W.fetch(new Request("https://srv.test" + path, {
  ...init, headers: { origin: ORIGIN, ...(init.headers || {}) },
}), e);
const post = (body, headers = {}, e = env) => call("/jev/evaluer", {
  method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body),
}, e);
const auth = { authorization: "Bearer " + KEY };
let r, j;

r = await post({ metrics: { detailGain: 0.2 } }, auth, { ...env, JEV_ENABLED: "false" });
assert.equal(r.status, 503); assert.equal(calls, 0);
r = await post({ metrics: { detailGain: 0.2 } });
assert.equal(r.status, 401); assert.equal(calls, 0);
r = await call("/jev/evaluer", { method: "GET", headers: auth });
assert.equal(r.status, 405);
r = await post({ metrics: { detailGain: 0.2 }, filename: "prive.mov" }, auth);
assert.equal(r.status, 400);
r = await post({ metrics: { detailGain: 0.2, prompt: "texte libre" } }, auth);
assert.equal(r.status, 400);
r = await post({ metrics: { detailGain: null } }, auth);
assert.equal(r.status, 400); assert.equal(calls, 0);

r = await post({ metrics: {
  sourceWidth: 640, sourceHeight: 360, outputWidth: 1920, outputHeight: 1080,
  frameCount: 120, durationMs: 4000, processingMsPerFrame: 42, detailGain: 0.08,
  lpipsBefore: 0.31, lpipsAfter: 0.29,
} }, auth);
j = await r.json();
assert.equal(r.status, 200); assert.equal(j.ok, true);
assert.equal(j.model, "typesafe/jev");
assert.equal(j.evaluation.diagnostic, "detail_gain_low");
assert.equal(j.evaluation.manual_review_probability, 0.98);
assert.equal(j.automated_action, false);
assert.equal(last.model, "typesafe/jev");
assert.deepEqual(Object.keys(last.input.state.metrics).sort(), [
  "detailGain", "durationMs", "frameCount", "lpipsAfter", "lpipsBefore",
  "outputHeight", "outputWidth", "processingMsPerFrame", "sourceHeight", "sourceWidth",
].sort());
assert.equal(JSON.stringify(last.input).includes("prive.mov"), false);
assert.equal(calls, 1);

const broken = { ...env, AI: { run: async () => ({ answers: { diagnostic: { choice: "drop_database" } } }) } };
r = await post({ metrics: { detailGain: 0.1 } }, auth, broken);
assert.equal(r.status, 502);

console.log("Jev : désactivation, authentification, validation stricte, minimisation des données, réponse typée et absence d'action automatique — OK");
