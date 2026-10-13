<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import fetchNui from "@utils/fetchNui";
import validateFields from "@utils/validateFields";
import { useSettingsStore } from "@stores/settings";
import { theme } from "@stores/theme";
import PageTitle from "@components/PageTitle.vue";
import Container from "@components/Container.vue";
import ButtonNew from "@components/ButtonNew.vue";
import Loading from "@components/Loading.vue";
import Empty from "@components/Empty.vue";
import Dialog from "@components/Dialog.vue";
import Input from "@components/Input.vue";
import Uniform from "@icons/Uniform.vue";
import Trash from "@icons/Trash.vue";
import Star from "@icons/Star.vue";

const router = useRouter();
const settings = useSettingsStore();
const loading = ref(true);
const createLoading = ref(false);
const destroyLoading = ref(false);
const selectedId = ref(0);
const list = ref([]);
const clothing = ref({});
const showCreate = ref(false);
const showDestroy = ref(false);
const name = ref("");
const nameInput = ref(null);

const labels = {
  mask: "Máscara",
  arms: "Mãos",
  pants: "Calça",
  backpack: "Mochila",
  shoes: "Sapatos",
  accessory: "Acessórios",
  tshirt: "Camiseta",
  vest: "Colete",
  decals: "Adesivos",
  torso: "Jaqueta",
  hat: "Chapéu",
  glass: "Óculos",
  ear: "Brincos",
  watch: "Relógio",
  bracelet: "Pulseira",
};

const selectedPreset = computed(() => {
  const preset = list.value.find((e) => e.Id == selectedId.value);
  if (!preset) return null;
  const data = Object.keys(labels).reduce((acc, key) => {
    if (preset.Data[key]) acc[key] = preset.Data[key];
    return acc;
  }, {});
  return { ...preset, Data: data };
});

const toggleCreate = (show) => {
  if (show) {
    createLoading.value = false;
    name.value = "";
    setTimeout(() => nameInput.value?.focus(), 100);
  }
  showCreate.value = show;
};

const create = () => {
  if (createLoading.value) return;
  if (validateFields([{ label: "Nome", value: name.value }])) return;
  createLoading.value = true;
  fetchNui("CreatePreset", { Name: name.value })
    .then((result) => {
      if (result)
        list.value.push({
          Id: result,
          Name: name.value,
          Data: clothing.value,
          Featured: false,
        });
    })
    .finally(() => toggleCreate(false));
};

const toggleDestroy = (show) => {
  if (show) destroyLoading.value = false;
  showDestroy.value = show;
};

const destroy = () => {
  if (destroyLoading.value || !selectedId.value) return;
  destroyLoading.value = true;
  fetchNui("DestroyPreset", { Id: selectedId.value })
    .then((result) => {
      if (!result) return;
      const index = list.value.findIndex((e) => e.Id == selectedId.value);
      if (index > -1) list.value.splice(index, 1);
    })
    .finally(() => toggleDestroy(false));
};

const use = () => {
  if (selectedId.value) fetchNui("ApplyPreset", { Id: selectedId.value });
};

const toggleHighlight = (preset) => {
  const previous = preset.Featured;
  preset.Featured = !previous;
  fetchNui("PresetHighlight", { Id: preset.Id }).then((result) => {
    if (typeof result !== "boolean") preset.Featured = previous;
    else preset.Featured = result;
  });
};

onMounted(() => {
  loading.value = true;
  if (!settings.permissions.Presets.View)
    return router.push({ name: "Announcements" });
  fetchNui("Presets")
    .then((result) => {
      if (!result) return;
      const { Clothing, List } = result;
      const cloth = Object.keys(labels).reduce((acc, key) => {
        if (Clothing[key]) acc[key] = Clothing[key];
        return acc;
      }, {});
      clothing.value = { ...cloth };
      list.value = List;
    })
    .finally(() => (loading.value = false));
});
</script>

