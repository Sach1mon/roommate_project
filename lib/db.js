import { MongoClient } from "mongodb"

const mongoUrl = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017'
const databaseName = process.env.MONGODB_DB || 'roommate_project'

export const client = new MongoClient(mongoUrl)
export const db = client.db(databaseName)

export async function connectDb() {
    await client.connect()
}

export async function closeDb() {
    await client.close()
}