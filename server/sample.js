export function sample() {
  return [
    ["Linear", "Product Designer", "Remote", "Interview", 1],
    ["Stripe", "Frontend Engineer", "Bengaluru", "Applied", 3],
    ["Figma", "Design Engineer", "Remote", "Saved", null],
    ["Notion", "Full Stack Engineer", "Hyderabad", "Offer", 2],
    ["Spotify", "Web Developer", "Mumbai", "Applied", -1],
    ["Vercel", "Frontend Engineer", "Remote", "Interview", 4],
    ["Dropbox", "Product Engineer", "Remote", "Closed", null],
    ["Airbnb", "UI Engineer", "Bengaluru", "Saved", null],
  ]
    .reverse()
    .map(([company, role, location, stage, offset]) => ({
      company,
      role,
      location,
      stage,
      date:
        offset === null
          ? ""
          : new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10),
      notes: "",
    }));
}
