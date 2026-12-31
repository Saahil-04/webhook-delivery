import { setTimeout as sleep } from "node:timers/promises";
import { pool } from "./db.ts";

console.log('worker started');
while (true) {
    const { rows } = await pool.query(`
    UPDATE events SET status = 'processing', claimed_at = now()
    WHERE id = (
    SELECT id FROM events
    WHERE status = 'pending' OR (status = 'processing' AND claimed_at < NOW() - INTERVAL '30 seconds' )
    ORDER BY id
    LIMIT 1
    FOR UPDATE SKIP LOCKED
  )
  RETURNING *
  `)
    const event = rows[0]

    if (!event) {
        await sleep(1000)
        continue
    }

    let status = 'failed'
    console.log('picked up', event.id);
    
    try {
        const response = await fetch(event.target_url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Event-Id':String(event.id) },
            body: JSON.stringify(event.payload),
            signal: AbortSignal.timeout(5000),
        })
        if (response.ok) status = 'delivered'
    } catch (error) {
        console.log(error)
    }

    console.log('sent, not saved yet');
   

    await pool.query(
        "UPDATE events SET status = $1 WHERE id = $2    ",
        [status, event.id]
    )

    console.log(event.id, status)

}