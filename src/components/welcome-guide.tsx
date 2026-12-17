"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FiArrowRight,
  FiAward,
  FiBell,
  FiBookOpen,
  FiCamera,
  FiDownload,
  FiHelpCircle,
  FiMap,
  FiMessageCircle,
  FiMove,
  FiUser,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { useAuthSession } from "@/components/auth-session-provider";
import { notify } from "@/lib/notify";

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
const tour = [
  { path: "/explore", selector: "#cam-first", label: "CAMERA", icon: FiCamera, preview: "campus", title: "See campus your way", body: "Switch between first-person and third-person views without leaving Explore." },
  { path: "/explore", selector: ".dock-action-primary", label: "NAVIGATION", icon: FiMap, preview: "map", title: "Find your next stop", body: "Search the campus directory, locate a place on the map and preview a route in one view." },
  { path: "/explore", selector: ".world", label: "MOVEMENT", icon: FiMove, preview: "campus", title: "Move on your terms", body: "Use WASD on desktop or the on-screen controls on mobile to move around campus. Drag to look around." },
  { path: "/community/feed", selector: ".social-content", label: "COMMUNITY", icon: FiUsers, preview: "community", title: "Join the community", body: "Browse campus posts, react and comment. You can follow hashtags and tag friends with @." },
  { path: "/community/messages", selector: ".chat-sidebar", label: "MESSAGES", icon: FiMessageCircle, preview: "community", title: "Open your conversations", body: "Your newest conversations appear first. You can message friends and create group chats from here." },
  { path: "/community/profile", selector: ".social-content", label: "PROFILE", icon: FiUser, preview: "community", title: "Set up your profile", body: "Add a profile photo and details so friends can recognize you around FUTO Life." },
  { path: "/leaderboard", selector: ".leaderboard-overview", label: "LEADERBOARD", icon: FiAward, preview: "community", title: "See the weekly leaderboard", body: "Helpful posts, comments and positive connections earn points. The top five earn up to 100 FLN and are featured every Saturday at 23:50 WAT." },
];

