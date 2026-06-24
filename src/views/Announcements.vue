<script setup>
import { ref, computed, watch, onMounted } from "vue";
import fetchNui from "@utils/fetchNui";
import formatDate from "@utils/formatDate";
import { useSettingsStore } from "@stores/settings";
import { theme } from "@stores/theme";
import vTooltip from "@directives/tooltip";
import PageTitle from "@components/PageTitle.vue";
import ButtonNew from "@components/ButtonNew.vue";
import Loading from "@components/Loading.vue";
import Empty from "@components/Empty.vue";
import Container from "@components/Container.vue";
import Dialog from "@components/Dialog.vue";
import ActionButton from "@components/ActionButton.vue";
import Input from "@components/Input.vue";
import Textarea from "@components/Textarea.vue";
import Announcement from "@icons/Announcements.vue";
import Plus from "@icons/Plus.vue";
import Edit from "@icons/Edit.vue";
import Trash from "@icons/Trash.vue";

const settings = useSettingsStore();
const loading = ref(false);
const deleteLoading = ref(false);
const saveLoading = ref(false);
const mode = ref("Create");
const selectedId = ref(0);
const announcements = ref([]);
const selected = computed(() =>
  announcements.value.find((a) => a.Id == selectedId.value),
);
const sortedAnnouncements = computed(() =>
  [...announcements.value].sort((a, b) => b.Date - a.Date),
);
const title = ref("");
const description = ref("");
const showDialog = ref(false);

const toggleDialog = (show, m, id) => {
  if (show && m && id !== undefined) {
    saveLoading.value = false;
    mode.value = m;
    if (m == "Edit") {
      selectedId.value = id;
      title.value = selected.value?.Title || "";
      description.value = selected.value?.Description || "";
    } else {
      title.value = "";
      description.value = "";
    }
  }
  showDialog.value = show;
};

const save = () => {
  if (title.value && description.value && "<p><p>" != description.value)
    if (((saveLoading.value = true), "Edit" == mode.value)) {
      if (
        !selected.value ||
        (title.value == selected.value.Title &&
          description.value == selected.value.Description)
      )
        return toggleDialog(false);
      fetchNui("UpdateAnnouncement", {
        Id: selectedId.value,
        Title: title.value,
        Description: description.value,
      })
        .then((result) => {
          if (result && selected.value) {
            selected.value.Updated = Math.floor(Date.now() / 1000);
            selected.value.Title = title.value;
            selected.value.Description = description.value;
          }
        })
        .finally(() => toggleDialog(false));
    } else
      fetchNui("CreateAnnouncement", {
        Title: title.value,
        Description: description.value,
      })
        .then((result) => {
          if (result)
            announcements.value.push({
              Id: result,
              Date: Math.floor(Date.now() / 1000),
              Title: title.value,
              Description: description.value,
            });
        })
        .finally(() => toggleDialog(false));
};

const showDelete = ref(false);
const toggleDelete = (show, id) => {
  if (show && id) {
    deleteLoading.value = false;
    selectedId.value = id;
  }
  showDelete.value = show;
};

const destroy = () => {
  deleteLoading.value = true;
  fetchNui("DestroyAnnouncement", { Id: selectedId.value })
    .then((result) => {
      if (!result) return;
      const i = announcements.value.findIndex((a) => a.Id == selectedId.value);
      if (i > -1) announcements.value.splice(i, 1);
    })
    .finally(() => toggleDelete(false));
};

watch(
  () => settings.display,
  () => {
    toggleDialog(false);
  },
);

onMounted(() => {
  loading.value = true;
  fetchNui("Announcements")
    .then((result) => {
      if (result) announcements.value = result;
    })
    .finally(() => (loading.value = false));
});
</script>

<template>
  <div>
    <PageTitle
      :icon="Announcement"
      title="Avisos"
      description="Confira comunicados importantes da organização, como reuniões, eventos e mudanças internas."
    >
      <template #append>
        <ButtonNew
          v-if="settings.permissions.Announcements.Create"
          text="Adicionar aviso"
          @click="toggleDialog(true, 'Create')"
        />
      </template>
    </PageTitle>
    <div class="flex-1 flex flex-col overflow-hidden">
      <Loading v-if="loading" text="Buscando avisos no sistema..." />
      <Empty
        v-else-if="announcements.length <= 0"
        text="Nenhum aviso cadastrado."
      />
      <div
        v-else
        class="flex-1 flex flex-col gap-4 overflow-hidden overflow-y-auto scrollbar-hide"
      >
        <Container
          v-for="(announcement, index) in sortedAnnouncements"
          :key="index"
          class="py-4 px-6"
        >
          <div class="flex items-center justify-between gap-4">
            <h2 class="text-lg font-semibold">
              {{ announcement.Title }}
              <span class="ml-1 text-xs text-white/50 font-normal align-middle"
                >• {{ formatDate(announcement.Date) }}</span
              >
              <span
                v-if="announcement.Updated"
                v-tooltip="formatDate(announcement.Updated)"
                class="text-xs text-white/50 font-normal align-middle"
              >
                (Editado)</span
              >
            </h2>
            <div
              v-if="
                settings.permissions.Announcements.Edit ||
                settings.permissions.Announcements.Delete
              "
              class="flex items-center gap-1.5"
            >
              <ActionButton
                v-if="settings.permissions.Announcements.Edit"
                type="edit"
                @click="toggleDialog(true, 'Edit', announcement.Id)"
              />
              <ActionButton
                v-if="settings.permissions.Announcements.Delete"
                type="destroy"
                tooltip="Excluir"
                @click="toggleDelete(true, announcement.Id)"
              />
            </div>
          </div>
          <p class="text-white/50" v-html="announcement.Description"></p>
        </Container>
      </div>
    </div>
    <Dialog
      :show="
        !(
          !showDialog ||
          (!settings.permissions.Announcements.Create &&
            !settings.permissions.Announcements.Edit) ||
          ('Edit' == mode && !selected)
        )
      "
      :title="('Edit' == mode ? 'Editar' : 'Adicionar') + ' aviso'"
      :icon="'Edit' == mode ? Edit : Plus"
      @close="toggleDialog(false)"
      :confirmText="'Edit' == mode ? 'Salvar Alterações' : 'Adicionar'"
      @confirm="save"
      :loading="saveLoading"
    >
      <div class="space-y-6">
        <Input
          label="Título"
          placeholder="Digite o título"
          v-model="title"
          :disabled="saveLoading"
        />
        <Textarea
          label="Descrição"
          placeholder="Digite a descrição"
          v-model="description"
          :disabled="saveLoading"
        />
      </div>
    </Dialog>
    <Dialog
      :show="
        !(!showDelete || !selected) && settings.permissions.Announcements.Delete
      "
      @close="toggleDelete(false)"
      @confirm="destroy"
      title="Excluir aviso"
      :icon="Trash"
      confirm-text="Sim"
      :loading="deleteLoading"
    >
      <div class="w-full flex flex-col items-center text-center">
        <p class="text-white/50">
          Você tem certeza que deseja excluir o aviso
          <strong
            :class="[
              'font-extrabold',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
            >{{ selected.Title }}</strong
          >?
        </p>
      </div>
    </Dialog>
  </div>
</template>
