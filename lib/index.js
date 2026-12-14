// src/index.ts
import { MessageId } from "@deepseek-ai/dsh-llm";
import { SessionId } from "@deepseek-ai/dsh-session";
import { Remote, TypertRemoteService } from "@deepseek-ai/dsh-typert-protocol";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
var PLUGIN_NAME = "turn-continuation";
var CONTINUATION_TEXT = "Continue the unfinished previous task from the saved context. Inspect the preceding partial response and completed tool results first. Do not repeat completed work; continue with the next useful step.";
var CONTINUATION_SUMMARY = "\u7EE7\u7EED\u672A\u5B8C\u6210\u4EFB\u52A1";
function createTurnContinuationService(protocol) {
  const initializers = [];
  class TurnContinuationService extends protocol.TypertRemoteService {
    inFlight = /* @__PURE__ */ new Set();
    constructor(ctx) {
      super(ctx, "turnContinuation");
      for (const initialize of initializers) initialize.call(this);
    }
    /** Continue the selected turn and acknowledge the durable admission. */
    async continue(request) {
      const id = SessionId(request.sessionId);
      if (this.inFlight.has(id)) throw new Error("\u5F53\u524D\u4F1A\u8BDD\u6B63\u5728\u53D7\u7406\u7EE7\u7EED\u8BF7\u6C42\u3002");
      this.inFlight.add(id);
      try {
        const resolved = await this.ctx.sessionController.resolveAgent(id);
        if ("error" in resolved) throw new Error(resolved.error.message);
        const { agent } = resolved;
        if (agent.status !== "idle") throw new Error("Agent \u6B63\u5728\u8FD0\u884C\u3002");
        const events = agent.session.snapshotEvents();
        const start = events.findLast((event) => event.type === "turn/start" && event.seq >= agent.session.inheritedEventCount);
        if (start?.seq !== request.startSeq) throw new Error("\u6240\u9009\u56DE\u5408\u5DF2\u4E0D\u662F\u5F53\u524D\u4F1A\u8BDD\u7684\u6700\u540E\u4E00\u4E2A\u56DE\u5408\u3002");
        const end = events.findLast((event) => event.type === "turn/end" && event.seq > start.seq);
        const reason = end?.type === "turn/end" ? end.data.reason : void 0;
        if (reason !== void 0 && reason.kind !== "interrupted" && reason.kind !== "error") {
          throw new Error("\u6240\u9009\u56DE\u5408\u7684\u7ED3\u675F\u72B6\u6001\u4E0D\u652F\u6301\u7EE7\u7EED\u3002");
        }
        if (end !== void 0 && events.some((event) => event.type === "user/message" && event.seq > end.seq)) {
          throw new Error("\u4F1A\u8BDD\u5DF2\u6709\u66F4\u65B0\u7684\u7528\u6237\u8F93\u5165\u3002");
        }
        const quota = reason?.kind === "error" && (reason.error.code === "QUOTA" || reason.error.code === "PI_AI_ERROR" && /402 status code/u.test(reason.error.message));
        const resume = reason?.kind !== "error" ? agent.continueInterrupted : quota ? agent.continueQuotaFailure : void 0;
        if (resume !== void 0) {
          if (!resume.call(agent, start.seq)) throw new Error("Agent \u5F53\u524D\u65E0\u6CD5\u7EE7\u7EED\u6240\u9009\u56DE\u5408\u3002");
        } else {
          if (agent.inbox.nextTurn.length > 0 || agent.inbox.nextStep.length > 0) {
            throw new Error("\u4F1A\u8BDD\u4ECD\u6709\u5F85\u5904\u7406\u8F93\u5165\uFF0C\u8BF7\u5148\u5904\u7406\u539F\u8F93\u5165\u3002");
          }
          agent.followup({
            id: MessageId(crypto.randomUUID()),
            role: "user",
            content: [{ type: "text", text: CONTINUATION_TEXT }],
            source: { kind: `plugin:${PLUGIN_NAME}`, form: "notice", summary: CONTINUATION_SUMMARY }
          });
        }
        if (!await this.ctx.sessions.flush(agent.session)) throw new Error("\u65E0\u6CD5\u786E\u8BA4\u7EE7\u7EED\u8BF7\u6C42\u5DF2\u5199\u5165\u4F1A\u8BDD\u3002");
        return { accepted: true };
      } finally {
        this.inFlight.delete(id);
      }
    }
  }
  protocol.Remote("continue")(TurnContinuationService.prototype.continue, {
    kind: "method",
    access: { has: (value) => "continue" in value, get: (value) => value.continue },
    metadata: {},
    private: false,
    static: false,
    name: "continue",
    addInitializer(initializer) {
      initializers.push(initializer);
    }
  });
  return TurnContinuationService;
}
var LocalTurnContinuationService = createTurnContinuationService({ TypertRemoteService, Remote });
var profileTurnContinuationService;
function createProfileTurnContinuationService() {
  if (profileTurnContinuationService !== void 0) return profileTurnContinuationService;
  try {
    const dshHome = resolve(process.env.DSH_HOME?.trim() || join(homedir(), ".dsh"));
    const profileRequire = createRequire(join(dshHome, "profiles", "web", "package.json"));
    const protocol = profileRequire("@deepseek-ai/dsh-typert-protocol");
    if (typeof protocol.TypertRemoteService === "function" && typeof protocol.Remote === "function") {
      profileTurnContinuationService = createTurnContinuationService(protocol);
      return profileTurnContinuationService;
    }
  } catch {
  }
  profileTurnContinuationService = LocalTurnContinuationService;
  return profileTurnContinuationService;
}
function apply(ctx) {
  ctx.inject(["sessionController", "sessions"], (sessionCtx) => {
    const TurnContinuationService = createProfileTurnContinuationService();
    new TurnContinuationService(sessionCtx);
  });
}
export {
  apply
};
