/**
 * Mock de ambiente NUI (FiveM) para rodar o painel no navegador durante o dev.
 *
 * Fora do jogo não existe `GetParentResourceName`, o `fetch` para
 * `https://<resource>/<callback>` não resolve, e o client nunca dispara os
 * `SendNUIMessage`. Este módulo simula tudo isso: stub do resource, patch do
 * `fetch` roteando os callbacks NUI, favicon/fundo da cena e o seed inicial via
 * `postMessage`. Todo o corpo fica atrás de `import.meta.env.DEV && isBrowser()`,
 * então em produção (`vite build`) vira código morto e some do bundle, e dentro
 * do CEF do FiveM (onde existe `window.invokeNative`) não ativa.
 */
import isBrowser from "@utils/isBrowser";

if (import.meta.env.DEV && isBrowser()) {
  const RESOURCE = "painel";
  const THEME_URL = "https://cdn.atmus.dev.br/theme.json";
  const BACKGROUND_URL = "https://cdn.atmus.dev.br/background-blur.jpg";
  const FAVICON_URL = "https://cdn.atmus.dev.br/favicon.png";

  const now = () => Math.floor(Date.now() / 1000);

  // ---------------------------------------------------------------------------
  // Dados de exemplo (estrutura espelha o que o client real envia/responde).
  // ---------------------------------------------------------------------------
  const HIERARCHY = [
    "Comandante",
    "Sub-Comandante",
    "Capitão",
    "Tenente",
    "Sargento",
    "Cabo",
    "Recruta",
  ];

  // Itens do inventário usados pelas metas (key -> { Name, Index }). O Index é o
  // id-string do item: itemImage() serve de https://cdn.atmus.dev.br/inventory/<Index>.webp.
  const ITEMS = {
    water: { Name: "Água", Index: "water" },
    coffee: { Name: "Café", Index: "coffee" },
    bandage: { Name: "Bandagem", Index: "bandage" },
    lockpick: { Name: "Lockpick", Index: "lockpick" },
    radio: { Name: "Rádio", Index: "radio" },
  };
  const GOALS_ITEMS = Object.keys(ITEMS);

  const GROUPS = {
    police: { Name: "Polícia Civil", Hierarchy: HIERARCHY },
  };

  const tag = (Id, Name, Members) => ({
    Id,
    Name,
    Image: FAVICON_URL,
    Members,
  });
  const TAGS = [
    tag(1, "Operações", 4),
    tag(2, "Inteligência", 2),
    tag(3, "Patrulha", 7),
  ];

  const MEMBERS = [
    {
      Passport: 1001,
      Name: "Felipe Medeiros",
      Hierarchy: 1,
      Tags: [TAGS[0]],
      Status: "Online agora",
      Service: true,
      Hours: 184320,
    },
    {
      Passport: 1042,
      Name: "Ana Souza",
      Hierarchy: 2,
      Tags: [TAGS[1]],
      Status: "Há 5 minutos",
      Service: true,
      Hours: 142200,
    },
    {
      Passport: 1077,
      Name: "Carlos Lima",
      Hierarchy: 3,
      Tags: [],
      Status: "Há 1 hora",
      Service: false,
      Hours: 98760,
    },
    {
      Passport: 1103,
      Name: "Bruna Castro",
      Hierarchy: 4,
      Tags: [TAGS[2]],
      Status: "Online agora",
      Service: true,
      Hours: 75600,
    },
    {
      Passport: 1158,
      Name: "Diego Alves",
      Hierarchy: 5,
      Tags: [TAGS[2]],
      Status: "Há 2 dias",
      Service: false,
      Hours: 43200,
    },
    {
      Passport: 1190,
      Name: "Marina Rocha",
      Hierarchy: 6,
      Tags: [],
      Status: "Há 3 horas",
      Service: false,
      Hours: 21600,
    },
    {
      Passport: 1222,
      Name: "João Pereira",
      Hierarchy: 7,
      Tags: [],
      Status: "Há 10 minutos",
      Service: true,
      Hours: 7200,
    },
  ];

  const fullPermissions = {
    Announcements: { Create: true, Edit: true, Delete: true },
    Management: { View: true, Create: true, Edit: true, Dismiss: true },
    Goals: { MyGoals: true, All: true, Edit: true },
    Bank: { View: true, Deposit: true, Withdraw: true, Transfer: true },
    Tags: { View: true, Create: true, Assign: true, Edit: true, Delete: true },
    Presets: { View: true, Create: true, Delete: true },
    Webhooks: { View: true, Edit: true },
    Perks: true,
  };

  // ---------------------------------------------------------------------------
  // 1) Stub do resource name.
  // ---------------------------------------------------------------------------
  if (typeof window.GetParentResourceName !== "function") {
    window.GetParentResourceName = () => RESOURCE;
  }

  // ---------------------------------------------------------------------------
  // 2) Patch do fetch: intercepta https://(painel|vrp|mugshot|nui-fallback)/<callback>.
  // ---------------------------------------------------------------------------
  const realFetch = window.fetch.bind(window);
  let themeCache = null;

  const getTheme = async () => {
    if (themeCache) return themeCache;
    let base = {};
    try {
      const res = await realFetch(THEME_URL);
      base = await res.json();
    } catch (err) {
      console.warn("[mock] falha ao buscar theme.json, usando defaults", err);
    }
    // O painel é multi-org: injeta currency/groups/items que não vêm no theme.
    themeCache = { currency: "$", ...base, groups: GROUPS, items: ITEMS };
    return themeCache;
  };

  let announcementId = 100;
  let tagId = 100;
  let presetId = 100;
  let presetHighlights = [1, 2, 3, 4];

  const ok = () => ({}); // resposta truthy genérica para ações.

  const callbacks = {
    // Tema (registerTheme chama via "vrp").
    Theme: () => getTheme(),

    Home: () => ({
      Announcements: callbacks.Announcements(),
      Members: callbacks.Members(),
      Bank: { Balance: callbacks.Bank().Balance },
      Goals: {
        Count: Object.keys(callbacks.Goals().Goals.Items).length,
        Summary: {
          Items: callbacks.Goals().Goals.Items,
          Progress: callbacks.Goals().MyGoals.Items,
          Week: callbacks.Goals().MyGoals.Week,
          Reward: callbacks.Goals().Goals.Reward,
          Rescued: callbacks.Goals().MyGoals.Rescued,
          SecondsLeft: 18 * 3600 + 42 * 60,
        },
      },
      Presets: callbacks.Presets().List.filter((preset) => preset.Featured).slice(0, 4),
      Chat: [
        {
          Id: 1,
          Passport: 1002,
          Name: "Ana Souza",
          Message: "Uniformes atualizados no painel.",
          CreatedAt: now() - 900,
        },
        {
          Id: 2,
          Passport: 1001,
          Name: "Felipe Medeiros",
          Message: "Reunião geral hoje às 20h.",
          CreatedAt: now() - 600,
        },
      ],
    }),

    // Avatar (via "mugshot"): null => cai no ./images/user.svg.
    Avatar: () => null,

    Config: () => ({ GoalsItems: GOALS_ITEMS }),

    // ---- Membros / Ranking ----
    Members: () => ({ Members: MEMBERS, Max: 30, Online: 4 }),
    Tags: () => TAGS,
    Invite: (b) => (console.log("[mock] Invite", b), true),
    Dismiss: (b) => (console.log("[mock] Dismiss", b), true),
    Hierarchy: (b) => (console.log("[mock] Hierarchy", b), true),

    // ---- Banco ----
    Bank: () => ({
      Balance: 1875400,
      Historical: [
        {
          Type: "Totem",
          Player: { Passport: 1055, Name: "Gabriel Santos" },
          Value: 2650,
          Date: now() - 300,
        },
        {
          Type: "Deposit",
          Player: { Passport: 1042, Name: "Ana Souza" },
          Value: 50000,
          Date: now() - 3600,
        },
        {
          Type: "Withdraw",
          Player: { Passport: 1077, Name: "Carlos Lima" },
          Value: 12000,
          Date: now() - 7200,
        },
        {
          Type: "Transfer",
          Player: { Passport: 1001, Name: "Felipe Medeiros" },
          To: { Passport: 1103, Name: "Bruna Castro" },
          Value: 8000,
          Date: now() - 86400,
        },
        {
          Type: "Goals",
          Player: { Passport: 1190, Name: "Marina Rocha" },
          Value: 3500,
          Date: now() - 172800,
        },
        {
          Type: "Perks",
          Player: { Passport: 1222, Name: "João Pereira" },
          Value: 2000,
          Date: now() - 259200,
        },
      ],
    }),
    DepositBank: (b) => (console.log("[mock] DepositBank", b), true),
    WithdrawBank: (b) => (console.log("[mock] WithdrawBank", b), true),
    TransferBank: (b) => {
      console.log("[mock] TransferBank", b);
      const target = MEMBERS.find((m) => m.Passport == b?.Passport);
      return {
        Passport: b?.Passport ?? 0,
        Name: target?.Name ?? "Desconhecido",
      };
    },

    // ---- Metas ----
    Goals: () => ({
      Goals: { Reward: 15000, Items: { water: 50, coffee: 30, bandage: 20 } },
      MyGoals: {
        Week: [true, true, false, true, true, false, false],
        Items: { water: 50, coffee: 18, bandage: 5 },
        Rescued: false,
      },
      All: MEMBERS.map((m, i) => ({
        Player: { Name: m.Name, Passport: m.Passport },
        Items: {
          water: 50 - i * 5,
          coffee: 30 - i * 3,
          bandage: Math.max(0, 20 - i * 4),
        },
        Week: [true, i % 2 === 0, true, false, i < 4, false, false],
      })),
    }),
    SendOrganizationMessage: (b) => (
      console.log("[mock] SendOrganizationMessage", b), true
    ),
    UpdateGoals: (b) => (console.log("[mock] UpdateGoals", b), true),
    ClaimGoalsReward: () => (console.log("[mock] ClaimGoalsReward"), true),

    // ---- Avisos ----
    Announcements: () => [
      {
        Id: 1,
        Title: "Reunião geral",
        Description: "<p>Reunião obrigatória neste domingo às 20h.</p>",
        Date: now() - 3600,
      },
      {
        Id: 2,
        Title: "Novo regulamento",
        Description:
          "<p>Leiam o novo regulamento interno no canal oficial.</p>",
        Date: now() - 172800,
        Updated: now() - 86400,
      },
    ],
    CreateAnnouncement: (b) => (
      console.log("[mock] CreateAnnouncement", b), ++announcementId
    ),
    UpdateAnnouncement: (b) => (
      console.log("[mock] UpdateAnnouncement", b), true
    ),
    DestroyAnnouncement: (b) => (
      console.log("[mock] DestroyAnnouncement", b), true
    ),

    // ---- Tags ----
    CreateTag: (b) => (console.log("[mock] CreateTag", b), ++tagId),
    UpdateTag: (b) => (console.log("[mock] UpdateTag", b), true),
    DestroyTag: (b) => (console.log("[mock] DestroyTag", b), true),
    AssignTag: (b) => (console.log("[mock] AssignTag", b), true),
    RemoveTag: (b) => (console.log("[mock] RemoveTag", b), true),
    GetTag: (b) => {
      const t = TAGS.find((x) => x.Id == b?.Id) ?? TAGS[0];
      return { Id: t.Id, Name: t.Name, Image: t.Image };
    },

    // ---- Uniformes ----
    Presets: () => ({
      Clothing: {
        tshirt: { item: 12, texture: 0 },
        torso: { item: 34, texture: 2 },
        pants: { item: 24, texture: 1 },
        shoes: { item: 10, texture: 0 },
        vest: { item: 8, texture: 0 },
      },
      List: [
        {
          Id: 1,
          Name: "Patrulha Padrão",
          Data: {
            tshirt: { item: 12, texture: 0 },
            pants: { item: 24, texture: 1 },
            shoes: { item: 10, texture: 0 },
          },
        },
        {
          Id: 2,
          Name: "Operações Táticas",
          Data: {
            torso: { item: 34, texture: 2 },
            vest: { item: 8, texture: 0 },
            pants: { item: 24, texture: 3 },
          },
        },
        {
          Id: 3,
          Name: "Policiamento Ostensivo",
          Data: {
            tshirt: { item: 15, texture: 0 },
            torso: { item: 35, texture: 1 },
            pants: { item: 24, texture: 0 },
          },
        },
        {
          Id: 4,
          Name: "Unidade Especial",
          Data: {
            tshirt: { item: 18, texture: 2 },
            torso: { item: 40, texture: 0 },
            vest: { item: 12, texture: 1 },
          },
        },
        {
          Id: 5,
          Name: "Cerimônia",
          Data: {
            tshirt: { item: 20, texture: 0 },
            pants: { item: 28, texture: 0 },
            shoes: { item: 12, texture: 0 },
          },
        },
        {
          Id: 6,
          Name: "Treinamento",
          Data: {
            tshirt: { item: 10, texture: 1 },
            torso: { item: 30, texture: 0 },
            pants: { item: 22, texture: 2 },
          },
        },
      ].map((preset) => ({
        ...preset,
        Featured: presetHighlights.includes(preset.Id),
      })),
    }),
    CreatePreset: (b) => (console.log("[mock] CreatePreset", b), ++presetId),
    DestroyPreset: (b) => (console.log("[mock] DestroyPreset", b), true),
    PresetHighlight: (b) => {
      const id = Number(b?.Id);
      const isFeatured = presetHighlights.includes(id);
      if (isFeatured) {
        presetHighlights = presetHighlights.filter((presetId) => presetId !== id);
      } else if (presetHighlights.length < 4) {
        presetHighlights = [...presetHighlights, id];
      } else {
        return false;
      }

      console.log("[mock] PresetHighlight", b);
      return !isFeatured;
    },
    ApplyPreset: (b) => (console.log("[mock] ApplyPreset", b), true),

    // ---- Permissões ----
    Permissions: () => ({
      2: JSON.parse(JSON.stringify(fullPermissions)),
      3: { ...JSON.parse(JSON.stringify(fullPermissions)), Perks: false },
    }),
    SavePermissions: (b) => (console.log("[mock] SavePermissions", b), ok()),

    // ---- Registros do baú ----
    Webhooks: () => ({
      Chests: [
        { Id: 1, Label: "Baú Principal", Value: "" },
        { Id: 2, Label: "Baú de Armas", Value: "" },
      ],
      Logs: [
        {
          Id: 1,
          Type: "Store",
          Player: { Passport: 1042, Name: "Ana Souza" },
          Amount: 10,
          Item: "Bandagem",
          Date: now() - 1800,
        },
        {
          Id: 2,
          Type: "Take",
          Player: { Passport: 1077, Name: "Carlos Lima" },
          Amount: 3,
          Item: "Rádio",
          Date: now() - 5400,
        },
        {
          Id: 3,
          Type: "Store",
          Player: { Passport: 1103, Name: "Bruna Castro" },
          Amount: 25,
          Item: "Água",
          Date: now() - 9000,
        },
      ],
    }),
    LoadWebhooks: (b) => (console.log("[mock] LoadWebhooks", b), []),
    UpdateWebhooks: (b) => (console.log("[mock] UpdateWebhooks", b), ok()),

    // ---- Vantagens ----
    Perks: () => ({
      Xp: 4200,
      Levels: [0, 1000, 2500, 5000, 10000],
      List: [
        {
          Title: "Desconto na loja",
          Description: "<p>10% de desconto em compras da org.</p>",
          Image: FAVICON_URL,
          Price: 5000,
          Active: false,
        },
        {
          Title: "Garagem extra",
          Description: "<p>+2 vagas na garagem da organização.</p>",
          Image: FAVICON_URL,
          Price: 12000,
          Active: true,
        },
        {
          Title: "Rádio prioritário",
          Description: "<p>Canal de rádio exclusivo.</p>",
          Image: FAVICON_URL,
          Price: 8000,
          Active: false,
        },
      ],
    }),
    PerksBuy: (b) => (console.log("[mock] PerksBuy", b), true),

    // ---- Sessão ----
    SearchUser: (b) => {
      console.log("[mock] SearchUser", b);
      return MEMBERS.map((m) => ({ Passport: m.Passport, Name: m.Name }));
    },
    Close: (b) => (console.log("[mock] Close", b), {}),
  };

  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : (input?.url ?? "");
    const match = /^https?:\/\/(?:painel|vrp|mugshot|nui-fallback)\/(.+)$/.exec(
      url,
    );
    if (!match) return realFetch(input, init);

    const method = match[1];
    let body = {};
    try {
      if (init?.body) body = JSON.parse(init.body);
    } catch {
      /* corpo não-JSON, ignora */
    }
    const handler = callbacks[method];
    if (!handler) console.warn("[mock] callback sem mock:", method);
    const data = handler ? await handler(body) : {};
    return new Response(JSON.stringify(data ?? null), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  // ---------------------------------------------------------------------------
  // 3) Favicon + fundo (simula a cena do jogo atrás da NUI transparente).
  // ---------------------------------------------------------------------------
  const applyAssets = () => {
    let icon = document.querySelector("link[rel~='icon']");
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.appendChild(icon);
    }
    icon.href = FAVICON_URL;

    const s = document.body.style;
    s.backgroundImage = `url("${BACKGROUND_URL}")`;
    s.backgroundSize = "cover";
    s.backgroundPosition = "center";
    s.backgroundRepeat = "no-repeat";
  };
  if (document.body) applyAssets();
  else document.addEventListener("DOMContentLoaded", applyAssets);

  // ---------------------------------------------------------------------------
  // 4) Helpers de console (window.nui) + seed inicial.
  // ---------------------------------------------------------------------------
  const send = (Action, Payload) =>
    window.postMessage({ Action, Payload }, "*");

  window.nui = {
    send,
    open: (page) =>
      send("Open", {
        Group: "police",
        Disabled: [],
        Player: { Name: "Felipe Medeiros", Level: 1, Passport: 1001 },
        Permissions: JSON.parse(JSON.stringify(fullPermissions)),
        Page: page ?? "Home",
      }),
    close: () => send("Close"),
    notify: (type, title, text) =>
      send("Notify", { Type: type, Title: title, Message: text }),
  };

  const seed = () => {
    window.nui.open();
    console.log(
      [
        "%c[mock] Helpers de teste (window.nui):",
        "  nui.open('Home')                                     // abre o painel numa página",
        "  nui.close()                                          // fecha",
        "  nui.notify('verde', 'Título', 'Mensagem')            // toast verde",
        "  nui.notify('vermelho', 'Erro', 'Algo deu errado')    // toast vermelho",
        "  nui.notify('amarelo', 'Aviso', 'Atenção')            // toast amarelo",
        "  nui.send('MeuEvento', { chave: 'valor' })            // evento customizado",
      ].join("\n"),
      "font-weight:bold",
    );
  };

  // Espera o mount/listeners (useNuiEvent registra no onMounted).
  setTimeout(seed, 250);

  // Simula uma mensagem chegando de outro membro da organização.
  setTimeout(() => {
    send("OrganizationMessage", {
      Id: 3,
      Passport: 1042,
      Name: "Ana Souza",
      Message: "Lembrete: reunião geral hoje às 20h.",
      CreatedAt: Math.floor(Date.now() / 1000),
    });
  }, 5000);
}
