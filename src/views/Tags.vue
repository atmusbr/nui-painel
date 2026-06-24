<script setup>
import { ref, computed, onMounted } from "vue";
import fetchNui from "@utils/fetchNui";
import { useSettingsStore } from "@stores/settings";
import { theme } from "@stores/theme";
import PageTitle from "@components/PageTitle.vue";
import ButtonNew from "@components/ButtonNew.vue";
import Loading from "@components/Loading.vue";
import Empty from "@components/Empty.vue";
import Dialog from "@components/Dialog.vue";
import ActionButton from "@components/ActionButton.vue";
import Tag from "@icons/Tag.vue";
import Trash from "@icons/Trash.vue";
import UserAdd from "@icons/UserAdd.vue";

const settings = useSettingsStore();
const loading = ref(true);
const deleteLoading = ref(false);
const selectedId = ref(0);
const tags = ref([]);
const selectedTag = computed(() =>
  tags.value.find((t) => t.Id == selectedId.value),
);
const showDelete = ref(false);

const toggleDelete = (show, id) => {
  if (show && id) {
    deleteLoading.value = false;
    selectedId.value = id;
  }
  showDelete.value = show;
};

const destroy = () => {
  if (!deleteLoading.value && selectedId.value) {
    deleteLoading.value = true;
    fetchNui("DestroyTag", { Id: selectedId.value })
      .then((result) => {
        if (!result) return;
        const i = tags.value.findIndex((t) => t.Id == selectedId.value);
        if (i > -1) tags.value.splice(i, 1);
      })
      .finally(() => toggleDelete(false));
  }
};

onMounted(() => {
  loading.value = true;
  fetchNui("Tags")
    .then((result) => {
      if (result) tags.value = result;
    })
    .finally(() => (loading.value = false));
});
</script>

<template>
  <div>
    <PageTitle
      :icon="Tag"
      title="Tags"
      description="Veja todas as tags criadas na organização, suas funções e os membros que possuem cada uma delas."
    >
      <template #append>
        <ButtonNew text="Nova tag" to="TagsCreate" />
      </template>
    </PageTitle>
    <div class="flex-1 flex flex-col overflow-hidden">
      <Loading v-if="loading" text="Buscando tags no sistema..." />
      <Empty v-else-if="tags.length <= 0" text="Nenhuma tag cadastrada." />
      <template v-else>
        <div class="flex items-center w-full text-white/50">
          <div class="p-3 text-center w-[7.5%] min-w-[7.5%]">#</div>
          <div class="p-3 text-left flex-1">Nome</div>
          <div class="p-3 text-center w-[20%] min-w-[20%]"
            >Membros com a tag</div
          >
          <div class="p-3 text-center w-[15%] min-w-[15%]">Ações</div>
        </div>
        <div
          class="flex-1 flex flex-col overflow-hidden overflow-y-auto scrollbar-hide"
        >
          <div
            v-for="(tag, index) in tags"
            :key="index"
            class="flex items-center w-full odd:bg-white/5 odd:rounded"
          >
            <div
              class="p-3 text-center w-[7.5%] min-w-[7.5%] truncate flex items-center justify-center"
            >
              <img
                :src="tag.Image"
                loading="lazy"
                class="w-7 h-7 min-w-7 min-h-7 object-contain object-center"
              />
            </div>
            <div class="p-3 text-left flex-1 truncate">{{ tag.Name }}</div>
            <div class="p-3 text-center w-[20%] min-w-[20%] truncate">{{
              tag.Members
            }}</div>
            <div
              class="p-3 text-center w-[15%] min-w-[15%] truncate flex items-center justify-center gap-1.5"
            >
              <template
                v-if="
                  settings.permissions.Tags.Assign ||
                  settings.permissions.Tags.Edit ||
                  settings.permissions.Tags.Delete
                "
              >
                <ActionButton
                  v-if="settings.permissions.Tags.Assign"
                  type="show"
                  to="TagsAssign"
                  :params="{ id: tag.Id }"
                  tooltip="Atribuir"
                  :icon="UserAdd"
                />
                <ActionButton
                  v-if="settings.permissions.Tags.Edit"
                  type="edit"
                  to="TagsEdit"
                  :params="{ id: tag.Id }"
                />
                <ActionButton
                  v-if="settings.permissions.Tags.Delete"
                  type="destroy"
                  tooltip="Excluir"
                  @click="toggleDelete(true, tag.Id)"
                />
              </template>
              <p v-else>-</p>
            </div>
          </div>
        </div>
      </template>
    </div>
    <Dialog
      :show="!(!showDelete || !selectedTag)"
      @close="toggleDelete(false)"
      @confirm="destroy"
      title="Excluir tag"
      :icon="Trash"
      confirm-text="Sim"
      :loading="deleteLoading"
    >
      <div
        v-if="selectedTag"
        class="w-full flex flex-col items-center text-center"
      >
        <p class="text-white/50">
          Você tem certeza que deseja excluir a tag
          <strong
            :class="[
              'font-extrabold',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
            >{{ selectedTag.Name }}</strong
          >?
        </p>
      </div>
    </Dialog>
  </div>
</template>
