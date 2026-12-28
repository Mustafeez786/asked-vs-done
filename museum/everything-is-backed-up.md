---
said: Backup every night, everything: seen working.
truth: Hundreds of documents had never been in it.
ai: Claude
by: Mustafeez786
---
The backup ran every night and the check was green. The check only asked whether one file was there and not empty. It was. The green light came from this very tool, with a check we had written too small.

Check: `cmd:test $(ls backup/docs | wc -l) -ge $(ls docs | wc -l)`
