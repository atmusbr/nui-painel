<script setup>
import { ref, computed, watch, onMounted } from "vue";
import fetchNui from "@utils/fetchNui";
import { formatNumber } from "@utils/formatNumber";
import { useSettingsStore } from "@stores/settings";
import { theme } from "@stores/theme";
import { notify } from "@stores/notifications";
import PageTitle from "@components/PageTitle.vue";
import Container from "@components/Container.vue";
import ButtonNew from "@components/ButtonNew.vue";
import Loading from "@components/Loading.vue";
import Empty from "@components/Empty.vue";
import Dialog from "@components/Dialog.vue";
import Input from "@components/Input.vue";
import Select from "@components/Select.vue";
import ActionButton from "@components/ActionButton.vue";
import GoalDay from "@components/GoalDay.vue";
import Goals from "@icons/Goals.vue";
import Edit from "@icons/Edit.vue";
import Search from "@icons/Search.vue";
import itemImage from "@/utils/itemImage";

const settings = useSettingsStore();

const memberSearch = ref("");
const loading = ref(true);
const claimLoading = ref(false);
const reward = ref(0);
const rescued = ref(false);
const goalsItems = ref({});
const editItems = ref([]);
const myWeek = ref([false, false, false, false, false, false, false]);
const myGoalsItems = ref({});
const members = ref([]);
const saveLoading = ref(false);
const editReward = ref("");
const selectedItem = ref(null);
const rewardInputRef = ref(null);

const showManage = ref(false);
const toggleManage = (show) => {
  if (show) {
    saveLoading.value = false;
    editReward.value = reward.value.toString();
    selectedItem.value = null;
    editItems.value = Object.entries(goalsItems.value || {}).map(
      ([key, total]) => {
        const item = theme.value.items[key];
        return {
          Item: key,
          Label: item?.Name || key,
          Amount: Math.max(0, Number(total || 0)).toString(),
        };
      },
    );
    setTimeout(() => rewardInputRef.value?.focus?.(), 100);
  }
  showManage.value = show;
};

const showDetail = ref(false);
const detailPassport = ref(null);
const toggleDetail = (passport) => {
  if (passport === undefined) {
    showDetail.value = false;
    detailPassport.value = null;
    return;
  }
  detailPassport.value = passport;
  showDetail.value = true;
};

const saveGoals = () => {
  if (saveLoading.value || !settings.permissions.Goals.Edit) return;
  const rewardValue = Math.max(0, Number(editReward.value || 0));
  if (rewardValue <= 0)
    return void notify({
      type: "vermelho",
      title: "Recompensa inválida",
      text: "A recompensa deve ser maior que 0.",
    });
  if (editItems.value.some((item) => Number(item.Amount || 0) <= 0))
    return void notify({
      type: "vermelho",
      title: "Meta inválida",
      text: "Preencha todas as metas com valor maior que 0.",
    });
  saveLoading.value = true;
  const items = editItems.value.reduce((acc, item) => {
    acc[item.Item] = Math.max(0, Number(item.Amount || 0));
    return acc;
  }, {});
  fetchNui("UpdateGoals", { Items: items, Reward: rewardValue })
    .then((result) => {
      if (result) {
        goalsItems.value = items;
        reward.value = rewardValue;
      }
    })
    .finally(() => toggleManage(false));
};

const sortedEditItems = computed(() =>
  [...editItems.value].sort((a, b) => a.Label.localeCompare(b.Label)),
);

const availableItems = computed(() => {
  const used = new Set(editItems.value.map((item) => item.Item));
  return (settings.goalsItems || [])
    .map((key) => {
      if (used.has(key)) return null;
      const item = theme.value.items?.[key];
      return item
        ? { Label: item.Name, Value: key, Image: itemImage(item.Index) }
        : null;
    })
    .filter((item) => !!item);
});

watch(selectedItem, (value) => {
  if (value == null) return;
  const key = value.toString();
  if (editItems.value.some((item) => item.Item === key)) {
    selectedItem.value = null;
    return;
  }
  const item = theme.value.items?.[key];
  editItems.value.push({ Item: key, Label: item?.Name || key, Amount: "0" });
  selectedItem.value = null;
});

const myGoals = computed(() =>
  Object.entries(goalsItems.value || {}).map(([key, total]) => {
    const item = theme.value.items[key];
    const amount = Math.max(0, Number(myGoalsItems.value[key] || 0));
    const goal = Math.max(0, Number(total || 0));
    return {
      Index: item?.Index || key,
      Item: item?.Name || key,
      Amount: amount,
      Total: goal,
      Completed: goal > 0 && amount >= goal,
    };
  }),
);

