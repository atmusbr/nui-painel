<script setup>
import { ref, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import fetchNui from "@utils/fetchNui";
import validateFields from "@utils/validateFields";
import { useSettingsStore } from "@stores/settings";
import PageTitle from "@components/PageTitle.vue";
import Input from "@components/Input.vue";
import Button from "@components/Button.vue";
import Spinner from "@icons/Spinner.vue";
import Edit from "@icons/Edit.vue";

const route = useRoute();
const router = useRouter();
const settings = useSettingsStore();
const loading = ref(false);
const name = ref("");
const image = ref("");
const id = parseInt(
  (Array.isArray(route.params.id) ? route.params.id[0] : route.params.id) ||
    "0",
);

const update = () => {
  if (loading.value) return;
  if (
    validateFields([
      { label: "Nome", value: name.value },
      { label: "URL da Imagem", value: image.value },
    ])
  )
    return;
  loading.value = true;
  fetchNui("UpdateTag", { Id: id, Image: image.value, Name: name.value })
    .then((result) => {
      if (result) router.push({ name: "Tags" });
    })
    .finally(() => (loading.value = false));
};

onMounted(() => {
  loading.value = true;
  fetchNui("GetTag", { Id: id })
    .then((result) => {
      if (!result || !settings.permissions.Tags.Edit)
        return router.push({ name: "Tags" });
      image.value = result.Image;
      name.value = result.Name;
    })
    .finally(() => (loading.value = false));
});
</script>

<template>
  <div>
    <PageTitle
      :icon="Edit"
      title="Editar tag"
      description="Altere nome, imagem ou outras informações de uma tag já existente para manter tudo atualizado."
      back="Tags"
    />
    <div
      class="flex-1 flex flex-col gap-6 overflow-hidden overflow-y-auto scrollbar-hide"
    >
      <Input
        label="Nome"
        placeholder="Digite o nome da tag"
        v-model="name"
        :disabled="loading"
      />
      <Input
        label="URL da Imagem"
        placeholder="Digite o url da imagem"
        v-model="image"
        :disabled="loading"
      />
      <Button @click="update" :disabled="loading">
        <p>Editar tag</p>
        <Spinner v-if="loading" class="w-4 h-4 min-w-4" />
      </Button>
    </div>
  </div>
</template>
