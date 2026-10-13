<script setup>
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import fetchNui from "@utils/fetchNui";
import formatDate from "@utils/formatDate";
import { formatNumber } from "@utils/formatNumber";
import { useSettingsStore } from "@stores/settings";
import { theme } from "@stores/theme";
import { notify } from "@stores/notifications";
import { useNuiEvent } from "@composables/useNuiEvent";
import PageTitle from "@components/PageTitle.vue";
import Container from "@components/Container.vue";
import Loading from "@components/Loading.vue";
import Empty from "@components/Empty.vue";
import ButtonNew from "@components/ButtonNew.vue";
import Dialog from "@components/Dialog.vue";
import Input from "@components/Input.vue";
import Grid from "@icons/Grid.vue";
import Announcements from "@icons/Announcements.vue";
import Users from "@icons/Users.vue";
import Money from "@icons/Money.vue";
import Goals from "@icons/Goals.vue";
import Radio from "@icons/Radio.vue";
import Discord from "@icons/Discord.vue";
import Uniform from "@icons/Uniform.vue";
import Send from "@icons/Send.vue";
import Edit from "@icons/Edit.vue";

const settings = useSettingsStore();
const loading = ref(true);
const announcements = ref([]);
const members = ref([]);
const memberCount = ref(0);
const onlineCount = ref(0);
const balance = ref(0);
const goalCount = ref(null);
const goalSummary = ref(null);
const presetCount = ref(null);
const previewOnly = import.meta.env.DEV;
const radioFrequency = ref(previewOnly ? "180 MHz" : "");
const message = ref("");
const chatBusy = ref(false);
const messagesRef = ref(null);
const showSettings = ref(false);
const settingsLoading = ref(false);
const organizationSettings = ref({
  Radio: "",
  Discord: "",
});
const editSettings = ref(null);
const chatMessages = ref(
  previewOnly
    ? [
      {
        Id: 1,
        Type: "User",
        Author: { Passport: 1001, Name: "Felipe Medeiros" },
        Message: "Reunião geral hoje às 20h.",
        CreatedAt: Math.floor(new Date(2026, 9, 11, 20, 15).getTime() / 1000),
      },
      {
        Id: 2,
        Type: "User",
        Author: { Passport: 1002, Name: "Ana Souza" },
        Message: "Uniformes atualizados no painel.",
        CreatedAt: Math.floor(new Date(2026, 9, 11, 20, 18).getTime() / 1000),
      },
    ]
    : [],
);

const recentAnnouncements = computed(() =>
  [...announcements.value]
    .sort((a, b) => b.Date - a.Date)
    .slice(0, 3),
);

const sortedChatMessages = computed(() =>
  [...chatMessages.value].sort(
    (a, b) => a.CreatedAt - b.CreatedAt,
  ),
);

