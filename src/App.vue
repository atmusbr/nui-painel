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
import Grid from "@icons/Grid.vue";
import Scribble from "@icons/Scribble.vue";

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
      "Home",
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
  else router.push({ name: "Home" });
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
  <div class="relative flex size-full items-center justify-center">
    <Transition name="fade">
      <div v-if="settings.display" class="absolute z-0 top-0 left-0 size-full bg-default pointer-events-none">
        <div class="opacity-50">
          <Scribble :class="[
            'absolute -top-[25rem] -left-[17.5rem] w-[50rem] h-[50rem] opacity-5',
            theme.grayscale ? 'text-white' : 'text-main',
          ]" />
          <div :class="[
            'absolute -top-[34.5rem] -left-[30rem] w-[60rem] h-[60rem] opacity-40',
            theme.grayscale
              ? 'bg-shadow-circle-grayscale'
              : 'bg-shadow-circle',
          ]" />
          <Scribble :class="[
            'absolute -top-[29.5rem] -left-[25rem] w-[50rem] h-[50rem]',
            theme.grayscale ? 'text-white opacity-50' : 'text-main',
          ]" />
          <div :class="[
            'absolute -top-[17.5rem] -left-[15.5rem] w-[60rem] h-[60rem] opacity-20',
            theme.grayscale
              ? 'bg-shadow-circle-grayscale'
              : 'bg-shadow-circle',
          ]" />
          <Scribble :class="[
            'absolute -bottom-[14.5rem] -right-[12rem] w-[50rem] h-[50rem] opacity-5',
            theme.grayscale ? 'text-white' : 'text-main',
          ]" />
          <div :class="[
            'absolute -bottom-[15rem] -right-[8.25rem] w-[46rem] h-[45rem] opacity-40',
            theme.grayscale
              ? 'bg-shadow-circle-grayscale'
              : 'bg-shadow-circle',
          ]" />
          <Scribble :class="[
            'absolute -bottom-[12.5rem] -right-[5.75rem] w-[36rem] h-[35rem]',
            theme.grayscale ? 'text-white opacity-50' : 'text-main',
          ]" />
          <div :class="[
            'absolute -bottom-[20.5rem] -right-[17.5rem] w-[60rem] h-[60rem] opacity-20',
            theme.grayscale
              ? 'bg-shadow-circle-grayscale'
              : 'bg-shadow-circle',
          ]" />
        </div>
      </div>
    </Transition>

    <Transition name="zoom">
      <div v-if="settings.display"
        class="relative z-10 flex h-[51rem] w-[87rem] items-stretch gap-10 rounded-2xl bg-from/90 p-10 ring-1 ring-white/10">
        <aside class="relative z-10 flex w-64 min-w-64 flex-col gap-4">
          <div class="flex items-center gap-4 px-1">
            <div
              :class="['flex size-11 min-w-11 items-center justify-center rounded-lg ring-1', theme.grayscale ? 'bg-white/10 text-white ring-white/20' : 'bg-main/15 text-main ring-main/30']">
              <Users class="size-5" />
            </div>
            <div class="min-w-0">
              <p class="truncate text-lg font-bold text-white">{{ settings.group.Name || 'PAINEL' }}</p>
              <p class="truncate text-xs font-semibold uppercase text-white/35">GESTÃO DE ORGANIZAÇÕES</p>
            </div>
          </div>
          <nav class="flex-1 space-y-1.5 overflow-y-auto scrollbar-hide">
            <p class="px-3 pt-2 text-[0.65rem] font-bold uppercase tracking-widest text-white/30">Visão geral</p>
            <MenuLink show-label :icon="Grid" title="Página Inicial" name="Home" />
            <MenuLink show-label :icon="Announcements" title="Avisos" name="Announcements" />
            <MenuLink v-if="settings.permissions.Management.View" show-label :icon="Users" title="Membros"
              name="Members" />
            <MenuLink
              v-if="(settings.permissions.Goals.MyGoals || settings.permissions.Goals.All) && !settings.disabledPanels.includes('Goals')"
              show-label :icon="Goals" title="Metas" name="Goals" />
            <MenuLink v-if="settings.permissions.Bank.View && !settings.disabledPanels.includes('Bank')" show-label
              :icon="Money" title="Banco" name="Bank" />
            <MenuLink v-if="settings.permissions.Tags.View && !settings.disabledPanels.includes('Tags')" show-label
              :icon="Tag" title="Tags" name="Tags" />
            <p class="px-3 pt-4 text-[0.65rem] font-bold uppercase tracking-widest text-white/30">Organização</p>
            <MenuLink v-if="settings.permissions.Presets.View && !settings.disabledPanels.includes('Presets')"
              show-label :icon="Uniform" title="Uniformes" name="Presets" />
            <MenuLink show-label :icon="Ranking" title="Ranking" name="Ranking" />
            <MenuLink v-if="settings.permissions.Perks && !settings.disabledPanels.includes('Perks')" show-label
              :icon="Star" title="Vantagens" name="Perks" />
            <MenuLink v-if="settings.permissions.Webhooks.View && !settings.disabledPanels.includes('Webhooks')"
              show-label :icon="Chest" title="Registros do Baú" name="Webhooks" />
            <MenuLink v-if="settings.player.Level === 1" show-label :icon="Permissions" title="Permissões"
              name="Permissions" />
          </nav>
          <div class="flex items-center gap-3 border-t border-white/10 pt-4">
            <div class="size-11 shrink-0"><img :src="settings.player.Avatar ?? './images/user.svg'"
                class="size-full rounded-full object-contain" @error="avatarError" /></div>
            <div class="min-w-0 flex-1 overflow-hidden">
              <p class="truncate text-xs text-white/45">Olá, seja bem-vindo(a)</p>
              <p class="truncate text-sm font-semibold text-white">{{ settings.player.Name }}</p>
            </div>
            <MenuLink as="button" :icon="Logout" title="Sair" :onClick="settings.close" />
          </div>
        </aside>
        <main class="relative z-10 min-w-0 flex-1 overflow-hidden">
          <router-view v-slot="{ Component }">
            <Transition name="fade">
              <component :is="Component"
                class="absolute inset-0 flex h-full w-full flex-col items-stretch gap-10 overflow-y-auto p-0 scrollbar-hide" />
            </Transition>
          </router-view>
        </main>
      </div>
    </Transition>
    <Toasts />
  </div>
</template>
