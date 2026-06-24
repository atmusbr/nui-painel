<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { onClickOutside } from "@vueuse/core";
import fetchNui from "@utils/fetchNui";
import formatDate from "@utils/formatDate";
import { formatNumber } from "@utils/formatNumber";
import { useSettingsStore } from "@stores/settings";
import { theme } from "@stores/theme";
import { notify } from "@stores/notifications";
import PageTitle from "@components/PageTitle.vue";
import Container from "@components/Container.vue";
import ButtonNew from "@components/ButtonNew.vue";
import Dialog from "@components/Dialog.vue";
import Input from "@components/Input.vue";
import Chest from "@icons/Chest.vue";
import Spinner from "@icons/Spinner.vue";
import NoSignal from "@icons/NoSignal.vue";
import ArrowRight from "@icons/ArrowRight.vue";
import ArrowLeft from "@icons/ArrowLeft.vue";
import Edit from "@icons/Edit.vue";

const router = useRouter();
const settings = useSettingsStore();
const loading = ref(true);
const chests = ref([]);
const logs = ref([]);
const sortedLogs = computed(() =>
  [...logs.value].sort((a, b) => b.Date - a.Date),
);
const loadingMore = ref(false);
const hasMore = ref(true);
const selectChestsRef = ref(null);
onClickOutside(selectChestsRef, () => {
  showSelect.value = false;
});
const showSelect = ref(false);
const selectedChest = ref(null);

const selectedLabel = computed(() => {
  if (!selectedChest.value) return "Todos";
  const chest = chests.value.find((e) => e.Id === selectedChest.value);
  return chest ? chest.Label : "Todos";
});

const selectChest = (id) => {
  selectedChest.value = id;
  showSelect.value = false;
  logs.value = [];
  hasMore.value = true;
  load(true);
};

const showEdit = ref(false);
const editLoading = ref(false);

const toggleEdit = (show) => {
  if (show) editLoading.value = false;
  showEdit.value = show;
};

const saveWebhooks = () => {
  if (chests.value.length === 0)
    return notify({
      type: "vermelho",
      title: "Erro",
      text: "Nenhum baú configurado.",
    });
  if (editLoading.value) return;
  editLoading.value = true;
  fetchNui("UpdateWebhooks", {
    Webhooks: chests.value.reduce((acc, chest) => {
      acc[chest.Id] = chest.Value;
      return acc;
    }, {}),
  }).finally(() => toggleEdit(false));
};

const load = async (reset = false) => {
  if (loadingMore.value || (!hasMore.value && !reset)) return;
  if (reset) loading.value = true;
  else loadingMore.value = true;
  try {
    const before = reset
      ? undefined
      : (logs.value.length > 0 &&
          [...logs.value].sort((e, t) => e.Date - t.Date)[0]?.Date) ||
        undefined;
    await fetchNui("LoadWebhooks", {
      Before: before,
      Chest: selectedChest.value,
    }).then((result) => {
      if (result && result.length > 0) {
        if (reset) logs.value = result;
        else {
          const seen = new Set(logs.value.map((e) => e.Id));
          const fresh = result.filter((t) => !seen.has(t.Id));
          logs.value = [...logs.value, ...fresh];
        }
        hasMore.value = true;
      } else hasMore.value = false;
    });
  } catch (e) {
    hasMore.value = false;
  } finally {
    loading.value = false;
    loadingMore.value = false;
  }
};

const onScroll = (e) => {
  const { scrollTop, scrollHeight, clientHeight } = e.target;
  if (
    scrollTop + clientHeight >= scrollHeight - 100 &&
    hasMore.value &&
    !loadingMore.value
  )
    load();
};

