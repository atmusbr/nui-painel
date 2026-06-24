<script setup>
import { ref, computed, onMounted } from "vue";
import fetchNui from "@utils/fetchNui";
import imageError from "@utils/imageError";
import { useSettingsStore } from "@stores/settings";
import vTooltip from "@directives/tooltip";
import PageTitle from "@components/PageTitle.vue";
import Loading from "@components/Loading.vue";
import Empty from "@components/Empty.vue";
import Ranking from "@icons/Ranking.vue";
import Trophy from "@icons/Trophy.vue";

const settings = useSettingsStore();
const loading = ref(true);
const members = ref([]);
const sortedMembers = computed(() =>
  [...members.value].sort((a, b) =>
    typeof a.Hours === "number" && typeof b.Hours === "number"
      ? b.Hours - a.Hours
      : 0,
  ),
);

function formatHours(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

onMounted(() => {
  loading.value = true;
  fetchNui("Members", { Ranking: true })
    .then((result) => {
      if (!result) return;
      const { Members } = result;
      members.value = Members;
    })
    .finally(() => (loading.value = false));
});
</script>

<template>
  <div>
    <PageTitle
      :icon="Ranking"
      title="Ranking"
      description="Consulte o ranking dos membros mais ativos na organização, baseado no tempo online registrado."
    />
    <div class="flex-1 flex flex-col overflow-hidden">
      <Loading v-if="loading" text="Buscando ranking no sistema..." />
      <Empty
        v-else-if="members.length <= 0"
        text="Não há dados suficientes para exibir um ranking."
      />
      <template v-else>
        <div class="flex items-center w-full text-white/50">
          <div class="p-3 text-center w-[7.5%] min-w-[7.5%]">Posição</div>
          <div class="p-3 text-center w-[12.5%] min-w-[12.5%]">Passaporte</div>
          <div class="p-3 text-left flex-1">Nome</div>
          <div
            v-if="!settings.disabledPanels.includes('Tags')"
            class="p-3 text-center w-[12%] min-w-[12%]"
          >
            Tags
          </div>
          <div class="p-3 text-center w-[20%] min-w-[20%]">Cargo</div>
          <div class="p-3 text-center w-[20%] min-w-[20%]">Tempo</div>
        </div>
        <div
          class="flex-1 flex flex-col gap-1 overflow-hidden overflow-y-auto scrollbar-hide"
        >
          <div
            v-for="(member, index) in sortedMembers"
            :key="index"
            :class="[
              'flex items-center w-full',
              [
                index < 3
                  ? 'rounded ' +
                    (0 == index
                      ? 'bg-[#edb81b]/30'
                      : 1 == index
                        ? 'bg-[#cccccc]/30'
                        : 'bg-[#a9451b]/30')
                  : 'odd:bg-white/5 odd:rounded',
              ],
            ]"
          >
            <div
              :class="[
                'p-3 text-center w-[7.5%] min-w-[7.5%] truncate',
                index < 3
                  ? 'flex items-center justify-center ' +
                    (0 == index
                      ? 'text-[#edb81b]'
                      : 1 == index
                        ? 'text-[#cccccc]'
                        : 'text-[#a9451b]')
                  : '',
              ]"
            >
              <Trophy v-if="index < 3" class="size-6" />
              <p v-else>{{ index + 1 }}</p>
            </div>
            <div class="p-3 text-center w-[12.5%] min-w-[12.5%] truncate">{{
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
            <div class="p-3 text-center w-[20%] min-w-[20%] truncate">
              {{ formatHours(member.Hours || 0) }}
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>
