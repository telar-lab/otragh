/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_DEV_API_PROXY?: string;
  readonly VITE_SNAPFOOD_FIELDS?: string;
  readonly VITE_CARD_TO_CARD?: string;
  readonly VITE_PAYMENT_LINKS?: string;
  readonly VITE_ONLINE_PAYMENT?: string;
  readonly VITE_ORDERS_POLLING?: string;
  readonly VITE_DEMO_MODE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
