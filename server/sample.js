import { localDay, stages } from "../shared.js";
export function sample() {
  return [
    ["Figma", "Product Designer", "Remote", "Saved", 3, "Review portfolio"],
    [
      "Stripe",
      "Frontend Engineer",
      "Bengaluru",
      "Applied",
      0,
      "Email recruiter",
    ],
    ["Linear", "Design Engineer", "Remote", "Interview", 1, "Technical round"],
    ["Notion", "Full Stack Engineer", "Hyderabad", "Offer", 2, "Review offer"],
    ["Spotify", "Web Developer", "Mumbai", "Applied", -1, "Check in with HR"],
    ["Vercel", "Frontend Engineer", "Remote", "Interview", 4, "Meet the team"],
    ["Dropbox", "Product Engineer", "Remote", "Closed", null, ""],
    ["Airbnb", "UI Engineer", "Bengaluru", "Saved", null, ""],
    [
      "Framer",
      "Creative Developer",
      "Remote",
      "Saved",
      6,
      "Submit application",
    ],
    ["Slack", "Software Engineer", "Pune", "Applied", 7, "Follow up"],
    ["Asana", "Product Engineer", "Remote", "Offer", 5, "Discuss compensation"],
    [
      "Raycast",
      "React Developer",
      "Remote",
      "Interview",
      2,
      "Pair programming",
    ],
  ]
    .reverse()
    .map(([company, role, location, stage, offset, task], i) => ({
      company,
      role,
      location,
      stage,
      task,
      date: offset === null ? "" : localDay(offset),
      notes: "",
      version: 1,
      history: stages
        .slice(0, stage === "Closed" ? 2 : stages.indexOf(stage) + 1)
        .concat(stage === "Closed" ? ["Closed"] : [])
        .map((s, n) => ({
          stage: s,
          at: new Date(Date.now() - (14 + i - n * 4) * 86400000),
        })),
    }));
}
