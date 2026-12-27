declare module '@deepseek-ai/dsh-llm/types' {
  interface MessageSourceMap {
    'plugin:turn-continuation': { readonly kind: 'plugin:turn-continuation'; readonly form: 'notice'; readonly summary: string }
  }
}

/** Host half of the direct interrupted-turn continuation action. */

import type {} from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/dsh-api-session-controller'
import { MessageId } from '@deepseek-ai/dsh-llm'
import { SessionId } from '@deepseek-ai/dsh-session'
import type { Context } from '@deepseek-ai/cordis'
import { Remote, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

const PLUGIN_NAME = 'turn-continuation'
const CONTINUATION_TEXT = 'Continue the unfinished previous task from the saved context. Inspect the preceding partial response and completed tool results first. Do not repeat completed work; continue with the next useful step.'
const CONTINUATION_SUMMARY = '继续未完成任务'

/** Request accepted by the direct browser recovery action. */
export interface TurnContinuationRequest {
  sessionId: string
  startSeq: number
}

/** Direct recovery admission receipt. */
export interface TurnContinuationResult {
  accepted: true
}

interface ContinuationProtocol {
  TypertRemoteService: typeof TypertRemoteService
  Remote: typeof Remote
}

function createTurnContinuationService(protocol: ContinuationProtocol) {
  const initializers: Array<(this: TurnContinuationService) => void> = []

  class TurnContinuationService extends protocol.TypertRemoteService {
    private readonly inFlight = new Set<SessionId>()

    constructor(ctx: Context) {
      super(ctx, 'turnContinuation')
      for (const initialize of initializers) initialize.call(this)
    }

    /** Continue the selected turn and acknowledge the durable admission. */
    async continue(request: TurnContinuationRequest): Promise<TurnContinuationResult> {
      const id = SessionId(request.sessionId)
      if (this.inFlight.has(id)) throw new Error('当前会话正在受理继续请求。')
      this.inFlight.add(id)
      try {
        const resolved = await this.ctx.sessionController.resolveAgent(id)
        if ('error' in resolved) throw new Error(resolved.error.message)
        const { agent } = resolved
        if (agent.status !== 'idle') throw new Error('Agent 正在运行。')
        const events = agent.session.snapshotEvents()
        const start = events.findLast(event => event.type === 'turn/start'
          && event.seq >= agent.session.inheritedEventCount)
        if (start?.seq !== request.startSeq) throw new Error('所选回合已不是当前会话的最后一个回合。')
        const end = events.findLast(event => event.type === 'turn/end' && event.seq > start.seq)
        const reason = end?.type === 'turn/end' ? end.data.reason : undefined
        if (reason !== undefined && reason.kind !== 'interrupted' && reason.kind !== 'error') {
          throw new Error('所选回合的结束状态不支持继续。')
        }
        if (end !== undefined && events.some(event => event.type === 'user/message' && event.seq > end.seq)) {
          throw new Error('会话已有更新的用户输入。')
        }
        const quota = reason?.kind === 'error' && (reason.error.code === 'QUOTA'
          || (reason.error.code === 'PI_AI_ERROR' && /402 status code/u.test(reason.error.message)))
        const resume = reason?.kind !== 'error' ? agent.continueInterrupted : quota ? agent.continueQuotaFailure : undefined
        if (resume !== undefined) {
          if (!resume.call(agent, start.seq)) throw new Error('Agent 当前无法继续所选回合。')
        } else {
          if (agent.inbox.nextTurn.length > 0 || agent.inbox.nextStep.length > 0) {
            throw new Error('会话仍有待处理输入，请先处理原输入。')
          }
          agent.followup({
            id: MessageId(crypto.randomUUID()),
            role: 'user',
            content: [{ type: 'text', text: CONTINUATION_TEXT }],
            source: { kind: `plugin:${PLUGIN_NAME}`, form: 'notice', summary: CONTINUATION_SUMMARY },
          })
        }
        if (!await this.ctx.sessions.flush(agent.session)) throw new Error('无法确认继续请求已写入会话。')
        return { accepted: true }
      } finally {
        this.inFlight.delete(id)
      }
    }
  }

  protocol.Remote('continue')(TurnContinuationService.prototype.continue, {
    kind: 'method', access: { has: (value: TurnContinuationService) => 'continue' in value, get: (value: TurnContinuationService) => value.continue }, metadata: {},
    private: false,
    static: false,
    name: 'continue',
    addInitializer(initializer) { initializers.push(initializer) },
  })
  return TurnContinuationService
}

const LocalTurnContinuationService = createTurnContinuationService({ TypertRemoteService, Remote })
let profileTurnContinuationService: typeof LocalTurnContinuationService | undefined

function createProfileTurnContinuationService(): typeof LocalTurnContinuationService {
  if (profileTurnContinuationService !== undefined) return profileTurnContinuationService
  try {
    const dshHome = resolve(process.env.DSH_HOME?.trim() || join(homedir(), '.dsh'))
    const profileRequire = createRequire(join(dshHome, 'profiles', 'web', 'package.json'))
    const protocol = profileRequire('@deepseek-ai/dsh-typert-protocol') as Partial<ContinuationProtocol>
    if (typeof protocol.TypertRemoteService === 'function' && typeof protocol.Remote === 'function') {
      profileTurnContinuationService = createTurnContinuationService(protocol as ContinuationProtocol)
      return profileTurnContinuationService
    }
  } catch {
    // Standalone tests use the linked package's protocol instance.
  }
  profileTurnContinuationService = LocalTurnContinuationService
  return profileTurnContinuationService
}

/** Register the host-side direct continuation operation. */
export function apply(ctx: Context): void {
  ctx.inject(['sessionController', 'sessions'], (sessionCtx) => {
    const TurnContinuationService = createProfileTurnContinuationService()
    new TurnContinuationService(sessionCtx)
  })
}
