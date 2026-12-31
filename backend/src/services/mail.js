const nodemailer = require('nodemailer')
exports.createTransport = (options) => {
  if (!process.env.LOCAL_MAIL_FILE || process.env.NODE_ENV !== 'development')
    return nodemailer.createTransport(options)
  return {
    async sendMail(message) {
      await require('node:fs/promises').writeFile(
        process.env.LOCAL_MAIL_FILE,
        new Date().toISOString() + '\n' + message.text + '\n',
        { mode: 0o600 },
      )
      return { accepted: [message.to] }
    },
  }
}
