// Tests du rendu Markdown : node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { rendre, rendreLigne } from "../app/js/md.js";

test("le HTML des notes est échappé, jamais exécuté", () => {
  const r = rendre('<script>alert(1)</script> et <img src=x onerror="y">');
  assert.ok(!r.includes("<script>") && !r.includes("<img"));
  assert.ok(r.includes("&lt;script&gt;"));
});

test("gras, italique, code en ligne (sans interpréter ** dans le code)", () => {
  assert.equal(rendreLigne("**ACID** et *atomicité* : `a**b`"),
    "<strong>ACID</strong> et <em>atomicité</em>\u00a0: <code>a**b</code>");
});

test("listes, blocs de code et paragraphes", () => {
  const r = rendre("Deux étapes :\n- build\n- push\n\n```bash\ndocker ps -a\n```");
  assert.equal(r, "<p>Deux étapes\u00a0:</p><ul><li>build</li><li>push</li></ul><pre><code>docker ps -a</code></pre>");
});

test("liens http(s) seulement", () => {
  assert.ok(rendreLigne("[doc](https://docs.docker.com)").includes('href="https://docs.docker.com"'));
  assert.ok(!rendreLigne("[x](javascript:alert(1))").includes("href"));
});

test("liste numérotée : l'ordre reste visible, y compris après un bloc de code", () => {
  assert.equal(rendre("1. a\n2. b\n- c"), "<ol><li>a</li><li>b</li></ol><ul><li>c</li></ul>");
  assert.equal(rendre("1. a\n```\nls\n```\n2. b"),
    '<ol><li>a</li></ol><pre><code>ls</code></pre><ol start="2"><li>b</li></ol>');
});
