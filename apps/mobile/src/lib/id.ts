// shortcut: Math.random ids; the primary key rejects the (vanishingly rare) clash. Use expo-crypto if ids ever need to be unguessable.
// A new uuid, made on the phone when a file's storage path must carry its row's id before the row exists.
export const newId = () => "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
  const r = (Math.random() * 16) | 0;
  return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
});
