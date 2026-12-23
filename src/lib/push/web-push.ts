import { createCipheriv, createECDH, createPrivateKey, createSign, hkdfSync, randomBytes } from "node:crypto";

type Subscription = { endpoint: string; p256dh: string; auth: string };
const fromUrl = (value: string) => Buffer.from(value.replace(/-/g, "+").replace(/_/g, "/"), "base64");
const toUrl = (value: Buffer) => value.toString("base64url");

function vapidToken(endpoint: string) {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) throw new Error("Web push VAPID keys are not configured.");
  const point = fromUrl(publicKey);
  if (point.length !== 65 || point[0] !== 4) throw new Error("VAPID_PUBLIC_KEY must be an uncompressed P-256 public key.");
  const header = toUrl(Buffer.from(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = toUrl(Buffer.from(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60, sub: subject })));
  const input = `${header}.${claims}`;
  const key = createPrivateKey({ key: { kty: "EC", crv: "P-256", d: toUrl(fromUrl(privateKey)), x: toUrl(point.subarray(1, 33)), y: toUrl(point.subarray(33, 65)) }, format: "jwk" });
  const signature = createSign("SHA256").update(input).end().sign({ key, dsaEncoding: "ieee-p1363" });
  return `vapid t=${input}.${toUrl(signature)}, k=${publicKey}`;
}

function encryptPayload(subscription: Subscription, payload: Buffer) {
  const receiverPublic = fromUrl(subscription.p256dh);
  const authSecret = fromUrl(subscription.auth);
  if (receiverPublic.length !== 65 || authSecret.length < 16) throw new Error("Push subscription keys are invalid.");
  const sender = createECDH("prime256v1"); sender.generateKeys();
  const senderPublic = sender.getPublicKey();
  const sharedSecret = sender.computeSecret(receiverPublic);
  const keyInfo = Buffer.concat([Buffer.from("WebPush: info\0"), receiverPublic, senderPublic]);
  const ikm = Buffer.from(hkdfSync("sha256", sharedSecret, authSecret, keyInfo, 32));
  const salt = randomBytes(16);
  const contentKey = Buffer.from(hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16));
  const nonce = Buffer.from(hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: nonce\0"), 12));
  const cipher = createCipheriv("aes-128-gcm", contentKey, nonce);
  const encrypted = Buffer.concat([cipher.update(Buffer.concat([payload, Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);
  const header = Buffer.alloc(21);
  salt.copy(header, 0); header.writeUInt32BE(4096, 16); header[20] = senderPublic.length;
  return Buffer.concat([header, senderPublic, encrypted]);
}

export async function sendWebPush(subscription: Subscription, payload: unknown) {
  const response = await fetch(subscription.endpoint, {
    method: "POST",
    headers: { Authorization: vapidToken(subscription.endpoint), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400" },
    body: encryptPayload(subscription, Buffer.from(JSON.stringify(payload))),
    signal: AbortSignal.timeout(10_000),
  });
  return response.status;
}
