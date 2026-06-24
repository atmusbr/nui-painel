<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import fetchNui from "@utils/fetchNui";
import validateFields from "@utils/validateFields";
import PageTitle from "@components/PageTitle.vue";
import Input from "@components/Input.vue";
import Button from "@components/Button.vue";
import Spinner from "@icons/Spinner.vue";
import Plus from "@icons/Plus.vue";

const router = useRouter();
const loading = ref(false);
const name = ref("");
const image = ref("");

const create = () => {
  if (loading.value) return;
  if (
    validateFields([
      { label: "Nome", value: name.value },
      { label: "URL da Imagem", value: image.value },
    ])
  )
    return;
  loading.value = true;
  fetchNui("CreateTag", { Image: image.value, Name: name.value })
    .then((result) => {
      if (result) router.push({ name: "Tags" });
    })
    .finally(() => (loading.value = false));
};
</script>

<template>
  <div>
    <PageTitle
      :icon="Plus"
      title="Nova tag"
      description="Crie novas tags personalizadas com nome e imagem para organizar melhor os membros da equipe."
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
      <Button @click="create" :disabled="loading">
        <p>Criar tag</p>
        <Spinner v-if="loading" class="w-4 h-4 min-w-4" />
      </Button>
    </div>
  </div>
</template>
