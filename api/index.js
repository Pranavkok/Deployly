require('dotenv').config()

const express = require('express')
const path = require('path')
const { spawn } = require('child_process')
const { generateSlug } = require('random-word-slugs')
const { ECSClient, RunTaskCommand } = require('@aws-sdk/client-ecs')
const { Server } = require('socket.io')
const Redis = require('ioredis')

const app = express()
const PORT = 9000
const LOCAL_MODE = process.env.LOCAL_MODE === 'true'

const subscriber = new Redis(process.env.REDIS_URL)
const redisClient = new Redis(process.env.REDIS_URL)

const io = new Server({ cors: { origin: '*' } })

io.on('connection', socket => {
    socket.on('subscribe', channel => {
        socket.join(channel)
        socket.emit('message', `Joined ${channel}`)
    })
})

io.listen(9002, () => console.log('Socket Server :9002'))

// ECS client — only used when LOCAL_MODE=false
const ecsClient = LOCAL_MODE ? null : new ECSClient({
    region: process.env.AWS_REGION,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
    }
})

app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
    if (req.method === 'OPTIONS') return res.sendStatus(204)
    next()
})
app.use(express.json())

app.get('/status/:projectId', async (req, res) => {
    const status = await redisClient.get(`status:${req.params.projectId}`)
    res.json({ status: status || 'building' })
})

app.post('/project', async (req, res) => {
    const { gitURL, slug } = req.body
    const projectSlug = slug ? slug : generateSlug()

    if (LOCAL_MODE) {
        // ── Local mode: spawn build/main.sh as a child process ──────────────
        const buildServerPath = path.resolve(__dirname, '../build')
        const outputDir = path.join(buildServerPath, 'output', projectSlug)

        const buildEnv = {
            ...process.env,
            GIT_REPOSITORY__URL: gitURL,
            PROJECT_ID: projectSlug,
            OUTPUT_DIR: outputDir,
            REDIS_URL: process.env.REDIS_URL,
            AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
            AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
            AWS_REGION: process.env.AWS_REGION,
            S3_BUCKET: process.env.S3_BUCKET || 'vercel-clone-outputs'
        }

        const buildProcess = spawn('/bin/bash', ['main.sh'], {
            cwd: buildServerPath,
            env: buildEnv,
            detached: true,   // keep running after API responds
            stdio: 'inherit'
        })

        buildProcess.unref()

        console.log(`[LOCAL] Build started for ${projectSlug} (pid ${buildProcess.pid})`)
    } else {
        // ── Production mode: trigger ECS Fargate task ───────────────────────
        const command = new RunTaskCommand({
            cluster: process.env.ECS_CLUSTER,
            taskDefinition: process.env.ECS_TASK,
            launchType: 'FARGATE',
            count: 1,
            networkConfiguration: {
                awsvpcConfiguration: {
                    assignPublicIp: 'ENABLED',
                    subnets: [
                        process.env.SUBNET_1,
                        process.env.SUBNET_2,
                        process.env.SUBNET_3
                    ],
                    securityGroups: [process.env.SECURITY_GROUP]
                }
            },
            overrides: {
                containerOverrides: [
                    {
                        name: 'builder-image',
                        environment: [
                            { name: 'GIT_REPOSITORY__URL', value: gitURL },
                            { name: 'PROJECT_ID', value: projectSlug }
                        ]
                    }
                ]
            }
        })

        await ecsClient.send(command)
    }

    return res.json({
        status: 'queued',
        data: {
            projectSlug,
            url: `http://${projectSlug}.${process.env.PROXY_HOST || 'localhost'}:8000`
        }
    })
})

async function initRedisSubscribe() {
    console.log('Subscribed to logs....')
    subscriber.psubscribe('logs:*')
    subscriber.on('pmessage', (pattern, channel, message) => {
        io.to(channel).emit('message', message)
    })
}

initRedisSubscribe()

app.listen(PORT, () => {
    console.log(`API Server Running.. :${PORT}`)
    console.log(`Mode: ${LOCAL_MODE ? 'LOCAL (spawning build processes)' : 'PRODUCTION (ECS Fargate)'}`)
})
