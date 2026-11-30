export function relativeEpubPath(from, to) {
  const fromParts = from.split("/").slice(0, -1);
  const toParts = to.split("/");
  while (fromParts.length && toParts.length && fromParts[0] === toParts[0]) {
    fromParts.shift();
    toParts.shift();
  }
  return [...fromParts.map(() => ".."), ...toParts.map(encodeURIComponent)].join("/");
}

export function unusedEpubDirectory(packagePath, archive) {
  const parent = packagePath.includes("/") ? packagePath.slice(0, packagePath.lastIndexOf("/") + 1) : "";
  let name = "livrent";
  let index = 1;
  while (archive.entries.some((entry) =>
    entry.name === `${parent}${name}` || entry.name.startsWith(`${parent}${name}/`))) {
    name = `livrent-${++index}`;
  }
  return `${parent}${name}`;
}
