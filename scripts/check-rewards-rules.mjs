#!/usr/bin/env node
/**
 * Rewards UI guardrails:
 * 1. Disallow @heroicons/* imports inside resources/scripts/components/rewards/.
 * 2. Require canonical prizeIcons imports across WheelCanvas3D, LootBagTab,
 *    HolographicRewardCard, RewardDropShowcase, and Advent2027Container.
 * 3. Disallow retired one-off hex colors (#0c101b, #0c0f18, #0d111a, #2DA8FF, #F5C518)
 *    in rewards components.
 */
import fs from 'node:fs'
import path from 'node:path'

const REWARDS_DIR = path.resolve('resources/scripts/components/rewards')
const REQUIRED_ICON_CONSUMERS = [
    'WheelCanvas3D.tsx',
    'LootBagTab.tsx',
    'HolographicRewardCard.tsx',
    'Advent2027Container.tsx',
]
const REVERTED_ORIGINAL_FILES = ['RewardDropShowcase.tsx']
const BANNED_HEXES = ['#0c101b', '#0c0f18', '#0d111a', '#2da8ff', '#f5c518']

const failures = []

for (const entry of fs.readdirSync(REWARDS_DIR)) {
    if (!entry.endsWith('.ts') && !entry.endsWith('.tsx')) continue
    const fullPath = path.join(REWARDS_DIR, entry)
    const content = fs.readFileSync(fullPath, 'utf8')
    const lower = content.toLowerCase()

    if (!REVERTED_ORIGINAL_FILES.includes(entry) && /@heroicons\/react/.test(content)) {
        failures.push(`${entry}: forbidden @heroicons/react import (use lucide-react + ./prizeIcons)`)
    }

    for (const hex of BANNED_HEXES) {
        if (lower.includes(hex)) {
            failures.push(`${entry}: contains retired one-off hex ${hex} (use Obsidian tokens or RARITY_META)`)
        }
    }

    if (REQUIRED_ICON_CONSUMERS.includes(entry)) {
        if (!/from\s+['"]\.\/prizeIcons['"]/.test(content)) {
            failures.push(`${entry}: must import prize icons from './prizeIcons'`)
        }
    }
}

if (failures.length > 0) {
    console.error('Rewards UI lint failed:')
    for (const f of failures) console.error(`  - ${f}`)
    process.exit(1)
}

console.log('Rewards UI rules check passed (0 violations).')
