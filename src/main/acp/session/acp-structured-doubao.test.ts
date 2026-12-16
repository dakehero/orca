import { join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { agentChatPermissionModes } from '../../../shared/agent-launch/permissions/agent-chat-permission-support'
import {
  closeProviderTimelineRigs,
  messageText,
  SESSION
} from '../../native-chat/agent-session-timeline/provider-timeline-assembler-test-support'
import { acpLaunchSpecFor } from '../launch/acp-launch-registry'
import { DOUBAO_LAUNCH_SPEC } from '../launch/doubao-acp-launch-spec'
import { acpSelectOption } from '../options/acp-select-choices'
import {
  openAcpAdapterRig,
  PROVIDER_SESSION,
  waitFor
} from './testing/acp-structured-adapter.test-support'

afterEach(closeProviderTimelineRigs)

it('registers Doubao and TRAE as separate ACP chat providers without bypass flags for Doubao', () => {
  expect(acpLaunchSpecFor('doubao')).toBe(DOUBAO_LAUNCH_SPEC)
  expect(DOUBAO_LAUNCH_SPEC.ignoreAgentCommandSetting).toBe(true)
  expect(acpLaunchSpecFor('trae')?.command).toBe('traecli')
  expect(DOUBAO_LAUNCH_SPEC.args({ fullAccess: true, pluginDirs: [] })).toEqual(['acp', 'serve'])
  expect(DOUBAO_LAUNCH_SPEC.permissionModeConfig?.values).toEqual({
    ask: 'ask_always',
    auto: 'ask_risky',
    'full-access': 'always_allow'
  })
  expect(DOUBAO_LAUNCH_SPEC.installDirectories({ env: {}, homePath: '/home/tester' })).toEqual([
    join('/home/tester', '.local', 'bin'),
    join('/home/tester', '.local', 'bin', 'node', 'bin')
  ])
  expect(agentChatPermissionModes('doubao')?.modes).toEqual(['ask', 'auto', 'full-access'])
  const permissionOptions = [
    {
      type: 'select' as const,
      id: '_permissions',
      name: 'Permissions',
      currentValue: 'ask_always',
      options: []
    }
  ]
  expect(acpSelectOption(permissionOptions, 'mode')?.id).toBe('_permissions')
})

it('renders a standard ACP response in the native chat journal', async () => {
  const rig = await openAcpAdapterRig({ spec: DOUBAO_LAUNCH_SPEC })
  await rig.acquire()
  expect(rig.openFailure()).toBeUndefined()
  expect((await rig.frame('session/new')).params).toMatchObject({ cwd: '/workspace/project' })
  expect(
    await rig.adapter.dispatch({
      sessionId: SESSION,
      clientMessageId: 'doubao-message',
      body: { kind: 'message', role: 'user', blocks: [{ type: 'text', text: 'Hello' }] },
      fence: 1
    })
  ).toEqual({ state: 'admitted' })
  const prompt = await rig.frame('session/prompt')
  expect(prompt.params).toMatchObject({ sessionId: PROVIDER_SESSION })
  rig.child().agent.notify('session/update', {
    sessionId: PROVIDER_SESSION,
    update: {
      sessionUpdate: 'agent_message_chunk',
      content: { type: 'text', text: 'Hello from ACP' }
    }
  })
  rig.child().agent.reply(prompt, { stopReason: 'end_turn' })
  await waitFor(async () => {
    expect((await rig.rig.rows()).flatMap((row) => messageText(row.body) ?? [])).toContain(
      'Hello from ACP'
    )
  })
})
