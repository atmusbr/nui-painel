import { createApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import router from "@router";
import isBrowser from "@utils/isBrowser";
import "./style.css";

async function bootstrap() {
  // Mock de ambiente NUI só no dev em navegador (fora do CEF do FiveM). O await
  // garante o patch do fetch ativo ANTES do mount/onMounted (registro do tema).
  // Em produção o branch é removido e o mock nem entra no grafo do bundle.
  if (import.meta.env.DEV && isBrowser()) {
    await import("./mock/browser");
  }
  createApp(App).use(createPinia()).use(router).mount("#app");
}

bootstrap();
