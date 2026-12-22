"use client";

import { useEffect, useState } from "react";

export function SignupFields() {
  const [memberType, setMemberType] = useState("student");
  const [referralCode, setReferralCode] = useState("");
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("ref");
    if (code && /^[a-z0-9]{12}$/i.test(code)) setReferralCode(code.toLowerCase());
  }, []);
  return <>
    <label>Display name<input name="display_name" placeholder="Your display name" autoComplete="nickname" minLength={2} maxLength={48} required /></label>
    <label>Community type<select name="member_type" value={memberType} onChange={e => setMemberType(e.target.value)}>
      <option value="student">Current student</option><option value="alumni">Alumni</option><option value="visitor">Visitor</option>
    </select></label>
    {memberType === "student" && <label>Year of study (optional)<select name="year_of_study" defaultValue="">
      <option value="">Select year</option>{[1,2,3,4,5,6,7].map(year => <option key={year} value={year}>Year {year}</option>)}
    </select></label>}
    {memberType === "alumni" && <label>Alumni set (optional)<input name="alumni_set" placeholder="24/25" pattern="[0-9]{2}/[0-9]{2}" title="Use the format 24/25" /></label>}
    <label>Department (optional)<input name="department" placeholder="Your department" maxLength={80} /></label>
    <label>Referral code (optional)<input name="referral_code" placeholder="Code from a friend" value={referralCode} onChange={event => setReferralCode(event.target.value)} /></label>
  </>;
}

// The referral input identifies the inviter. The profile's own referral_code is assigned separately.
export function signupProfile(form: FormData) {
  const memberType = String(form.get("member_type") || "student");
  return {
    display_name: String(form.get("display_name") || "").trim(), member_type: memberType,
    department: String(form.get("department") || "").trim() || null,
    year_of_study: memberType === "student" && form.get("year_of_study") ? Number(form.get("year_of_study")) : null,
    alumni_set: memberType === "alumni" ? String(form.get("alumni_set") || "") || null : null,
    inviter_code: String(form.get("referral_code") || "").trim() || null,
  };
}
