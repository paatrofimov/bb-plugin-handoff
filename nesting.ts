import type { BbPluginApi } from "@get-bb/plugin-sdk";

// bb records the source of a handoff only in the new thread's first message, which becomes titleFallback, so the
// source id is read from there. The Handoff button sends the same message.
const HANDOFF_PREFIX = /^Continue from @thread:(thr_[a-z0-9]+)/;
const PAGE = 200;

const handledKey = (threadId: string) => `handled:${threadId}`;

export function registerNesting(bb: BbPluginApi): void {
  const inFlight = new Set<string>();

  async function isActive(threadId: string): Promise<boolean> {
    const found = await bb.sdk.threads.list({ threadIds: [threadId], archived: false, limit: 1 });
    return found.length === 1;
  }

  // Nests a handoff under its source, so a chain of handoffs keeps its depth. bb puts a handoff of a root thread
  // at the top level and a handoff of a nested thread next to its source, under the source's parent; any other
  // parent was chosen by someone and stays. Every handoff ends up with parent notifications off.
  async function nest(threadId: string) {
    if (inFlight.has(threadId)) return;
    inFlight.add(threadId);
    try {
      if ((await bb.storage.kv.get(handledKey(threadId))) !== undefined) return;
      const thread = await bb.sdk.threads.get({ threadId });
      const sourceId = HANDOFF_PREFIX.exec(thread.titleFallback ?? "")?.[1];
      // titleFallback appears with the first message; the next event retries.
      if (thread.titleFallback === null) return;
      if (sourceId === undefined) {
        await bb.storage.kv.set(handledKey(threadId), "skipped");
        return;
      }
      // A handoff that stays under its parent still must not wake it: a plugin can create the handoff with
      // parent notifications on.
      const keep = async () => {
        if (thread.parentThreadId !== null && thread.parentNotifications !== "off") {
          await bb.sdk.threads.update({ threadId, parentNotifications: "off" });
          bb.log.info(`turned off parent notifications of ${threadId}`);
        }
        await bb.storage.kv.set(handledKey(threadId), thread.parentThreadId === sourceId ? sourceId : "skipped");
      };
      if (thread.parentThreadId === sourceId) return await keep();
      const source = await bb.sdk.threads.get({ threadId: sourceId }).catch(() => null);
      const placedByBb = thread.parentThreadId === null || thread.parentThreadId === source?.parentThreadId;
      // Archiving a parent archives its children, so an archived source would take the handoff with it.
      if (source === null || !placedByBb || !(await isActive(sourceId))) return await keep();
      // "off": the handoff carries its own context and must not wake the source's agent after each turn.
      await bb.sdk.threads.update({ threadId, parentThreadId: sourceId, parentNotifications: "off" });
      await bb.storage.kv.set(handledKey(threadId), sourceId);
      bb.log.info(`nested ${threadId} under ${sourceId}`);
    } catch (error) {
      bb.log.warn(`could not nest ${threadId}: ${(error as Error).message}`);
    } finally {
      inFlight.delete(threadId);
    }
  }

  // Events that fired while the plugin was unloaded are not replayed, so threads are checked once at start.
  async function reconcile() {
    for (let offset = 0; ; offset += PAGE) {
      const page = await bb.sdk.threads.list({ archived: false, limit: PAGE, offset });
      for (const thread of page) {
        if (HANDOFF_PREFIX.test(thread.titleFallback ?? "")) await nest(thread.id);
      }
      if (page.length < PAGE) return;
    }
  }

  bb.events.on("thread.created", ({ thread }) => nest(thread.id));
  bb.events.on("thread.active", ({ thread }) => nest(thread.id));
  bb.events.on("thread.idle", ({ thread }) => nest(thread.id));

  reconcile().catch((error) => bb.log.warn(`reconcile failed: ${(error as Error).message}`));
}
