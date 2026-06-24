<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { vMaska } from "maska/vue";
import fetchNui from "@utils/fetchNui";
import imageError from "@utils/imageError";
import { useSettingsStore } from "@stores/settings";
import { theme } from "@stores/theme";
import vTooltip from "@directives/tooltip";
import PageTitle from "@components/PageTitle.vue";
import Container from "@components/Container.vue";
import ButtonNew from "@components/ButtonNew.vue";
import Loading from "@components/Loading.vue";
import Empty from "@components/Empty.vue";
import Dialog from "@components/Dialog.vue";
import Input from "@components/Input.vue";
import Dropdown from "@components/Dropdown.vue";
import ActionButton from "@components/ActionButton.vue";
import Users from "@icons/Users.vue";
import Plus from "@icons/Plus.vue";
import Search from "@icons/Search.vue";
import ChevronDown from "@icons/ChevronDown.vue";
import Service from "@icons/Service.vue";
import ArrowUp from "@icons/ArrowUp.vue";
import ArrowDown from "@icons/ArrowDown.vue";
import Close from "@icons/Close.vue";

const router = useRouter();
const settings = useSettingsStore();
const loading = ref(true);
const inviteLoading = ref(false);
const dismissLoading = ref(false);
const dismissPassport = ref(0);
const members = ref([]);
const online = ref(0);
const invitePassport = ref("");
const search = ref("");
const tags = ref([]);
const tagFilter = ref(null);
const roleFilter = ref(null);

const selectedTagFilter = computed(() =>
  tags.value.find((t) => t.Id == tagFilter.value),
);
const dismissMember = computed(() =>
  members.value.find((m) => m.Passport == dismissPassport.value),
);

const filtered = computed(() =>
  members.value.filter((member) => {
    const query = search.value.toLowerCase();
    const matchesSearch =
      !search.value ||
      member.Name.toLowerCase().includes(query) ||
      member.Passport.toString().includes(search.value);
    const matchesTag =
      !tagFilter.value ||
      member.Tags.some((t) => t.Name === selectedTagFilter.value?.Name);
    const matchesRole =
      !roleFilter.value ||
      settings.groupData.Hierarchy[member.Hierarchy - 1] === roleFilter.value;
    return matchesSearch && matchesTag && matchesRole;
  }),
);

const canDemote = (passport, hierarchy) =>
  settings.permissions.Management.Edit &&
  settings.player.Passport != passport &&
  settings.player.Level < hierarchy &&
  hierarchy < settings.groupData.Hierarchy.length;

const canDismiss = (passport, hierarchy) =>
  settings.permissions.Management.Dismiss &&
  settings.player.Passport != passport &&
  hierarchy > settings.player.Level;

const showInvite = ref(false);
const toggleInvite = (show) => {
  if (show) {
    inviteLoading.value = false;
    invitePassport.value = "";
  }
  showInvite.value = show;
};
const invite = () => {
  if (invitePassport.value) {
    inviteLoading.value = true;
    fetchNui("Invite", { Passport: parseInt(invitePassport.value) }).finally(
      () => toggleInvite(false),
    );
  }
};

const showDismiss = ref(false);
const toggleDismiss = (show, passport) => {
  if (show && passport) {
    dismissLoading.value = false;
    dismissPassport.value = passport;
  }
  showDismiss.value = show;
};
const dismiss = () => {
  dismissLoading.value = true;
  fetchNui("Dismiss", { Passport: dismissPassport.value })
    .then((result) => {
      if (!result) return;
      const i = members.value.findIndex(
        (m) => m.Passport == dismissPassport.value,
      );
      if (i > -1) members.value.splice(i, 1);
    })
    .finally(() => toggleDismiss(false));
};

const changeHierarchy = (passport, mode) => {
  fetchNui("Hierarchy", { Passport: passport, Mode: mode })
    .then((result) => {
      if (!result) return;
      const member = members.value.find((m) => m.Passport == passport);
      if (member) "Promote" == mode ? member.Hierarchy-- : member.Hierarchy++;
    })
    .finally(() => toggleDismiss(false));
};

