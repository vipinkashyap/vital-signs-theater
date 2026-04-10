/**
 * Fixed-size circular buffer for waveform Y-values.
 * New values are pushed to the write head; reading always
 * returns the full buffer in chronological order.
 */
export class CircularBuffer {
  private data: number[]
  private head: number
  private _length: number
  readonly capacity: number

  constructor(capacity: number, fillValue = 0) {
    this.capacity = capacity
    this.data = new Array(capacity).fill(fillValue)
    this.head = 0
    this._length = 0
  }

  push(value: number) {
    this.data[this.head] = value
    this.head = (this.head + 1) % this.capacity
    if (this._length < this.capacity) this._length++
  }

  /** Read value at logical index (0 = oldest) */
  get(i: number): number {
    const start = this._length < this.capacity
      ? 0
      : this.head
    return this.data[(start + i) % this.capacity]
  }

  get length(): number {
    return this._length
  }

  clear(fillValue = 0) {
    this.data.fill(fillValue)
    this.head = 0
    this._length = 0
  }
}