const formatChatDate = (timestamp) => {
  if (!timestamp) return "";
  const date = new Date(Number(timestamp) * 1000);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const scrollToChatBottom = () => {
  nextTick(() => {
    if (messagesRef.value)
      messagesRef.value.scrollTop = messagesRef.value.scrollHeight;
  });
};

const normalizeChatMessage = (chat, index = 0) => ({
  Id: chat.Id ?? `${chat.Passport ?? chat.Author?.Passport}-${chat.CreatedAt}-${index}`,
  Type: "User",
  Author: chat.Author || {
    Passport: chat.Passport,
    Name: chat.Name || "Desconhecido",
  },
  Message: chat.Message || "",
  CreatedAt: Number(chat.CreatedAt) || 0,
});

const normalizeSettings = (data = {}) => {
  return {
    Radio: data.Radio ?? "",
    Discord: data.Discord ?? "",
  };
};

const openSettings = () => {
  editSettings.value = normalizeSettings(organizationSettings.value);
  showSettings.value = true;
};

const closeSettings = () => {
  if (!settingsLoading.value) showSettings.value = false;
};

const isDiscordLink = (value) =>
  /^(https:\/\/discord\.gg\/|https:\/\/discord\.com\/invite\/)[\w-]+$/i.test(
    String(value || "").trim(),
  );

const saveSettings = () => {
  if (settingsLoading.value || !editSettings.value) return;

  editSettings.value.Discord = String(editSettings.value.Discord || "").trim();
  if (!isDiscordLink(editSettings.value.Discord)) {
    return void notify({
      type: "vermelho",
      title: "Convite inválido",
      text: "Informe um link de convite válido.",
    });
  }

  if (previewOnly) {
    organizationSettings.value = normalizeSettings(editSettings.value);
    showSettings.value = false;
    return;
  }

  settingsLoading.value = true;
  fetchNui("SaveSettings", editSettings.value)
    .then((result) => {
      if (!result) return;
      organizationSettings.value = normalizeSettings(editSettings.value);
      showSettings.value = false;
    })
    .finally(() => (settingsLoading.value = false));
};

useNuiEvent("Message", (payload) => {
  if (!payload) return;
  chatMessages.value.push(normalizeChatMessage(payload, chatMessages.value.length));
  scrollToChatBottom();
});

const onChatKeydown = (event) => {
  if (event.key !== "Enter" || event.shiftKey) return;
  event.preventDefault();
  sendChatMessage();
};

const sendChatMessage = () => {
  const content = message.value.trim();
  if (!content || chatBusy.value) return;

  const appendMessage = () => {
    chatMessages.value.push(
      normalizeChatMessage({
        Id: Date.now(),
        Passport: settings.player.Passport,
        Name: settings.player.Name || "Você",
        Message: content,
        CreatedAt: Math.floor(Date.now() / 1000),
      }),
    );
    message.value = "";
    scrollToChatBottom();
  };

  if (previewOnly) return appendMessage();

  chatBusy.value = true;
  fetchNui("SendMessage", { Message: content })
    .then((result) => {
      if (result) appendMessage();
    })
    .finally(() => (chatBusy.value = false));
};

const connectRadio = () => {
  const frequency = Number(organizationSettings.value.Radio);
  if (!frequency) return;
  if (previewOnly) {
    radioFrequency.value = `${frequency} MHz conectado`;
    return;
  }

  fetchNui("ConnectRadio", { Frequency: frequency });
};

const openDiscord = () => {
  const link = String(organizationSettings.value.Discord || "").trim();
  if (!isDiscordLink(link)) return;

  if (typeof window.invokeNative === "function") {
    window.invokeNative("openUrl", link);
  } else {
    window.open(link, "_blank", "noopener,noreferrer");
  }
};

watch(
  () => chatMessages.value.length,
  scrollToChatBottom,
);

const statCards = computed(() => [
  {
    title: "Membros",
    value: memberCount.value,
    detail: `${onlineCount.value} online agora`,
    icon: Users,
  },
  {
    title: "Saldo disponível",
    value: `${theme.value.currency ?? "$"} ${formatNumber(balance.value)}`,
    detail: "Saldo da organização",
    icon: Money,
  },
  {
    title: "Metas",
    value: goalCount.value ?? "—",
    detail: goalCount.value === null ? "Acesso não disponível" : "Metas configuradas",
    icon: Goals,
  },
  {
    title: "Uniformes",
    value: presetCount.value ?? "—",
    detail: presetCount.value === null ? "Acesso não disponível" : "Uniformes cadastrados",
    icon: Uniform,
  },
]);

const homeGoals = computed(() => {
  const summary = goalSummary.value;
  if (!summary) return [];

  return Object.entries(summary.Items || {}).map(([key, total]) => ({
    name: theme.value.items?.[key]?.Name || key,
    amount: Math.min(Math.max(0, Number(summary.Progress?.[key] || 0)), Math.max(0, Number(total || 0))),
    total: Math.max(0, Number(total || 0)),
  }));
});

const homeGoalProgress = computed(() => {
  const total = homeGoals.value.reduce((sum, goal) => sum + goal.total, 0);
  if (!total) return 0;
  const amount = homeGoals.value.reduce((sum, goal) => sum + goal.amount, 0);
  return Math.min(100, Math.floor((amount / total) * 100));
});

const homeGoalCompleted = computed(() =>
  homeGoals.value.filter((goal) => goal.total > 0 && goal.amount >= goal.total).length,
);

const formatGoalTime = (seconds) => {
  const value = Math.max(0, Number(seconds) || 0);
  const hours = Math.floor(value / 3600);
  const minutes = Math.floor((value % 3600) / 60);
  return `${hours}h ${minutes.toString().padStart(2, "0")}min`;
};

onMounted(() => {
  fetchNui("Home")
    .then((result) => {
      if (!result) return;

      announcements.value = Array.isArray(result.Announcements)
        ? result.Announcements
        : [];
      if (Array.isArray(result.Chat))
        chatMessages.value = result.Chat.map(normalizeChatMessage);

      if (result.Members) {
        members.value = Array.isArray(result.Members.Members)
          ? result.Members.Members
          : [];
        memberCount.value = members.value.length;
        onlineCount.value = result.Members.Online || 0;
        settings.group.Max = result.Members.Max || settings.group.Max;
      }

      if (result.Bank) balance.value = Number(result.Bank.Balance) || 0;
      if (result.Goals) {
        goalCount.value = Number(result.Goals.Count) || 0;
        goalSummary.value = result.Goals.Summary || null;
      }
      if (result.Presets) presetCount.value = Number(result.Presets.Count) || 0;
      if (result.Settings) organizationSettings.value = normalizeSettings(result.Settings);
    })
    .finally(() => {
      loading.value = false;
      scrollToChatBottom();
    });
});
</script>

<template>
  <div class="flex h-full flex-col">
    <PageTitle :icon="Grid" title="Página Inicial"
      :description="`Olá, ${settings.player.Name || 'seja bem-vindo(a)'}. Acompanhe os principais indicadores da organização.`">
      <template #append>
        <ButtonNew v-if="settings.player.Level === 1" text="Configurar" :icon="Edit" @click="openSettings" />
      </template>
    </PageTitle>

    <Loading v-if="loading" text="Carregando resumo da organização..." />
    <div v-else class="flex min-h-0 flex-1 flex-col gap-6 overflow-hidden">
      <div class="grid shrink-0 grid-cols-4 gap-4">
        <div v-for="card in statCards" :key="card.title" class="min-w-0">
          <Container class="flex h-full min-w-0 items-center gap-4 px-5 py-4">
            <div :class="[
              'shrink-0 rounded-xl p-2.5',
              theme.grayscale ? 'bg-white/10' : 'bg-main/10',
            ]">
              <component :is="card.icon" :class="[
                'size-4',
                theme.grayscale ? 'text-white/60' : 'text-main',
              ]" />
            </div>
            <div class="min-w-0">
              <p class="whitespace-nowrap text-xl font-bold text-white">{{ card.value }}</p>
              <p class="truncate text-xs text-white/40">{{ card.title }}</p>
            </div>
          </Container>
        </div>
      </div>

      <div class="grid min-h-0 flex-1 grid-cols-3 gap-5">
        <div class="order-2 col-span-1 flex min-h-0 flex-col gap-4 overflow-hidden">
          <Container class="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-5">
          <p class="mb-1 px-1 text-xs font-semibold uppercase tracking-widest text-white/40">
            Chat da organização
          </p>
          <div ref="messagesRef" class="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto scrollbar-hide">
            <Empty v-if="chatMessages.length === 0" text="Nenhuma mensagem ainda." />
            <div v-else class="flex flex-col gap-2">
              <div v-for="chat in sortedChatMessages" :key="chat.Id" :class="[
                'flex max-w-[85%] flex-col gap-0.5',
                chat.Author.Passport === settings.player.Passport
                  ? 'self-end items-end'
                  : 'self-start items-start',
              ]">
                <div class="flex items-center gap-1.5 px-1">
                  <span v-if="chat.Author.Passport !== settings.player.Passport"
                    class="max-w-[8rem] truncate text-[10px] font-semibold text-white/50">
                    {{ chat.Author.Name }}
                  </span>
                  <span class="shrink-0 text-[10px] text-white/25">
                    {{ formatChatDate(chat.CreatedAt) }}
                  </span>
                </div>
                <div :class="[
                  'break-words rounded-xl px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap',
                  chat.Author.Passport === settings.player.Passport
                    ? theme.grayscale
                      ? 'bg-white/20 text-white'
                      : 'bg-main/30 text-white'
                    : 'bg-white/[0.06] text-white/80',
                ]">
                  {{ chat.Message }}
                </div>
              </div>
            </div>
          </div>
          <div class="flex shrink-0 items-center gap-2">
            <input v-model="message" type="text" placeholder="Mensagem..." :disabled="chatBusy"
              class="h-9 min-w-0 flex-1 rounded-lg bg-white/[0.04] px-3 text-sm placeholder:text-white/20 focus:outline-none focus:ring-1 focus:ring-white/20 disabled:cursor-not-allowed disabled:opacity-50"
              @keydown="onChatKeydown" />
            <button :class="[
              'flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors',
              message.trim() && !chatBusy
                ? theme.grayscale
                  ? 'bg-white text-from hover:bg-neutral-300'
                  : 'bg-main text-mainText hover:bg-mainHover'
                : 'cursor-default bg-white/[0.04] text-white/20',
            ]" :disabled="chatBusy || !message.trim()" @click="sendChatMessage">
              <Send class="size-4" />
            </button>
          </div>
          </Container>
        </div>

        <div class="order-1 col-span-2 flex min-h-0 flex-col gap-4 overflow-hidden">
          <Container v-if="goalSummary" class="shrink-0 space-y-4 p-5">
            <div class="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
              <p class="px-1 text-xs font-semibold uppercase tracking-widest text-white/40">Metas</p>
              <RouterLink :to="{ name: 'Goals' }" class="shrink-0 text-xs text-main transition-colors hover:text-mainHover">
                Ver detalhes
              </RouterLink>
            </div>
            <div class="grid grid-cols-3 gap-4">
              <div class="min-w-0">
                <p class="text-[11px] text-white/40">Progresso</p>
                <p class="mt-1 text-lg font-bold leading-none text-white">{{ homeGoalProgress }}%</p>
              </div>
              <div class="min-w-0 border-l border-white/10 pl-3">
                <p class="text-[11px] text-white/40">Itens concluídos</p>
                <p class="mt-1 text-lg font-bold leading-none text-white">{{ homeGoalCompleted }}/{{ homeGoals.length }}</p>
              </div>
              <div class="min-w-0 border-l border-white/10 pl-3">
                <p class="text-[11px] text-white/40">Recompensa</p>
                <p class="mt-1 truncate text-lg font-bold leading-none text-white">{{ theme.currency }}{{ formatNumber(goalSummary.Reward) }}</p>
              </div>
            </div>
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-3 text-xs">
                <span class="text-white/50">Meta de hoje</span>
                <span class="text-white/35">Reset em {{ formatGoalTime(goalSummary.SecondsLeft) }}</span>
              </div>
              <div class="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div :class="['h-full rounded-full transition-all', theme.grayscale ? 'bg-white' : 'bg-main']"
                  :style="{ width: `${homeGoalProgress}%` }"></div>
              </div>
            </div>
          </Container>
          <Container class="flex min-h-0 flex-1 flex-col overflow-hidden p-5">
            <div class="mb-4">
              <div class="flex items-center justify-between gap-4">
                <p class="px-1 text-xs font-semibold uppercase tracking-widest text-white/40">
                  Avisos
                </p>
                <RouterLink :to="{ name: 'Announcements' }"
                  class="shrink-0 text-xs text-main transition-colors hover:text-mainHover">
                  Ver todos
                </RouterLink>
              </div>
            </div>
            <div class="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto scrollbar-hide">
              <Empty v-if="recentAnnouncements.length === 0" text="Nenhum aviso cadastrado." />
              <RouterLink v-for="announcement in recentAnnouncements" :key="announcement.Id"
                :to="{ name: 'Announcements' }"
                class="group rounded-md bg-white/[0.025] px-4 py-3 ring-1 ring-white/5 transition-colors hover:bg-white/5">
                <h3 class="truncate text-base font-semibold text-white">
                  {{ announcement.Title }}
                  <span class="ml-1 text-xs font-normal text-white/50 align-middle">
                    • {{ formatDate(announcement.Date) }}
                  </span>
                  <span v-if="announcement.Updated" v-tooltip="formatDate(announcement.Updated)"
                    class="text-xs font-normal text-white/50 align-middle">
                    (Editado)
                  </span>
                </h3>
                <p class="text-sm text-white/50" v-html="announcement.Description" />
              </RouterLink>
            </div>
          </Container>
          <div class="grid shrink-0 grid-cols-2 gap-3">
            <button
              class="flex h-16 min-w-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-lg bg-white/[0.025] px-2 py-2 ring-1 ring-white/5 transition-colors hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-40"
              :disabled="!Number(organizationSettings.Radio)" @click="connectRadio">
              <Radio :class="[
                'size-5 shrink-0',
                theme.grayscale ? 'text-white/50' : 'text-main',
              ]" />
              <span class="w-full truncate text-center text-[11px] leading-tight text-white/70">
                Conectar rádio
              </span>
            </button>
            <button
              class="flex h-16 min-w-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-lg bg-white/[0.025] px-2 py-2 ring-1 ring-white/5 transition-colors hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-40"
              :disabled="!isDiscordLink(organizationSettings.Discord)" @click="openDiscord">
              <Discord :class="[
                'size-5 shrink-0',
                theme.grayscale ? 'text-white/50' : 'text-main',
              ]" />
              <span class="w-full truncate text-center text-[11px] leading-tight text-white/70">
                Discord
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <Dialog :show="showSettings && settings.player.Level === 1" title="Configurações da organização" :icon="Edit"
      confirm-text="Salvar configurações" :loading="settingsLoading" @close="closeSettings" @confirm="saveSettings">
      <div v-if="editSettings" class="max-h-[31rem] space-y-4 overflow-y-auto pr-1 scrollbar-hide">
        <Input v-model="editSettings.Radio" type="number" label="Frequência do rádio (MHz)" placeholder="Ex.: 180"
          :disabled="settingsLoading" />
        <Input v-model="editSettings.Discord" label="Convite do Discord" placeholder="https://discord.gg/atmus"
          :disabled="settingsLoading" />
      </div>
    </Dialog>
  </div>
</template>
