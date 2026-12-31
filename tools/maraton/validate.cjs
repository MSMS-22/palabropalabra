// Valida maraton/questions.js: estructura, 4 opciones distintas y sin enunciados repetidos.
const { Q, CATS } = require("../../maraton/questions.js");
let bad = 0; const seen = new Set(), per = {};
Q.forEach((x, i) => {
  const e = (m) => { bad++; console.log(`#${i + 1} (${(x.q || "").slice(0, 40)}): ${m}`); };
  if (!CATS[x.c]) e("categoría desconocida");
  if (x.d !== 1 && x.d !== 2) e("nivel d debe ser 1 o 2");
  if (!x.q || typeof x.q !== "string") e("sin enunciado");
  if (!Array.isArray(x.a) || x.a.length !== 4 || x.a.some((o) => typeof o !== "string" || !o.trim())) e("deben ser 4 opciones");
  else if (new Set(x.a.map((o) => o.toLowerCase())).size !== 4) e("opciones repetidas");
  if (seen.has(x.q.toLowerCase())) e("enunciado repetido"); seen.add(x.q.toLowerCase());
  const k = x.c + "/d" + x.d; per[k] = (per[k] || 0) + 1;
});
console.log(Q.length, "preguntas", per); console.log(bad ? bad + " problemas" : "maraton OK"); process.exit(bad ? 1 : 0);
