import { mongodbAdapter } from '@better-auth/mongo-adapter'
import { betterAuth } from 'better-auth'
import { nextCookies } from 'better-auth/next-js'
import { headers } from 'next/headers.js'
import { cache } from 'react'
import { client, db } from './db.js'

export const auth = betterAuth({
    database: mongodbAdapter(db, {
        client,
        transaction: false,
    }),
    emailAndPassword: {
        enabled: true,
    },
    user: {
        changeEmail: {
            enabled: true,
            // This project does not configure email verification delivery yet.
            // Better Auth can therefore update the email address for accounts
            // that have not been verified.
            updateEmailWithoutVerification: true,
        },
    },
    baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3000',
    plugins: [nextCookies()],
})

export const getSession = cache(async function getSession() {
    return auth.api.getSession({ headers: await headers() })
})