onMounted(() => {
  if (settings.permissions.Management.View) {
    loading.value = true;
    Promise.all([
      fetchNui("Members").then((result) => {
        if (!result) return;
        const { Members, Max } = result;
        settings.group.Max = Max || settings.group.Max;
        members.value = Members;
        online.value = result.Online || 0;
      }),
      fetchNui("Tags").then((result) => {
        if (result) tags.value = result || [];
      }),
    ]).finally(() => {
      loading.value = false;
    });
  } else router.push({ name: "Announcements" });
});
</script>

<template>
  <div>
    <PageTitle
      :icon="Users"
      :title="settings.groupData.Name || settings.group?.Name || ''"
      description="Visualize a lista de membros da organização e acompanhe quem faz parte da equipe."
    >
      <template #append>
        <div class="flex items-center gap-2">
          <Container
            v-tooltip="'Membros online'"
            class="py-1.5 px-3 text-sm flex items-center gap-2"
          >
            <div class="bg-green-500 rounded-full size-2 relative">
              <div
                class="absolute top-0 left-0 size-full scale-150 bg-green-500/70 rounded-full animate-ping"
              ></div>
            </div>
            {{ online }}
          </Container>
          <Container class="py-1.5 px-3 text-sm whitespace-nowrap">
            {{ members.length
            }}<span class="text-white/50"> / {{ settings.group.Max }}</span>
          </Container>
          <ButtonNew
            v-if="settings.permissions.Management.Create"
            text="Adicionar"
            @click="toggleInvite(true)"
          />
        </div>
      </template>
    </PageTitle>
    <div class="flex-1 flex flex-col overflow-hidden">
      <Loading v-if="loading" text="Buscando membros no sistema..." />
      <Empty v-else-if="members.length <= 0" text="Nenhum membro encontrado." />
      <template v-else>
        <div class="flex items-center gap-4 mb-4">
          <div class="relative flex-1">
            <Search
              class="absolute top-1/2 right-4 -translate-y-1/2 size-4 text-white/50 pointer-events-none"
            />
            <input
              type="text"
              :class="[
                'relative z-10 w-full bg-white/[0.025] ring-1 ring-white/5 rounded-md py-2 pl-4 pr-12 transition',
                theme.grayscale ? 'focus:ring-white' : 'focus:ring-main',
              ]"
              placeholder="Pesquisar por nome ou passaporte..."
              v-model="search"
            />
          </div>
          <div
            v-if="!settings.disabledPanels.includes('Tags')"
            class="flex items-center gap-2"
          >
            <p class="text-white/50 text-sm whitespace-nowrap">Filtrar tags:</p>
            <Dropdown>
              <template #trigger="{ isOpen }">
                <Container
                  :class="[
                    'w-52 flex items-center transition py-2 px-4',
                    isOpen
                      ? theme.grayscale
                        ? '!ring-white'
                        : '!ring-main'
                      : '',
                  ]"
                >
                  <p class="flex-1 truncate">{{
                    selectedTagFilter?.Name || "Todas"
                  }}</p>
                  <ChevronDown class="text-white/50 size-4 min-w-4" />
                </Container>
              </template>
              <template #content="{ close }">
                <div
                  class="bg-from ring-1 p-2 ring-white/5 after:absolute after:top-0 after:left-0 after:w-full after:h-full after:bg-white/[0.025] after:z-0 space-y-0.5 rounded-lg mt-1 max-h-64 overflow-hidden overflow-y-auto scrollbar-hide"
                >
                  <button
                    :class="[
                      'relative z-10 w-full text-left rounded py-1.5 px-3 cursor-pointer ring-1 transition',
                      tagFilter
                        ? theme.grayscale
                          ? 'text-white/50 ring-transparent hover:bg-white/10 hover:ring-white/50 hover:text-white'
                          : 'text-white/50 ring-transparent hover:bg-main/10 hover:ring-main/50 hover:text-white'
                        : theme.grayscale
                          ? 'bg-white text-from ring-white'
                          : 'bg-main text-mainText ring-main',
                    ]"
                    @click="
                      close();
                      tagFilter = null;
                    "
                  >
                    Todas
                  </button>
                  <button
                    v-for="(tag, index) in tags"
                    :key="`tag-${index}`"
                    :class="[
                      'relative z-10 w-full text-left rounded py-1.5 px-3 cursor-pointer ring-1 truncate transition',
                      tagFilter === tag.Id
                        ? theme.grayscale
                          ? 'bg-white text-from ring-white'
                          : 'bg-main text-mainText ring-main'
                        : theme.grayscale
                          ? 'text-white/50 ring-transparent hover:bg-white/10 hover:ring-white/50 hover:text-white'
                          : 'text-white/50 ring-transparent hover:bg-main/10 hover:ring-main/50 hover:text-white',
                    ]"
                    @click="
                      close();
                      tagFilter = tag.Id;
                    "
                  >
                    {{ tag.Name }}
                  </button>
                </div>
              </template>
            </Dropdown>
          </div>
          <div class="flex items-center gap-2">
            <p class="text-white/50 text-sm whitespace-nowrap"
              >Filtrar cargos:</p
            >
            <Dropdown>
              <template #trigger="{ isOpen }">
                <Container
                  :class="[
                    'w-52 flex items-center transition py-2 px-4',
                    isOpen
                      ? theme.grayscale
                        ? '!ring-white'
                        : '!ring-main'
                      : '',
                  ]"
                >
                  <p class="flex-1 truncate">{{ roleFilter || "Todos" }}</p>
                  <ChevronDown class="text-white/50 size-4 min-w-4" />
                </Container>
              </template>
              <template #content="{ close }">
                <div
                  class="bg-from ring-1 p-2 ring-white/5 after:absolute after:top-0 after:left-0 after:w-full after:h-full after:bg-white/[0.025] after:z-0 space-y-0.5 rounded-lg mt-1 max-h-64 overflow-hidden overflow-y-auto scrollbar-hide"
                >
                  <button
                    :class="[
                      'relative z-10 w-full text-left rounded py-1.5 px-3 cursor-pointer ring-1 transition',
                      roleFilter
                        ? theme.grayscale
                          ? 'text-white/50 ring-transparent hover:bg-white/10 hover:ring-white/50 hover:text-white'
                          : 'text-white/50 ring-transparent hover:bg-main/10 hover:ring-main/50 hover:text-white'
                        : theme.grayscale
                          ? 'bg-white text-from ring-white'
                          : 'bg-main text-mainText ring-main',
                    ]"
                    @click="
                      close();
                      roleFilter = null;
                    "
                  >
                    Todos
                  </button>
                  <button
                    v-for="(role, index) in settings.groupData.Hierarchy"
                    :key="`tag-${index}`"
                    :class="[
                      'relative z-10 w-full text-left rounded py-1.5 px-3 cursor-pointer ring-1 truncate transition',
                      roleFilter === role
                        ? theme.grayscale
                          ? 'bg-white text-from ring-white'
                          : 'bg-main text-mainText ring-main'
                        : theme.grayscale
                          ? 'text-white/50 ring-transparent hover:bg-white/10 hover:ring-white/50 hover:text-white'
                          : 'text-white/50 ring-transparent hover:bg-main/10 hover:ring-main/50 hover:text-white',
                    ]"
                    @click="
                      close();
                      roleFilter = role;
                    "
                  >
                    {{ role }}
                  </button>
                </div>
              </template>
            </Dropdown>
          </div>
        </div>
        <div class="flex items-center w-full text-white/50">
          <div class="p-3 text-center w-[12%] min-w-[12%]">Passaporte</div>
          <div class="p-3 text-left flex-1">Nome</div>
          <div
            v-if="!settings.disabledPanels.includes('Tags')"
            class="p-3 text-center w-[12%] min-w-[12%]"
          >
            Tags
          </div>
          <div class="p-3 text-center w-[20%] min-w-[20%]">Cargo</div>
          <div class="p-3 text-center w-[20%] min-w-[20%]">Atividade</div>
          <div class="p-3 text-center w-[17%] min-w-[17%]">Ações</div>
        </div>
        <Empty v-if="filtered.length <= 0" text="Nenhum membro encontrado." />
        <div
          v-else
          class="flex-1 flex flex-col gap-1 overflow-hidden overflow-y-auto scrollbar-hide"
        >
          <div
            v-for="(member, index) in filtered.sort(
              (a, b) => a.Hierarchy - b.Hierarchy || a.Passport - b.Passport,
            )"
            :key="index"
            class="flex items-center w-full odd:bg-white/5 odd:rounded"
          >
            <div class="p-3 text-center w-[12%] min-w-[12%] truncate">{{
              member.Passport
            }}</div>
            <div class="p-3 text-left flex-1 truncate">{{ member.Name }}</div>
            <div
              v-if="!settings.disabledPanels.includes('Tags')"
              class="p-3 text-center w-[12%] min-w-[12%] flex items-center justify-center flex-wrap gap-1.5"
            >
              <template v-if="member.Tags.length <= 0">-</template>
              <template v-else>
                <div
                  v-for="(tag, i) in member.Tags"
                  :key="`tag-${i}`"
                  v-tooltip="tag.Name"
                >
                  <img
                    :src="tag.Image"
                    loading="lazy"
                    class="w-7 h-7 min-w-7 min-h-7 object-contain object-center"
                    @error="imageError"
                  />
                </div>
              </template>
            </div>
            <div class="p-3 text-center w-[20%] min-w-[20%] truncate">
              {{ settings.groupData.Hierarchy[member.Hierarchy - 1] }}
            </div>
            <div
              class="p-3 text-center w-[20%] min-w-[20%] truncate text-white/75"
            >
              {{ member.Status }}
            </div>
            <div
              class="p-3 text-center w-[17%] min-w-[17%] truncate flex items-center justify-center gap-1.5"
            >
              <ActionButton
                class="cursor-default"
                :tooltip="member.Service ? 'Em serviço' : 'Fora de serviço'"
                :type="member.Service ? 'edit' : 'destroy'"
                :icon="Service"
              />
              <ActionButton
                tooltip="Promover"
                type="edit"
                :icon="ArrowUp"
                @click="changeHierarchy(member.Passport, 'Promote')"
                :disabled="
                  !(
                    settings.permissions.Management.Edit &&
                    settings.player.Passport != member.Passport &&
                    member.Hierarchy > settings.player.Level + 1
                  )
                "
              />
              <ActionButton
                tooltip="Rebaixar"
                type="show"
                :icon="ArrowDown"
                @click="changeHierarchy(member.Passport, 'Demote')"
                :disabled="!canDemote(member.Passport, member.Hierarchy)"
              />
              <ActionButton
                tooltip="Demitir"
                type="destroy"
                :icon="Close"
                @click="toggleDismiss(true, member.Passport)"
                :disabled="!canDismiss(member.Passport, member.Hierarchy)"
              />
            </div>
          </div>
        </div>
      </template>
    </div>
    <Dialog
      :show="showInvite && settings.permissions.Management.Create"
      title="Adicionar membro"
      :icon="Plus"
      @close="toggleInvite(false)"
      confirmText="Adicionar"
      @confirm="invite"
      :loading="inviteLoading"
    >
      <Input
        label="Passaporte"
        placeholder="Digite o passaporte"
        v-model="invitePassport"
        :disabled="inviteLoading"
        v-maska="'########'"
      />
    </Dialog>
    <Dialog
      :show="!(!showDismiss || !dismissMember)"
      @close="toggleDismiss(false)"
      @confirm="dismiss"
      title="Demitir membro"
      :icon="Close"
      confirm-text="Sim"
      :loading="dismissLoading"
    >
      <div class="w-full flex flex-col items-center text-center">
        <p class="text-white/50">
          Você tem certeza que deseja demitir
          <strong
            :class="[
              'font-extrabold',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
            >{{ dismissMember.Name }}</strong
          >?
        </p>
      </div>
    </Dialog>
  </div>
</template>
