export function moveItemInArray<T>(
  items: T[],
  index: number,
  direction: 'up' | 'down'
): T[] {
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= items.length) {
    return items;
  }

  const next = [...items];
  const [item] = next.splice(index, 1);
  next.splice(targetIndex, 0, item);
  return next;
}

/** 表示中の隣の項目と位置を入れ替える（フィルター時用） */
export function swapItemsById<T extends { id: string }>(
  items: T[],
  idA: string,
  idB: string
): T[] {
  const indexA = items.findIndex((item) => item.id === idA);
  const indexB = items.findIndex((item) => item.id === idB);
  if (indexA < 0 || indexB < 0 || indexA === indexB) {
    return items;
  }

  const next = [...items];
  [next[indexA], next[indexB]] = [next[indexB], next[indexA]];
  return next;
}
