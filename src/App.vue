<script setup>
import { onMounted } from "vue";
import { useRouter } from "vue-router";
import fetchNui from "@utils/fetchNui";
import registerTheme from "@utils/registerTheme";
import { useSettingsStore } from "@stores/settings";
import { theme } from "@stores/theme";
import { notify } from "@stores/notifications";
import { useNuiEvent } from "@composables/useNuiEvent";
import { useKeyboard } from "@composables/useKeyboard";
import MenuLink from "@components/MenuLink.vue";
import Toasts from "@components/Toasts.vue";
import Announcements from "@icons/Announcements.vue";
import Users from "@icons/Users.vue";
import Goals from "@icons/Goals.vue";
import Money from "@icons/Money.vue";
import Tag from "@icons/Tag.vue";
import Uniform from "@icons/Uniform.vue";
import Ranking from "@icons/Ranking.vue";
import Star from "@icons/Star.vue";
import Chest from "@icons/Chest.vue";
import Permissions from "@icons/Permissions.vue";
import Logout from "@icons/Logout.vue";

const router = useRouter();
const settings = useSettingsStore();

const avatarError = (e) => {
  e.target.src = "./images/user.svg";
};

useNuiEvent("Open", (data) => {
  const { Group, Disabled, Player, Permissions: perms, Page } = data;
  if (
    Page &&
    [
      "Announcements",
      "Members",
      "Goals",
      "Bank",
      "Tags",
      "Presets",
      "Ranking",
      "Perks",
      "Permissions",
      "Webhooks",
    ].includes(Page)
  )
    router.push({ name: Page });
  else router.push({ name: "Announcements" });
  settings.group.Max = 0;
  settings.group.Name = Group;
  settings.player.Name = Player.Name;
  settings.player.Level = Player.Level;
  settings.player.Passport = Player.Passport;
  settings.disabledPanels = Disabled;
  settings.permissions = perms;
  settings.display = true;
  fetchNui("Avatar", undefined, "mugshot").then((result) => {
    if (result) settings.player.Avatar = result;
  });
});

useNuiEvent("Notify", (data) => {
  const { Title, Message, Type } = data;
  notify({ type: Type, title: Title, text: Message });
});

useNuiEvent("Close", () => {
  settings.display = false;
});

useKeyboard("Escape", () => {
  if (settings.display) settings.close();
});

onMounted(() => {
  registerTheme({
    main: {
      rgb: true,
      fromTo: true,
      hover: true,
      grayscaleCheck: true,
      default: "#7826ff",
    },
    mainText: { rgb: true, default: "#ffffff" },
    currency: { variable: "currency", default: "$" },
    groups: { variable: "groups", default: {} },
    items: { variable: "items", default: {} },
  });
  fetchNui("Config").then((result) => {
    if (result) settings.goalsItems = result.GoalsItems;
  });
});
</script>

