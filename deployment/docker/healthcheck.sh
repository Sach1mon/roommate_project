#!/usr/bin/env bash
set -euo pipefail

running_process_count="$(supervisorctl status | grep -c ' RUNNING ')"
test "$running_process_count" -eq 4

node --input-type=module --eval '
    import { MongoClient } from "mongodb";

    const client = new MongoClient(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 3000,
    });

    try {
        await client.connect();
        await client.db("admin").command({ ping: 1 });
    } finally {
        await client.close();
    }
' > /dev/null 2>&1

curl --fail --silent --show-error http://127.0.0.1:3000/ > /dev/null
