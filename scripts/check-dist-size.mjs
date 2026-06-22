import { gzipSync } from 'node:zlib'
import {
    existsSync,
    readdirSync,
    readFileSync,
    statSync,
} from 'node:fs'
import { join } from 'node:path'

const distDirectory = 'dist'
const maxRawSizeBytes = 10 * 1024 * 1024

function formatBytes(bytes) {
    const megabytes = bytes / 1024 / 1024

    return `${megabytes.toFixed(2)} МБ`
}

function collectFiles(directory) {
    const entries = readdirSync(directory)

    const files = []

    for (const entry of entries) {
        const fullPath = join(directory, entry)
        const stats = statSync(fullPath)

        if (stats.isDirectory()) {
            files.push(...collectFiles(fullPath))
        } else {
            files.push(fullPath)
        }
    }

    return files
}

if (!existsSync(distDirectory)) {
    console.error(
        'Папка dist не найдена. Сначала выполните npm run build.',
    )

    process.exit(1)
}

const files = collectFiles(distDirectory)

let rawSize = 0
let gzipSize = 0

const fileRows = files.map((filePath) => {
    const content = readFileSync(filePath)
    const compressed = gzipSync(content)

    rawSize += content.length
    gzipSize += compressed.length

    return {
        path: filePath,
        raw: content.length,
        gzip: compressed.length,
    }
})

console.log('\nРазмер production-сборки:\n')

for (const row of fileRows) {
    console.log(
        `${row.path} — ${formatBytes(row.raw)} / gzip ${formatBytes(row.gzip)}`,
    )
}

console.log('\nИтого:')
console.log(`Без сжатия: ${formatBytes(rawSize)}`)
console.log(`Gzip:       ${formatBytes(gzipSize)}`)

if (rawSize > maxRawSizeBytes) {
    console.error(
        `\nОшибка: размер dist превышает лимит 10 МБ.`,
    )

    process.exit(1)
}

console.log('\nРазмер сборки укладывается в лимит 10 МБ.\n')