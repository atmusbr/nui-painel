<script setup>
import { theme } from "@stores/theme";
import vTooltip from "@directives/tooltip";

defineProps({
  icon: {},
  active: { type: Boolean, default: false },
  tooltip: {},
});
</script>

<template>
  <button
    v-tooltip="tooltip"
    :class="[
      'rounded flex items-center justify-center gap-1 transition-colors p-1 cursor-pointer',
      active
        ? theme.grayscale
          ? 'bg-white text-from hover:bg-neutral-300'
          : 'bg-main text-mainText hover:bg-mainHover'
        : 'hover:bg-white/10',
    ]"
  >
    <component :is="icon" class="w-4 h-4 min-w-4" />
  </button>
</template>
