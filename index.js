const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, Browsers } = require('@whiskeysockets/baileys')
const pino = require('pino')

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('sessions')

    const sock = makeWASocket({
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false, // QR MATIIN
        usePairingCode: true, // PAIRING NYALA
        browser: Browsers.macOS('Desktop'),
        auth: state,
        // FIX ERROR SSL DEPTH_ZERO
        agentOptions: { rejectUnauthorized: false }
    })

    // MINTA PAIRING CODE KALO BELUM LOGIN
    if (!sock.authState.creds.registered) {
        const phoneNumber = '6283849974815'
        setTimeout(async () => {
            let code = await sock.requestPairingCode(phoneNumber)
            code = code?.match(/.{1,4}/g)?.join('-') || code
            console.log(`\n[PAIRING CODE LU]: ${code}\n`)
        }, 3000)
    }

    sock.ev.on('creds.update', saveCreds)

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update
        if(connection === 'close') {
            const shouldReconnect = lastDisconnect.error?.output?.statusCode!== DisconnectReason.loggedOut
            console.log('Koneksi putus, nyambung lagi...', shouldReconnect)
            if(shouldReconnect) startBot()
        } else if(connection === 'open') {
            console.log('BOT UDAH ONLINE BANG 🔥')
        }
    })

    // CONTOH FITUR.menu
    sock.ev.on('messages.upsert', async (m) => {
        const msg = m.messages[0]
        if (!msg.message || msg.key.fromMe) return

        const body = msg.message.conversation || msg.message.extendedTextMessage?.text || ''
        const from = msg.key.remoteJid

        if (body === '.menu') {
            await sock.sendMessage(from, { text: 'Bot online bang 😋\n\nFitur:\n.menu\n.tomp3' })
        }
    })
}

startBot()
