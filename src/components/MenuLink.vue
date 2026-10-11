<script setup>
import { useRoute } from "vue-router";
import { theme } from "@stores/theme";

defineProps({
  as: { default: "a" },
  name: {},
  title: {},
  icon: {},
  onClick: {},
  showLabel: { type: Boolean, default: false },
});

const route = useRoute();
</script>

<template>
  <component
    :is="as === 'button' ? 'button' : 'router-link'"
    :to="as === 'a' ? { name: name } : undefined"
    :class="
      as === 'button'
        ? showLabel
          ? 'flex h-10 w-full items-center gap-3 rounded-md px-3 text-left text-white/50 transition-colors hover:bg-white/[0.04] hover:text-white'
          : 'flex items-center justify-center rounded-md p-2 text-white/50 transition-colors hover:bg-white/5 hover:text-white'
        : route.name === name || route.meta?.route === name
          ? theme.grayscale
            ? 'group flex h-10 w-full items-center gap-3 rounded-md bg-white px-3 text-from ring-1 ring-white/20 drop-shadow-white'
            : 'group flex h-10 w-full items-center gap-3 rounded-md bg-main/15 px-3 text-main ring-1 ring-main/20 drop-shadow-menu'
          : 'group flex h-10 w-full items-center gap-3 rounded-md px-3 text-white/50 transition-colors hover:bg-white/[0.04] hover:text-white'
    "
    :onClick="onClick"
  >
    <component :is="icon" class="size-5 min-w-max" />
    <span v-if="showLabel" class="truncate text-sm">{{ title }}</span>
  </component>
</template>
