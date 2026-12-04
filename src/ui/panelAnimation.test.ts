/// <reference types="node" />
import { readFileSync } from 'node:fs'

const source = readFileSync('src/index.css', 'utf8')

const keyframes =
  source.match(/@keyframes panel-in\s*{([\s\S]*?)\n}/)?.[1] ?? ''

it('slides the panel in without overwriting Tailwind translate centering', () => {
  expect(keyframes).not.toBe('')
  expect(keyframes).not.toMatch(/(^|\s)translate:/)
  expect(keyframes).toMatch(/transform:\s*translateX\(-6px\)/)
  expect(keyframes).toMatch(/transform:\s*translateX\(0\)/)
})
