/**
 * Handler de `onerror` para imagens: troca a fonte por um placeholder.
 * @param {Event} event
 */
export default function imageError(event) {
  event.target.src = "./images/unknown.webp";
}
