<script setup>
import { watch } from "vue";
import { useEditor, EditorContent } from "@tiptap/vue-3";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import { TextSelection } from "@tiptap/pm/state";
import { theme } from "@stores/theme";
import EditorButton from "./EditorButton.vue";
import Bold from "@icons/Bold.vue";
import Italic from "@icons/Italic.vue";
import Underline from "@icons/Underline.vue";

const props = defineProps({
  modelValue: {},
  max: { default: 1000 },
  placeholder: {},
  label: {},
  disabled: { type: Boolean, default: false },
});
const emit = defineEmits(["update:modelValue"]);

const editor = useEditor({
  content: props.modelValue,
  editable: !props.disabled,
  editorProps: {
    attributes: {
      class:
        "h-32 overflow-hidden overflow-y-auto scrollbar-hide prose prose-sm max-w-none focus:outline-none",
    },
    handleKeyDown(view, event) {
      const { state, dispatch } = view;
      const { selection, schema } = state;
      const hasSelection = selection.from !== selection.to;
      if (event.key === "Enter" && hasSelection) {
        event.preventDefault();
        let tr = state.tr.deleteSelection();
        const paragraph = schema.nodes.paragraph;
        if (paragraph) {
          const node = paragraph.create();
          tr = tr.insert(tr.selection.from, node);
          const pos = tr.selection.from + 1;
          tr = tr.setSelection(TextSelection.create(tr.doc, pos));
          dispatch(tr);
        }
        return true;
      }
      return false;
    },
  },
  extensions: [
    StarterKit,
    Placeholder.configure({
      placeholder: props.placeholder || "Digite aqui...",
      emptyEditorClass: "is-editor-empty",
      emptyNodeClass: "is-empty",
    }),
    CharacterCount.configure({ limit: props.max }),
  ],
  onUpdate: () => {
    if (editor.value) emit("update:modelValue", editor.value.getHTML());
  },
});

watch(
  () => props.modelValue,
  (value) => {
    if (!editor.value) return;
    if (editor.value.getHTML() !== value)
      editor.value.commands.setContent(value, { emitUpdate: false });
  },
);
</script>

<template>
  <div
    :class="[
      'bg-white/[0.025] ring-1 rounded-md relative pb-4 pt-1 transition',
      editor?.isFocused
        ? theme.grayscale
          ? '!ring-white'
          : '!ring-main'
        : 'ring-white/5',
    ]"
  >
    <div class="flex items-center gap-2 pt-3 px-5">
      <p v-if="label" class="text-white/50 text-xs">{{ label }}</p>
      <div v-if="editor">
        <div
          class="flex items-stretch gap-1.5 text-xs"
          :tippy-options="{ duration: 100 }"
          :editor="editor"
        >
          <EditorButton
            tooltip="Negrito"
            :icon="Bold"
            :active="editor.isActive('bold')"
            @click="editor.chain().focus().toggleBold().run()"
          />
          <div class="border-l border-white/20"></div>
          <EditorButton
            tooltip="Itálico"
            :icon="Italic"
            :active="editor.isActive('italic')"
            @click="editor.chain().focus().toggleItalic().run()"
          />
          <div class="border-l border-white/20"></div>
          <EditorButton
            tooltip="Sublinhado"
            :icon="Underline"
            :active="editor.isActive('underline')"
            @click="editor.chain().focus().toggleUnderline().run()"
          />
        </div>
      </div>
    </div>
    <EditorContent class="pt-1 pb-3 px-5" :editor="editor" />
    <div
      v-if="editor"
      class="absolute bottom-3 right-5 text-white/50 text-xs pointer-events-none"
    >
      {{ editor.storage.characterCount.characters() }} / {{ max }} characters
    </div>
  </div>
</template>

<style scoped>
:deep(.ProseMirror p.is-editor-empty:first-child::before) {
  content: attr(data-placeholder);
  float: left;
  color: rgb(255 255 255 / 0.5);
  pointer-events: none;
  height: 0;
}
</style>
