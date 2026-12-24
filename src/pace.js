// Watches frame times and trades sharpness for speed. Works on the median of a short
// window, so one hitch (a shader compiling, say) does not count.
const WINDOW = 1500, SLOW = 21, CRAWL = 36;       // ms. Past CRAWL the water itself falls behind real time.

export class Pace {
  constructor(max, low) { this.max = this.quality = max; this.low = Math.min(low, max); this.before = 0; this.settled = 0; this.stuck = false; this.clear(); }

  clear() { this.t = []; this.sum = 0; }

  // Returns true when quality changed. `stuck` means the picture still crawls and fewer pixels will not save it.
  frame(ms, now) {
    if (ms > 3000) { this.clear(); return false; }  // the tab was away
    this.t.push(ms); this.sum += ms; if (this.sum < WINDOW || this.t.length < 6) return false;
    const mid = this.t.sort((a, b) => a - b)[this.t.length >> 1]; this.clear();
    if (mid <= SLOW) { this.before = 0; this.stuck = false; return false; }
    if (now < this.settled) return false;
    // Fewer pixels only help if pixels are the problem. A phone saving battery is capped at 30 fps whatever we do.
    if (this.before && mid > this.before * 0.94) { this.quality = Math.min(this.max, this.quality / this.cut); this.settled = now + 30000; this.before = 0; this.stuck = mid > CRAWL; return true; }
    if (this.quality <= this.low) { this.stuck = mid > CRAWL; return false; }
    const next = Math.max(this.low, this.quality * (mid > 60 ? 0.7 : 0.85)); this.cut = next / this.quality;
    this.before = mid; this.quality = next; return true;
  }
}
