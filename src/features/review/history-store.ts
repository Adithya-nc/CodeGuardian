import { useEffect, useRef, useState } from "react";
import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { languages, type Report } from "./sample";

export type Fix = {
  perfectCode: string;
  explanation: string;
  stage: "reviewed" | "syntax_only" | "cleanup";
  localChecks?: { before: number; after: Report["issues"] };
  reason?: string;
};
export type Activity = {
  time: number;
  task: string;
  result?: unknown;
  error?: string;
};
export type Entry = {
  id: string;
  name: string;
  ext: string;
  time: number;
  code: string;
  inserted?: string;
  origin: "Paste" | "Upload" | "Editor" | "Revision" | "Bookmark" | "Sample";
  pinned: boolean;
  report?: Report;
  scored?: Report;
  fix?: Fix;
  runs: Activity[];
};
interface Store extends DBSchema {
  reviews: { key: string; value: Entry };
}

const oldKey = "codeguardian:saved";
let connection: Promise<IDBPDatabase<Store>> | undefined;
async function connect() {
  const db = await openDB<Store>("codeguardian.history", 1, {
    upgrade(database) {
      database.createObjectStore("reviews", { keyPath: "id" });
    },
  });
  // Import bookmarks once. Leave malformed legacy data untouched.
  const old = localStorage.getItem(oldKey);
  if (old) {
    let items: Entry[] = [];
    try {
      const decoded = JSON.parse(old);
      if (Array.isArray(decoded)) items = decoded;
    } catch {
      /* A malformed bookmark must not disable new history. */
    }
    if (
      items.length &&
      items.every(
        (item) =>
          item &&
          typeof item.code === "string" &&
          typeof item.name === "string" &&
          Object.hasOwn(languages, item.ext) &&
          Number.isFinite(item.time) &&
          Array.isArray(item.report?.issues),
      )
    ) {
      const tx = db.transaction("reviews", "readwrite");
      await Promise.all([
        ...items.map(async (item, i) => {
          const id = "legacy-" + item.time + "-" + i;
          if (!(await tx.store.getKey(id)))
            await tx.store.add({
              ...item,
              id,
              pinned: true,
              runs: [],
              origin: item.report?.sample ? "Sample" : "Bookmark",
              scored: item.report?.aiReviewed ? item.report : undefined,
            });
        }),
        tx.done,
      ]);
      localStorage.removeItem(oldKey);
    }
  }
  return db;
}

export function useReviewHistory() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [warning, setWarning] = useState("");
  const [ready, setReady] = useState(false);
  const current = useRef<string | undefined>(undefined);
  const queue = useRef(Promise.resolve());
  const channel = useRef<BroadcastChannel | undefined>(undefined);
  function enqueue(operation: (db: IDBPDatabase<Store>) => Promise<void>) {
    queue.current = queue.current
      .then(async () => {
        connection ??= connect();
        await operation(await connection);
      })
      .catch(() => {
        connection = undefined;
        setWarning(
          "History could not be saved or loaded. Check browser storage permissions and space, then export any unsaved work.",
        );
      })
      .finally(() => setReady(true));
  }
  function refresh() {
    enqueue(async (db) => {
      const all = await db.getAll("reviews");
      setEntries(all.sort((a, b) => b.time - a.time));
    });
  }
  useEffect(() => {
    refresh();
    if (typeof BroadcastChannel === "undefined") return;
    const bus = new BroadcastChannel("codeguardian.history");
    channel.current = bus;
    bus.onmessage = refresh;
    return () => {
      channel.current = undefined;
      bus.close();
    };
  }, []);

  // Serialize same-tab edits and merge against the latest committed row across tabs.
  function change(
    id: string,
    edit: (previous: Entry | undefined) => Entry | undefined,
  ) {
    enqueue(async (db) => {
      const tx = db.transaction("reviews", "readwrite");
      const next = edit(await tx.store.get(id));
      await Promise.all([
        next ? tx.store.put(next) : tx.store.delete(id),
        tx.done,
      ]);
      setEntries((all) => {
        const others = all.filter((e) => e.id !== id);
        return next
          ? [next, ...others].sort((a, b) => b.time - a.time)
          : others;
      });
      channel.current?.postMessage(id);
    });
  }
  function capture(
    code: string,
    name: string,
    ext: string,
    origin: Entry["origin"],
    extra: Partial<Pick<Entry, "inserted" | "report" | "pinned" | "fix">> = {},
  ) {
    const id = Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
    const row: Entry = {
      id,
      code,
      name,
      ext,
      time: Date.now(),
      origin,
      pinned: false,
      runs: [],
      ...extra,
    };
    current.current = id;
    change(id, () => row);
    return id;
  }
  function update(
    id: string,
    patch: Partial<Pick<Entry, "name" | "ext" | "report" | "fix" | "pinned">>,
    activity?: Activity,
  ) {
    change(id, (row) => {
      if (!row) return;
      const scored =
        patch.report?.aiReviewed && Number.isFinite(patch.report.score)
          ? patch.report
          : row.scored;
      return {
        ...row,
        ...patch,
        scored,
        runs: activity ? [activity, ...row.runs] : row.runs,
      };
    });
  }
  function remove(id: string) {
    if (current.current === id) current.current = undefined;
    change(id, () => undefined);
  }
  return {
    entries,
    warning,
    ready,
    activeId: current,
    capture,
    update,
    remove,
  };
}
