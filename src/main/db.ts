import dotenv from 'dotenv'

dotenv.config()

import postgres from 'postgres'

const DB_URL = process.env.DATABASE_URL || ''

const sql = postgres(DB_URL, { ssl: 'verify-full' })

export default sql
