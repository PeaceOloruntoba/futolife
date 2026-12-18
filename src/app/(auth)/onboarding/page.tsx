import Link from "next/link";

export default function OnboardingPage() {
  return (
    <>
      <p className="auth-kicker">Onboarding / 01 of 03</p>
      <h1>Make it yours</h1>
      <p className="auth-intro">Add your profile details now or finish them later.</p>
      <div className="auth-form">
        <label>Display name<input placeholder="Your name" /></label>
        <label>Department<input placeholder="Your department" /></label>
        <label>Year of study<select defaultValue=""><option value="">Select year</option>{[1, 2, 3, 4, 5, 6, 7].map((year) => <option key={year} value={year}>{year}</option>)}</select></label>
        <Link className="auth-primary" href="/onboarding/avatar">Choose avatar →</Link>
        <Link className="auth-secondary" href="/explore">Skip for now</Link>
      </div>
    </>
  );
}
