export function resetPasswordEmailTemplate(
  name: string,
  resetLink: string
) {
  return `
  <!DOCTYPE html>
  <html>
    <head>
      <style>
        body {
          font-family: Arial, sans-serif;
          background-color: #f5f7fb;
          padding: 40px;
        }

        .container {
          max-width: 600px;
          margin: auto;
          background: white;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 4px 20px rgba(0,0,0,0.08);
        }

        .header {
          background: #ef4444; /* Warna merah untuk peringatan aksi */
          color: white;
          padding: 32px;
          text-align: center;
        }

        .content {
          padding: 32px;
          color: #334155;
          line-height: 1.7;
        }

        .button {
          display: inline-block;
          margin-top: 24px;
          padding: 12px 24px;
          background: #ef4444;
          color: white !important;
          text-decoration: none;
          border-radius: 10px;
          font-weight: bold;
        }

        .warning {
          margin-top: 24px;
          font-size: 12px;
          color: #64748b;
          background: #f1f5f9;
          padding: 12px;
          border-radius: 8px;
        }

        .footer {
          padding: 24px;
          text-align: center;
          font-size: 13px;
          color: #94a3b8;
        }
      </style>
    </head>

    <body>
      <div class="container">

        <div class="header">
          <h1>Reset Password 🔐</h1>
        </div>

        <div class="content">
          <h2>Hi ${name},</h2>

          <p>
            We received a request to reset your password for your Event Hub account. 
            If you did not make this request, you can safely ignore this email.
          </p>

          <p>
            To set a new password, click the button below. <b>This link will expire in 15 minutes.</b>
          </p>

          <a 
            href="${resetLink}"
            class="button"
          >
            Reset My Password
          </a>

          <div class="warning">
            If the button above does not work, copy and paste this link into your browser: 
            <br/> ${resetLink}
          </div>
        </div>

        <div class="footer">
          © 2026 Event Hub. All rights reserved.
        </div>

      </div>
    </body>
  </html>
  `;
}