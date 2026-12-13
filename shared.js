export const stages = ["Saved", "Applied", "Interview", "Offer", "Closed"];
export const limits = { company: 70, role: 100, location: 80, notes: 2000 };
export function validate(body) {
  if (!body || !stages.includes(body.stage)) return "Choose a valid stage.";
  for (const [key, max] of Object.entries(limits)) {
    const value = body[key] ?? "";
    if (typeof value !== "string" || value.length > max)
      return "Invalid " + key + " (maximum " + max + " characters).";
    if (["company", "role"].includes(key) && !value.trim())
      return "Enter a " + key + ".";
  }
  if (body.date !== "") {
    if (
      typeof body.date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(body.date) ||
      isNaN(Date.parse(body.date)) ||
      new Date(body.date).toISOString().slice(0, 10) !== body.date
    )
      return "Choose a valid follow-up date.";
  }
}
