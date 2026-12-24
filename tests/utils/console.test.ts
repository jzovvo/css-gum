import { describe, it, expect, vi, beforeEach } from 'vitest'
import { consoleWarn } from '../../src/utils/console'

describe('utils/console', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  describe('consoleWarn', () => {
    it('should log warning messages', () => {
      consoleWarn('Test warning')
      expect(console.warn).toHaveBeenCalledWith('\x1b[33m[css-gum warn]\x1b[0m Test warning')
    })
  })
})
