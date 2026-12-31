// Simulation ticks preserve the original 60 Hz tuning. Rendering follows the display.
class SimulationClock {
    constructor() {
        this.reset(true);
    }

    reset(newMatch = false) {
        this.previous = null;
        this.pending = 0;
        if (newMatch) this.ticks = 0;
    }

    get timeMs() {
        return this.ticks * 1000 / 60;
    }

    advance(timestamp, update) {
        if (this.previous !== null) {
            // Limit catch-up work after a stall. Hidden tabs reset the baseline.
            const elapsed = Math.max(0, Math.min(250, timestamp - this.previous));
            this.pending += elapsed * 60;
        }
        this.previous = timestamp;
        while (this.pending >= 1000 - 1e-7) {
            this.pending -= 1000;
            this.ticks++;
            update();
        }
    }
}
