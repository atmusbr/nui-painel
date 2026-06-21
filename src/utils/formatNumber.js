/**
 * Formatadores numéricos reusados. `new Intl.NumberFormat(...)` é caro de
 * construir; em listas/grids isso roda por célula a cada render. Aqui a
 * instância é criada uma vez e reaproveitada — a string de saída é idêntica.
 */
const numberFormatter = new Intl.NumberFormat("pt-BR");

/** Formata um número no padrão pt-BR (ex.: 1875400 -> "1.875.400"). */
export const formatNumber = (value) => numberFormatter.format(value);
