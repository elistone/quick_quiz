<script setup lang="ts">
/**
 * A short CSS confetti burst for the fastest Team. Decorative only: hidden from
 * screen readers, and not shown at all when the device asks for reduced motion.
 */
const colours = ['bg-highlight', 'bg-hue-1', 'bg-hue-2', 'bg-hue-3', 'bg-hue-4', 'bg-hue-5'];

// Fixed pseudo-random spread, so every burst (and every screenshot) looks the same.
const pieces = Array.from({ length: 70 }, (_, i) => ({
  colour: colours[i % colours.length] ?? 'bg-accent',
  left: (i * 37) % 100,
  delay: (i * 53) % 600,
  duration: 1600 + ((i * 71) % 1200),
  drift: ((i * 29) % 80) - 40,
  spin: ((i * 97) % 720) - 360,
}));
</script>

<template>
  <div
    class="pointer-events-none fixed inset-0 overflow-hidden motion-reduce:hidden"
    aria-hidden="true"
  >
    <span
      v-for="(piece, i) in pieces"
      :key="i"
      class="confetti absolute -top-4 block h-4 w-2.5 rounded-sm"
      :class="piece.colour"
      :style="{
        left: `${String(piece.left)}%`,
        animationDelay: `${String(piece.delay)}ms`,
        animationDuration: `${String(piece.duration)}ms`,
        '--drift': `${String(piece.drift)}vw`,
        '--spin': `${String(piece.spin)}deg`,
      }"
    />
  </div>
</template>

<style scoped>
.confetti {
  animation-name: fall;
  animation-timing-function: cubic-bezier(0.3, 0.6, 0.6, 1);
  animation-fill-mode: forwards;
}

@keyframes fall {
  to {
    transform: translate(var(--drift), 110vh) rotate(var(--spin));
    opacity: 0.6;
  }
}
</style>
