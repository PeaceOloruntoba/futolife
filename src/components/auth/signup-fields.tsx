export function SignupFields() {
  return (
    <>
      <label>Display name<input name="display_name" placeholder="Your display name" autoComplete="nickname" required /></label>
      <label>User type
        <select name="user_type" defaultValue="current_student">
          <option value="current_student">Current student</option>
          <option value="alumni">Alumni</option>
          <option value="visitor">Visitor</option>
        </select>
      </label>
      <label>Referral code (optional)<input name="referral_code" placeholder="Enter referral code" /></label>
      <label>Year of study (optional)
        <select name="year_of_study" defaultValue="">
          <option value="">Select year</option>
          {Array.from({ length: 7 }, (_, index) => index + 1).map((year) => <option key={year} value={year}>{year} year</option>)}
        </select>
      </label>
      <label>Department (optional)<input name="department" placeholder="Your department" /></label>
    </>
  );
}
