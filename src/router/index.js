import { createRouter, createWebHashHistory } from "vue-router";

import Announcements from "@views/Announcements.vue";
import Members from "@views/Members.vue";
import Goals from "@views/Goals.vue";
import Bank from "@views/Bank.vue";
import Tags from "@views/Tags.vue";
import TagsCreate from "@views/TagsCreate.vue";
import TagsEdit from "@views/TagsEdit.vue";
import TagsAssign from "@views/TagsAssign.vue";
import Presets from "@views/Presets.vue";
import Ranking from "@views/Ranking.vue";
import Perks from "@views/Perks.vue";
import Permissions from "@views/Permissions.vue";
import Webhooks from "@views/Webhooks.vue";
import Home from "@views/Home.vue";

const routes = [
  { path: "/", name: "Home", component: Home },
  { path: "/Announcements", name: "Announcements", component: Announcements },
  { path: "/Members", name: "Members", component: Members },
  { path: "/Goals", name: "Goals", component: Goals },
  { path: "/Bank", name: "Bank", component: Bank },
  { path: "/Tags", name: "Tags", component: Tags },
  { path: "/TagsCreate", name: "TagsCreate", component: TagsCreate },
  { path: "/TagsEdit/:id", name: "TagsEdit", component: TagsEdit },
  { path: "/TagsAssign/:id", name: "TagsAssign", component: TagsAssign },
  { path: "/Presets", name: "Presets", component: Presets },
  { path: "/Ranking", name: "Ranking", component: Ranking },
  { path: "/Perks", name: "Perks", component: Perks },
  { path: "/Permissions", name: "Permissions", component: Permissions },
  { path: "/Webhooks", name: "Webhooks", component: Webhooks },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
});

export default router;