export function WelcomeGuide() {
  const { status, userId } = useAuthSession();
  const pathname = usePathname();
  const router = useRouter();
  const [tourStep, setTourStep] = useState<number | null>(null);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installOpen, setInstallOpen] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [notificationStatus, setNotificationStatus] = useState<NotificationPermission | "unsupported">("default");
  const [helpOpen, setHelpOpen] = useState(false);
  const startedRef = useRef(false);
  const shownInstallRef = useRef(false);
  const tourKey = userId ? `futolife:tour:${userId}` : null;
  const installKey = userId ? `futolife:install-nudge:${userId}` : null;

  const installApp = useCallback(async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      setInstallPrompt(null);
      if (choice.outcome === "accepted") { setInstalled(true); if (installKey) localStorage.setItem(installKey, "installed"); }
      return;
    }
    notify("Use your browser menu and choose ‘Add to Home screen’ or ‘Install FUTO Life’.");
  }, [installKey, installPrompt]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const rememberPrompt = (event: Event) => { event.preventDefault(); setInstallPrompt(event as InstallPromptEvent); };
    const rememberInstall = () => { setInstalled(true); setInstallOpen(false); if (installKey) localStorage.setItem(installKey, "installed"); };
    const requestInstall = () => { void installApp(); };
    window.addEventListener("beforeinstallprompt", rememberPrompt);
    window.addEventListener("appinstalled", rememberInstall);
    window.addEventListener("futolife-install-request", requestInstall);
    const notificationTimer = window.setTimeout(() => {
      if ("Notification" in window) setNotificationStatus(window.Notification.permission);
      else setNotificationStatus("unsupported");
    }, 0);
    if ("serviceWorker" in navigator) void navigator.serviceWorker.register("/notifications-sw.js").catch(() => {});
    return () => { window.clearTimeout(notificationTimer); window.removeEventListener("beforeinstallprompt", rememberPrompt); window.removeEventListener("appinstalled", rememberInstall); window.removeEventListener("futolife-install-request", requestInstall); };
  }, [installApp, installKey, installPrompt]);

  useEffect(() => {
    if (status !== "signed-in" || !tourKey || startedRef.current) return;
    startedRef.current = true;
    if (!localStorage.getItem(tourKey)) {
      const timer = window.setTimeout(() => setTourStep(0), 0);
      return () => window.clearTimeout(timer);
    }
  }, [status, tourKey]);

  useEffect(() => {
    const handleTourRequest = () => {
      startedRef.current = true;
      setTourStep(0);
    };
    window.addEventListener("futolife-tour-request", handleTourRequest);
    return () => window.removeEventListener("futolife-tour-request", handleTourRequest);
  }, []);

  useEffect(() => {
    if (status !== "signed-in" || !installKey || shownInstallRef.current || tourStep !== null) return;
    const existing = localStorage.getItem(installKey);
    if (existing === "installed" || existing === "dismissed") return;
    const timer = window.setTimeout(() => { setInstallOpen(true); shownInstallRef.current = true; }, 45000);
    return () => window.clearTimeout(timer);
  }, [installKey, status, tourStep]);

  useEffect(() => {
    const clearHighlights = () => {
      document.querySelectorAll(".tour-highlight").forEach(node => node.classList.remove("tour-highlight"));
      document.querySelector<HTMLIFrameElement>(".world")
        ?.contentDocument?.querySelectorAll(".tour-highlight")
        .forEach(node => node.classList.remove("tour-highlight"));
    };
    clearHighlights();
    if (tourStep === null) return;
    const step = tour[tourStep];
    if (!step || pathname !== step.path) return;
    const timer = window.setTimeout(() => {
      const target = document.querySelector(step.selector)
        ?? document.querySelector<HTMLIFrameElement>(".world")?.contentDocument?.querySelector(step.selector);
      target?.classList.add("tour-highlight");
    }, 250);
    return () => {
      window.clearTimeout(timer);
      clearHighlights();
    };
  }, [pathname, tourStep]);

  function finishTour() {
    document.querySelectorAll(".tour-highlight").forEach(node => node.classList.remove("tour-highlight"));
    document.querySelector<HTMLIFrameElement>(".world")
      ?.contentDocument?.querySelectorAll(".tour-highlight")
      .forEach(node => node.classList.remove("tour-highlight"));
    if (tourKey) localStorage.setItem(tourKey, "done");
    setTourStep(null);
  }

  function moveTour(direction: 1 | -1) {
    if (tourStep === null) return;
    const next = tourStep + direction;
    if (next < 0) return;
    if (next >= tour.length) { finishTour(); return; }
    const step = tour[next];
    setTourStep(next);
    if (pathname !== step.path) router.push(step.path);
  }

  async function enableNotifications() {
    if (!("Notification" in window)) { setNotificationStatus("unsupported"); return; }
    const permission = await window.Notification.requestPermission();
    setNotificationStatus(permission);
    if (permission === "granted" && userId) {
      localStorage.setItem(`futolife:web-notifications:${userId}`, "enabled");
      window.dispatchEvent(new Event("futolife-notification-preference"));
      notify("Browser notifications are enabled on this device.");
    } else if (permission === "denied") notify("Allow notifications in your browser’s site settings to turn them on.");
  }

  if (status !== "signed-in") return null;
  if (tourStep !== null) {
    const step = tour[tourStep];
    const StepIcon = step.icon;
    return (
      <div className="welcome-guide-scrim">
        <section className="welcome-guide-card" role="dialog" aria-modal="true" aria-labelledby="welcome-guide-title">
          <div className={`welcome-guide-preview welcome-guide-preview-${step.preview}`}>
            <div className="welcome-guide-map-art" aria-hidden="true" />
            <span className="welcome-guide-brand">FUTO LIFE / TOUR</span>
            <button className="welcome-guide-close" onClick={finishTour} aria-label="Close tour"><FiX /></button>
            <div className="welcome-guide-step-label">
              <span className="welcome-guide-step-icon"><StepIcon /></span>
              <span><b>{String(tourStep + 1).padStart(2, "0")} / {step.label}</b><small>QUICK START GUIDE</small></span>
            </div>
          </div>
          <div className="welcome-guide-content">
            <h2 id="welcome-guide-title">{step.title}</h2>
            <p>{step.body}</p>
            <div className="welcome-guide-pagination" aria-label={`Step ${tourStep + 1} of ${tour.length}`}>
              <div className="welcome-guide-dots">
                {tour.map((item, index) => (
                  <span key={item.label} className={index === tourStep ? "active" : ""} />
                ))}
              </div>
              <span>{String(tourStep + 1).padStart(2, "0")} / {String(tour.length).padStart(2, "0")}</span>
            </div>
            <div className="welcome-guide-actions">
              {tourStep === 0
                ? <button className="welcome-guide-skip" onClick={finishTour}>Skip tour</button>
                : <button className="welcome-guide-back" onClick={() => moveTour(-1)}>Back</button>}
              <button className="welcome-guide-next" onClick={() => moveTour(1)}>
                {tourStep === tour.length - 1 ? "Start exploring" : "Next"}
                <FiArrowRight />
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }
  return <>
    <div className={`navigation-help${pathname === "/explore" ? " is-explore" : ""}`}>
      {helpOpen && <div className="navigation-help-panel"><div><FiBookOpen/><b>Navigation help</b></div><p>Replay the guided tour or jump straight to a FUTO Life destination.</p><button className="navigation-help-replay" onClick={() => { setHelpOpen(false); setTourStep(0); }}><FiArrowRight/> Replay navigation tour</button><Link href="/explore">Explore campus <span>↗</span></Link><Link href="/community">Community <span>↗</span></Link><Link href="/opportunities">Opportunities <span>↗</span></Link><Link href="/leaderboard">Weekly leaderboard <span>↗</span></Link></div>}
      <button className="navigation-help-trigger" aria-expanded={helpOpen} aria-label={helpOpen ? "Close navigation help" : "Open navigation help"} onClick={() => setHelpOpen(open => !open)}><FiHelpCircle/><span>Help &amp; tour</span></button>
    </div>
    {installOpen && !installed && <div className="install-nudge-scrim"><section className="install-nudge-card" role="dialog" aria-modal="true" aria-labelledby="install-nudge-title"><button className="install-nudge-close" aria-label="Dismiss" onClick={() => { setInstallOpen(false); if (installKey) localStorage.setItem(installKey, "dismissed"); }}><FiX/></button><span className="install-nudge-icon"><FiDownload/></span><h2 id="install-nudge-title">Keep FUTO Life close</h2><p>Add FUTO Life to your home screen for quick access. You can also enable message and friend request notifications on this device.</p><div className="install-nudge-actions"><button className="primary" onClick={() => void installApp()}><FiDownload/>{installPrompt ? "Add to home screen" : "How to install"}</button>{notificationStatus !== "granted" && notificationStatus !== "unsupported" && <button className="secondary" onClick={() => void enableNotifications()}><FiBell/>Enable notifications</button>}</div><small>Notifications are optional and can be changed in browser settings.</small></section></div>}
  </>;
}
