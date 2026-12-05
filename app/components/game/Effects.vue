<template>
  <div class="effects" aria-hidden="true">
    <div v-for="effect in effects" :key="effect.id" class="effect" :class="effect.kind">
      <span
        v-for="(piece, i) in effect.pieces"
        :key="i"
        class="piece"
        :style="{
          'left': `${piece.left}%`,
          'width': `${piece.size}px`,
          'height': `${effect.kind === 'eitjes' ? piece.size * 1.3 : effect.kind === 'confetti' ? piece.size * 1.6 : piece.size}px`,
          'background': piece.color,
          'animationDelay': `${piece.delay}ms`,
          'animationDuration': `${piece.duration}ms`,
          '--r': `${piece.rotate}deg`,
          '--drift': `${piece.drift}px`,
        }"
      >
        <i v-if="effect.kind === 'munten'">€</i>
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { effects } from '~/utils/effects'
</script>

<style scoped lang="scss">
.effects { position: fixed; inset: 0; z-index: 75; overflow: hidden; pointer-events: none; }

.effect { position: absolute; inset: 0; }

.piece {
  position: absolute;
  top: -40px;
  display: grid;
  place-items: center;
  animation: fall cubic-bezier(.35, .1, .6, 1) both;

  i { color: #b98a24; font-size: .62em; font-style: normal; font-weight: 900; }
}

// Muntjes: rond met een randje en een €.
.munten .piece { border: 2px solid #d9a93f; border-radius: 50%; font-size: 1.2rem; }

// Blaadjes: een blaadjesvorm.
.blaadjes .piece { border-radius: 0 100% 0 100%; }

// Confetti: smalle reepjes die draaien.
.confetti .piece { border-radius: 2px; }

// Sneeuw: zachte rondjes die traag dwarrelen.
.sneeuw .piece { border-radius: 50%; box-shadow: 0 0 3px rgb(140 170 210 / .7); animation-name: snow; animation-timing-function: linear; }

// Paaseitjes: een ei met een streepje.
.eitjes .piece {
  border: 2px solid rgb(63 62 79 / .25);
  border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
  background-image: linear-gradient(transparent 45%, rgb(255 255 255 / .7) 45% 58%, transparent 58%) !important;
}

@keyframes fall {
  0% { opacity: 0; transform: translate(0, 0) rotate(0); }
  8% { opacity: 1; }
  85% { opacity: 1; }
  100% { opacity: 0; transform: translate(var(--drift), 110vh) rotate(var(--r)); }
}

@keyframes snow {
  0% { opacity: 0; transform: translate(0, 0); }
  10% { opacity: .95; }
  50% { transform: translate(var(--drift), 55vh); }
  90% { opacity: .95; }
  100% { opacity: 0; transform: translate(calc(var(--drift) * -.5), 110vh); }
}
</style>
