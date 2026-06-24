<script setup>
import { computed } from "vue";
import Clock from "@icons/Clock.vue";
import Check from "@icons/Check.vue";
import Close from "@icons/Close.vue";

const props = defineProps({
  weekDay: {},
  status: {},
  size: { default: "default" },
});

const now = new Date();
const days = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];

const isToday = computed(() => now.getDay() === props.weekDay);
const isFuture = computed(() => props.weekDay > now.getDay());

const icon = computed(() =>
  isFuture.value
    ? Clock
    : props.status === "done"
      ? Check
      : isToday.value
        ? Clock
        : Close,
);

const classes = computed(() =>
  isFuture.value
    ? "bg-white/5 ring-white/5 text-white/50"
    : props.status === "done"
      ? "bg-green-500/20 ring-green-500/20 text-green-500"
      : isToday.value
        ? "bg-amber-500/20 ring-amber-500/20 text-amber-500"
        : "bg-red-500/20 ring-red-500/20 text-red-500",
);
</script>

<template>
  <div
    :class="[
      'ring-1 rounded-md flex items-center justify-center gap-1',
      classes,
      size === 'sm' ? 'py-1 px-1.5' : 'py-1.5 px-2.5',
    ]"
  >
    <component
      :is="icon"
      :class="size === 'sm' ? 'size-3 min-w-3' : 'size-4'"
    />
    <p class="text-center text-2xs text-white/50">{{ days[weekDay] }}</p>
  </div>
</template>
