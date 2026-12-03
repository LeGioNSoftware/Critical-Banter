import { database } from "./storage.mjs";
import { advance, member, view, random } from "./tavern.mjs";
const reply = (x, status = 200) => Response.json(x, { status, headers: { "Cache-Control": "no-store" } });
async function hash(password, salt) {
  const e = new TextEncoder();
  const k = await crypto.subtle.importKey("raw", e.encode(password), "PBKDF2", false, ["deriveBits"]);
  return Array.from(new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: e.encode(salt), iterations: 1e5 }, k, 256))).join("-");
}
async function POST(req) {
  try {
    if (req.headers.get("origin") && new URL(req.headers.get("origin")).host !== new URL(req.url).host) return reply({ error: "Invalid origin." }, 403);
    let b = await req.json();
    let db = database;
    let op = b.op;
    if (op === "create") {
      let p = member(b);
      let pass = String(b.password || "");
      if (pass.length < 4 || pass.length > 100) throw Error("Use a lobby password of 4\u2013100 characters.");
      let goal = Number(b.goal), max = Number(b.max);
      if (!Number.isInteger(goal) || goal < 1 || goal > 50 || !Number.isInteger(max) || max < 2 || max > 16) throw Error("Check your table settings.");
      const salt = crypto.randomUUID(), digest = await hash(pass, salt);
      for (let i = 0; i < 5; i++) {
        let code2 = Array.from({ length: 5 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[random(31)]).join("");
        let s = { code: code2, goal, max, salt, digest, players: [p], round: 0, phase: "lobby", host: p.id, answers: {}, votes: {}, rolls: {} };
        let r = await db.prepare("INSERT OR IGNORE INTO taverns(code,data,version) VALUES(?,?,0)").bind(code2, JSON.stringify(s)).run();
        if (r.meta.changes) return reply({ game: view(s, p), token: p.token });
      }
      throw Error("Try creating the lobby again.");
    }
    let code = String(b.code || "").trim().toUpperCase();
    for (let i = 0; i < 8; i++) {
      let row = await db.prepare("SELECT data,version FROM taverns WHERE code=?").bind(code).first();
      if (!row) {
        if (op === "state") return reply({ error: "This lobby has expired. Create or join a new one." }, 410);
        throw Error("Check the lobby code and password.");
      }
      let s = JSON.parse(row.data);
      let p = s.players.find((m) => m.token === b.token);
      if (op === "join") {
        if (String(b.password || "").length > 100 || await hash(String(b.password || ""), s.salt) !== s.digest) throw Error("Check the lobby code and password.");
        if (s.phase !== "lobby" || s.players.length >= s.max) throw Error("This table is full or already playing.");
        p = member(b);
        if (s.players.some((m) => m.name.toLowerCase() === p.name.toLowerCase())) throw Error("That name is already at the table.");
        s.players.push(p);
      } else {
        if (!p) return reply({ error: "Please rejoin the lobby." }, 401);
        if (op === "state") return reply({ game: view(s, p) });
        advance(s, p, op, b);
      }
      let r = await db.prepare("UPDATE taverns SET data=?,version=version+1 WHERE code=? AND version=?").bind(JSON.stringify(s), code, row.version).run();
      if (r.meta.changes) return reply({ game: view(s, p), ...op === "join" ? { token: p.token } : {} });
    }
    throw Error("The table is busy. Try again.");
  } catch (e) {
    return reply({ error: e instanceof Error ? e.message : "Unable to complete move." }, 400);
  }
}
export {
  POST
};
