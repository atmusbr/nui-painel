<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { vMaska } from "maska/vue";
import fetchNui from "@utils/fetchNui";
import formatDate from "@utils/formatDate";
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
import Money from "@icons/Money.vue";
import Deposit from "@icons/Deposit.vue";
import Withdraw from "@icons/Withdraw.vue";
import Transfer from "@icons/Transfer.vue";
import Star from "@icons/Star.vue";
import Goals from "@icons/Goals.vue";

const router = useRouter();
const settings = useSettingsStore();
const loading = ref(true);
const balance = ref(0);
const historical = ref([]);
const sortedHistorical = computed(() =>
  [...historical.value].sort((a, b) => b.Date - a.Date),
);

const txInfo = (type, what) => {
  switch (type) {
    case "Totem":
      if ("icon" == what) return Money;
      if ("classBg" == what) return "bg-emerald-500/20";
      if ("classText" == what) return "text-emerald-500";
      if ("text" == what) return "comprou no totem";
      break;
    case "Deposit":
      if ("icon" == what) return Deposit;
      if ("classBg" == what) return "bg-green-500/20";
      if ("classText" == what) return "text-green-500";
      if ("text" == what) return "depositou";
      break;
    case "Withdraw":
      if ("icon" == what) return Withdraw;
      if ("classBg" == what) return "bg-red-500/20";
      if ("classText" == what) return "text-red-500";
      if ("text" == what) return "sacou";
      break;
    case "Transfer":
      if ("icon" == what) return Transfer;
      if ("classBg" == what) return "bg-amber-500/20";
      if ("classText" == what) return "text-amber-500";
      if ("text" == what) return "transferiu para";
      break;
    case "Perks":
      if ("icon" == what) return Star;
      if ("classBg" == what) return "bg-teal-500/20";
      if ("classText" == what) return "text-teal-500";
      if ("text" == what) return "gastou com vantagens";
      break;
    case "Goals":
      if ("icon" == what) return Goals;
      if ("classBg" == what) return "bg-indigo-500/20";
      if ("classText" == what) return "text-indigo-500";
      if ("text" == what) return "resgatou metas";
  }
};

const depositValue = ref("");
const showDeposit = ref(false);
const depositLoading = ref(false);
const depositInputRef = ref(null);
const toggleDeposit = (show) => {
  if (show) {
    depositValue.value = "";
    depositLoading.value = false;
    setTimeout(() => {
      depositInputRef.value?.focus();
    }, 100);
  }
  showDeposit.value = show;
};
const deposit = () => {
  if (
    !depositValue.value ||
    parseInt(depositValue.value) <= 0 ||
    isNaN(parseInt(depositValue.value))
  )
    return;
  depositLoading.value = true;
  fetchNui("DepositBank", { Value: parseInt(depositValue.value) })
    .then((result) => {
      if (result) {
        historical.value.push({
          Type: "Deposit",
          Player: {
            Passport: settings.player.Passport,
            Name: settings.player.Name,
          },
          Value: parseInt(depositValue.value),
          Date: Math.floor(Date.now() / 1000),
        });
        balance.value += parseInt(depositValue.value);
      }
    })
    .finally(() => toggleDeposit(false));
};

const withdrawValue = ref("");
const showWithdraw = ref(false);
const withdrawLoading = ref(false);
const withdrawInputRef = ref(null);
const toggleWithdraw = (show) => {
  if (show) {
    withdrawValue.value = "";
    withdrawLoading.value = false;
    setTimeout(() => {
      withdrawInputRef.value?.focus();
    }, 100);
  }
  showWithdraw.value = show;
};
const withdraw = () => {
  if (
    !withdrawValue.value ||
    parseInt(withdrawValue.value) <= 0 ||
    isNaN(parseInt(withdrawValue.value))
  )
    return;
  if (parseInt(withdrawValue.value) > balance.value)
    return notify({
      type: "vermelho",
      title: "Erro",
      text: "Saldo insuficiente.",
    });
  withdrawLoading.value = true;
  fetchNui("WithdrawBank", { Value: parseInt(withdrawValue.value) })
    .then((result) => {
      if (result) {
        historical.value.push({
          Type: "Withdraw",
          Player: {
            Passport: settings.player.Passport,
            Name: settings.player.Name,
          },
          Value: parseInt(withdrawValue.value),
          Date: Math.floor(Date.now() / 1000),
        });
        balance.value -= parseInt(withdrawValue.value);
      }
    })
    .finally(() => toggleWithdraw(false));
};

const transferPassport = ref("");
const transferValue = ref("");
const showTransfer = ref(false);
const transferLoading = ref(false);
const transferInputRef = ref(null);
const toggleTransfer = (show) => {
  if (show) {
    transferPassport.value = "";
    transferValue.value = "";
    transferLoading.value = false;
    setTimeout(() => {
      transferInputRef.value?.focus();
    }, 100);
  }
  showTransfer.value = show;
};
const transfer = () => {
  if (
    !transferPassport.value ||
    parseInt(transferPassport.value) <= 0 ||
    isNaN(parseInt(transferPassport.value)) ||
    !transferValue.value ||
    parseInt(transferValue.value) <= 0 ||
    isNaN(parseInt(transferValue.value))
  )
    return;
  if (parseInt(transferValue.value) > balance.value)
    return notify({
      type: "vermelho",
      title: "Erro",
      text: "Saldo insuficiente.",
    });
  transferLoading.value = true;
  fetchNui("TransferBank", {
    Passport: parseInt(transferPassport.value),
    Value: parseInt(transferValue.value),
  })
    .then((result) => {
      if (result) {
        historical.value.push({
          Type: "Transfer",
          Player: {
            Passport: settings.player.Passport,
            Name: settings.player.Name,
          },
          To: result,
          Value: parseInt(transferValue.value),
          Date: Math.floor(Date.now() / 1000),
        });
        balance.value -= parseInt(transferValue.value);
      }
    })
    .finally(() => toggleTransfer(false));
};