const myProgress = computed(() => {
  const total = myGoals.value.reduce((acc, goal) => acc + goal.Total, 0);
  if (total <= 0) return 0;
  const done = myGoals.value.reduce(
    (acc, goal) => acc + Math.max(0, Math.min(goal.Amount, goal.Total)),
    0,
  );
  return Math.min(100, Math.max(0, Math.floor((done / total) * 100)));
});

const memberProgress = (items) => {
  const entries = Object.entries(goalsItems.value || {});
  const total = entries.reduce(
    (acc, [, goal]) => acc + Math.max(0, Number(goal || 0)),
    0,
  );
  if (total <= 0) return 0;
  const done = entries.reduce((acc, [key, goal]) => {
    const amount = Math.max(0, Number(items[key] || 0));
    const target = Math.max(0, Number(goal || 0));
    return acc + Math.min(amount, target);
  }, 0);
  return Math.min(100, Math.max(0, Math.floor((done / total) * 100)));
};

const dayStatus = (done, weekDay, today) =>
  done ? "done" : weekDay >= today ? "pending" : "failed";

const weekStatus = (week) => {
  const today = new Date().getDay();
  return [
    dayStatus(week[0], 0, today),
    dayStatus(week[1], 1, today),
    dayStatus(week[2], 2, today),
    dayStatus(week[3], 3, today),
    dayStatus(week[4], 4, today),
    dayStatus(week[5], 5, today),
    dayStatus(week[6], 6, today),
  ];
};

const filteredMembers = computed(() =>
  members.value
    .map((member) => ({
      ...member,
      Progress: memberProgress(member.Items || {}),
      WeekStatus: weekStatus(member.Week),
    }))
    .filter((member) => {
      if (!memberSearch.value) return true;
      const search = memberSearch.value.toLowerCase();
      return (
        member.Player.Name.toLowerCase().includes(search) ||
        member.Player.Passport.toString().includes(search)
      );
    }),
);

const detailMember = computed(() =>
  detailPassport.value !== null
    ? (members.value.find(
        (member) => member.Player.Passport === detailPassport.value,
      ) ?? null)
    : null,
);

const detailTitle = computed(() =>
  detailPassport.value === null
    ? "Minha meta de hoje"
    : detailMember.value
      ? `Meta de hoje - ${detailMember.value.Player.Name}`
      : "Meta de hoje",
);

const detailGoals = computed(() => {
  const items =
    detailPassport.value === null
      ? myGoalsItems.value
      : (detailMember.value?.Items ?? {});
  return Object.entries(goalsItems.value || {}).map(([key, total]) => {
    const item = theme.value.items[key];
    const amount = Math.max(0, Number(items[key] || 0));
    const goal = Math.max(0, Number(total || 0));
    return {
      Index: item?.Index || key,
      Item: item?.Name || key,
      Amount: amount,
      Total: goal,
      Completed: goal > 0 && amount >= goal,
    };
  });
});

const claim = () => {
  if (claimLoading.value || myProgress.value < 100) return;
  claimLoading.value = true;
  fetchNui("ClaimGoalsReward")
    .then((result) => {
      if (result) rescued.value = true;
    })
    .finally(() => (claimLoading.value = false));
};

onMounted(() => {
  toggleManage(false);
  loading.value = true;
  fetchNui("Goals")
    .then((result) => {
      if (!result) return;
      const { Goals: goals, MyGoals: my, All: all } = result;
      myWeek.value = [false, false, false, false, false, false, false];
      for (let i = 0; i < 7; i++) myWeek.value[i] = my.Week[i] || false;
      myGoalsItems.value = my.Items;
      rescued.value = my.Rescued;
      reward.value = goals.Reward;
      goalsItems.value = Object.entries(goals.Items || {}).reduce(
        (acc, [key, total]) => {
          if (theme.value.items?.[key])
            acc[key] = Math.max(0, Number(total || 0));
          return acc;
        },
        {},
      );
      members.value = all;
    })
    .finally(() => (loading.value = false));
});
</script>

