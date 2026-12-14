# DSH compatibility

The plugin supports DSH 0.3.0-rc.2 and compatible DSH 0.2 releases starting with 0.2.1-alpha.1. The RC.2 source verification uses revision c2cdf419bb3a33e21dccc0879a1072cc2f5e9ac1.

The turn-tail action sends the session ID and the selected turn's opening sequence. The host checks the latest turn in that session and rejects stale or concurrent requests. For interrupted turns and quota failures, the native agent continues from the saved context when it supports that operation. Other recoverable errors use a plugin notice when the agent has no pending input. The host flushes the session before acknowledging admission.

An external tool whose outcome is unknown after a crash remains unknown in the recovered session. Check the original operation before repeating it.

Install the fixed commit reachable from the repository main branch through dsh plugin. The shared environment stores full commit ids; local source paths are not portable plugin pins.

The maintenance lockfile disables implicit peer installation and uses the current Cordis and schemastery versions. Git packages build without depending on the source checkout node_modules.
