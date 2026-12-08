import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { posix, resolve } from 'node:path'

const SCAN_DIRS = ['tools', 'guide']
const MAX_ITEMS = 8

function getLastCommitIso(relPosixPath) {
  try {
    const out = execFileSync(
      'git',
      ['log', '-1', '--format=%cI', '--', relPosixPath],
      { stdio: ['ignore', 'pipe', 'ignore'] }
    )
      .toString()
      .trim()
    return out || null
  } catch {
    return null
  }
}

function extractTitle(filepath, fallbackSlug) {
  const content = readFileSync(filepath, 'utf8')
  const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (fmMatch) {
    const titleMatch = fmMatch[1].match(/^title:\s*(.+)$/m)
    if (titleMatch) {
      const cleaned = titleMatch[1].trim().replace(/^(['"])(.*)\1$/, '$2').trim()
      if (cleaned) return cleaned
    }
  }
  const headingMatch = content.match(/^#\s+(.+)$/m)
  if (headingMatch) {
    const heading = headingMatch[1].trim()
    if (heading) return heading
  }
  return fallbackSlug.toUpperCase()
}

function collectEntries() {
  const docsRoot = resolve(process.cwd(), 'docs')
  const entries = []

  for (const dir of SCAN_DIRS) {
    const dirPath = resolve(docsRoot, dir)
    if (!existsSync(dirPath)) continue

    const files = readdirSync(dirPath, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
      .map((entry) => entry.name)

    for (const filename of files) {
      const slug = filename.replace(/\.md$/, '')
      const fullPath = resolve(dirPath, filename)
      const relPosixPath = posix.join('docs', dir, filename)
      const updatedAt = getLastCommitIso(relPosixPath) ?? statSync(fullPath).mtime.toISOString()

      entries.push({
        title: extractTitle(fullPath, slug),
        link: `/${dir}/${slug}`,
        updatedAt
      })
    }
  }

  return entries
}

function run() {
  const items = collectEntries()
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, MAX_ITEMS)

  const outFile = resolve(process.cwd(), 'docs/.vitepress/recent.json')
  writeFileSync(outFile, `${JSON.stringify({ items }, null, 2)}\n`, 'utf8')
  console.log(`[recent] wrote ${outFile} (${items.length} items)`)
}

run()
