/** Version navigateur (aperçu web uniquement) : localStorage, mêmes méthodes que kv-store. */
const ls = typeof localStorage !== 'undefined' ? localStorage : null;
const Store = {
  getItemSync: (k: string) => ls?.getItem(k) ?? null,
  setItemSync: (k: string, v: string) => ls?.setItem(k, v),
  removeItemSync: (k: string) => ls?.removeItem(k),
  getAllKeysSync: () => (ls ? Object.keys(ls) : []),
  getItem: async (k: string) => ls?.getItem(k) ?? null,
  setItem: async (k: string, v: string) => ls?.setItem(k, v),
  removeItem: async (k: string) => ls?.removeItem(k),
};
export default Store;
