import { describe, expect, it } from 'vitest'
import { projects } from './projects'
import { readmes, readmeText, readReadme, valuesInHtmlAndCssBlocks } from './readme'
import { checkWritten } from './written'

describe.each(readmes)('$file', (readme) => {
  it('has only calls css-gum accepts in its html and css blocks', () => {
    expect(checkWritten(valuesInHtmlAndCssBlocks(readmeText(readme))).mistakes).toEqual([])
  })

  it.each(projects)('has the settings and examples $name is set up from', ({ setUp }) => {
    expect(checkWritten(setUp(readReadme(readme)).written).mistakes).toEqual([])
  })
})
