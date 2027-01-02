# When something is missing or fails

Everything is downloaded into `~/.explanatory-videos`, except the browser, which goes into Playwright's own cache. Tell the user in plain words what is missing and what you suggest, wait for their yes, and run the commands yourself.

| Problem                                  | What to do                                                                                                                                                  |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No Node.js, too old, or without npm      | `nv node` downloads a private copy. One they already have stays as it is.                                                                                   |
| Blocked by a sandbox                     | Run `nv` outside it, with the user's permission. Errors with `EPERM`, `EROFS` or `mkdir` usually mean this.                                                 |
| No internet, or a blocked download       | In a sandbox, ask for network access and run it again. Needed: `nodejs.org`, `registry.npmjs.org`, `cdn.playwright.dev`, `github.com` and `huggingface.co`. |
| Company network                          | Set `HTTPS_PROXY`, and `NODE_EXTRA_CA_CERTS` to the company's certificate file.                                                                             |
| Only the browser is blocked              | `nv setup` uses their Chrome or Edge if they have one.                                                                                                      |
| The free voice is blocked or doesn't run | Use Murf or ElevenLabs, or no narration.                                                                                                                    |
| Can't write to the home folder           | Set `EXPLANATORY_VIDEOS_HOME` to an allowed folder, for every command.                                                                                      |
| Little disk space                        | Murf and ElevenLabs don't need the free voice, which saves 600 MB.                                                                                          |
| Linux libraries are missing              | The message has the command. It needs `sudo`, so the user runs it.                                                                                          |
| An interrupted download                  | Run the same command again.                                                                                                                                 |
| Alpine Linux, 32-bit systems             | Not supported: there is no browser for them.                                                                                                                |

If nothing helps, say what failed and offer the finished script, so the work isn't lost.
