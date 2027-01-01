import nodemailer from 'nodemailer'

const port = Number(process.env.SMTP_PORT || 587)
const transport = nodemailer.createTransport({
  host:process.env.SMTP_HOST || 'smtp-relay.brevo.com',
  port, secure:port===465, requireTLS:true,
  connectionTimeout:10000, socketTimeout:15000,
  auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASS}
})

export async function sendCode(to,purpose,code){
  if (process.env.NODE_ENV==='development' && !process.env.SMTP_USER) {
    console.log('Local '+purpose+' code',code)
    return
  }
  await transport.sendMail({
    from:process.env.SENDER_EMAIL,to,
    subject:'PerfectMe '+purpose+' code',
    text:'Your PerfectMe '+purpose+' code is '+code+'. It expires in 15 minutes. If you did not request it, ignore this message.'
  })
}
