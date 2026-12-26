import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'

export const out = process.env.GAME_SHOTS || join(process.platform === 'darwin' ? '/private/tmp' : tmpdir(), 'soda-test')
export const url = new URL('?test', process.env.GAME_URL || 'http://127.0.0.1:5175/')
await mkdir(out, {recursive: true})
