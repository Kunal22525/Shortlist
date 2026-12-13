export const stages = ["Saved", "Applied", "Interview", "Offer", "Closed"];
export const limits = {
  company: 70,
  role: 100,
  location: 80,
  notes: 2000,
  link: 500,
  contact: 100,
  task: 100,
  salary: 50,
};
export function validate(body) {
  if (!body || !stages.includes(body.stage)) return "Choose a valid stage.";
  for (const [key, max] of Object.entries(limits)) {
    const value = body[key] ?? "";
    if (typeof value !== "string" || value.length > max)
      return "Invalid " + key + " (maximum " + max + " characters).";
    if (["company", "role"].includes(key) && !value.trim())
      return "Enter a " + key + ".";
  }
  if (body.link?.trim()) {
    try {
      const url = new URL(body.link);
      if (
        !["https:", "http:"].includes(url.protocol) ||
        url.username ||
        url.password
      )
        throw new Error();
    } catch {
      return "Use an http or https job link without credentials.";
    }
  }
  if (body.task?.trim() && !body.date)
    return "Choose a date for your follow-up.";
  if (body.date !== "") {
    if (
      typeof body.date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(body.date) ||
      body.date.startsWith("0000") ||
      isNaN(Date.parse(body.date)) ||
      new Date(body.date).toISOString().slice(0, 10) !== body.date
    )
      return "Choose a valid follow-up date.";
  }
}
export function localDay(offset = 0) {
  const now = new Date();
  return new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + offset),
  )
    .toISOString()
    .slice(0, 10);
}
