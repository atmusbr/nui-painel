import { defineStore } from "pinia";
import { ref, computed } from "vue";
import fetchNui from "@utils/fetchNui";
import { theme } from "@stores/theme";

/**
 * Substitui `{{Chave}}` em `template` pelos valores de `data`. Quando `single`
 * é verdadeiro e o resultado é puramente numérico, retorna o número.
 */
function formatString(items, valueTemplate, labelTemplate, asArray = false) {
  const apply = (template, data, numeric = false) => {
    const result = template.replace(/{{(.*?)}}/g, (_, key) => {
      const value = data[key.trim()];
      return value != null ? String(value) : "";
    });
    const isNumeric = /^\d+$/.test(result);
    const parsed = isNumeric ? parseInt(result, 10) : result;
    return numeric && isNumeric ? parsed : result;
  };

  if (asArray) {
    const list = [];
    for (const item of items)
      list.push({
        Value: apply(valueTemplate, item, true),
        Label: apply(labelTemplate, item),
      });
    return list;
  }

  if (items.length === 0) return { Value: "", Label: "" };
  const first = items[0];
  return first
    ? {
        Value: apply(valueTemplate, first, true),
        Label: apply(labelTemplate, first),
      }
    : { Value: "", Label: "" };
}

export const useSettingsStore = defineStore("settings", () => {
  const display = ref(false);
  const disabledPanels = ref([]);
  const group = ref({ Max: 0, Name: "" });
  const player = ref({ Name: "", Level: 0, Avatar: "", Passport: 0 });
  const permissions = ref({
    Announcements: { Create: false, Edit: false, Delete: false },
    Management: { View: false, Create: false, Edit: false, Dismiss: false },
    Goals: { MyGoals: false, All: false, Edit: false },
    Bank: { View: false, Deposit: false, Withdraw: false, Transfer: false },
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
  const goalsItems = ref([]);

  const groupData = computed(() => {
    const groups = theme.value.groups;
    return groups?.[group.value.Name];
  });

  const hierarchyOptions = computed(() =>
    groupData.value
      ? groupData.value.Hierarchy.map((label, index) => ({
          Label: label,
          Value: (index + 1).toString(),
        }))
      : [],
  );

  return {
    display,
    disabledPanels,
    group,
    player,
    permissions,
    goalsItems,
    groupData,
    hierarchyOptions,
    searchUser: async function (search) {
      let value = search;
      if (typeof value === "number");
      else {
        value = value.trim();
        if (value.length === 0) value = "";
        if (value.replace(/\D/g, "").length === value.length) {
          const parsed = parseFloat(value.trim().replace(/\D/g, ""));
          value = isNaN(parsed) ? 0 : parsed;
        }
      }
      return await fetchNui("SearchUser", { Search: value }).then((result) =>
        result
          ? formatString(
              result,
              "{{Passport}}",
              "#{{Passport}} - {{Name}}",
              true,
            )
          : [],
      );
    },
    close: () => {
      fetchNui("Close");
      display.value = false;
    },
  };
});
