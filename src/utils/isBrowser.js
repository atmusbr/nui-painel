/**
 * Detecta se a NUI está rodando num navegador comum (dev) e não dentro do CEF
 * do FiveM. No CEF existe `window.invokeNative`; no navegador não. Usado para
 * ativar o mock só fora do jogo.
 * @returns {boolean}
 */
export default function isBrowser() {
  return typeof window !== "undefined" && !window.invokeNative;
}