<template>
  <div class="size-full flex items-center justify-center">
    <Transition name="zoom">
      <div v-if="settings.display" class="relative w-[80rem] h-[52rem]">
        <div
          :class="[
            'rounded-[2.25rem] bg-neutral-950 size-full p-7',
            theme.grayscale ? 'shadow-tablet-grayscale' : 'shadow-tablet',
          ]"
        >
          <div
            class="relative rounded-xl ring-2 ring-white/5 size-full flex flex-col overflow-hidden bg-from"
          >
            <div
              class="absolute z-0 top-0 left-0 size-full pointer-events-none opacity-50"
            >
              <div
                :class="[
                  'absolute -top-[34.5rem] -left-[30rem] w-[60rem] h-[60rem] opacity-40',
                  theme.grayscale
                    ? 'bg-shadow-circle-grayscale'
                    : 'bg-shadow-circle',
                ]"
              ></div>
              <div
                :class="[
                  'absolute -top-[17.5rem] -left-[15.5rem] w-[60rem] h-[60rem] opacity-20',
                  theme.grayscale
                    ? 'bg-shadow-circle-grayscale'
                    : 'bg-shadow-circle',
                ]"
              ></div>
              <div
                :class="[
                  'absolute -bottom-[15rem] -right-[8.25rem] w-[46rem] h-[45rem] opacity-40',
                  theme.grayscale
                    ? 'bg-shadow-circle-grayscale'
                    : 'bg-shadow-circle',
                ]"
              ></div>
              <div
                :class="[
                  'absolute -bottom-[20.5rem] -right-[17.5rem] w-[60rem] h-[60rem] opacity-20',
                  theme.grayscale
                    ? 'bg-shadow-circle-grayscale'
                    : 'bg-shadow-circle',
                ]"
              ></div>
            </div>
            <div class="flex-1 relative overflow-hidden">
              <router-view v-slot="{ Component }">
                <Transition name="fade">
                  <component
                    :is="Component"
                    class="p-10 absolute top-0 left-0 w-full h-full flex flex-col items-stretch gap-10"
                  />
                </Transition>
              </router-view>
            </div>
            <div
              :class="[
                'h-20 min-h-20 max-h-20 flex items-center gap-4 justify-between px-8 border-t',
                theme.grayscale ? 'border-white/50' : 'border-main/50',
              ]"
            >
              <div class="flex items-center gap-4 overflow-hidden">
                <div class="w-12 h-12">
                  <img
                    :src="settings.player.Avatar ?? './images/user.svg'"
                    class="w-full h-full rounded-full object-contain object-center"
                    @error="avatarError"
                  />
                </div>
                <div class="flex flex-col overflow-hidden">
                  <p class="text-sm text-white/50">Olá, seja bem-vindo(a)</p>
                  <p class="font-semibold truncate">{{
                    settings.player.Name
                  }}</p>
                </div>
              </div>
              <div class="flex items-center gap-1">
                <MenuLink
                  :icon="Announcements"
                  title="Avisos"
                  name="Announcements"
                />
                <MenuLink
                  v-if="settings.permissions.Management.View"
                  :icon="Users"
                  title="Membros"
                  name="Members"
                />
                <MenuLink
                  v-if="
                    (settings.permissions.Goals.MyGoals ||
                      settings.permissions.Goals.All) &&
                    !settings.disabledPanels.includes('Goals')
                  "
                  :icon="Goals"
                  title="Metas"
                  name="Goals"
                />
                <MenuLink
                  v-if="
                    settings.permissions.Bank.View &&
                    !settings.disabledPanels.includes('Bank')
                  "
                  :icon="Money"
                  title="Banco"
                  name="Bank"
                />
                <MenuLink
                  v-if="
                    settings.permissions.Tags.View &&
                    !settings.disabledPanels.includes('Tags')
                  "
                  :icon="Tag"
                  title="Tags"
                  name="Tags"
                />
                <MenuLink
                  v-if="
                    settings.permissions.Presets.View &&
                    !settings.disabledPanels.includes('Presets')
                  "
                  :icon="Uniform"
                  title="Uniformes"
                  name="Presets"
                />
                <MenuLink :icon="Ranking" title="Ranking" name="Ranking" />
                <MenuLink
                  v-if="
                    settings.permissions.Perks &&
                    !settings.disabledPanels.includes('Perks')
                  "
                  :icon="Star"
                  title="Vantagens"
                  name="Perks"
                />
                <MenuLink
                  v-if="
                    settings.permissions.Webhooks.View &&
                    !settings.disabledPanels.includes('Webhooks')
                  "
                  :icon="Chest"
                  title="Registros do Baú"
                  name="Webhooks"
                />
                <MenuLink
                  v-if="settings.player.Level === 1"
                  :icon="Permissions"
                  title="Permissões"
                  name="Permissions"
                />
                <MenuLink
                  as="button"
                  :icon="Logout"
                  title="Sair"
                  :onClick="settings.close"
                />
              </div>
            </div>
            <Toasts />
          </div>
          <div
            class="before:absolute before: before:top-1/2 before:left-4 before:rounded-full before:w-1.5 before:h-1.5 before:-ml-[0.1875rem] before:bg-sensors before:shadow-sensors2 after:absolute after:top-1/2 after:left-3 after:-mt-10 after:bg-white/5 after:rounded-full after:w-2.5 after:h-2.5 after:shadow-sensors"
          ></div>
          <div
            class="before:absolute before:top-12 before:-left-0.5 before:w-0.5 before:h-8 before:bg-black/50 after:absolute after:-top-0.5 after:left-16 after:w-9 after:h-0.5 after:bg-black/50 after:shadow-btn"
          ></div>
        </div>
      </div>
    </Transition>
  </div>
</template>
