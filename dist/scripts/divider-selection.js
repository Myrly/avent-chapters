export function createSelection() {
  const items = [];
  return {
    list: () => [...items],
    has: (id) => items.some((item) => item.id === id),
    add: (item) => { items.push(item); },
    remove(id) {
      const index = items.findIndex((item) => item.id === id);
      return index < 0 ? null : items.splice(index, 1)[0];
    },
    // Artworks repeat in selection order across cards.
    forCard: (index) => items.length ? items[index % items.length] : null,
  };
}
