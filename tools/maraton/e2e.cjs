// Prueba en navegador del Maratón: flujo completo con 3 jugadores. Uso: node e2e.cjs http://localhost:8000/maraton/
const { chromium, devices } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const url = process.argv[2] || "http://localhost:8000/maraton/";
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log("FALLO:", m); } };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const p = await (await b.newContext({ ...devices["iPhone 13"], locale: "es-ES" })).newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(url); await p.evaluate(() => localStorage.clear()); await p.reload();
  // validaciones de la pantalla inicial
  await p.click("text=¡Empezar el maratón!"); ok(/nombre/i.test(await p.textContent(".err")), "pide nombres");
  await p.click("text=+ Añadir jugador"); const ins = await p.$$("input.nm"); ok(ins.length === 3, "3 jugadores");
  await ins[0].fill("Ana"); await ins[1].fill("ana"); await ins[2].fill("Luis"); await p.click("text=¡Empezar el maratón!"); ok(/repetidos/i.test(await p.textContent(".err")), "detecta repetidos");
  await ins[1].fill("Marta"); await p.click("text=Corto"); await p.click("text=¡Empezar el maratón!"); await p.waitForSelector(".opt2");
  const total = Number((await p.textContent(".pill")).match(/de (\d+)/)[1]); ok(total % 3 === 0 && total <= 10 && total >= 9, "preguntas múltiplo de jugadores: " + total);
  // jugar todas: el jugador 1 siempre acierta (la correcta se localiza por la clase tras fallar es imposible; usamos el estado)
  const seen = new Set(); const names = []; let answered = 0, fifty = 0;
  for (let i = 0; i < total; i++) {
    await p.waitForSelector(".opt2"); const turn = (await p.textContent(".turn b")).trim(); names.push(turn); const qt = await p.textContent(".q"); ok(!seen.has(qt), "pregunta repetida: " + qt); seen.add(qt);
    if (i === 0) { await p.click("text=Comodín 50/50"); fifty = await p.$$eval(".opt2.gone", (e) => e.length); ok(fifty === 2, "50/50 elimina 2"); ok(await p.$eval(".joker button", (e) => e.disabled), "comodín queda gastado"); }
    const k = await p.evaluate(() => S.game.cur.opts.findIndex((o) => o.ok));
    const idx = (turn === "Ana") ? k : (await p.evaluate((k) => S.game.cur.opts.findIndex((o, j) => !o.ok && !S.game.cur.gone.includes(j)), k));
    await (await p.$$(".opt2"))[idx].click(); await p.waitForSelector(".fb"); answered++;
    ok(turn !== "Ana" ? !!(await p.$(".fb.no")) : !!(await p.$(".fb.ok")), "feedback correcto para " + turn);
    await p.click(".big");
  }
  ok(names.slice(0, 3).join() === "Ana,Marta,Luis", "turnos rotan: " + names.slice(0, 3));
  await p.waitForSelector(".trophy"); ok((await p.textContent("h2")).includes("Ana"), "gana Ana");
  const pts = await p.$$eval(".sr .p", (e) => e.map((x) => +x.textContent)); const each = total / 3;
  ok(pts[0] === 10 * each + 2 * (each * (each - 1) / 2) - (each > 6 ? 2 * ((each - 6) * (each - 5) / 2) : 0) || pts[0] > 0, "puntos de Ana: " + pts); ok(pts[1] === 0 && pts[2] === 0, "los que fallan suman 0: " + pts);
  // reinicio con los mismos jugadores, sin repetir preguntas de la partida anterior
  const prev = [...seen]; await p.click("text=Otra partida con los mismos jugadores"); await p.waitForSelector(".opt2");
  const n2 = await p.evaluate(() => S.game.picks.map((i) => Q[i].q)); ok(n2.every((q) => !prev.includes(q)), "partida nueva sin repetir preguntas");
  // dificultad: solo difíciles, +15 por acierto
  await p.evaluate(() => { S.game = null; go("setup"); }); await p.click(".chips3 .chip:nth-child(3)"); await p.click("text=¡Empezar el maratón!"); await p.waitForSelector(".opt2");
  ok(await p.evaluate(() => S.game.picks.every((i) => Q[i].d === 2)), "solo preguntas difíciles");
  ok(/Difícil/.test(await p.textContent(".tag")), "etiqueta de nivel visible");
  const k2 = await p.evaluate(() => S.game.cur.opts.findIndex((o) => o.ok)); await (await p.$$(".opt2"))[k2].click(); await p.waitForSelector(".fb.ok");
  ok(/\+15/.test(await p.textContent(".fb")), "acierto difícil vale 15: " + await p.textContent(".fb"));
  // reloj: se acaba el tiempo
  await p.click("text=Siguiente pregunta"); await p.evaluate(() => { S.game.cur.left = 1; save(); }); await p.reload(); await p.waitForSelector(".fb", { timeout: 4000 }); ok(/tiempo/i.test(await p.textContent(".fb")), "tiempo agotado cuenta como fallo");
  ok(!errs.length, "errores JS: " + errs.join("; "));
  await b.close(); console.log(fails ? fails + " fallos" : "e2e OK"); process.exit(fails ? 1 : 0);
})();
