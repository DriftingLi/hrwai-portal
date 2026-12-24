import type { Story } from '../../content/showcase'
import type { RawCaseStory } from '../../snapshot/schema'

/** 快照中的案例与静态解决方案使用同一 Story 视图（kind 收窄为 'case' | 'solution'）。 */
export function asStory(story: RawCaseStory | Story): Story {
  return { ...story, kind: story.kind === 'solution' ? 'solution' : 'case' } as Story
}
