"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { LoadingState } from "@/components/loading-state";
import { MediaViewer } from "./media-viewer";
import { ProfileAvatar } from "./profile-avatar";

type Profile = { id: string; display_name: string; department: string | null; avatar_url: string | null; bio: string | null };
type Details = { year_of_study: number | null; hometown: string | null; interests: string | null; social_link: string | null };

export function ProfileDetails({ profile }: { profile: Profile }) {
  const [details, setDetails] = useState<Details | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      const client = createClient();
      const [base, extra] = await Promise.all([
        client.from("profiles").select("year_of_study").eq("id", profile.id).maybeSingle(),
        client.from("profile_details").select("hometown,interests,social_link").eq("profile_id", profile.id).maybeSingle(),
      ]);
      if (!active) return;
      setDetails({ year_of_study: base.data?.year_of_study ?? null, hometown: extra.data?.hometown ?? null,
        interests: extra.data?.interests ?? null, social_link: extra.data?.social_link ?? null });
      if (base.error || extra.error) setError("Some profile details are unavailable.");
      setLoading(false);
    }
    void load().catch(() => { if (active) { setError("Some profile details are unavailable."); setLoading(false); } });
    return () => { active = false; };
  }, [profile.id]);
  return <>
    {profile.avatar_url ? <MediaViewer src={profile.avatar_url} kind="image" label={profile.display_name}>
      <ProfileAvatar name={profile.display_name} url={profile.avatar_url} size={100} />
    </MediaViewer> : <ProfileAvatar name={profile.display_name} size={100} />}
    <h2>{profile.display_name}</h2>
    {profile.bio && <p>{profile.bio}</p>}
    {loading ? <LoadingState label="Opening profile details" /> : <dl className="profile-details">
      {profile.department && <div><dt>Department</dt><dd>{profile.department}</dd></div>}
      {details?.year_of_study && <div><dt>Level</dt><dd>{details.year_of_study * 100}</dd></div>}
      {details?.hometown && <div><dt>Hometown</dt><dd>{details.hometown}</dd></div>}
      {details?.interests && <div><dt>Interests</dt><dd>{details.interests}</dd></div>}
      {details?.social_link && /^https:\/\//i.test(details.social_link) && <div><dt>Social link</dt><dd><a href={details.social_link} target="_blank" rel="noreferrer">Open profile ↗</a></dd></div>}
    </dl>}
    {error && <p role="status">{error}</p>}
  </>;
}
