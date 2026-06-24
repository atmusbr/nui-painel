import { notify } from "@stores/notifications";

/**
 * Valida uma lista de campos. Campos vazios (string vazia, ou `<p></p>` quando
 * `textarea`) entram na lista de erros. Se houver erros, exibe um toast e
 * retorna `true`; caso contrário retorna `false`.
 *
 * @param {{ label: string, value: any, textarea?: boolean }[]} fields
 * @returns {boolean}
 */
export default function validateFields(fields) {
  const errors = [];

  fields.forEach((field) => {
    let empty = false;
    if (field.value) {
      if (typeof field.value === "string") {
        const value = field.value.trim();
        empty = field.textarea
          ? value === "" || value === "<p></p>"
          : value === "";
      }
    } else {
      empty = true;
    }
    if (empty) errors.push(field.label);
  });

  if (errors.length !== 0) {
    notify({
      type: "vermelho",
      title: "Erro",
      text: `Você precisa preencher ${errors.length == 1 ? "o campo" : "os campos"} <b class="text-white">${errors.join('</b>, <b class="text-white">')}</b>.`,
    });
    return true;
  }

  return false;
}