onMounted(async () => {
  loading.value = true;
  if (!settings.permissions.Webhooks.View)
    return router.push({ name: "Members" });
  try {
    const result = await fetchNui("Webhooks");
    if (!result) return;
    const { Chests, Logs } = result;
    chests.value = Chests;
    logs.value = Logs;
    hasMore.value = Logs && Logs.length > 0;
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div>
    <PageTitle
      :icon="Chest"
      title="Registros do Baú"
      description="Acompanhe a movimentação dos baús da organização."
    >
      <template #append>
        <div class="flex items-center justify-center gap-2">
          <template v-if="chests.length > 1">
            <p class="text-white/50">Filtrar baú:</p>
            <div class="relative">
              <div
                v-if="showSelect"
                class="absolute top-0 left-0 size-full"
              ></div>
              <Container
                class="cursor-pointer py-1 px-2.5"
                @click="showSelect = true"
              >
                {{ selectedLabel }}
              </Container>
              <Transition name="fade-down">
                <div
                  v-if="showSelect"
                  class="absolute top-full left-0 bg-from p-1 rounded space-y-0.5"
                  ref="selectChestsRef"
                >
                  <button
                    :class="[
                      'w-full text-left rounded py-1 px-2.5 cursor-pointer ring-1 transition',
                      selectedChest === null
                        ? theme.grayscale
                          ? 'bg-white text-from ring-white'
                          : 'bg-main ring-main text-mainText'
                        : theme.grayscale
                          ? 'text-white/30 ring-transparent hover:bg-white/10 hover:ring-white/50 hover:text-white'
                          : 'text-white/50 ring-transparent hover:bg-main/10 hover:ring-main/50 hover:text-white',
                    ]"
                    @click="selectChest(null)"
                  >
                    Todos
                  </button>
                  <button
                    v-for="(chest, index) in chests"
                    :class="[
                      'w-full whitespace-nowrap text-left rounded py-1 px-2.5 cursor-pointer ring-1 transition',
                      selectedChest === chest.Id
                        ? theme.grayscale
                          ? 'bg-white text-from ring-white'
                          : 'bg-main ring-main text-mainText'
                        : theme.grayscale
                          ? 'text-white/30 ring-transparent hover:bg-white/10 hover:ring-white/50 hover:text-white'
                          : 'text-white/50 ring-transparent hover:bg-main/10 hover:ring-main/50 hover:text-white',
                    ]"
                    :key="index"
                    @click="selectChest(chest.Id)"
                  >
                    {{ chest.Label }}
                  </button>
                </div>
              </Transition>
            </div>
          </template>
          <ButtonNew
            v-if="settings.permissions.Webhooks.Edit"
            text="Alterar webhooks"
            :icon="Edit"
            @click="toggleEdit(true)"
          />
        </div>
      </template>
    </PageTitle>
    <Container class="flex-1 py-4 px-6 flex flex-col gap-2 overflow-hidden">
      <div
        v-if="loading"
        class="flex-1 flex flex-col items-center justify-center gap-4 text-white/30"
      >
        <Spinner class="w-10 h-10" />
        <p>Buscando registros no sistema.</p>
      </div>
      <div
        v-else-if="logs.length <= 0"
        class="w-full h-full flex flex-col items-center justify-center gap-4 text-white/30"
      >
        <NoSignal class="w-10 h-10" />
        <p>Não há nenhum registro.</p>
      </div>
      <div
        v-else
        class="flex-1 space-y-2 overflow-y-auto scrollbar-hide"
        @scroll="onScroll"
      >
        <div
          v-for="(log, index) in sortedLogs"
          class="flex items-center justify-between gap-2 border-b border-b-white/15 border-dashed pb-2 last:pb-0 last:border-b-0"
          :key="index"
        >
          <div class="flex items-center gap-2">
            <div
              :class="[
                'rounded w-8 h-8 min-w-8 flex items-center justify-center',
                'Store' === log.Type ? 'bg-green-500/20' : 'bg-red-500/20',
              ]"
            >
              <component
                :is="'Store' === log.Type ? ArrowRight : ArrowLeft"
                :class="[
                  'w-5 h-5',
                  'Store' === log.Type ? 'text-green-500' : 'text-red-500',
                ]"
              />
            </div>
            <p class="text-white/80 text-sm">
              <span
                class="bg-white/[0.025] ring-1 ring-white/5 rounded px-1 text-white/50 text-xs mr-1"
                >#{{ log.Player.Passport }}</span
              >
              {{ log.Player.Name }}
              <span class="text-white/50">{{
                "Store" === log.Type ? "guardou" : "retirou"
              }}</span>
              {{ formatNumber(log.Amount) }}x {{ log.Item }}
            </p>
          </div>
          <p class="whitespace-nowrap text-sm">{{ formatDate(log.Date) }}</p>
        </div>
        <div v-if="loadingMore" class="flex items-center justify-center py-4">
          <Spinner class="size-6" />
          <p class="ml-2 text-white/50 text-sm">Carregando mais registros...</p>
        </div>
        <div
          v-else-if="!hasMore && logs.length > 0"
          class="flex items-center justify-center py-4 text-white/30 text-sm"
        >
          <p>Não há mais registros para carregar.</p>
        </div>
      </div>
    </Container>
    <Dialog
      :show="!(!showEdit || !settings.permissions.Webhooks.Edit)"
      title="Webhooks"
      :icon="Chest"
      @close="toggleEdit(false)"
      confirmText="Salvar"
      @confirm="saveWebhooks"
      :loading="editLoading"
    >
      <div
        class="space-y-3 max-h-[35rem] overflow-hidden overflow-y-auto scrollbar-hide"
      >
        <Input
          v-for="(chest, index) in chests"
          :label="chest.Label"
          placeholder="Digite o link do webhook"
          v-model="chest.Value"
          :disabled="editLoading"
          :key="`webhook-${index}`"
        />
      </div>
    </Dialog>
  </div>
</template>
