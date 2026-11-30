// Lancement automatique sur le Mac : node scripts/blog-auto/launchd.mjs prepare | active | retire | etat
// « prepare » écrit seulement le fichier dans ~/.spark-blog : rien ne tourne tant que « active » n'a pas été lancé.
import { existsSync, rmSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { homedir, userInfo } from 'node:os'
import { join } from 'node:path'
import { HOME, REPO } from './lib.mjs'

const LABEL = 'com.spark.blog'
const draft = join(HOME, `${LABEL}.plist`)
const live = join(homedir(), 'Library/LaunchAgents', `${LABEL}.plist`)
const domain = `gui/${userInfo().uid}`
const path = [join(homedir(), '.local/bin'), '/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin'].join(':')

// Un passage par jour : un Mac en veille rattrape au réveil.
const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>${LABEL}</string>
<key>ProgramArguments</key><array><string>${process.execPath}</string><string>${join(REPO, 'scripts/blog-auto/run.mjs')}</string></array>
<key>WorkingDirectory</key><string>${HOME}</string>
<key>EnvironmentVariables</key><dict><key>PATH</key><string>${path}</string></dict>
<key>StartCalendarInterval</key><dict><key>Hour</key><integer>9</integer><key>Minute</key><integer>10</integer></dict>
<key>LowPriorityIO</key><true/>
<key>StandardOutPath</key><string>${join(HOME, 'run.log')}</string>
<key>StandardErrorPath</key><string>${join(HOME, 'run.log')}</string>
</dict></plist>
`
const ctl = (...a) => { try { return execFileSync('launchctl', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { return String(e.stderr || e.message) } }

const cmd = process.argv[2]
if (cmd === 'prepare') { writeFileSync(draft, plist); console.log('Préparé, pas activé :', draft) }
else if (cmd === 'active') { writeFileSync(live, plist); ctl('bootout', domain, live); console.log(ctl('bootstrap', domain, live) || 'Activé.') }
else if (cmd === 'retire') { ctl('bootout', domain, live); rmSync(live, { force: true }); console.log('Retiré.') }
else console.log(existsSync(live) ? ctl('print', `${domain}/${LABEL}`).split('\n').filter((l) => /state|runs|last exit/.test(l)).join('\n') : 'Pas activé.')
