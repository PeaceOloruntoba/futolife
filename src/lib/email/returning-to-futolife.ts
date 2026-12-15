const siteUrl = "https://futolife.app";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function returningToFutoLifeHtml(firstName: string) {
  const safeName = escapeHtml(firstName.trim() || "there");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="x-apple-disable-message-reformatting">
    <title>A little update from FUTO Life</title>
    <style>
      body { margin: 0; padding: 0; background: #f3f5f2; }
      table { border-collapse: collapse; }
      img { border: 0; display: block; }
      @media only screen and (max-width: 600px) {
        .page-pad { padding: 18px 10px !important; }
        .card-pad { padding: 28px 22px !important; }
        .footer-pad { padding: 20px 16px !important; }
        .headline { font-size: 27px !important; line-height: 1.2 !important; }
        .cta { display: block !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background:#f3f5f2;font-family:Arial,Helvetica,sans-serif;color:#20251f;-webkit-text-size-adjust:100%;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
      We’ve been improving FUTO Life, and Study Together is on the way.
    </div>
    <table role="presentation" width="100%" style="background:#f3f5f2;">
      <tr><td class="page-pad" align="center" style="padding:42px 16px;">
        <table role="presentation" width="600" style="width:100%;max-width:600px;">
          <tr><td style="padding:0 0 16px 4px;">
            <table role="presentation"><tr>
              <td width="42" height="42" align="center" valign="middle" style="width:42px;height:42px;border-radius:13px;background:#f2b84b;color:#17150e;font-size:20px;font-weight:800;">F</td>
              <td style="padding-left:11px;color:#252a24;font-size:15px;font-weight:800;letter-spacing:.04em;">FUTO LIFE</td>
            </tr></table>
          </td></tr>
          <tr><td class="card-pad" style="padding:40px 42px 36px;background:#ffffff;border:1px solid #e5e9e3;border-radius:20px;">
            <p style="margin:0 0 12px;color:#8a641c;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;">A note from FUTO Life</p>
            <h1 class="headline" style="margin:0 0 24px;color:#20251f;font-size:34px;line-height:1.15;letter-spacing:-.6px;">Your campus story is still unfolding.</h1>
            <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Hello ${safeName},</p>
            <p style="margin:0 0 16px;color:#4d554c;font-size:15px;line-height:1.75;">It’s been a little while since you last visited FUTO Life, and we thought it was a good time to reach out.</p>
            <p style="margin:0 0 16px;color:#4d554c;font-size:15px;line-height:1.75;">We’ve been working behind the scenes, listening to feedback and making improvements to give you a better experience on the platform.</p>
            <table role="presentation" width="100%" style="margin:24px 0;background:#f7f5ef;border:1px solid #eee7d7;border-radius:14px;">
              <tr><td style="padding:20px 22px;">
                <p style="margin:0 0 7px;color:#8a641c;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;">Coming soon</p>
                <h2 style="margin:0 0 8px;color:#252a24;font-size:20px;line-height:1.3;">Study Together</h2>
                <p style="margin:0;color:#596055;font-size:14px;line-height:1.65;">A new way to connect with FUTO students, create or join study groups, and make studying more collaborative.</p>
              </td></tr>
            </table>
            <p style="margin:0 0 16px;color:#4d554c;font-size:15px;line-height:1.75;">There’s more happening on FUTO Life, and we’d love for you to be part of it. If you haven’t visited in a while, take a moment to come back and see what’s new.</p>
            <table role="presentation" style="margin:26px 0 24px;"><tr><td bgcolor="#f2b84b" style="border-radius:10px;">
              <a class="cta" href="${siteUrl}" style="display:inline-block;padding:15px 22px;border:1px solid #f2b84b;border-radius:10px;color:#17150e;font-size:15px;font-weight:800;text-decoration:none;">Explore FUTO Life&nbsp; →</a>
            </td></tr></table>
            <p style="margin:0 0 20px;color:#4d554c;font-size:15px;line-height:1.75;">We’re building FUTO Life with students in mind, and your experience, feedback, and participation matter to us.</p>
            <p style="margin:0;color:#252a24;font-size:15px;line-height:1.7;">See you on campus!<br><strong>The FUTO Life Team</strong></p>
          </td></tr>
          <tr><td class="footer-pad" align="center" style="padding:22px 16px 0;color:#737b70;font-size:12px;line-height:1.7;">
            <strong style="color:#596055;">Explore your campus. Find your people. Make your story.</strong><br>
            FUTO Life · <a href="${siteUrl}" style="color:#596055;text-decoration:underline;">futolife.app</a>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}

export function returningToFutoLifeText(firstName: string) {
  const name = firstName.trim() || "there";
  return `Hello ${name},\n\nIt's been a little while since you last visited FUTO Life, and we thought it was a good time to reach out.\n\nWe've been working behind the scenes, listening to feedback and making improvements to give you a better experience on the platform.\n\nWe're also preparing to introduce Study Together — a new way to connect with other FUTO students, create or join study groups, and make studying a more collaborative experience.\n\nThere's more happening on FUTO Life, and we'd love for you to be part of it. If you haven't visited in a while, take a moment to come back and see what's new.\n\nExplore FUTO Life: ${siteUrl}\n\nWe're building FUTO Life with students in mind, and your experience, feedback, and participation matter to us.\n\nSee you on campus!\nThe FUTO Life Team\n\nExplore your campus. Find your people. Make your story.`;
}