onMounted(() => {
  loading.value = true;
  if (
    !settings.permissions.Bank.View ||
    settings.disabledPanels.includes("Bank")
  )
    return router.push({ name: "Announcements" });
  fetchNui("Bank")
    .then((result) => {
      if (!result) return;
      const { Balance, Historical } = result;
      balance.value = Balance;
      historical.value = Historical;
    })
    .finally(() => (loading.value = false));
});
</script>

<template>
  <div>
    <PageTitle
      :icon="Money"
      title="Banco"
      description="Acompanhe o saldo da organização e registre todas as transações financeiras em um só lugar."
    />
    <div class="flex-1 flex flex-col overflow-hidden gap-6">
      <Container class="py-4 px-6 flex items-center justify-between">
        <div class="space-y-1">
          <p class="text-white/50">Saldo disponível</p>
          <h2 class="text-4xl font-semibold">
            {{ theme.currency }}{{ formatNumber(balance) }}
          </h2>
        </div>
        <div class="flex items-center gap-2">
          <ButtonNew
            text="Depósito"
            :icon="Deposit"
            @click="toggleDeposit(true)"
          />
          <ButtonNew
            text="Saque"
            :icon="Withdraw"
            @click="toggleWithdraw(true)"
          />
          <ButtonNew
            text="Transferência"
            :icon="Transfer"
            @click="toggleTransfer(true)"
          />
        </div>
      </Container>
      <Container class="flex-1 py-4 px-6 flex flex-col gap-2 overflow-hidden">
        <h2 class="text-xl font-semibold">Histórico</h2>
        <Loading v-if="loading" text="Buscando histórico no sistema." />
        <Empty
          v-else-if="historical.length <= 0"
          text="Não há nenhum histórico de transação."
        />
        <div v-else class="flex-1 space-y-2 overflow-y-auto scrollbar-hide">
          <div
            v-for="(tx, index) in sortedHistorical"
            :key="index"
            class="flex items-center justify-between gap-2 border-b border-b-white/15 border-dashed pb-2 last:pb-0 last:border-b-0"
          >
            <div class="flex items-center gap-2">
              <div
                :class="[
                  'rounded w-8 h-8 min-w-8 flex items-center justify-center',
                  txInfo(tx.Type, 'classBg'),
                ]"
              >
                <component
                  :is="txInfo(tx.Type, 'icon')"
                  :class="['w-5 h-5', txInfo(tx.Type, 'classText')]"
                />
              </div>
              <div>
                <p class="text-white/80 text-sm">
                  <span
                    class="bg-white/[0.025] ring-1 ring-white/5 rounded px-1 text-white/50 text-xs mr-1"
                    >#{{ tx.Player.Passport }}</span
                  >
                  {{ tx.Player.Name }}
                  <span class="text-white/50">{{
                    txInfo(tx.Type, "text")
                  }}</span>
                  <span v-if="'Transfer' == tx.Type">
                    <span
                      class="bg-white/[0.025] ring-1 ring-white/5 rounded px-1 text-white/50 text-xs mx-1"
                      >#{{ tx.To.Passport }}</span
                    >{{ tx.To.Name }}</span
                  >
                </p>
                <p class="text-white/50 text-xs">{{ formatDate(tx.Date) }}</p>
              </div>
            </div>
            <p class="whitespace-nowrap">
              {{ ["Deposit", "Fuel", "Export", "Totem"].includes(tx.Type) ? "+" : "-" }}
              {{ theme.currency }}{{ formatNumber(tx.Value) }}
            </p>
          </div>
        </div>
      </Container>
    </div>
    <Dialog
      :show="showDeposit && settings.permissions.Bank.Deposit"
      title="Depósito"
      :icon="Deposit"
      @close="toggleDeposit(false)"
      confirmText="Depositar"
      @confirm="deposit"
      :loading="depositLoading"
    >
      <Input
        ref="depositInputRef"
        label="Valor"
        placeholder="Digite o valor desejado"
        v-model="depositValue"
        :disabled="depositLoading"
        v-maska="'###################'"
      />
    </Dialog>
    <Dialog
      :show="showWithdraw && settings.permissions.Bank.Withdraw"
      title="Saque"
      :icon="Withdraw"
      @close="toggleWithdraw(false)"
      confirmText="Sacar"
      @confirm="withdraw"
      :loading="withdrawLoading"
    >
      <Input
        ref="withdrawInputRef"
        label="Valor"
        placeholder="Digite o valor desejado"
        v-model="withdrawValue"
        :disabled="withdrawLoading"
        v-maska="'###################'"
      />
    </Dialog>
    <Dialog
      :show="showTransfer && settings.permissions.Bank.Transfer"
      title="Transferência"
      :icon="Transfer"
      @close="toggleTransfer(false)"
      confirmText="Transferir"
      @confirm="transfer"
      :loading="transferLoading"
    >
      <Input
        ref="transferInputRef"
        label="Passaporte"
        placeholder="Digite o passaporte para quem deseja transferir"
        v-model="transferPassport"
        :disabled="transferLoading"
        v-maska="'###################'"
      />
      <Input
        class="mt-4"
        label="Valor"
        placeholder="Digite o valor desejado"
        v-model="transferValue"
        :disabled="transferLoading"
        v-maska="'###################'"
      />
    </Dialog>
  </div>
</template>
