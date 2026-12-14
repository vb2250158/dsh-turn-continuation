/** Browser half of the interrupted-turn continuation action. */

import type { Context as ClientContext } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-api-remotes/client'
import type {} from '@deepseek-ai/dsh-api-session-controller/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-session/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-ui-chat/client'
import { TurnContinuation, type TurnContinuationInjected } from './TurnContinuation.tsx'

interface TurnContinuationResult {
  accepted: true
}

interface TurnContinuationRemote {
  continue: (request: { sessionId: SessionId; startSeq: number }) =>
    Promise<{ ok?: boolean; value?: TurnContinuationResult; error?: { message?: string } }>
}

const requestSchema = {
  parse(value: unknown): { sessionId: string; startSeq: number } {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('Turn continuation request is invalid.')
    const request = value as { sessionId?: unknown; startSeq?: unknown }
    if (typeof request.sessionId !== 'string' || request.sessionId === '') throw new TypeError('Turn continuation session id is invalid.')
    if (typeof request.startSeq !== 'number' || !Number.isSafeInteger(request.startSeq) || request.startSeq < 0) {
      throw new TypeError('Turn continuation start sequence is invalid.')
    }
    return { sessionId: request.sessionId, startSeq: request.startSeq }
  },
}

const resultSchema = {
  parse(value: unknown): TurnContinuationResult {
    if (value === null || typeof value !== 'object' || Array.isArray(value) || (value as { accepted?: unknown }).accepted !== true) {
      throw new TypeError('Turn continuation result is invalid.')
    }
    return { accepted: true }
  },
}

const turnContinuationRemote = {
  package: 'dsh-turn-continuation',
  descriptors: [{
    id: 'dsh-turn-continuation#turnContinuation/continue',
    service: 'turnContinuation',
    namespace: 'turnContinuation',
    method: 'continue',
    invocation: { kind: 'direct' as const },
    parameters: [{
      name: 'request', wire: 'request', source: 'json' as const,
      codec: { mode: 'strict' as const, typeSymbol: 'dsh-turn-continuation#TurnContinuationRequest', create: () => (requestSchema) },
    }],
    result: { mode: 'strict' as const, typeSymbol: 'dsh-turn-continuation#TurnContinuationResult', create: () => (resultSchema) },
  }],
}

/** Browser services required by this client-only slot contribution. */
export const inject: string[] = ['slots', 'remote']

/** Register the direct recovery action under interrupted or terminal-error turns. */
export async function apply(ctx: ClientContext): Promise<() => Promise<void>> {
  const dispose = await ctx.remote.$mount(turnContinuationRemote)
  const service = ctx.reflect.get('remote.turnContinuation') as TurnContinuationRemote | undefined
  if (service?.continue === undefined) throw new Error('Turn continuation Remote did not mount.')
  ctx.slots.inject('conversation.chat.turnTail', () => ctx.slots.register<'conversation.chat.turnTail', TurnContinuationInjected>({
    name: 'conversation.chat.turnTail',
    id: 'turn-continuation',
    priority: 20,
    inject: (sessionId) => ({
      async continueTurn(startSeq) {
        const result = await service.continue({ sessionId, startSeq })
        if (!result.ok || result.value === undefined) throw new Error(result.error?.message ?? '继续失败。')
      },
    }),
  }, TurnContinuation))
  return dispose
}
