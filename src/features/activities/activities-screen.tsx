"use client";


import { LoadingState } from "@/components/loading-state";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { CampusBrand, CommunityHeading } from "@/features/community/ui";

type Row = Record<string, unknown>;
type WalletEntry = { id: string; type: string; delta: number; xp: number; createdAt: string; source: string };
type Winner = { id: string; name: string; avatar: string | null; rank: number; score: number; reward: number; week: string };
const asRecord = (value: unknown): Row => value && typeof value === "object" && !Array.isArray(value) ? value as Row : {};
const asNumber = (...values: unknown[]) => values.find(value => typeof value === "number" && Number.isFinite(value)) as number | undefined;
const rows = (value: unknown): Row[] => Array.isArray(value) ? value.map(asRecord) : [];
const fln = (amount: number) => `${amount.toLocaleString()} FLN`;
const title = (entry: string) => ({ challenge_reward: "Challenge reward", referral_reward: "Referral reward", leaderboard_reward: "Weekly leaderboard reward", store_purchase: "Store purchase", ride_ticket_use: "Ride ticket used", admin_adjustment: "Balance adjustment" }[entry] || entry.replaceAll("_", " "));

export function ActivitiesScreen({ leaderboard = false }: { leaderboard?: boolean }) {
  const client = useMemo(() => createClient(), []);
  const [busy, setBusy] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  const [xp, setXp] = useState<number | null>(null);
  const [streak, setStreak] = useState<number | null>(null);
  const [claimed, setClaimed] = useState(false);
  const [dailyChallengeId, setDailyChallengeId] = useState("");
  const [dailyReward, setDailyReward] = useState<number | null>(null);
  const [history, setHistory] = useState<WalletEntry[]>([]);
  const [winners, setWinners] = useState<Winner[]>([]);
  const [referralCode, setReferralCode] = useState("");
  const [referralCount, setReferralCount] = useState<number | null>(null);

  const load = useCallback(async () => {
    setBusy(true); setError("");
    try {
      const { data: auth, error: authError } = await client.auth.getUser();
      if (authError || !auth.user) throw new Error("Sign in to view your FLN balance and rewards.");
      if (leaderboard) {
        const { data, error: queryError } = await client.from("weekly_leaderboard_winners").select("cycle_start,profile_id,rank,display_name,avatar_url,score,reward,paid_at").order("cycle_start", { ascending: false }).order("rank", { ascending: true }).limit(50);
        if (queryError) throw queryError;
        const latestWeek = (data || []).reduce<string | null>((latest, row) => !latest || row.cycle_start > latest ? row.cycle_start : latest, null);
        setWinners((data || []).filter(row => row.cycle_start === latestWeek).map(row => ({ id: row.profile_id, name: row.display_name, avatar: row.avatar_url, rank: row.rank, score: row.score, reward: row.reward, week: row.cycle_start })));
        return;
      }

      const [{ data: state, error: stateError }, { data: ledger, error: ledgerError }, { data: profile, error: profileError }] = await Promise.all([
        client.rpc("get_game_state"),
        client.from("game_wallet_ledger").select("id,entry_type,coins_delta,xp_delta,source_id,created_at").eq("profile_id", auth.user.id).order("created_at", { ascending: false }).limit(100),
        client.from("profiles").select("referral_code").eq("id", auth.user.id).maybeSingle(),
      ]);
      if (stateError) throw stateError;
      if (ledgerError) throw ledgerError;
      if (profileError) throw profileError;
      const game = asRecord(state);
      const wallet = asRecord(game.wallet);
      const progress = asRecord(game.progress);
      const challenges = rows(game.challenges ?? game.missions);
      const login = challenges.find(item => item.challenge_type === "daily_login" || item.type === "daily_login" || item.id === "daily_login" || item.id === "daily-check-in");
      setDailyChallengeId(String(login?.id || ""));
      setDailyReward(asNumber(login?.coin_reward, login?.coins_reward, login?.reward) ?? null);
      setClaimed(Boolean(login?.claimed ?? login?.completed ?? login?.claimed_today ?? login?.is_claimed));
      setBalance(asNumber(wallet.coins, wallet.balance, wallet.coin_balance, wallet.balance_coins, game.coins, game.balance, game.balance_coins, game.coin_balance) ?? null);
      setXp(asNumber(wallet.xp, wallet.total_xp, game.xp, game.total_xp) ?? null);
      setStreak(asNumber(progress.daily_streak, game.daily_streak, game.streak) ?? null);
      setHistory((ledger || []).map(row => ({ id: row.id, type: row.entry_type, delta: row.coins_delta, xp: row.xp_delta || 0, source: row.source_id, createdAt: row.created_at })));
      const code = typeof profile?.referral_code === "string" ? profile.referral_code : "";
      setReferralCode(code);
      const { count, error: referralsError } = await client.from("referrals").select("id", { count: "exact", head: true }).eq("referrer_id", auth.user.id);
      if (!referralsError) setReferralCount(count ?? 0);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Rewards could not be loaded. Please try again.");
    } finally { setBusy(false); }
  }, [client, leaderboard]);

  useEffect(() => { void load(); }, [load]);

  const claimDaily = async () => {
    if (!dailyChallengeId || claiming) return;
    setClaiming(true); setNotice(""); setError("");
    try {
      const { error: claimError } = await client.rpc("claim_game_challenge", { p_challenge_id: dailyChallengeId, p_request_id: crypto.randomUUID() });
      if (claimError) throw claimError;
      setNotice("Daily sign-in reward added to your wallet.");
      await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The daily reward could not be claimed."); }
    finally { setClaiming(false); }
  };

  const copyReferral = async () => {
    if (!referralCode) return;
    const link = `${window.location.origin}/auth/signup?ref=${encodeURIComponent(referralCode)}`;
    try { await navigator.clipboard.writeText(link); setNotice("Referral link copied."); }
    catch { setNotice(link); }
  };

  return <main className="community-page activities-page"><CampusBrand />
    <CommunityHeading eyebrow="Me / Campus activity" title={leaderboard ? "Leaderboard" : "Rewards & activity"}
      description={leaderboard ? "The latest completed weekly campus standings and FLN payouts." : "Your FutoLife Naira wallet, daily sign-in and reward history."}
      action={<Link className="community-secondary" href={leaderboard ? "/activities" : "/leaderboard"}>{leaderboard ? "My rewards" : "Leaderboard"} →</Link>} />
    <nav className="activity-nav" aria-label="Activity views"><Link href="/activities" aria-current={!leaderboard ? "page" : undefined}>My rewards</Link><Link href="/activities/events">Campus events</Link><Link href="/leaderboard" aria-current={leaderboard ? "page" : undefined}>Leaderboard</Link></nav>
    {error && <p className="reward-alert" role="alert">{error}</p>}{notice && <p className="reward-notice" role="status">{notice}</p>}
    {leaderboard ? <section className="community-card activity-panel"><p className="community-kicker">Weekly standings</p><h2>Top players</h2>{busy ? <LoadingState label="Loading leaderboard" /> : winners.length ? <div className="activity-list">{winners.map(w => <div key={w.id}><strong>#{w.rank} · {w.name}<small>Week of {new Date(`${w.week}T12:00:00`).toLocaleDateString()}</small></strong><span>{w.score.toLocaleString()} points</span><b>{fln(w.reward)}</b></div>)}</div> : <p className="admin-empty">No completed weekly leaderboard is available yet.</p>}<p className="settings-hint">Payouts shown here come from finalized weekly results.</p></section> : <>
      <section className="reward-summary">
        <article className="community-card reward-wallet"><p className="community-kicker">Your wallet</p><strong>{busy ? "…" : balance === null ? "Unavailable" : fln(balance)}</strong><span>FutoLife Naira · in-app points</span>{xp !== null && <small>{xp.toLocaleString()} XP</small>}</article>
        <article className="community-card reward-daily"><p className="community-kicker">Daily sign-in</p><h2>{claimed ? "Claimed today" : "Your daily reward is ready"}</h2><p>{streak === null ? "Sign in daily to keep your streak going." : `${streak} day${streak === 1 ? "" : "s"} current streak`}{dailyReward !== null ? ` · ${fln(dailyReward)}` : ""}</p><button className="community-primary" disabled={claimed || claiming || busy || !dailyChallengeId} onClick={claimDaily}>{claimed ? "Collected" : claiming ? "Collecting…" : "Collect daily reward"}</button>{!dailyChallengeId && !busy && <small>Daily sign-in reward is not available from the game service right now.</small>}</article>
      </section>
      <section className="reward-lower">
        <article className="community-card activity-panel"><p className="community-kicker">Wallet ledger</p><h2>Reward history</h2>{busy ? <LoadingState label="Loading transactions" /> : history.length ? <div className="activity-list">{history.map(item => <div key={item.id}><strong>{title(item.type)}<small>{item.source.replaceAll("_", " ")}{item.xp ? ` · +${item.xp} XP` : ""}</small></strong><span>{new Date(item.createdAt).toLocaleString()}</span><b className={item.delta < 0 ? "reward-negative" : ""}>{item.delta > 0 ? "+" : ""}{fln(item.delta)}</b></div>)}</div> : <p>No wallet activity yet. Your claimed rewards will appear here.</p>}</article>
        <article className="community-card referral-card"><p className="community-kicker">Invite friends</p><h2>Earn together</h2><p>Share your personal referral link. Eligible referrals are credited by the rewards service.</p><div className="referral-code">{referralCode || (busy ? "Loading…" : "No referral code available")}</div><button className="community-primary" disabled={!referralCode} onClick={copyReferral}>Copy referral link</button><p className="referral-count">{referralCount === null ? "Referral totals unavailable" : `${referralCount} friend${referralCount === 1 ? "" : "s"} joined`}</p></article>
      </section>
    </>}
  </main>;
}
