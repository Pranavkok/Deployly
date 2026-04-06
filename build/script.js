require('dotenv').config()

const { exec } = require('child_process')
const path = require('path')
const fs = require('fs')
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3')
const mime = require('mime-types')
const Redis = require('ioredis')

const publisher = new Redis(process.env.REDIS_URL)

const s3Client = new S3Client({
    region: process.env.AWS_REGION,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
    }
})

const PROJECT_ID = process.env.PROJECT_ID
const S3_BUCKET = process.env.S3_BUCKET || 'vercel-clone-outputs'

// OUTPUT_DIR is set by main.sh — per-project path in local mode, /home/app/output in Docker
const outDirPath = process.env.OUTPUT_DIR || path.join(__dirname, 'output')

function publishLog(log) {
    publisher.publish(`logs:${PROJECT_ID}`, JSON.stringify({ log }))
}

function hasBuildScript() {
    try {
        const pkg = JSON.parse(fs.readFileSync(path.join(outDirPath, 'package.json'), 'utf8'))
        return !!(pkg.scripts && pkg.scripts.build)
    } catch {
        return false
    }
}

async function init() {
    console.log('Executing script.js')
    publishLog('Build Started...')

    const needsBuild = hasBuildScript()
    const cmd = needsBuild
        ? `cd "${outDirPath}" && npm install && npm run build`
        : `echo "No build script found — treating as static site"`

    const p = exec(cmd)

    p.stdout.on('data', function (data) {
        console.log(data.toString())
        publishLog(data.toString())
    })

    p.stderr.on('data', function (data) {
        console.log('Error', data.toString())
        publishLog(`error: ${data.toString()}`)
    })

    p.on('close', async function () {
        console.log('Build Complete')
        publishLog('Build Complete')

        // Use dist/ if it exists, otherwise upload from the repo root
        const distFolderPath = fs.existsSync(path.join(outDirPath, 'dist'))
            ? path.join(outDirPath, 'dist')
            : outDirPath
        const distFolderContents = fs.readdirSync(distFolderPath, { recursive: true })

        publishLog('Starting to upload')

        const SKIP = ['.git', 'node_modules', '.env']

        for (const file of distFolderContents) {
            const filePath = path.join(distFolderPath, file)
            if (fs.lstatSync(filePath).isDirectory()) continue
            if (SKIP.some(s => file.startsWith(s) || file.includes(`/${s}/`) || file.includes(`\\${s}\\`))) continue

            console.log('uploading', filePath)
            publishLog(`uploading ${file}`)

            const command = new PutObjectCommand({
                Bucket: S3_BUCKET,
                Key: `__outputs/${PROJECT_ID}/${file}`,
                Body: fs.createReadStream(filePath),
                ContentType: mime.lookup(filePath) || 'application/octet-stream'
            })

            await s3Client.send(command)
            publishLog(`uploaded ${file}`)
            console.log('uploaded', filePath)
        }

        publishLog('Done')
        await publisher.set(`status:${PROJECT_ID}`, 'done', 'EX', 86400)
        console.log('Done...')
        process.exit(0)
    })
}

init()
