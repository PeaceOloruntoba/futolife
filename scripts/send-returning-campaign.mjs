import { createClient } from "@supabase/supabase-js";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { returningToFutoLifeHtml, returningToFutoLifeText } from "../src/lib/email/returning-to-futolife.mjs";

const sendMode = process.argv.includes("--send");
const pageSize = 1000;
const resendBatchSize = 100;
const sender = "FutoLife App <no-reply@futolife.app>";
const subject = "A little update from FUTO Life";

function requiredEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is missing. Add it to .env and try again.`);
  return value;
}

function firstNameFrom(user, profile) {
  const displayName = profile?.display_name || user.user_metadata?.display_name || "";
  return displayName.trim().split(/\s+/)[0] || "there";
}

async function fetchConfirmedRecipients(admin) {
  const users = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: pageSize });
    if (error) throw new Error(`Could not load users from Supabase: ${error.message}`);
    users.push(...data.users);
    if (data.users.length < pageSize) break;
  }

  const confirmed = users.filter(user => user.email && user.email_confirmed_at);
  const profilesById = new Map();
  for (let offset = 0; offset < confirmed.length; offset += 500) {
    const batch = confirmed.slice(offset, offset + 500);
    if (!batch.length) continue;
    const { data, error } = await admin
      .from("profiles")
      .select("id,display_name")
      .in("id", batch.map(user => user.id));
    if (error) throw new Error(`Could not load profile names: ${error.message}`);
    for (const profile of data ?? []) profilesById.set(profile.id, profile);
  }

  const seenEmails = new Set();
  return confirmed.flatMap(user => {
    const email = user.email.trim();
    const dedupeKey = email.toLowerCase();
    if (!email || seenEmails.has(dedupeKey)) return [];
    seenEmails.add(dedupeKey);
    return [{ email, firstName: firstNameFrom(user, profilesById.get(user.id)) }];
  });
}

async function sendBatch(recipients, apiKey, batchNumber, totalBatches) {
  const payload = recipients.map(({ email, firstName }) => ({
    from: sender,
    to: [email],
    subject,
    html: returningToFutoLifeHtml(firstName),
    text: returningToFutoLifeText(firstName),
  }));
  const response = await fetch("https://api.resend.com/emails/batch", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`Resend batch ${batchNumber}/${totalBatches} failed (${response.status}): ${result.message ?? JSON.stringify(result)}`);
  }
  console.log(`Resend accepted batch ${batchNumber}/${totalBatches} (${recipients.length} emails).`);
  return result;
}

async function main() {
  const supabaseUrl = requiredEnv("NEXT_PUBLIC_SUPABASE_URL");
  const serviceRoleKey = requiredEnv("SUPABASE_SERVICE_ROLE_KEY");
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const recipients = await fetchConfirmedRecipients(admin);

  console.log(`\nAudience: ${recipients.length} unique users with confirmed email addresses.`);
  console.table(recipients.map(({ email, firstName }) => ({ firstName, email })));
  if (!recipients.length) {
    console.log("No recipients found; nothing to send.");
    return;
  }

  if (!sendMode) {
    console.log("\nPreview only. Run `npm run email:campaign:send` to send this campaign.");
    return;
  }

  const apiKey = requiredEnv("RESEND_API_KEY");
  if (!stdin.isTTY) throw new Error("Send mode requires an interactive terminal for the final confirmation.");
  const prompt = createInterface({ input: stdin, output: stdout });
  const answer = await prompt.question(`\nSend this email to all ${recipients.length} listed users? Type SEND to continue: `);
  prompt.close();
  if (answer.trim() !== "SEND") {
    console.log("Cancelled; no emails were sent.");
    return;
  }

  const batches = Array.from({ length: Math.ceil(recipients.length / resendBatchSize) }, (_, index) =>
    recipients.slice(index * resendBatchSize, (index + 1) * resendBatchSize));
  for (const [index, batch] of batches.entries()) {
    await sendBatch(batch, apiKey, index + 1, batches.length);
  }
  console.log("Campaign send completed.");
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : "Campaign failed.");
  process.exitCode = 1;
});
