function getHours(d: Date) {
  return d.getHours();
}

function getMinutes(d: Date) {
  return d.getMinutes();
}

interface TimeRange {
  from: Date;
  to: Date;
}

interface CollisionItem<T> {
  left: number;
  width: number;
  item: T;
}

/**
 * Zwraca czas z podanej daty w postaci minut od północy. Np.: 01:00 = 60, 02:30 = 150.
 */
function dateToMinutes(date: Date) {
  return getHours(date) * 60 + getMinutes(date);
}

/**
 * Sprawdza czy dwa wydarzenia nachodzą na siebie w czasie.
 */
function isCollides(a: TimeRange, b: TimeRange) {
  const aFrom = dateToMinutes(a.from);
  const aTime = dateToMinutes(a.to) - aFrom;
  const bFrom = dateToMinutes(b.from);
  const bTime = dateToMinutes(b.to) - bFrom;
  return aFrom < bFrom + bTime && aFrom + aTime > bFrom;
}

/**
 * Grupuje pozycje, które nachodzą na siebie w czasie.
 */
function groupByCollisions<T>(
  array: T[],
  getTimeRange: (item: T) => TimeRange,
): T[][] {
  const groups: T[][] = [];
  groups[0] = [];

  /**
   * Sortujemy po czasie rozpoczęcia, a jeśli czas rozpoczęcia jest taki sam, sortujemy po czasie zakonczenia.
   */
  const sorted = [...array].sort((a, b) => {
    const startA = getTimeRange(a).from.getTime();
    const startB = getTimeRange(b).from.getTime();
    if (startA !== startB) return startA - startB;

    return getTimeRange(b).to.getTime() - getTimeRange(a).to.getTime();
  });

  if (sorted.length > 0) {
    groups[0].push(sorted[0]);

    for (let itemIndex = 1, l = sorted.length; itemIndex < l; ++itemIndex) {
      const item = sorted[itemIndex];

      let hasCollision = false;
      let prevItemIndex = itemIndex - 1;
      do {
        const prevItem = sorted[prevItemIndex];

        if (isCollides(getTimeRange(item), getTimeRange(prevItem))) {
          let hasGroup = false;
          let groupIndex = groups.length;
          while (!hasGroup && groupIndex--) {
            const groupContainsPrevItemId =
              groups[groupIndex].includes(prevItem);
            if (groupContainsPrevItemId) {
              groups[groupIndex].push(item);
              hasGroup = true;
            }
          }

          hasCollision = true;
        }
      } while (!hasCollision && prevItemIndex--);

      if (!hasCollision) {
        groups.push([item]);
      }
    }
  }

  return groups;
}

/**
 * Grupuje pozycje na kolumny, aby lepiej rozporządzić miejscem.
 */
function groupByColumns<T>(array: T[], getTimeRange: (item: T) => TimeRange) {
  const columns: { dateTo: Date; items: T[] }[] = [];
  for (const item of array) {
    const { from, to } = getTimeRange(item);
    const validColumn = columns.find((column) => from >= column.dateTo);
    if (validColumn) {
      validColumn.items.push(item);
      validColumn.dateTo = to;
    } else {
      columns.push({
        dateTo: to,
        items: [item],
      });
    }
  }
  return columns;
}
/**
 * Oblicza wartość top i left dla pozycji w tablicy aby nie kolidowały ze sobą.
 */
export function resolveTimeCollisions<T>(
  array: T[],
  getTimeRange: (item: T) => TimeRange,
): CollisionItem<T>[] {
  return groupByCollisions(array, getTimeRange).flatMap((group) => {
    const columns = groupByColumns(group, getTimeRange);

    const width = 1 / columns.length;

    return columns.flatMap((column, columnIndex) => {
      const left = columnIndex * width;

      return column.items.map((item) => ({
        left,
        width,
        item,
      }));
    });
  });
}
