import { MessageForm } from "@/components/auth/message-form";
export const metadata = { title: "Verify email" };
export default function VerifyPage() { return <MessageForm kind="verify" />; }
