import { describe, it, expect } from 'vitest'
import { t } from './i18n-core.js'

describe('t() and an argument that ends in a full stop', () => {
  it('ends the sentence with one full stop', () => {
    expect(t('Logged on {0}.', 'sam. 26 déc.')).toBe('Logged on sam. 26 déc.')
  })
  it('leaves other arguments, and an ellipsis, alone', () => {
    expect(t('Logged on {0}.', '26 May')).toBe('Logged on 26 May.')
    expect(t('Loading {0}...', 'déc.')).toBe('Loading déc....')
    expect(t('{0} of {1}.', 1, 2)).toBe('1 of 2.')
  })
})
