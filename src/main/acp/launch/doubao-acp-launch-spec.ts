import { join } from 'node:path'
import { GENERIC_ACP_DIALECT } from '../acp-dialects/acp-dialect'
import { directoryAccountBinding } from './acp-account-binding'
import type { AcpLaunchSpec } from './acp-launch-contract'

export const DOUBAO_LAUNCH_SPEC: AcpLaunchSpec = {
  agent: 'doubao',
  command: 'doubao',
  // The terminal Command setting commonly contains the full `doubao acp serve` line; ACP owns these args.
  ignoreAgentCommandSetting: true,
  args: () => ['acp', 'serve'],
  env: {},
  dialect: GENERIC_ACP_DIALECT,
  loginCommand: ['doubao', 'login'],
  account: directoryAccountBinding('HOME', (homePath) => homePath),
  // Node prefixes such as `~/.local/bin/node` expose Doubao only under their versioned bin folder.
  installDirectories: ({ homePath }) => [
    join(homePath, '.local', 'bin'),
    join(homePath, '.local', 'bin', 'node', 'bin')
  ],
  minimumVersions: ['2.38.2'],
  // Don't create a throwaway cloud conversation just to populate the model picker.
  modelDiscovery: {
    kind: 'unavailable',
    reason: 'Models are reported by the running Doubao chat.'
  },
  permissionModeConfig: {
    values: {
      ask: 'ask_always',
      auto: 'ask_risky',
      'full-access': 'always_allow'
    }
  },
  compaction: true,
  transcriptImport: null,
  sessionHistory: {
    rowAgents: [],
    rowSessionId: (link) => link.handle.nativeId,
    parseResumeArgs: () => null
  },
  keepsEverySession: true
}
