import type { Story } from '../../content/showcase'

/** 详情页相关推荐分组：故事网格或案例列表共用。 */
export interface StorySectionGroup {
  kind: 'solution' | 'case'
  items: Story[]
  title?: string
  mosaic?: boolean | 'related'
}