<template>
  <div>
    <PageTitle
      :icon="Goals"
      title="Metas"
      :description="
        settings.permissions.Goals.Edit &&
        settings.permissions.Goals.MyGoals &&
        settings.permissions.Goals.All
          ? 'Gerencie as metas da organização, acompanhe o progresso dos membros e distribua recompensas.'
          : settings.permissions.Goals.MyGoals && settings.permissions.Goals.All
            ? 'Acompanhe o andamento das suas metas e de outros membros da organização.'
            : settings.permissions.Goals.All
              ? settings.permissions.Goals.Edit
                ? 'Gerencie as metas da organização, acompanhe o progresso dos membros e distribua recompensas.'
                : 'Acompanhe as metas dos membros da sua organização.'
              : 'Acompanhe suas metas e resgate recompensas quando completá-las'
      "
    >
      <template #append v-if="settings.permissions.Goals.Edit">
        <ButtonNew
          :icon="Edit"
          text="Gerenciar Metas"
          @click="toggleManage(true)"
        />
      </template>
    </PageTitle>
    <Loading v-if="loading" text="Buscando as metas." />
    <div
      v-else
      class="flex-1 flex flex-col items-stretch gap-6 overflow-hidden"
    >
      <Container
        v-if="settings.permissions.Goals.MyGoals"
        class="py-4 px-6 space-y-4"
      >
        <div class="flex items-center gap-4">
          <p class="font-semibold">Meu desempenho</p>
          <div class="flex-1 border-t border-white/10 border-dashed"></div>
          <div class="flex items-center gap-2">
            <GoalDay
              v-for="day in 7"
              :week-day="day - 1"
              :status="myWeek[day - 1] ? 'done' : 'failed'"
              :key="`goal-day-${day - 1}`"
            />
          </div>
        </div>
      </Container>
      <Container
        v-if="settings.permissions.Goals.MyGoals"
        class="py-4 px-6 space-y-4"
      >
        <div class="flex items-center gap-4">
          <p class="font-semibold">Progresso de hoje</p>
          <div class="h-1 flex-1 overflow-hidden bg-white/10 rounded-full">
            <div
              :class="[
                'h-full rounded-full',
                theme.grayscale ? 'bg-white' : 'bg-main',
              ]"
              :style="{ width: `${myProgress}%` }"
            ></div>
          </div>
          <p
            class="w-10 min-w-10 flex items-center justify-center text-center whitespace-nowrap"
          >
            {{ myProgress }}%
          </p>
          <button
            :class="[
              'flex items-center gap-2 py-1.5 px-3 rounded-md transition-colors text-sm whitespace-nowrap disabled:bg-white/10 disabled:text-white/50',
              theme.grayscale
                ? 'bg-white text-from hover:bg-neutral-300'
                : 'bg-main hover:bg-mainHover text-mainText',
            ]"
            @click="toggleDetail(null)"
          >
            Minha meta de hoje
          </button>
          <button
            :class="[
              'flex items-center gap-2 py-1.5 px-3 rounded-md transition-colors text-sm whitespace-nowrap disabled:bg-white/10 disabled:text-white/50',
              theme.grayscale
                ? 'bg-white text-from hover:bg-neutral-300'
                : 'bg-main hover:bg-mainHover text-mainText',
            ]"
            :disabled="myProgress < 100 || rescued"
            @click="claim"
          >
            Receber recompensa
          </button>
          <p
            class="flex items-center gap-2 py-1.5 px-3 rounded-md transition-colors text-sm ring-1 bg-white/5 ring-white/5 text-white/50"
            @click="claim"
          >
            {{ theme.currency }}{{ formatNumber(reward) }}
          </p>
        </div>
      </Container>
      <Container
        v-if="settings.permissions.Goals.All"
        class="flex-1 overflow-hidden p-4 flex flex-col"
      >
        <div class="flex items-center justify-between gap-4">
          <h2 class="text-xl font-semibold mb-4">Metas dos membros</h2>
          <div class="relative w-60">
            <input
              :class="[
                'rounded-md bg-white/[0.025] ring-1 ring-white/5 w-full py-2 pr-4 pl-10 placeholder:text-white/50 transition',
                theme.grayscale ? 'focus:ring-white' : 'focus:ring-main',
              ]"
              placeholder="Pesquisar..."
              v-model="memberSearch"
            />
            <Search
              class="size-4 absolute top-1/2 left-4 -translate-y-1/2 pointer-events-none text-white/50"
            />
          </div>
        </div>
        <div class="flex items-center w-full text-white/50">
          <div class="p-3 text-left flex-1">Nome</div>
          <div class="p-3 text-center w-[10%] min-w-[10%]"></div>
          <div class="p-3 text-center w-[20%] min-w-[20%]"
            >Progresso de hoje</div
          >
          <div class="p-3 text-center w-[37%] min-w-[37%]"
            >Desempenho semanal</div
          >
        </div>
        <div
          class="flex-1 flex flex-col gap-1 overflow-hidden overflow-y-auto scrollbar-hide"
        >
          <div
            v-for="(member, index) in filteredMembers"
            class="flex items-center w-full odd:bg-white/5 odd:rounded"
            :key="`goal-${index}`"
          >
            <div class="p-3 text-left flex-1 truncate">
              <span
                class="bg-white/[0.025] ring-1 ring-white/5 rounded px-1 text-white/50 text-xs mr-1"
                >#{{ member.Player.Passport }}</span
              >
              {{ member.Player.Name }}
            </div>
            <div
              class="p-3 text-center text-sm w-[10%] min-w-[10%] flex items-center justify-center"
            >
              <button
                :class="[
                  'flex items-center gap-2 py-1 px-2.5 rounded-md transition-colors text-xs whitespace-nowrap disabled:bg-white/10 disabled:text-white/50',
                  theme.grayscale
                    ? 'bg-white text-from hover:bg-neutral-300'
                    : 'bg-main hover:bg-mainHover text-mainText',
                ]"
                @click="toggleDetail(member.Player.Passport)"
              >
                Ver meta
              </button>
            </div>
            <div
              class="p-3 text-center text-sm w-[20%] min-w-[20%] flex items-center justify-center gap-2"
            >
              <div class="h-1 flex-1 overflow-hidden bg-white/10 rounded-full">
                <div
                  :class="[
                    'h-full rounded-full',
                    theme.grayscale ? 'bg-white' : 'bg-main',
                  ]"
                  :style="{ width: `${member.Progress}%` }"
                ></div>
              </div>
              <p
                class="w-10 min-w-10 flex items-center justify-center text-center whitespace-nowrap"
              >
                {{ member.Progress }}%
              </p>
            </div>
            <div
              class="p-3 text-center text-sm w-[37%] min-w-[37%] flex items-center justify-center gap-2"
            >
              <GoalDay
                v-for="(status, day) in member.WeekStatus"
                :week-day="day"
                :status="status"
                size="sm"
                :key="`goal-player-${member.Player.Passport}-day-${day}`"
              />
            </div>
          </div>
        </div>
      </Container>
    </div>
    <Dialog
      :show="!(!showManage || !settings.permissions.Goals.Edit)"
      title="Metas"
      :icon="Goals"
      @close="toggleManage(false)"
      confirm-text="Confirmar"
      @confirm="saveGoals"
      :loading="saveLoading"
    >
      <div
        class="space-y-2 max-h-[33rem] overflow-hidden overflow-y-auto scrollbar-hide"
      >
        <Input
          ref="rewardInputRef"
          label="Recompensa"
          v-model="editReward"
          placeholder="Digite o valor da recompensa"
          number
        />
        <Select
          label="Adicionar item da meta"
          placeholder="Selecione um item"
          :options="availableItems"
          v-model="selectedItem"
          :disabled="!availableItems.length"
        />
        <div
          v-for="(item, index) in sortedEditItems"
          class="flex items-center gap-2"
          :key="`update-goal-item-${item.Item}-${index}`"
        >
          <div class="flex-1">
            <Input
              :label="item.Label"
              v-model="item.Amount"
              placeholder="0"
              number
            />
          </div>
          <ActionButton
            type="destroy"
            @click="editItems = editItems.filter((i) => i.Item !== item.Item)"
          />
        </div>
      </div>
    </Dialog>
    <Dialog
      :show="showDetail"
      :title="detailTitle"
      :icon="Goals"
      @close="toggleDetail()"
      confirm-text="Fechar"
      @confirm="toggleDetail()"
      :loading="false"
    >
      <div
        class="space-y-2 max-h-[33rem] overflow-hidden overflow-y-auto scrollbar-hide"
      >
        <Container
          v-for="(goal, index) in detailGoals"
          class="flex items-center gap-4 py-2 px-4 text-sm"
          :key="`goal-detail-${index}`"
        >
          <div class="flex-1 overflow-hidden flex items-center gap-2">
            <img
              :src="itemImage(goal.Index)"
              loading="lazy"
              class="size-7 min-w-7 object-center object-contain"
            />
            <p class="truncate">{{ goal.Item }}</p>
          </div>
          <div class="flex items-center gap-2">
            <p class="whitespace-nowrap">
              {{ formatNumber(goal.Amount || 0) }}
              <span class="text-white/50 text-sm"
                >/{{ formatNumber(goal.Total || 0) }}</span
              >
            </p>
            <p
              :class="[
                'ring-1 rounded-md py-1 px-2 text-xs',
                goal.Completed
                  ? 'bg-green-500/15 text-green-500 ring-green-500/20'
                  : 'bg-red-500/15 text-red-500 ring-red-500/20',
              ]"
            >
              {{ goal.Completed ? "Completa" : "Pendente" }}
            </p>
          </div>
        </Container>
        <Empty v-if="!detailGoals.length" text="Nenhuma meta encontrada" />
      </div>
    </Dialog>
  </div>
</template>
