<script setup>
import { ref, computed, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import fetchNui from "@utils/fetchNui";
import validateFields from "@utils/validateFields";
import { useSettingsStore } from "@stores/settings";
import { theme } from "@stores/theme";
import PageTitle from "@components/PageTitle.vue";
import Container from "@components/Container.vue";
import Select from "@components/Select.vue";
import Button from "@components/Button.vue";
import Loading from "@components/Loading.vue";
import Empty from "@components/Empty.vue";
import Dialog from "@components/Dialog.vue";
import ActionButton from "@components/ActionButton.vue";
import Spinner from "@icons/Spinner.vue";
import UserAdd from "@icons/UserAdd.vue";
import Close from "@icons/Close.vue";

const route = useRoute();
const router = useRouter();
const settings = useSettingsStore();
const loading = ref(false);
const assignLoading = ref(false);
const removeLoading = ref(false);
const tagName = ref("-");
const selectedMember = ref(null);
const removeId = ref(0);
const members = ref([]);
const selectedMemberData = computed(() =>
  members.value.find((m) => m.Passport == removeId.value),
);
const id = parseInt(
  (Array.isArray(route.params.id) ? route.params.id[0] : route.params.id) ||
    "0",
);

const assign = () => {
  if (loading.value || assignLoading.value) return;
  if (validateFields([{ label: "Membro", value: selectedMember.value }]))
    return;
  if (selectedMember.value) {
    assignLoading.value = true;
    fetchNui("AssignTag", { Id: id, Passport: selectedMember.value })
      .then((result) => {
        if (result) {
          members.value.push(result);
          members.value = members.value.sort((a, b) => a.Passport - b.Passport);
          selectedMember.value = 0;
        }
      })
      .finally(() => (assignLoading.value = false));
  }
};

const showRemove = ref(false);
const toggleRemove = (show, passport) => {
  if (show && passport) {
    removeLoading.value = false;
    removeId.value = passport;
  }
  showRemove.value = show;
};

const remove = () => {
  removeLoading.value = true;
  fetchNui("RemoveTag", { Id: id, Passport: removeId.value })
    .then((result) => {
      if (!result) return;
      const i = members.value.findIndex((m) => m.Passport == removeId.value);
      if (i > -1) members.value.splice(i, 1);
    })
    .finally(() => toggleRemove(false));
};

onMounted(() => {
  loading.value = true;
  fetchNui("GetTag", { Id: id })
    .then((result) => {
      if (!result || !settings.permissions.Tags.Assign)
        return router.push({ name: "Tags" });
      members.value = result.Members.sort((a, b) => a.Passport - b.Passport);
      selectedMember.value = 0;
      tagName.value = result.Name;
    })
    .finally(() => (loading.value = false));
});
</script>

<template>
  <div>
    <PageTitle
      :icon="UserAdd"
      title="Atribuir tag"
      description="Atribua ou remova tags de membros da organização de forma simples e rápida conforme necessário."
      back="Tags"
    />
    <div class="flex flex-col gap-6">
      <Container class="py-3 px-5">
        <p class="text-white/50 text-xs">Tag</p>
        {{ tagName }}
      </Container>
      <Select
        label="Membro"
        placeholder="Nenhum membro selecionado"
        search-placeholder="Nome ou Passporte..."
        v-model="selectedMember"
        :disabled="loading || assignLoading"
      />
      <Button @click="assign" :disabled="loading || assignLoading">
        <p>Atribuir tag</p>
        <Spinner v-if="assignLoading" class="w-4 h-4 min-w-4" />
      </Button>
    </div>
    <div
      class="flex-1 flex flex-col overflow-hidden overflow-y-auto scrollbar-hide"
    >
      <h2 class="font-semibold text-xl">Membros com a tag</h2>
      <Loading v-if="loading" text="Carregando membros..." />
      <Empty
        v-else-if="members.length <= 0"
        text="Nenhum membro possui essa tag."
      />
      <template v-else>
        <div class="flex items-center w-full text-white/50 mt-4">
          <div class="p-3 text-center w-[12%] min-w-[12%]">Passaporte</div>
          <div class="p-3 text-center flex-1">Nome</div>
          <div class="p-3 text-center w-[15%] min-w-[15%]">Ações</div>
        </div>
        <div
          class="flex-1 flex flex-col overflow-hidden overflow-y-auto scrollbar-hide"
        >
          <div
            v-for="(member, index) in members"
            :key="index"
            class="flex items-center w-full odd:bg-white/5 odd:rounded"
          >
            <div class="p-3 text-center w-[12%] min-w-[12%] truncate">{{
              member.Passport
            }}</div>
            <div class="p-3 text-center flex-1 truncate">{{ member.Name }}</div>
            <div
              class="p-3 text-center w-[15%] min-w-[15%] truncate flex items-center justify-center gap-1.5"
            >
              <ActionButton
                type="destroy"
                tooltip="Remover"
                :icon="Close"
                @click="toggleRemove(true, member.Passport)"
              />
            </div>
          </div>
        </div>
      </template>
    </div>
    <Dialog
      :show="!(!showRemove || !selectedMemberData)"
      @close="toggleRemove(false)"
      @confirm="remove"
      title="Remover tag"
      :icon="Close"
      confirm-text="Sim"
      :loading="removeLoading"
    >
      <div
        v-if="selectedMemberData"
        class="w-full flex flex-col items-center text-center"
      >
        <p class="text-white/50">
          Você tem certeza que deseja remover a tag do membro
          <strong
            :class="[
              'font-extrabold',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
            >{{ selectedMemberData.Name }}</strong
          >?
        </p>
      </div>
    </Dialog>
  </div>
</template>
