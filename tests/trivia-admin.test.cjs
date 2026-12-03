const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const { join } = require("node:path");

const source = readFileSync(join(__dirname, "../js/trivia-admin.js"), "utf8")
  .replace(/^import .*;\s*\n/, "")
  .replace(/^export /gm, "");
const parsearMarkdown = runInNewContext(`${source}\nparsearMarkdown`);

test("importa preguntas en encabezados y opciones en negritas con saltos Markdown", () => {
  const bloque = (n) => `## ${n}. ¿Pregunta ${n}?

A) Primera.\\
    **B) Segunda. ✓**\\
B) Tercera.\\
C) Cuarta.
`;
  const preguntas = parsearMarkdown([1, 2, 3].map(bloque).join("\n") + "\n## Clave de respuestas\nA) No es una opción");
  assert.equal(preguntas.length, 3);
  for (const [i, pregunta] of preguntas.entries()) {
    assert.equal(pregunta.texto, `¿Pregunta ${i + 1}?`);
    assert.deepEqual(Array.from(pregunta.opciones), ["Primera.", "Segunda.", "Tercera.", "Cuarta."]);
    assert.equal(pregunta.correcta, 1);
    assert.equal(pregunta.tituloArticulo, "");
  }
});

test("mantiene la compatibilidad con preguntas y artículos en líneas separadas", () => {
  const bloque = (n) => `## ${n}. Pregunta: "Un artículo"
¿Qué ocurrió?
- a) Primera
- b) Segunda ✅
- c) Tercera
- d) Cuarta
`;
  const preguntas = parsearMarkdown([1, 2, 3].map(bloque).join("\n"));
  assert.equal(preguntas[0].texto, "¿Qué ocurrió?");
  assert.equal(preguntas[0].tituloArticulo, "Un artículo");
  assert.equal(preguntas[0].correcta, 1);
});

test("rechaza respuestas sin marcar o con más de una marca", () => {
  const bloque = (marca) => `¿Pregunta?
A. Primera ${marca}
B. Segunda
C. Tercera
D. Cuarta`;
  const markdown = (marca) => [1, 2, 3].map((n) => `## ${n}. ${bloque(marca)}`).join("\n");
  assert.throws(() => parsearMarkdown(markdown("")), /una sola respuesta correcta/);
  assert.throws(() => parsearMarkdown(markdown("✓").replace("B. Segunda", "B. Segunda ✓")), /una sola respuesta correcta/);
});
