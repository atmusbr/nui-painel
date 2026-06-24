<script setup>
import { ref, markRaw, watch, onMounted } from "vue";
import { useRouter } from "vue-router";
import fetchNui from "@utils/fetchNui";
import { useSettingsStore } from "@stores/settings";
import PageTitle from "@components/PageTitle.vue";
import Container from "@components/Container.vue";
import Loading from "@components/Loading.vue";
import Empty from "@components/Empty.vue";
import Select from "@components/Select.vue";
import Button from "@components/Button.vue";
import Spinner from "@icons/Spinner.vue";
import Permissions from "@icons/Permissions.vue";
import Announcements from "@icons/Announcements.vue";
import Users from "@icons/Users.vue";
import Goals from "@icons/Goals.vue";
import Money from "@icons/Money.vue";
import Tag from "@icons/Tag.vue";
import Uniform from "@icons/Uniform.vue";
import Star from "@icons/Star.vue";
import Chest from "@icons/Chest.vue";

const router = useRouter();
const settings = useSettingsStore();
const selectedRole = ref("");
const loading = ref(true);
const saveLoading = ref(false);
const permissionsData = ref({});

const categories = ref([
  {
    label: "Avisos",
    icon: markRaw(Announcements),
    items: [
      {
        name: "Announcements.Create",
        label: "Criar avisos",
        description: "Permite criar novos avisos",
        enabled: false,
      },
      {
        name: "Announcements.Edit",
        label: "Editar avisos",
        description: "Permite editar avisos existentes",
        enabled: false,
      },
      {
        name: "Announcements.Delete",
        label: "Excluir avisos",
        description: "Permite excluir avisos",
        enabled: false,
      },
    ],
  },
  {
    label: "Membros",
    icon: markRaw(Users),
    items: [
      {
        name: "Management.View",
        label: "Ver membros",
        description: "Permite ver a lista de membros",
        enabled: false,
      },
      {
        name: "Management.Create",
        label: "Adicionar membros",
        description: "Permite adicionar novos membros",
        enabled: false,
      },
      {
        name: "Management.Edit",
        label: "Trocar membro de cargo",
        description: "Permite trocar o cargo de um membro",
        enabled: false,
      },
      {
        name: "Management.Dismiss",
        label: "Demitir membros",
        description: "Permite demitir membros",
        enabled: false,
      },
    ],
  },
]);

settings.disabledPanels.includes("Goals") ||
  categories.value.push({
    label: "Metas",
    icon: markRaw(Goals),
    items: [
      {
        name: "Goals.MyGoals",
        label: "Ver minhas metas",
        description: "Permite ver as metas próprias metas",
        enabled: false,
      },
      {
        name: "Goals.All",
        label: "Ver metas de todos",
        description: "Permite ver as metas de todos os membros",
        enabled: false,
      },
      {
        name: "Goals.Edit",
        label: "Gerenciar metas",
        description: "Permite gerenciar as metas existentes",
        enabled: false,
      },
    ],
  });
settings.disabledPanels.includes("Bank") ||
  categories.value.push({
    label: "Banco",
    icon: markRaw(Money),
    items: [
      {
        name: "Bank.View",
        label: "Ver saldo",
        description: "Permite ver o saldo atual",
        enabled: false,
      },
      {
        name: "Bank.Deposit",
        label: "Adicionar fundos",
        description: "Permite adicionar fundos",
        enabled: false,
      },
      {
        name: "Bank.Withdraw",
        label: "Retirar fundos",
        description: "Permite retirar fundos",
        enabled: false,
      },
      {
        name: "Bank.Transfer",
        label: "Transferir fundos",
        description: "Permite transferir fundos para outras pessoas",
        enabled: false,
      },
    ],
  });
settings.disabledPanels.includes("Tags") ||
  categories.value.push({
    label: "Tags",
    icon: markRaw(Tag),
    items: [
      {
        name: "Tags.View",
        label: "Ver tags",
        description: "Permite ver a lista de tags",
        enabled: false,
      },
      {
        name: "Tags.Create",
        label: "Adicionar tags",
        description: "Permite adicionar novas tags",
        enabled: false,
      },
      {
        name: "Tags.Assign",
        label: "Atribuir/Remover tags",
        description: "Permite atribuir/remover tags a membros",
        enabled: false,
      },
      {
        name: "Tags.Edit",
        label: "Editar tags",
        description: "Permite editar tags existentes",
        enabled: false,
      },
      {
        name: "Tags.Delete",
        label: "Excluir tags",
        description: "Permite excluir tags",
        enabled: false,
      },
    ],
  });
settings.disabledPanels.includes("Presets") ||
  categories.value.push({
    label: "Uniformes",
    icon: markRaw(Uniform),
    items: [
      {
        name: "Presets.View",
        label: "Ver uniformes",
        description: "Permite ver a lista de uniformes",
        enabled: false,
      },
      {
        name: "Presets.Create",
        label: "Adicionar uniformes",
        description: "Permite adicionar novos uniformes",
        enabled: false,
      },
      {
        name: "Presets.Delete",
        label: "Excluir uniformes",
        description: "Permite excluir uniformes",
        enabled: false,
      },
    ],
  });
settings.disabledPanels.includes("Perks") ||
  categories.value.push({
    label: "Vantagens",
    icon: markRaw(Star),
    items: [
      {
        name: "Perks",
        label: "Adquirir vantagens",
        description: "Permite adquirir vantagens do grupo",
        enabled: false,
      },
    ],
  });
