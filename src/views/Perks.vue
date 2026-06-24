<script setup>
import { ref, computed, watch, onMounted } from "vue";
import fetchNui from "@utils/fetchNui";
import imageError from "@utils/imageError";
import { formatNumber } from "@utils/formatNumber";
import { useSettingsStore } from "@stores/settings";
import { theme } from "@stores/theme";
import PageTitle from "@components/PageTitle.vue";
import Container from "@components/Container.vue";
import Loading from "@components/Loading.vue";
import Empty from "@components/Empty.vue";
import Dialog from "@components/Dialog.vue";
import Star from "@icons/Star.vue";
import Check from "@icons/Check.vue";
import ArrowUp from "@icons/ArrowUp.vue";

const settings = useSettingsStore();
const loading = ref(false);
const data = ref({ Xp: 0, Levels: [], List: [] });

const indexedList = computed(() =>
  data.value.List && data.value.List.length !== 0
    ? data.value.List.map((perk, index) => ({ ...perk, Index: index }))
    : [],
);

const sortedList = computed(() =>
  indexedList.value && indexedList.value.length !== 0
    ? [...indexedList.value].sort((a, b) =>
        a.Active !== b.Active
          ? (a.Active ? 1 : 0) - (b.Active ? 1 : 0)
          : a.Title.localeCompare(b.Title),
      )
    : [],
);

const selectedIndex = ref(null);
const buyLoading = ref(false);
const showBuy = ref(false);

const toggleBuy = (show, index) => {
  if (show && typeof index === "number") {
    buyLoading.value = false;
    selectedIndex.value = index;
  }
  showBuy.value = show;
};

const buy = () => {
  if (buyLoading.value || selectedIndex.value === null) return;
  buyLoading.value = true;
  fetchNui("PerksBuy", { Id: selectedIndex.value + 1 })
    .then((result) => {
      if (result) {
        loading.value = true;
        fetchNui("Perks")
          .then((res) => {
            if (res) data.value = res;
          })
          .finally(() => (loading.value = false));
      }
    })
    .finally(() => toggleBuy(false));
};

const currentLevel = computed(() => {
  const index = data.value.Levels.findIndex((level, i) => {
    const next = data.value.Levels[i + 1];
    return (
      data.value.Xp >= level && (next === undefined || data.value.Xp < next)
    );
  });
  return Math.max(0, index === -1 ? data.value.Levels.length - 1 : index);
});

const nextLevelXp = computed(
  () =>
    data.value.Levels[currentLevel.value + 1] ??
    data.value.Levels[data.value.Levels.length - 1] ??
    0,
);

const radius = 20.5;
const circumference = 2 * Math.PI * radius;
const progressPct = computed(() => {
  const xp = data.value.Xp;
  const start = data.value.Levels[currentLevel.value];
  const end = nextLevelXp.value;
  return start === undefined || end === undefined || start === end
    ? 100
    : Math.max(0, Math.min(100, ((xp - start) / (end - start)) * 100));
});

watch(
  () => settings.display,
  () => {
    toggleBuy(false);
  },
);

onMounted(() => {
  toggleBuy(false);
  loading.value = true;
  fetchNui("Perks")
    .then((result) => {
      if (result) data.value = result;
    })
    .finally(() => (loading.value = false));
});
</script>

<template>
  <div>
    <PageTitle
      :icon="Star"
      title="Vantagens"
      description="Veja a lista de benefícios exclusivos que os membros da organização possuem."
    >
      <template #append>
        <div class="flex items-center gap-5 w-56 max-w-56 overflow-hidden">
          <div class="relative">
            <svg class="w-11 h-11 -rotate-90" viewBox="0 0 44 44">
              <circle
                class="stroke-white/5"
                :r="radius"
                :cx="22"
                :cy="22"
                fill="transparent"
                :stroke-width="3"
              />
              <circle
                :r="radius"
                :cx="22"
                :cy="22"
                fill="transparent"
                :stroke-width="3"
                :stroke-dasharray="circumference"
                :stroke-dashoffset="circumference * ((100 - progressPct) / 100)"
                :class="[
                  'transition-all',
                  theme.grayscale ? 'stroke-white' : 'stroke-main',
                ]"
              />
            </svg>
            <p
              class="absolute top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 font-semibold"
            >
              {{ currentLevel }}
            </p>
          </div>
          <div class="flex-1 space-y-1 overflow-hidden">
            <div class="flex items-end justify-between gap-3 text-sm">
              <p class="font-semibold">Level</p>
              <p class="text-white/20 whitespace-nowrap truncate">
                {{ formatNumber(data.Xp) }} XP
              </p>
            </div>
            <div class="rounded h-1.5 w-full bg-white/5 overflow-hidden">
              <div
                :class="[
                  'h-full rounded',
                  theme.grayscale ? 'bg-white' : 'bg-main',
                ]"
                :style="{ width: progressPct + '%' }"
              ></div>
            </div>
          </div>
        </div>
      </template>
    </PageTitle>
    <Loading v-if="loading" text="Buscando vantagens no sistema..." />
    <Empty
      v-else-if="sortedList.length <= 0"
      text="Nenhuma vantagem disponível."
    />
    <div
      v-else
      class="flex-1 flex flex-col gap-4 overflow-hidden overflow-y-auto scrollbar-hide"
    >
      <Container
        v-for="perk in sortedList"
        :class="[
          'py-4 px-6 flex items-center justify-between gap-4',
          perk.Active ? 'opacity-50' : '',
        ]"
        :key="perk.Index"
      >
        <div class="flex items-center gap-4">
          <img
            :src="perk.Image"
            loading="lazy"
            class="w-20 h-20 min-w-20 object-contain object-center"
            @error="imageError"
          />
          <div>
            <h3>{{ perk.Title }}</h3>
            <p class="text-white/50" v-html="perk.Description"></p>
          </div>
        </div>
        <button
          v-if="settings.permissions.Perks"
          :class="[
            'flex items-center gap-1 py-1.5 px-3 rounded transition-colors text-sm whitespace-nowrap not-disabled:cursor-pointer disabled:bg-white/10 disabled:text-white/50 disabled:cursor-not-allowed',
            theme.grayscale
              ? 'bg-white text-from hover:bg-neutral-300'
              : 'bg-main hover:bg-mainHover text-mainText',
          ]"
          :disabled="perk.Active"
          @click="perk.Active ? null : toggleBuy(true, perk.Index)"
        >
          <span>{{
            perk.Active
              ? "Adquirido"
              : `${theme.currency}${formatNumber(perk.Price)}`
          }}</span>
          <component
            :is="perk.Active ? Check : ArrowUp"
            class="size-3.5 min-w-3.5"
          />
        </button>
      </Container>
    </div>
    <Dialog
      :show="
        !!(
          showBuy &&
          typeof selectedIndex === 'number' &&
          data.List[selectedIndex] &&
          settings.permissions.Perks
        )
      "
      title="Adquirir Vantagem"
      :icon="Star"
      @close="toggleBuy(false)"
      confirmText="Sim"
      @confirm="buy"
      :loading="buyLoading"
    >
      <div
        v-if="typeof selectedIndex === 'number' && data.List[selectedIndex]"
        class="w-full flex flex-col items-center text-center"
      >
        <p class="text-white/50">
          Você tem certeza que deseja adquirir a vantagem
          <strong
            :class="[
              'font-extrabold',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
            >{{ data.List[selectedIndex]?.Title }}</strong
          >?
        </p>
      </div>
    </Dialog>
  </div>
</template>
