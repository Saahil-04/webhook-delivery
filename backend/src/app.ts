import express, { type Express, type Request, type Response } from 'express';
import { pool } from './db.ts';
const app: Express = express();
const port = 3000;

app.use(express.json())



const seen  = new Set<string>()

app.post('/hook', async (req, res) => {
  const id = req.get('X-Event-Id') ?? ''
  if(seen.has(id)){
     console.log('duplicate ignored:', id);
  }else{
    seen.add(id)
    console.log('recieved:',req.body)
  }
    res.sendStatus(200)
})

app.post('/events', async (req, res) => {

  const { target_url, payload } = req.body ?? {}

  if (!target_url || !payload) {
    return res.status(400).json({ error: 'target_url and payload are required' })
  }

  const result = await pool.query(
    'INSERT INTO  events (target_url,payload) VALUES($1,$2) RETURNING id',
    [target_url, JSON.stringify(payload)]
  )
  res.status(201).json(result.rows[0])

})

app.get('/db', async (req, res) => {
  const result = await pool.query('SELECT now()')
  res.json(result.rows[0])
})

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});