<template>
  <div>
    <PageTitle
      :icon="Uniform"
      title="Uniformes"
      description="Gerencie os uniformes da sua organização."
    >
      <template #append>
        <ButtonNew
          v-if="settings.permissions.Presets.Create"
          text="Novo uniforme"
          @click="toggleCreate(true)"
        />
      </template>
    </PageTitle>
    <Loading v-if="loading" text="Buscando uniformes no sistema..." />
    <Empty v-else-if="list.length <= 0" text="Nenhum uniforme cadastrado." />
    <div v-else class="min-h-0 flex-1 grid grid-cols-2 gap-4 overflow-hidden">
      <div
        class="min-h-0 h-full overflow-hidden overflow-y-auto scrollbar-hide space-y-3 pr-1"
      >
        <Container
          v-for="preset in list"
          :class="[
            'flex min-h-14 items-center gap-3 p-4 cursor-pointer transition-colors group text-white/50',
            selectedId === preset.Id
              ? theme.grayscale
                ? '!bg-white !text-from'
                : '!bg-main !text-mainText'
              : theme.grayscale
                ? ''
                : 'hover:bg-main hover:text-mainText',
          ]"
          :key="`preset-${preset.Id}`"
          @click="selectedId = preset.Id"
        >
          <Uniform
            :class="[
              'size-5 min-w-5 text-white/30 transition-colors',
              selectedId === preset.Id
                ? theme.grayscale
                  ? '!text-from'
                  : '!text-mainText'
                : theme.grayscale
                  ? 'group-hover:text-white'
                  : 'group-hover:text-mainText',
            ]"
          />
          <p class="min-w-0 flex-1 truncate">{{ preset.Name }}</p>
          <button
            :class="[
              'ml-auto flex size-7 shrink-0 items-center justify-center rounded-md transition-colors',
              preset.Featured
                ? 'fill-amber-400 text-amber-400 hover:bg-black/10'
                : 'fill-transparent text-white/30 hover:bg-black/10 hover:text-white',
            ]"
            :aria-label="preset.Featured ? 'Remover destaque' : 'Adicionar destaque'"
            @click.stop="toggleHighlight(preset)"
          >
            <Star class="size-4" />
          </button>
        </Container>
      </div>
      <Container
        v-if="selectedPreset"
        class="min-h-0 space-y-4 flex flex-col p-4 overflow-hidden"
      >
        <label class="text-white/50 text-xs pointer-events-none"
          >Dados do uniforme</label
        >
        <div
          class="flex-1 space-y-2 overflow-hidden overflow-y-auto scrollbar-hide divide-y divide-dashed divide-white/10"
        >
          <div
            v-for="(value, key) in selectedPreset.Data"
            class="w-full flex items-center justify-between pt-2 first:pt-0"
            :key="`clothing-${key}`"
          >
            <p class="">{{ labels[key] }}</p>
            <div
              class="bg-from ring-1 ring-white/10 rounded-md py-1 w-40 text-center font-semibold text-white"
            >
              {{ value.item }} <span class="text-white/30">:</span>
              {{ value.texture }}
            </div>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button
            :class="[
              'flex-1 flex items-center justify-center gap-2 py-1.5 px-3 tracking-widest rounded-md transition-colors text-sm whitespace-nowrap',
              theme.grayscale
                ? 'bg-white text-from hover:bg-neutral-300'
                : 'bg-main hover:bg-mainHover text-mainText',
            ]"
            @click="use"
          >
            <Uniform class="size-4 min-w-4" /> Usar
          </button>
          <button
            v-if="settings.permissions.Presets.Delete"
            :class="[
              'flex-1 flex items-center justify-center gap-2 py-1.5 px-3 tracking-widest rounded-md transition-colors text-sm whitespace-nowrap',
              theme.grayscale
                ? 'bg-white text-from hover:bg-neutral-300'
                : 'bg-main hover:bg-mainHover text-mainText',
            ]"
            @click="toggleDestroy(true)"
          >
            <Trash class="size-4 min-w-4" /> Excluir
          </button>
        </div>
      </Container>
      <Container
        v-else
        class="space-y-2 text-white/50 flex flex-col items-center justify-center text-center"
      >
        <Uniform class="size-10 min-w-10" />
        <p>Selecione um uniforme ao lado<br />para visualizar as informações</p>
      </Container>
    </div>
    <Dialog
      :show="!(!showCreate || !settings.permissions.Presets.Create)"
      @close="toggleCreate(false)"
      @confirm="create"
      title="Novo uniforme"
      :icon="Uniform"
      confirm-text="Confirmar"
      :loading="createLoading"
    >
      <div class="space-y-2">
        <Input
          ref="nameInput"
          label="Nome"
          v-model="name"
          type="text"
          placeholder="Digite o nome do uniforme"
        />
        <Container
          class="flex flex-col gap-2 py-3 px-5 max-h-72 overflow-hidden"
        >
          <label class="text-white/50 text-xs pointer-events-none"
            >Dados do uniforme</label
          >
          <div
            class="flex-1 space-y-2 overflow-hidden overflow-y-auto scrollbar-hide divide-y divide-dashed divide-white/10"
          >
            <div
              v-for="(value, key) in clothing"
              class="w-full flex items-center justify-between pt-2 first:pt-0"
              :key="`cloth-${key}`"
            >
              <p class="">{{ labels[key] }}</p>
              <div
                class="bg-from ring-1 ring-white/10 rounded-md py-1 w-40 text-center font-semibold text-white"
              >
                {{ value.item }} <span class="text-white/30">:</span>
                {{ value.texture }}
              </div>
            </div>
          </div>
        </Container>
      </div>
    </Dialog>
    <Dialog
      :show="
        !!(showDestroy && selectedPreset && settings.permissions.Presets.Delete)
      "
      @close="toggleDestroy(false)"
      @confirm="destroy"
      title="Excluir uniforme"
      :icon="Trash"
      confirm-text="Sim"
      :loading="destroyLoading"
    >
      <div
        v-if="selectedPreset"
        class="w-full flex flex-col items-center text-center"
      >
        <p class="text-white/50">
          Você tem certeza que deseja excluir o uniforme
          <strong
            :class="[
              'font-extrabold',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
            >{{ selectedPreset.Name }}</strong
          >?
        </p>
      </div>
    </Dialog>
  </div>
</template>
