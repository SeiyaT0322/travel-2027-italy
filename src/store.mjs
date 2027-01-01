// Dedicated Italy storage. Bind an independent SQLite database; never reuse Morocco.
export function makeStore(db){
 return {
 async getTrip(){const row=await db.prepare("SELECT payload FROM italy_trip WHERE id = 1").first();return row?JSON.parse(row.payload):null},
 async listExpenses(){const r=await db.prepare("SELECT payload FROM italy_expenses ORDER BY id").all();return r.results.map(x=>JSON.parse(x.payload))},
 async insertOnce(row){const payload=JSON.stringify(row);await db.prepare("INSERT INTO italy_expenses(id,payload) VALUES (?,?) ON CONFLICT(id) DO NOTHING").bind(row.id,payload).run();const saved=await db.prepare("SELECT payload FROM italy_expenses WHERE id = ?").bind(row.id).first();if(!saved)throw Error("Missing saved row");return JSON.parse(saved.payload)}
 };
}