settings.disabledPanels.includes("Webhooks") ||
  categories.value.push({
    label: "Registros do Baú",
    icon: markRaw(Chest),
    items: [
      {
        name: "Webhooks.View",
        label: "Ver registros",
        description: "Permite ver os registros do baú",
        enabled: false,
      },
      {
        name: "Webhooks.Edit",
        label: "Editar webhooks",
        description: "Permite editar os links dos registros",
        enabled: false,
      },
    ],
  });

watch(selectedRole, (role) => {
  if (role)
    categories.value.forEach((category) => {
      category.items.forEach((item) => {
        if (permissionsData.value[role]) {
          const path = item.name.split(".");
          const data = permissionsData.value[role];
          if (path.length === 1) {
            const key = path[0];
            item.enabled = (key && key in data && data[key]) || false;
          } else if (path.length === 2) {
            const [group, key] = path;
            if (!group || !key) return void (item.enabled = false);
            const sub = data[group];
            item.enabled =
              (sub && typeof sub === "object" && key in sub && sub[key]) ||
              false;
          } else item.enabled = false;
        } else item.enabled = false;
      });
    });
});

const toggle = (categoryIndex, itemIndex) => {
  if (
    categories.value[categoryIndex] &&
    categories.value[categoryIndex].items[itemIndex]
  ) {
    const enabled = !categories.value[categoryIndex].items[itemIndex].enabled;
    categories.value[categoryIndex].items[itemIndex].enabled = enabled;
    const path =
      categories.value[categoryIndex].items[itemIndex].name.split(".");
    const data = permissionsData.value[selectedRole.value];
    if (data)
      if (path.length === 1) {
        const key = path[0];
        if (key) data[key] = enabled;
      } else if (path.length === 2) {
        const [group, key] = path;
        if (group && key) {
          const sub = data[group];
          if (sub && typeof sub === "object") sub[key] = enabled;
        }
      }
  }
};

const save = () => {
  saveLoading.value = true;
  const result = {};
  if (settings.groupData && settings.groupData.Hierarchy)
    settings.groupData.Hierarchy.forEach((label, index) => {
      const role = (index + 1).toString();
      permissionsData.value[role]
        ? (result[role] = permissionsData.value[role])
        : (result[role] = {
            Announcements: { Create: false, Edit: false, Delete: false },
            Management: {
              View: false,
              Create: false,
              Edit: false,
              Dismiss: false,
            },
            Goals: { MyGoals: false, All: false, Edit: false },
            Bank: {
              View: false,
              Deposit: false,
              Withdraw: false,
              Transfer: false,
            },
            Tags: {
              View: false,
              Create: false,
              Assign: false,
              Edit: false,
              Delete: false,
            },
            Presets: { View: false, Create: false, Delete: false },
            Webhooks: { View: false, Edit: false },
            Perks: false,
          });
    });
  fetchNui("SavePermissions", { Permissions: result }).finally(
    () => (saveLoading.value = false),
  );
};

onMounted(() => {
  if (settings.player.Level === 1) {
    loading.value = true;
    fetchNui("Permissions")
      .then((result) => {
        if (result) permissionsData.value = result;
      })
      .finally(() => (loading.value = false));
  } else router.push({ name: "Announcements" });
});
</script>

<template>
  <div>
    <PageTitle
      :icon="Permissions"
      title="Permissões"
      description="Gerencie as permissões dos membros da organização, o que cada um pode ou não fazer."
    />
    <Loading v-if="loading" text="Buscando permissões no sistema..." />
    <template v-else>
      <Select
        label="Cargo"
        :options="settings.hierarchyOptions.slice(1)"
        :sort="() => 1"
        hide-search
        v-model="selectedRole"
      />
      <template v-if="selectedRole">
        <div
          class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide space-y-4"
        >
          <Container
            v-for="(category, categoryIndex) in categories"
            class="p-4"
            :key="`category-${categoryIndex}`"
          >
            <div
              class="font-light flex items-center gap-2 mb-4 pb-4 border-b border-white/10"
            >
              <component :is="category.icon" class="size-5 min-w-5 text-main" />
              <p class="font-medium">{{ category.label }}</p>
            </div>
            <div class="grid grid-cols-4 auto-rows-min gap-4">
              <Container
                v-for="(item, itemIndex) in category.items"
                class="p-4 flex items-center justify-between gap-4"
                :key="itemIndex"
              >
                <div class="font-light">
                  <p class="text-sm">{{ item.label }}</p>
                  <p class="text-xs text-white/50">{{ item.description }}</p>
                </div>
                <label
                  class="relative inline-block w-11 h-6 min-w-11 cursor-pointer"
                  @click="toggle(categoryIndex, itemIndex)"
                >
                  <span
                    :class="[
                      'absolute inset-0 transition-colors duration-200 ease-in-out rounded-full',
                      item.enabled ? 'bg-main' : 'bg-white/20',
                    ]"
                  ></span>
                  <span
                    :class="[
                      'absolute top-1/2 start-0.5 -translate-y-1/2 size-5 rounded-full shadow-xs transition duration-200 ease-in-out',
                      item.enabled ? 'translate-x-full bg-mainText' : 'bg-main',
                    ]"
                  ></span>
                </label>
              </Container>
            </div>
          </Container>
        </div>
        <Button @click="save" :disabled="saveLoading">
          <p>Salvar alterações</p>
          <Spinner v-if="saveLoading" class="size-5 min-w-5" />
        </Button>
      </template>
      <Empty
        v-else
        text="Selecione um cargo acima para editar as permissões."
      />
    </template>
  </div>
</template>
