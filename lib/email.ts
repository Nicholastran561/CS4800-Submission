import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendVerificationEmail(to: string, code: string) {
  await resend.emails.send({
    from: "BroncoBoard <verify@broncoboard.org>",
    to,
    subject: `${code} is your BroncoBoard verification code`,
    html: `
      <div style="font-family: sans-serif; max-width: 420px; padding: 24px;">
        <h2 style="margin-top: 0;">Verify your CPP email</h2>
        <p>Your BroncoBoard verification code is:</p>
        <p style="font-size: 40px; font-weight: bold; letter-spacing: 10px; margin: 16px 0;">${code}</p>
        <p style="color: #666; font-size: 14px;">
          This code expires in 10 minutes. If you didn't request this, you can safely ignore it.
        </p>
      </div>
    `,
  });
}
