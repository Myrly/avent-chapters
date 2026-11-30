export async function removeSavedDivision(record, { store, sources, deleteImages }) {
  const before = store.read();
  const result = store.remove(record.id);
  if (result.blocked) return { result, notice: "" };
  if (before.mode !== "local" || result.mode !== "local") {
    return { result, notice: "saved.delete_done" };
  }
  const cleanup = await Promise.allSettled([
    deleteImages(record.id, record.design),
    ...(record.book.source === "epub" ? [sources.remove(record.id)] : []),
  ]);
  for (const item of cleanup) {
    if (item.status === "rejected") console.error("Unable to remove saved files:", item.reason);
  }
  return { result, notice: cleanup.some((item) => item.status === "rejected")
    ? "saved.files_delete_failed" : "saved.delete_done" };
}
