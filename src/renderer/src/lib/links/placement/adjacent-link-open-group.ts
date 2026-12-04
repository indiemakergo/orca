import type {
  TabGroup,
  TabGroupLayoutNode
} from '../../../../../shared/workspace-layout/tab-groups/tab-types'
import type { TabSplitTarget } from '@/store/slices/tabs/tabs-slice-contract'

type LayoutRect = { left: number; top: number; right: number; bottom: number }
type LayoutLeaf = { groupId: string; rect: LayoutRect }
const EPSILON = 1e-9

function clampRatio(ratio: number | undefined): number {
  return typeof ratio === 'number' && Number.isFinite(ratio) && ratio > 0 && ratio < 1 ? ratio : 0.5
}

/** Leaves in stable tree order, each projected into the unit square by its split ratios. */
function projectLayoutLeaves(layout: TabGroupLayoutNode): LayoutLeaf[] {
  const leaves: LayoutLeaf[] = []
  const visit = (node: TabGroupLayoutNode, rect: LayoutRect): void => {
    if (node.type === 'leaf') {
      if (rect.right - rect.left > EPSILON && rect.bottom - rect.top > EPSILON) {
        leaves.push({ groupId: node.groupId, rect })
      }
      return
    }
    const ratio = clampRatio(node.ratio)
    if (node.direction === 'horizontal') {
      const split = rect.left + (rect.right - rect.left) * ratio
      visit(node.first, { ...rect, right: split })
      visit(node.second, { ...rect, left: split })
    } else {
      const split = rect.top + (rect.bottom - rect.top) * ratio
      visit(node.first, { ...rect, bottom: split })
      visit(node.second, { ...rect, top: split })
    }
  }
  visit(layout, { left: 0, top: 0, right: 1, bottom: 1 })
  return leaves
}

function overlaps(a0: number, a1: number, b0: number, b1: number): boolean {
  return Math.min(a1, b1) - Math.max(a0, b0) > EPSILON
}

/** Reuse the right-hand column, including links clicked within it; otherwise create it. */
export function resolveLinkOpenSidePlacement(input: {
  layout?: TabGroupLayoutNode
  groups: readonly Pick<TabGroup, 'id' | 'activeTabId'>[]
  sourceGroupId: string | undefined
}): { groupId: string } | { split: TabSplitTarget } | null {
  const { layout, groups, sourceGroupId } = input
  const groupIds = new Set(groups.map((group) => group.id))
  const leaves = layout
    ? projectLayoutLeaves(layout).filter((leaf) => groupIds.has(leaf.groupId))
    : []
  const source = leaves.find((leaf) => leaf.groupId === sourceGroupId)
  if (!sourceGroupId || !groupIds.has(sourceGroupId) || (layout && !source)) {
    return null
  }
  const rightColumn = leaves.filter(
    (leaf) => leaf.rect.left > EPSILON && leaf.rect.right >= 1 - EPSILON
  )
  const target =
    rightColumn.find((leaf) => leaf.groupId === sourceGroupId) ??
    rightColumn.find(
      (leaf) =>
        source && overlaps(source.rect.top, source.rect.bottom, leaf.rect.top, leaf.rect.bottom)
    ) ??
    rightColumn[0]
  if (target) {
    return { groupId: target.groupId }
  }
  if (!groups.find((group) => group.id === sourceGroupId)?.activeTabId) {
    return { groupId: sourceGroupId }
  }
  return { split: { sourceGroupId, splitDirection: 'right', activate: false } }
}
