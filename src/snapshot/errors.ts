/** 构建快照加载/校验失败：生产构建必须 fail-fast，不能用空数据继续发布。 */
export class SnapshotLoadError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options)
    this.name = 'SnapshotLoadError'
  }
}
